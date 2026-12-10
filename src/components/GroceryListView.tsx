import { formatQuantity } from '../utils/quantity';
import React, { useState } from 'react';
import { GroceryItem, IngredientAisle, Language } from '../types';
import { AISLE_LABELS, localizeRecipeSource } from '../utils/aggregator';
import { copyText } from '../pwa/pwa';
import { CONFIDENCE_TAGS } from '../data/substitutions';
import { ShoppingBag, CheckSquare, Square, Plus, Share2, Copy, Download, Printer, Trash2, CheckCircle2, Search, Filter, RotateCcw, X } from 'lucide-react';
import { downloadCSV, exportPlanAndGroceryToCSV } from '../utils/sheets';
import { cairoMonth, isInSeason, isPeak, isYearRound, matchProduce } from '../utils/season';

interface GroceryListViewProps {
  groceryList: GroceryItem[];
  language: Language;
  onToggleCheckItem: (itemId: string) => void;
  onAddCustomExtra: (extraItem: GroceryItem) => void;
  onRemoveCustomExtra: (itemId: string) => void;
  onClearChecked: () => void;
}

/** In-season hint for an uncovered fresh-produce row: only limited-season items, never year-round ones. */
function seasonHintFor(item: GroceryItem, month: number): 'peak' | 'season' | null {
  if (item.aisle !== 'produce' || item.isCovered) return null;
  const matches = matchProduce(item.nameAr);
  if (matches.length === 0 || !matches.every((m) => isInSeason(m, month))) return null;
  const limited = matches.filter((m) => !isYearRound(m));
  if (limited.length === 0) return null;
  return limited.some((m) => isPeak(m, month)) ? 'peak' : 'season';
}

export const GroceryListView: React.FC<GroceryListViewProps> = ({
  groceryList,
  language,
  onToggleCheckItem,
  onAddCustomExtra,
  onRemoveCustomExtra,
  onClearChecked,
}) => {
  const isArabic = language === 'ar';
  const month = cairoMonth();

  const [extraName, setExtraName] = useState('');
  const [extraAmount, setExtraAmount] = useState(1);
  const [extraUnit, setExtraUnit] = useState(isArabic ? 'حبة' : 'pcs');
  const [copiedText, setCopiedText] = useState(false);
  const [extraError, setExtraError] = useState('');
  const [actionError, setActionError] = useState('');

  // Search & Filter State
  const [searchInput, setSearchInput] = useState('');
  const [activeSearchQuery, setActiveSearchQuery] = useState('');
  const [selectedAisleFilter, setSelectedAisleFilter] = useState<IngredientAisle | 'all'>('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'all' | 'pending' | 'checked' | 'covered'>('all');
  const [selectedSourceType, setSelectedSourceType] = useState<'all' | 'recipe' | 'custom'>('all');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveSearchQuery(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setActiveSearchQuery('');
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setActiveSearchQuery('');
    setSelectedAisleFilter('all');
    setSelectedStatusFilter('all');
    setSelectedSourceType('all');
  };

  const hasActiveFilters =
    activeSearchQuery !== '' ||
    selectedAisleFilter !== 'all' ||
    selectedStatusFilter !== 'all' ||
    selectedSourceType !== 'all';

  const shoppingItems = groceryList.filter((item) => !item.isCovered);
  const totalCount = shoppingItems.length;
  const checkedCount = shoppingItems.filter((i) => i.isChecked).length;
  const progressPercent = totalCount > 0 ? Math.round((checkedCount / totalCount) * 100) : 0;

  // Filter list based on search and selected filters
  const filteredList = groceryList.filter((item) => {
    // 1. Search Query
    if (activeSearchQuery) {
      const q = activeSearchQuery.toLowerCase();
      const matchesNameAr = item.nameAr.toLowerCase().includes(q);
      const matchesNameEn = item.nameEn.toLowerCase().includes(q);
      const matchesSource = item.recipeSources.some((src) => src.toLowerCase().includes(q) || localizeRecipeSource(src, isArabic).toLowerCase().includes(q));
      if (!matchesNameAr && !matchesNameEn && !matchesSource) {
        return false;
      }
    }

    // 2. Aisle Filter
    if (selectedAisleFilter !== 'all') {
      const aisle = item.aisle || 'other';
      if (aisle !== selectedAisleFilter) return false;
    }

    // 3. Status Filter
    if (selectedStatusFilter === 'pending') {
      if (item.isChecked || item.isCovered) return false;
    } else if (selectedStatusFilter === 'checked') {
      if (!item.isChecked) return false;
    } else if (selectedStatusFilter === 'covered') {
      if (!item.isCovered) return false;
    }

    // 4. Source Type Filter
    if (selectedSourceType === 'recipe') {
      if (item.isCustomExtra) return false;
    } else if (selectedSourceType === 'custom') {
      if (!item.isCustomExtra) return false;
    }

    return true;
  });

  // Group items by aisle
  const groupedByAisle: { [key in IngredientAisle]?: GroceryItem[] } = {};
  filteredList.forEach((item) => {
    const aisle = item.aisle || 'other';
    if (!groupedByAisle[aisle]) {
      groupedByAisle[aisle] = [];
    }
    groupedByAisle[aisle]!.push(item);
  });

  const handleAddExtraSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extraName.trim() || extraAmount <= 0 || !extraUnit.trim()) {
      setExtraError(isArabic ? 'أدخل اسم العنصر والكمية والوحدة.' : 'Enter an item name, amount, and unit.');
      return;
    }
    setExtraError('');

    const newItem: GroceryItem = {
      id: `extra_${Date.now()}`,
      nameAr: extraName,
      nameEn: extraName,
      amount: extraAmount,
      unitAr: extraUnit,
      unitEn: extraUnit,
      aisle: 'other',
      isChecked: false,
      recipeSources: [isArabic ? 'إضافة شخصية' : 'Custom Add'],
      isCustomExtra: true,
    };

    onAddCustomExtra(newItem);
    setExtraName('');
  };

  const handleShareWhatsApp = () => {
    let text = isArabic
      ? `🛒 *قائمة التسوق - وجبة*\n\n`
      : `🛒 *Grocery list - Wajba Meal Planner*\n\n`;

    Object.entries(groupedByAisle).forEach(([aisleKey, items]) => {
      const labelInfo = AISLE_LABELS[aisleKey as IngredientAisle] || AISLE_LABELS.other;
      text += `${labelInfo.icon} *${isArabic ? labelInfo.ar : labelInfo.en}*:\n`;
      items?.forEach((item) => {
        const checkMark = item.isChecked ? '✅' : '▫️';
        text += `${checkMark} ${formatQuantity(item, isArabic ? 'ar' : 'en')} ${isArabic ? item.nameAr : item.nameEn}\n`;
      });
      text += `\n`;
    });

    text += isArabic ? `تم إنشاؤها عبر تطبيق وجبة 🍽️` : `Generated via Wajba App 🍽️`;

    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleCopyText = async () => {
    let text = isArabic ? `🛒 قائمة التسوق - وجبة:\n\n` : `🛒 Grocery list - Wajba:\n\n`;
    groceryList.forEach((item) => {
      text += `[${item.isChecked ? 'X' : ' '}] ${formatQuantity(item, isArabic ? 'ar' : 'en')} - ${isArabic ? item.nameAr : item.nameEn}\n`;
    });

    if (await copyText(text)) {
      setActionError('');
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } else {
      setActionError(isArabic ? 'تعذر النسخ. انسخ القائمة يدوياً.' : 'Could not copy. Please copy the list manually.');
    }
  };

  const handleDownloadCSV = () => {
    try {
      const csvStr = exportPlanAndGroceryToCSV(null, groceryList, isArabic);
      downloadCSV('wajba_grocery_list.csv', csvStr);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : (isArabic ? 'تعذر تصدير CSV.' : 'CSV export failed.'));
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header & Progress Bar */}
      <div className="bg-white dark:bg-night-card p-6 rounded-3xl border border-hairline dark:border-night-line shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-ink dark:bg-white text-white dark:text-ink flex items-center justify-center shadow-md">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-ink dark:text-stone-100">
                {isArabic ? 'قائمة التسوق' : 'Grocery list'}
              </h1>
              <p className="text-sm font-medium text-stone-600 dark:text-stone-300 mt-1">
                {isArabic
                  ? 'تم دمج وتجميع كافة مقادير الوجبات المحددة في الجدول حسب أقسام السوبرماركت.'
                  : 'All ingredients from your week plan combined and organized by supermarket aisles.'}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              onClick={handleShareWhatsApp}
              className="min-h-11 px-3.5 py-2 rounded-xl bg-ink dark:bg-white hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-ink text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{isArabic ? 'إرسال بالواتساب' : 'WhatsApp'}</span>
            </button>

            <button
              onClick={handleCopyText}
              className="min-h-11 px-3 py-2 rounded-xl bg-stone-100 dark:bg-night-soft text-stone-800 dark:text-stone-200 text-xs font-bold flex items-center gap-1.5"
            >
              {copiedText ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedText ? (isArabic ? 'تم النسخ!' : 'Copied!') : (isArabic ? 'نسخ نصي' : 'Copy')}</span>
            </button>

            <button
              onClick={handleDownloadCSV}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-stone-100 dark:bg-night-soft text-stone-800 dark:text-stone-200 text-xs font-bold"
              title={isArabic ? 'تصدير CSV' : 'Export CSV'}
            >
              <Download className="w-4 h-4" />
            </button>

            <button
              onClick={handlePrint}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-stone-100 dark:bg-night-soft text-stone-800 dark:text-stone-200 text-xs font-bold"
              title={isArabic ? 'طباعة القائمة' : 'Print List'}
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Purchase Progress */}
        <div className="space-y-1.5 pt-2">
          <div className="flex items-center justify-between text-xs font-extrabold text-stone-700 dark:text-stone-300">
            <span>
              {isArabic
                ? `تقدم التسوق: تم شراء ${checkedCount} من إجمالي ${totalCount} عنصر`
                : `Shopping Progress: ${checkedCount} of ${totalCount} items completed`}
            </span>
            <span className="font-mono text-ink dark:text-coral">{progressPercent}%</span>
          </div>

          <div className="w-full h-3 rounded-full bg-stone-100 dark:bg-night-soft overflow-hidden p-0.5 border border-stone-200/60 dark:border-night-line">
            <div
              className="h-full rounded-full bg-coral transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Add Custom Extra Item Form */}
      <form
        onSubmit={handleAddExtraSubmit}
        className="bg-soft/80 dark:bg-night-soft/60 p-4 rounded-2xl border border-hairline/60 dark:border-night-line flex flex-wrap items-center gap-3 no-print"
      >
        <span className="text-xs font-bold text-ink dark:text-stone-100 flex items-center gap-1">
          <Plus className="w-4 h-4 text-coral-deep" />
          {isArabic ? 'إضافة عنصر إضافي:' : 'Add Extra Item:'}
        </span>

        <input
          type="text"
          value={extraName}
          onChange={(e) => setExtraName(e.target.value)}
          placeholder={isArabic ? 'مثال: مناديل ورقية، صابون أطباق...' : 'e.g. Paper towels, dish soap'}
          className="min-h-11 flex-1 min-w-[180px] p-2 text-xs rounded-xl border border-hairline dark:border-night-line bg-white dark:bg-night-card font-semibold"
        />

        <input
          type="number"
          value={extraAmount}
          onChange={(e) => setExtraAmount(Number(e.target.value))}
          className="min-h-11 w-16 p-2 text-xs rounded-xl border border-hairline dark:border-night-line bg-white dark:bg-night-card font-bold font-mono text-center"
        />

        <input
          type="text"
          value={extraUnit}
          onChange={(e) => setExtraUnit(e.target.value)}
          placeholder="الوحدة"
          className="min-h-11 w-20 p-2 text-xs rounded-xl border border-hairline dark:border-night-line bg-white dark:bg-night-card font-semibold"
        />

        <button
          type="submit"
          className="min-h-11 px-4 py-2 rounded-xl bg-ink dark:bg-white hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-ink text-xs font-bold"
        >
          {isArabic ? 'إضافة' : 'Add'}
        </button>
      </form>
      {extraError && <p role="alert" className="text-sm font-bold text-rose-700 dark:text-rose-300">{extraError}</p>}
      {actionError && <p role="alert" className="text-sm font-bold text-rose-700 dark:text-rose-300">{actionError}</p>}

      {/* Search Bar & Filters Panel */}
      {groceryList.length > 0 && (
        <div className="bg-white dark:bg-night-card p-4 sm:p-5 rounded-2xl border border-stone-200/80 dark:border-night-line shadow-xs space-y-4 no-print">
          {/* Search Form */}
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute top-1/2 -translate-y-1/2 start-3.5 w-4 h-4 text-stone-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={
                  isArabic
                    ? 'ابحث باسم المكون أو المصدر (اضغط بحث للتطبيق)...'
                    : 'Search by ingredient or source name (click Search)...'
                }
                className="min-h-11 w-full ps-10 pe-9 py-2.5 text-xs sm:text-sm rounded-xl border border-stone-200 dark:border-night-line bg-stone-50/60 dark:bg-night-soft/60 font-medium focus:outline-none focus:border-ink"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute top-1/2 -translate-y-1/2 end-3 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="min-h-11 px-5 py-2.5 rounded-xl bg-ink hover:bg-stone-800 dark:bg-white dark:hover:bg-stone-100 text-white dark:text-ink text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 shadow-xs"
            >
              <Search className="w-4 h-4 text-coral dark:text-coral-deep" />
              <span>{isArabic ? 'بحث' : 'Search'}</span>
            </button>
          </form>

          {/* Filters Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100 dark:border-night-line">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              <span className="text-stone-600 dark:text-stone-300 font-bold flex items-center gap-1 me-1">
                <Filter className="w-3.5 h-3.5" />
                <span>{isArabic ? 'التصفية:' : 'Filter:'}</span>
              </span>

              {/* Aisle Filter Dropdown */}
              <select
                value={selectedAisleFilter}
                onChange={(e) => setSelectedAisleFilter(e.target.value as any)}
                className="min-h-11 p-2 rounded-xl bg-stone-100 dark:bg-night-soft border border-stone-200 dark:border-night-line text-stone-800 dark:text-stone-200 font-semibold cursor-pointer focus:outline-none"
              >
                <option value="all">{isArabic ? 'كل الأقسام' : 'All Aisles'}</option>
                {Object.entries(AISLE_LABELS).map(([key, info]) => (
                  <option key={key} value={key}>
                    {info.icon} {isArabic ? info.ar : info.en}
                  </option>
                ))}
              </select>

              {/* Status Filter Dropdown */}
              <select
                value={selectedStatusFilter}
                onChange={(e) => setSelectedStatusFilter(e.target.value as any)}
                className="min-h-11 p-2 rounded-xl bg-stone-100 dark:bg-night-soft border border-stone-200 dark:border-night-line text-stone-800 dark:text-stone-200 font-semibold cursor-pointer focus:outline-none"
              >
                <option value="all">{isArabic ? 'كل الحالات' : 'All Statuses'}</option>
                <option value="pending">{isArabic ? 'غير المشتراة' : 'To Buy (Pending)'}</option>
                <option value="checked">{isArabic ? 'تم شراؤها' : 'Purchased'}</option>
                <option value="covered">{isArabic ? 'متوفرة بالمخزن' : 'Pantry Covered'}</option>
              </select>

              {/* Source Type Filter Dropdown */}
              <select
                value={selectedSourceType}
                onChange={(e) => setSelectedSourceType(e.target.value as any)}
                className="min-h-11 p-2 rounded-xl bg-stone-100 dark:bg-night-soft border border-stone-200 dark:border-night-line text-stone-800 dark:text-stone-200 font-semibold cursor-pointer focus:outline-none"
              >
                <option value="all">{isArabic ? 'كل المصادر' : 'All Sources'}</option>
                <option value="recipe">{isArabic ? 'مقادير الوجبات' : 'Recipe Ingredients'}</option>
                <option value="custom">{isArabic ? 'إضافات شخصية' : 'Custom Extras'}</option>
              </select>
            </div>

            {/* Match Counter & Reset Filters */}
            <div className="flex items-center gap-3 ms-auto">
              <span className="text-xs font-bold text-stone-600 dark:text-stone-300">
                {isArabic
                  ? `النتائج: ${filteredList.length} من ${groceryList.length}`
                  : `Showing ${filteredList.length} of ${groceryList.length}`}
              </span>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="min-h-11 flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900 text-xs font-bold hover:bg-rose-100 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isArabic ? 'إعادة ضبط' : 'Reset Filters'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Aisle Grouped Grocery Sections */}
      {groceryList.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-night-card rounded-3xl border border-hairline/80 dark:border-night-line p-8 space-y-3">
          <ShoppingBag className="mx-auto h-9 w-9 text-stone-400" aria-hidden="true" />
          <h3 className="text-base font-bold text-stone-800 dark:text-stone-200">
            {isArabic ? 'قائمة التسوق فارغة' : 'Your grocery list is empty'}
          </h3>
          <p className="text-xs text-stone-600 dark:text-stone-300 max-w-sm mx-auto">
            {isArabic
              ? 'أضف وجبات إلى جدول الأسبوع وتظهر المكونات هنا.'
              : 'Add meals to your plan and the ingredients appear here.'}
          </p>
        </div>
      ) : filteredList.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-night-card rounded-3xl border border-hairline/80 dark:border-night-line p-8 space-y-3">
          <div className="text-4xl">🔍</div>
          <h3 className="text-base font-bold text-stone-800 dark:text-stone-200">
            {isArabic ? 'لا توجد نتائج تطابق بحثك وتصفياتك' : 'No items match your search or filters'}
          </h3>
          <p className="text-xs text-stone-600 dark:text-stone-300 max-w-sm mx-auto">
            {isArabic
              ? 'جرب البحث بكلمة أخرى أو قم بإعادة ضبط معايير التصفية لعرض باقي العناصر.'
              : 'Try searching for a different keyword or reset filters to display your items.'}
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-ink dark:bg-white hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-ink text-xs font-bold transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{isArabic ? 'إعادة ضبط التصفية' : 'Reset All Filters'}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {(Object.keys(groupedByAisle) as IngredientAisle[]).map((aisleKey) => {
            const items = groupedByAisle[aisleKey] || [];
            if (items.length === 0) return null;

            const labelInfo = AISLE_LABELS[aisleKey] || AISLE_LABELS.other;

            return (
              <div
                key={aisleKey}
                className="bg-white dark:bg-night-card rounded-2xl border border-hairline/80 dark:border-night-line overflow-hidden shadow-xs"
              >
                {/* Aisle Header */}
                <div className="bg-soft/80 dark:bg-night-soft/80 px-4 py-2.5 border-b border-hairline/60 dark:border-night-line flex items-center justify-between">
                  <h3 className="text-xs font-extrabold text-ink dark:text-stone-100 flex items-center gap-2">
                    <span className="text-base">{labelInfo.icon}</span>
                    <span>{isArabic ? labelInfo.ar : labelInfo.en}</span>
                  </h3>
                  <span className="text-[11px] font-bold text-stone-600 dark:text-stone-300">
                    {items.length} {isArabic ? 'عنصر' : 'items'}
                  </span>
                </div>

                {/* Aisle Checklist Items */}
                <div className="divide-y divide-stone-100 dark:divide-night-line/80 p-2">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => { if (!item.isCovered) onToggleCheckItem(item.id); }}
                      className={`p-2.5 rounded-xl transition-all cursor-pointer select-none ${
                        item.isChecked
                          ? 'bg-stone-100/60 dark:bg-night-soft/40 text-stone-400 line-through'
                          : 'hover:bg-soft dark:hover:bg-night-soft/60 text-stone-800 dark:text-stone-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <button type="button" disabled={item.isCovered} className="flex min-h-11 min-w-11 items-center justify-center text-coral-deep disabled:cursor-default disabled:opacity-70 dark:text-coral" aria-label={item.isCovered ? (isArabic ? 'متوفر في المخزن' : 'Covered by pantry') : (isArabic ? 'تبديل حالة الشراء' : 'Toggle purchased')}>
                            {item.isChecked ? (
                              <CheckSquare className="w-5 h-5 text-emerald-600 fill-emerald-100 dark:fill-emerald-950" />
                            ) : (
                              <Square className="w-5 h-5 text-stone-400" />
                            )}
                          </button>
                          <div>
                            <p className="text-xs font-bold">
                              {isArabic ? item.nameAr : item.nameEn}
                            </p>
                            {item.recipeSources.length > 0 && (
                              <p className="text-[10px] text-stone-400 truncate max-w-xs">
                                {isArabic ? 'من: ' : 'From: '} {item.recipeSources.map((src) => localizeRecipeSource(src, isArabic)).join(', ')}
                              </p>
                            )}
                            {(() => {
                              const hint = seasonHintFor(item, month);
                              if (!hint) return null;
                              return (
                                <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                  {hint === 'peak'
                                    ? (isArabic ? 'في عز موسمه الآن' : 'Peak season now')
                                    : (isArabic ? 'في موسمه الآن' : 'In season now')}
                                </p>
                              );
                            })()}
                            {item.isCovered ? <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-300">{isArabic ? 'متوفر بالكامل في المخزن' : 'Fully covered by pantry'}</p> : item.pantryAmount && item.pantryAmount > 0 ? <p className="text-[10px] font-bold text-coral-deep dark:text-coral">{isArabic ? `متوفر من المخزن: ${item.pantryAmount}` : `Pantry covers: ${item.pantryAmount}`}</p> : null}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-xs font-bold font-mono text-ink dark:text-coral">
                            {formatQuantity(item, isArabic ? 'ar' : 'en')}
                          </span>

                          {item.isCustomExtra && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onRemoveCustomExtra(item.id);
                              }}
                              className="flex min-h-11 min-w-11 items-center justify-center text-stone-500 dark:text-stone-300 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {item.suggestion && (
                        <div className="mt-1 ps-8 text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                          <span>
                            {item.suggestion.confidence === 'تجريبي'
                              ? (isArabic ? 'تلميح نكهة: ' : 'Flavour hint: ')
                              : (isArabic ? 'بديل متوفر: ' : 'Substitute available: ')}
                          </span>
                          <bdi className="font-semibold text-stone-800 dark:text-stone-200">
                            {isArabic ? item.suggestion.substituteNameAr : item.suggestion.substituteNameEn}
                          </bdi>
                          <span> — </span>
                          <bdi>
                            {isArabic ? item.suggestion.reasonAr : item.suggestion.reasonEn}
                          </bdi>
                          <span> · </span>
                          <span
                            className={
                              item.suggestion.confidence === 'تجريبي'
                                ? 'inline-block px-1.5 py-0.5 text-[10px] font-bold rounded bg-navy text-[#ffffff] align-middle'
                                : 'inline-block px-1.5 py-0.5 text-[10px] font-medium rounded border border-hairline dark:border-night-line bg-white dark:bg-night-card text-body dark:text-stone-300 align-middle'
                            }
                          >
                            {CONFIDENCE_TAGS[item.suggestion.confidence][isArabic ? 'ar' : 'en']}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
