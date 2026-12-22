import React from 'react';
import {Recipe} from '../types';
import {INITIAL_RECIPES} from '../data/recipes';
import {formatQuantity, UNSPECIFIED_UNIT} from '../utils/quantity';

interface PublicRecipePageProps {
  recipe: Recipe;
  language: 'ar' | 'en';
  siteOrigin?: string;
  favorite?: boolean;
  onToggleFavorite?: () => void;
}

export const PublicRecipePage: React.FC<PublicRecipePageProps> = ({recipe, language, siteOrigin, favorite, onToggleFavorite}) => {
  const isArabic = language === 'ar';
  const title = isArabic ? recipe.titleAr : recipe.titleEn;
  const alternateTitle = isArabic ? recipe.titleEn : recipe.titleAr;
  const description = isArabic ? recipe.descriptionAr : recipe.descriptionEn;
  const alternateDescription = isArabic ? recipe.descriptionEn : recipe.descriptionAr;
  const instructions = isArabic ? recipe.instructionsAr : recipe.instructionsEn;
  const alternateInstructions = isArabic ? recipe.instructionsEn : recipe.instructionsAr;
  const story = isArabic ? recipe.storyAr || recipe.storyEn : recipe.storyEn || recipe.storyAr;

  const number = new Intl.NumberFormat(isArabic ? 'ar-EG' : 'en');
  const related = INITIAL_RECIPES.filter((r) => r.id !== recipe.id && r.region === recipe.region).slice(0, 3);
  const publicUrl = siteOrigin ? new URL(`/recipes/${recipe.id}`, siteOrigin).href : null;
  const unspecifiedCount = recipe.ingredients.filter((item) => item.unitEn === UNSPECIFIED_UNIT).length;

  return (
    <main className="min-h-screen bg-paper px-4 py-8 text-stone-900 dark:bg-night dark:text-slate-100 sm:px-8">
      <article className="mx-auto max-w-4xl space-y-8">
        <nav aria-label={isArabic ? 'مسار التنقل' : 'Breadcrumb'} className="text-sm">
          <a href="/" className="font-bold text-coral-deep dark:text-coral hover:underline">{isArabic ? 'وجبة' : 'Wajba'}</a>
          <span aria-hidden="true" className="mx-2">/</span>
          <a href="/recipes">{isArabic ? 'الوصفات' : 'Recipes'}</a>
        </nav>

        <header className="space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-coral-deep dark:text-coral">{isArabic ? 'وصفة عربية أصيلة' : 'Authentic MENA recipe'}</p>
          <h1 className="text-3xl font-black leading-tight sm:text-5xl">{title}</h1>
          <p lang={isArabic ? 'en' : 'ar'} dir={isArabic ? 'ltr' : 'rtl'} className="text-lg text-start text-stone-600 dark:text-stone-300">{alternateTitle}</p>
          <p className="max-w-3xl text-base leading-8">{description}</p>
          <p lang={isArabic ? 'en' : 'ar'} dir={isArabic ? 'ltr' : 'rtl'} className="max-w-3xl text-sm leading-7 text-stone-600 dark:text-stone-300">{alternateDescription}</p>
          <p className="text-sm font-bold">
            {isArabic ? `التحضير: ${number.format(recipe.prepTimeMinutes)} دقيقة · الطهي: ${number.format(recipe.cookTimeMinutes)} دقيقة · يكفي ${number.format(recipe.servings)}`
              : `Prep: ${number.format(recipe.prepTimeMinutes)} min · Cook: ${number.format(recipe.cookTimeMinutes)} min · Serves ${number.format(recipe.servings)}`}
          </p>
          <div className="flex flex-wrap gap-3">
            {publicUrl && <a className="rounded-xl border border-stone-300 px-3 py-2 font-bold" href={`https://wa.me/?text=${encodeURIComponent(`${title}
${publicUrl}`)}`} target="_blank" rel="noopener noreferrer">{isArabic ? 'شارك على واتساب' : 'Share on WhatsApp'}</a>}
            {onToggleFavorite && <button type="button" className="rounded-xl border border-stone-300 px-3 py-2 font-bold" onClick={onToggleFavorite} aria-pressed={favorite}>
              {favorite ? (isArabic ? 'محفوظة في المفضلة' : 'Saved to favorites') : (isArabic ? 'احفظ في المفضلة' : 'Save to favorites')}
            </button>}
          </div>
        </header>

        <img
          src={recipe.image}
          alt={title}
          className="aspect-[16/9] w-full rounded-2xl object-cover"
          onError={(event) => {
            event.currentTarget.src = '/recipe-placeholder.svg';
          }}
        />

        {story ? (
          <section aria-labelledby="recipe-story" className="space-y-3">
            <h2 id="recipe-story" className="text-2xl font-bold">{isArabic ? 'قصة وأصل الطبخة' : 'Recipe Heritage & Origin'}</h2>
            <p className="leading-8">{story}</p>
          </section>
        ) : null}

        <div className="grid gap-8 md:grid-cols-2">
          <section aria-labelledby="recipe-ingredients" className="space-y-3">
            <h2 id="recipe-ingredients" className="text-2xl font-bold">{isArabic ? 'المكونات' : 'Ingredients'}</h2>
            {unspecifiedCount > 0 && (
              <aside
                aria-labelledby="recipe-quantity-notice"
                className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
              >
                <p id="recipe-quantity-notice" className="font-bold">
                  {isArabic ? `تنبيه: عدد المقادير غير المحددة ${number.format(unspecifiedCount)}`
                    : `Note: ${number.format(unspecifiedCount)} ${unspecifiedCount === 1 ? 'quantity is' : 'quantities are'} not specified`}
                </p>
                <p>{isArabic ? 'المقادير دي متعلّمة في القائمة تحت. ما حطّيناش أرقام بالتخمين.'
                  : 'These quantities are marked below. No estimate has been added.'}</p>
              </aside>
            )}
            <ul className="space-y-2">
              {recipe.ingredients.map((ingredient) => (
                <li key={ingredient.id} className="rounded-lg border border-stone-200 bg-white p-3 dark:border-night-line dark:bg-night-card">
                  <strong className="block text-start">{isArabic ? ingredient.nameAr : ingredient.nameEn} · {formatQuantity(ingredient, language)}</strong>
                  <span lang={isArabic ? 'en' : 'ar'} dir={isArabic ? 'ltr' : 'rtl'} className="block text-start text-sm text-stone-600 dark:text-stone-300">{isArabic ? ingredient.nameEn : ingredient.nameAr} · {formatQuantity(ingredient, isArabic ? 'en' : 'ar')}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="recipe-instructions" className="space-y-3">
            <h2 id="recipe-instructions" className="text-2xl font-bold">{isArabic ? 'خطوات التحضير والطهي' : 'Instructions'}</h2>
            <ol className="space-y-3">
              {instructions.map((step, index) => (
                <li key={`${index}-${step}`} className="rounded-lg border border-stone-200 bg-white p-3 leading-7 dark:border-night-line dark:bg-night-card">
                  <span className="me-2 font-bold text-coral-deep dark:text-coral">{number.format(index + 1)}.</span>{step}
                  <span lang={isArabic ? 'en' : 'ar'} dir={isArabic ? 'ltr' : 'rtl'} className="mt-1 block text-sm text-stone-600 dark:text-stone-300">{alternateInstructions[index]}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {related.length > 0 && <section aria-label={isArabic ? 'وصفات قريبة' : 'Related recipes'} className="space-y-2">
          <h2 className="text-xl font-bold">{isArabic ? 'وصفات قريبة' : 'Related recipes'}</h2>
          <ul className="space-y-2">{related.map((r) => <li key={r.id}><a className="underline" href={`/recipes/${r.id}`}>{isArabic ? r.titleAr : r.titleEn}</a></li>)}</ul>
        </section>}
        <footer className="flex flex-wrap gap-3 border-t border-stone-200 pt-6 dark:border-night-line">
          <a href="/dashboard" className="rounded-lg bg-ink px-4 py-2 text-sm font-bold text-white hover:bg-stone-700">{isArabic ? 'فتح مخطط الوجبات' : 'Open meal planner'}</a>
          <a href="/recipes" className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-bold hover:border-coral-deep">{isArabic ? 'استكشاف وصفات أخرى' : 'Explore more recipes'}</a>
          <a href="/seasons" className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-bold hover:border-coral-deep">{isArabic ? 'ماذا في موسمه الآن' : 'What is in season'}</a>
        </footer>
      </article>
    </main>
  );
};

export const PublicRecipeNotFound: React.FC<{language: 'ar' | 'en'}> = ({language}) => (
  <main className="min-h-screen px-4 py-16 text-center">
    <h1 className="text-3xl font-black">{language === 'ar' ? 'الوصفة غير موجودة' : 'Recipe not found'}</h1>
    <p className="mt-3 text-stone-600">{language === 'ar' ? 'ارجع إلى وجبة لاستكشاف الوصفات.' : 'Return to Wajba to explore the recipe library.'}</p>
    <a href="/" className="mt-6 inline-block rounded-lg bg-ink px-4 py-2 font-bold text-white">{language === 'ar' ? 'العودة إلى وجبة' : 'Back to Wajba'}</a>
  </main>
);
