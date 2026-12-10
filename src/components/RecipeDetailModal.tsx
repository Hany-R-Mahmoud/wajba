import { INITIAL_RECIPES } from '../data/recipes';
import { formatQuantity } from '../utils/quantity';
import React, { useEffect, useRef, useState } from 'react';
import { ActiveTimer, Language, MealSlot, Recipe } from '../types';
import { X, Clock, Users, Timer, Share2, Check, Plus, Minus, CalendarPlus, ShoppingBag, BookOpen, ThumbsUp, Pencil, Trash2 } from 'lucide-react';
import { REGION_BADGES } from './RecipeCard';
import { DIETARY_LABELS } from '../utils/recipes';
import { copyText } from '../pwa/pwa';

interface RecipeDetailModalProps {
  recipe: Recipe | null;
  onClose: () => void;
  language: Language;
  onStartTimer: (timer: ActiveTimer) => void;
  onAddToPlanner: (recipe: Recipe, slot: MealSlot, dayId: string, servings: number) => void;
  onAddIngredientsToGrocery: (ingredients: Recipe['ingredients'], scale: number) => void;
  onEditRecipe?: () => void;
  onDeleteRecipe?: () => void;
}

export const RecipeDetailModal: React.FC<RecipeDetailModalProps> = ({
  recipe,
  onClose,
  language,
  onStartTimer,
  onAddToPlanner,
  onAddIngredientsToGrocery,
  onEditRecipe,
  onDeleteRecipe,
}) => {
  const [currentServings, setCurrentServings] = useState<number>(recipe?.servings || 4);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const [addedGrocery, setAddedGrocery] = useState(false);
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string>('sat');
  const [selectedSlot, setSelectedSlot] = useState<MealSlot>('lunch');

  useEffect(() => {
    if (!recipe) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, recipe]);

  useEffect(() => {
    if (!plannerOpen || !pickerRef.current) return;
    pickerRef.current.scrollIntoView({ block: 'center' });
    pickerRef.current.focus();
  }, [plannerOpen]);

  if (!recipe) return null;

  const isArabic = language === 'ar';
  const regionInfo = REGION_BADGES[recipe.region] || REGION_BADGES.general;
  const scale = currentServings / (recipe.servings || 1);

  const handleShareWhatsApp = () => {
    const text = isArabic
      ? `🍲 جرب وصفة: *${recipe.titleAr}*\n\n${recipe.descriptionAr}\n\n📖 مكونات لـ ${currentServings} أشخاص:\n${recipe.ingredients
          .map((i) => `• ${formatQuantity(i, 'ar', scale)} ${i.nameAr}`)
          .join('\n')}\n\nشاركت من تطبيق وجبة Wajba 🍽️`
      : `🍲 Check out recipe: *${recipe.titleEn}*\n\n${recipe.descriptionEn}\n\n📖 Ingredients for ${currentServings} servings:\n${recipe.ingredients
          .map((i) => `• ${formatQuantity(i, 'en', scale)} ${i.nameEn}`)
          .join('\n')}\n\nShared via Wajba 🍽️`;

    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleCopyLink = async () => {
    const copied = await copyText(new URL(`/recipes/${encodeURIComponent(recipe.id)}`, window.location.origin).href);
    setCopiedLink(copied);
    setCopyFailed(!copied);
    setTimeout(() => {
      setCopiedLink(false);
      setCopyFailed(false);
    }, 2000);
  };

  const handleAddGrocery = () => {
    onAddIngredientsToGrocery(recipe.ingredients, scale);
    setAddedGrocery(true);
    setTimeout(() => setAddedGrocery(false), 2000);
  };

  const handleConfirmPlan = () => {
    onAddToPlanner(recipe, selectedSlot, selectedDay, currentServings);
    setPlannerOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-stone-950/70 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200 cursor-pointer"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="recipe-detail-title"
        className="relative w-full max-w-3xl bg-white dark:bg-night-card rounded-3xl shadow-2xl border border-hairline/80 dark:border-night-line my-8 overflow-hidden flex flex-col max-h-[90vh] cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header with Hero Image */}
        <div className="relative h-72 sm:h-80 w-full bg-stone-950 flex-shrink-0 group overflow-hidden">
          <img
            src={recipe.image}
            alt={isArabic ? recipe.titleAr : recipe.titleEn}
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/recipe-placeholder.svg';
            }}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-all duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/30 to-black/40" />

          {/* Close Button */}
          <div className="absolute top-4 right-4 z-10">
            <button
              onClick={onClose}
              className="p-2.5 rounded-full bg-stone-900/80 hover:bg-red-600 backdrop-blur-md text-white transition-all shadow-md cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Region & Header Metadata */}
          <div className="absolute bottom-6 right-4 left-4 text-white z-10">
            <span className={`inline-block mb-1.5 px-3 py-1 rounded-full text-xs font-bold border backdrop-blur-md ${regionInfo.bg}`}>
              {isArabic ? regionInfo.ar : regionInfo.en}
            </span>
            <h2 id="recipe-detail-title" className="text-2xl sm:text-3xl font-black leading-tight drop-shadow-md">
              {isArabic ? recipe.titleAr : recipe.titleEn}
            </h2>
            <p className="text-xs text-stone-100/90 font-medium">
              {isArabic ? recipe.titleEn : recipe.titleAr}
            </p>
            {recipe.dietaryTags && recipe.dietaryTags.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{recipe.dietaryTags.map((tag) => <span key={tag} className="rounded-full bg-white/20 px-2 py-1 text-[10px] font-bold text-white">{isArabic ? DIETARY_LABELS[tag].ar : DIETARY_LABELS[tag].en}</span>)}</div>}
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-stone-800 dark:text-stone-100">
          {/* Quick Stats Bar & Servings Scaler */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-soft/80 dark:bg-night-soft/80 border border-hairline/60 dark:border-night-line">
            <div className="flex items-center gap-4 text-xs font-bold text-stone-700 dark:text-stone-300">
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-coral-deep dark:text-coral" />
                <span>
                  {recipe.prepTimeMinutes + recipe.cookTimeMinutes} {isArabic ? 'دقيقة إجمالية' : 'total min'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <ThumbsUp className="w-4 h-4 text-emerald-600" />
                <span>{recipe.votesCount.likes} {isArabic ? 'إعجاب' : 'likes'}</span>
              </div>
            </div>

            {/* Servings Scaler */}
            <div className="flex items-center gap-3 bg-white dark:bg-night-card px-3 py-1.5 rounded-xl border border-hairline dark:border-night-line shadow-xs">
              <span className="text-xs font-bold text-stone-600 dark:text-stone-300">
                <Users className="w-4 h-4 inline me-1 text-coral-deep" />
                {isArabic ? 'عدد الأشخاص:' : 'Servings:'}
              </span>
              <button
                onClick={() => setCurrentServings(Math.max(1, currentServings - 1))}
                className="p-1 rounded-lg bg-soft dark:bg-night-soft text-ink dark:text-stone-100 hover:bg-soft"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-sm font-extrabold text-ink dark:text-coral min-w-[20px] text-center">
                {currentServings}
              </span>
              <button
                onClick={() => setCurrentServings(currentServings + 1)}
                className="p-1 rounded-lg bg-soft dark:bg-night-soft text-ink dark:text-stone-100 hover:bg-soft"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Dish Heritage / Story */}
          {(recipe.storyAr || recipe.storyEn) && (
            <div className="p-4 rounded-2xl bg-soft/50 dark:bg-night-soft/40 border-s-4 border-coral dark:border-coral">
              <h4 className="text-xs font-bold text-ink dark:text-coral flex items-center gap-1.5 mb-1">
                <BookOpen className="w-4 h-4" />
                <span>{isArabic ? 'قصة وأصل الطبخة' : 'Recipe Heritage & Origin'}</span>
              </h4>
              <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                {isArabic ? recipe.storyAr : recipe.storyEn}
              </p>
            </div>
          )}

          {/* Ingredients Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-ink dark:text-stone-100 flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-coral-deep" />
                <span>{isArabic ? 'المكونات المطلوبة' : 'Ingredients Needed'}</span>
              </h3>
              <button
                onClick={handleAddGrocery}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  addedGrocery
                    ? 'bg-ink text-white'
                    : 'bg-soft dark:bg-night-soft text-ink dark:text-stone-100 hover:bg-soft'
                }`}
              >
                {addedGrocery ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>
                  {addedGrocery
                    ? isArabic
                      ? 'تمت الإضافة لقائمة التسوق!'
                      : 'Added to Grocery List!'
                    : isArabic
                    ? 'إضافة لقائمة التسوق'
                    : 'Add to Grocery List'}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {recipe.ingredients.map((ing) => {
                return (
                  <div
                    key={ing.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-stone-50 dark:bg-night-soft/60 border border-stone-200/80 dark:border-night-line/60 text-xs"
                  >
                    <span className="font-semibold text-stone-800 dark:text-stone-200">
                      {isArabic ? ing.nameAr : ing.nameEn}
                    </span>
                    <span className="font-bold text-ink dark:text-coral font-mono">
                      {formatQuantity(ing, language, scale)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Steps & Instructions with Interactive Timer Triggers */}
          <div>
            <h3 className="text-base font-bold text-ink dark:text-stone-100 flex items-center gap-2 mb-3">
              <Clock className="w-5 h-5 text-coral-deep" />
              <span>{isArabic ? 'خطوات التحضير والطهي' : 'Step-by-Step Instructions'}</span>
            </h3>

            <div className="space-y-3">
              {(isArabic ? recipe.instructionsAr : recipe.instructionsEn).map((step, idx) => {
                // Check if this step has an associated timer
                const timerStep = recipe.timerSteps?.find((t) => t.stepIndex === idx);

                return (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-soft/40 dark:bg-night-soft/40 border border-hairline/40 dark:border-night-line flex items-start gap-3"
                  >
                    <span className="w-6 h-6 rounded-full bg-ink dark:bg-white text-white dark:text-ink flex items-center justify-center text-xs font-extrabold flex-shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div className="flex-1 space-y-2">
                      <p className="text-xs text-stone-800 dark:text-stone-200 leading-relaxed font-medium">
                        {step}
                      </p>

                      {/* Interactive Cooking Timer Trigger */}
                      {timerStep && (
                        <button
                          onClick={() => {
                            onStartTimer({
                              id: `t_${recipe.id}_${idx}_${Date.now()}`,
                              recipeId: recipe.id,
                              recipeTitleAr: recipe.titleAr,
                              recipeTitleEn: recipe.titleEn,
                              stepTitleAr: timerStep.titleAr,
                              stepTitleEn: timerStep.titleEn,
                              totalSeconds: timerStep.durationMinutes * 60,
                              remainingSeconds: timerStep.durationMinutes * 60,
                              isRunning: true,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-coral-deep hover:bg-ink dark:hover:bg-night-soft text-white text-xs font-bold shadow-sm transition-all animate-pulse"
                        >
                          <Timer className="w-3.5 h-3.5" />
                          <span>
                            {isArabic
                              ? `بدء مؤقت: ${timerStep.durationMinutes} دقيقة`
                              : `Start Timer: ${timerStep.durationMinutes} min`}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Slot Assignment Drawer Form */}
          {plannerOpen && (
            <div ref={pickerRef} tabIndex={-1} className="p-4 rounded-2xl bg-soft dark:bg-night-soft border border-hairline dark:border-night-line space-y-3 outline-none">
              <h4 className="text-xs font-extrabold text-ink dark:text-stone-100">
                {isArabic ? 'اختر اليوم والوجبة في الجدول:' : 'Assign Day & Meal Slot:'}
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold block mb-1">
                    {isArabic ? 'اليوم' : 'Day'}
                  </label>
                  <select
                    value={selectedDay}
                    onChange={(e) => setSelectedDay(e.target.value)}
                    className="w-full text-xs p-2 rounded-xl bg-white dark:bg-night-card border border-hairline dark:border-night-line font-bold"
                  >
                    <option value="sat">{isArabic ? 'السبت' : 'Saturday'}</option>
                    <option value="sun">{isArabic ? 'الأحد' : 'Sunday'}</option>
                    <option value="mon">{isArabic ? 'الإثنين' : 'Monday'}</option>
                    <option value="tue">{isArabic ? 'الثلاثاء' : 'Tuesday'}</option>
                    <option value="wed">{isArabic ? 'الأربعاء' : 'Wednesday'}</option>
                    <option value="thu">{isArabic ? 'الخميس' : 'Thursday'}</option>
                    <option value="fri">{isArabic ? 'الجمعة' : 'Friday'}</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold block mb-1">
                    {isArabic ? 'الوجبة' : 'Meal Slot'}
                  </label>
                  <select
                    value={selectedSlot}
                    onChange={(e) => setSelectedSlot(e.target.value as MealSlot)}
                    className="w-full text-xs p-2 rounded-xl bg-white dark:bg-night-card border border-hairline dark:border-night-line font-bold"
                  >
                    <option value="breakfast">{isArabic ? 'الإفطار الصباحي' : 'Breakfast'}</option>
                    <option value="lunch">{isArabic ? 'الغداء الرئيسي' : 'Lunch'}</option>
                    <option value="dinner">{isArabic ? 'العشاء' : 'Dinner'}</option>
                    <option value="suhoor">{isArabic ? 'السحور (رمضان)' : 'Suhoor'}</option>
                    <option value="iftar">{isArabic ? 'إفطار رمضان' : 'Iftar'}</option>
                    <option value="dessert">{isArabic ? 'الحلويات / تحلية' : 'Dessert'}</option>
                  </select>
                </div>
              </div>

              <button
                onClick={handleConfirmPlan}
                className="w-full py-2 rounded-xl bg-ink dark:bg-white hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-ink text-xs font-bold"
              >
                {isArabic ? 'تأكيد الإضافة للجدول' : 'Confirm Add to Plan'}
              </button>
            </div>
          )}
        </div>

        {/* Modal Action Footer */}
        <div className="p-4 bg-soft dark:bg-night-card border-t border-hairline/60 dark:border-night-line flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-2">
            {onEditRecipe && <button type="button" onClick={onEditRecipe} className="inline-flex items-center gap-1.5 rounded-xl bg-stone-200 px-3.5 py-2 text-xs font-bold text-stone-800 dark:bg-night-soft dark:text-stone-200"><Pencil className="h-3.5 w-3.5" />{isArabic ? 'تعديل' : 'Edit'}</button>}
            {onDeleteRecipe && <button type="button" onClick={() => { if (window.confirm(isArabic ? 'حذف هذه الوصفة؟' : 'Delete this recipe?')) onDeleteRecipe(); }} className="inline-flex items-center gap-1.5 rounded-xl bg-rose-100 px-3.5 py-2 text-xs font-bold text-rose-800 dark:bg-rose-950 dark:text-rose-200"><Trash2 className="h-3.5 w-3.5" />{isArabic ? 'حذف' : 'Delete'}</button>}
            <button
              onClick={handleShareWhatsApp}
              className="px-3.5 py-2 rounded-xl bg-ink dark:bg-white hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-ink text-xs font-bold flex items-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{isArabic ? 'واتساب' : 'WhatsApp'}</span>
            </button>

            {INITIAL_RECIPES.some((r) => r.id === recipe.id) && <button
              onClick={handleCopyLink}
              className="px-3 py-2 rounded-xl bg-stone-200 dark:bg-night-soft text-stone-800 dark:text-stone-200 text-xs font-bold flex items-center gap-1.5"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copiedLink ? (isArabic ? 'تم النسخ!' : 'Copied!') : copyFailed ? (isArabic ? 'تعذر النسخ' : 'Copy failed') : (isArabic ? 'نسخ الرابط' : 'Copy Link')}</span>
            </button>}
          </div>

          <button
            onClick={() => setPlannerOpen(!plannerOpen)}
            className="px-4 py-2 rounded-xl bg-ink dark:bg-white hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-ink text-xs font-bold flex items-center gap-2 shadow-sm"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>{isArabic ? 'إضافة لجدول الوجبات' : 'Add to Weekly Plan'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
