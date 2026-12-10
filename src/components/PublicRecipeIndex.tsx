import { useState } from 'react';
import { INITIAL_RECIPES } from '../data/recipes';
import type { Language } from '../types';
import { normalizeArabic } from '../utils/season';

export function PublicRecipeIndex({ language }: { language: Language }) {
  const ar = language === 'ar';
  const [query, setQuery] = useState('');
  const normalized = normalizeArabic(query);
  const visible = INITIAL_RECIPES.filter((recipe) =>
    !normalized || normalizeArabic(`${recipe.titleAr} ${recipe.titleEn} ${recipe.ingredients.map((i) => `${i.nameAr} ${i.nameEn}`).join(' ')}`).includes(normalized),
  );
  return <main className="min-h-screen bg-paper px-4 py-10 text-stone-900 dark:bg-night dark:text-slate-100">
    <div className="mx-auto max-w-4xl space-y-6">
      <nav className="flex flex-wrap gap-4"><a href="/">{ar ? 'وجبة' : 'Wajba'}</a><a href="/seasons">{ar ? 'دليل المواسم' : 'Seasonal guide'}</a></nav>
      <h1 className="text-3xl font-black">{ar ? 'دليل وصفات وجبة' : 'Wajba recipe library'}</h1>
      <label className="block max-w-lg font-bold">{ar ? 'ابحث باسم الطبق أو المكوّن' : 'Search by dish or ingredient'}
        <input type="search" className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 dark:bg-night-card" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <p role="status">{visible.length === 0 ? (ar ? 'مفيش وصفات مطابقة.' : 'No matching recipes.') : new Intl.NumberFormat(ar ? 'ar-EG' : 'en').format(visible.length)}</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {visible.map((recipe) => <li key={recipe.id}><a className="block rounded-xl border border-stone-300 p-3 font-bold hover:underline dark:border-night-line" href={`/recipes/${recipe.id}`}>{ar ? recipe.titleAr : recipe.titleEn}</a></li>)}
      </ul>
    </div>
  </main>;
}
