import { UNSPECIFIED_UNIT } from './quantity';
import {Recipe} from '../types';

export const DEFAULT_SEO = {
  title: 'خطط لوجبات عائلتك بلمسة تراثية أصيلة | Wajba',
  description: 'خطط لوجبات عائلتك، واكتشف وصفات عربية أصيلة، ونظم قائمة التسوق الأسبوعية بسهولة.',
};

export const DASHBOARD_SEO = {
  title: 'لوحة تخطيط الوجبات العائلية | Wajba',
  description: 'لوحة Wajba الخاصة بتخطيط الوجبات والوصفات وقائمة التسوق العائلية.',
};

export const RECIPE_INDEX_SEO = {
  title: 'دليل وصفات وجبة | Wajba',
  description: 'تصفّح وصفات مصر والشام والخليج والمغرب، بالمكونات والمقادير وخطوات التحضير.',
  path: '/recipes',
};

const DASHBOARD_PAGES: Record<string, string> = {
  recipes: 'الوصفات', planner: 'مخطط الوجبات', grocery: 'قائمة التسوق',
  seasons: 'دليل المواسم', pantry: 'المخزن', leaderboard: 'الأعلى تقييمًا', settings: 'الإعدادات',
};

export function dashboardTitle(pathname: string) {
  const section = pathname.match(/^\/dashboard\/([^/]+)\/?$/)?.[1] ?? '';
  return Object.hasOwn(DASHBOARD_PAGES, section) ? `${DASHBOARD_PAGES[section]} | وجبة` : DASHBOARD_SEO.title;
}

export const SEASONS_SEO = {
  title: 'ماذا في موسمه في مصر؟ خضار وفاكهة كل شهر | Wajba',
  description: 'دليل شهري للخضار والفاكهة المصرية في موسمها، مع علامة عز الموسم وأفكار للطبخ. دليل مواسم وليس قائمة أسعار.',
  path: '/seasons',
};

export interface SeoMetadata {
  title: string;
  description: string;
  path: string;
  type: 'website' | 'article';
  image: string;
  robots: string;
  recipe?: Recipe;
}

function siteBaseUrl(siteUrl?: string): string | undefined {
  if (!siteUrl) return undefined;
  const parsed = new URL(siteUrl);
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('SITE_URL must use http or https.');
  }
  return parsed.toString().replace(/\/$/, '');
}

export function getSeoMetadata(recipe?: Recipe, siteUrl?: string, notFound = false, dashboard = false, seasons = false, options: { language?: 'ar' | 'en'; index?: boolean; pathname?: string } = {}): SeoMetadata {
  siteBaseUrl(siteUrl);
  const path = recipe ? `/recipes/${encodeURIComponent(recipe.id)}` : dashboard ? (options.pathname ?? '/dashboard') : seasons ? SEASONS_SEO.path : options.index ? RECIPE_INDEX_SEO.path : '/';

  return {
    title: recipe ? (options.language === 'en' ? `${recipe.titleEn} | Wajba` : `${recipe.titleAr} | وجبة`) : dashboard ? dashboardTitle(path) : seasons ? SEASONS_SEO.title : options.index ? RECIPE_INDEX_SEO.title : DEFAULT_SEO.title,
    description: (recipe ? (options.language === 'en' ? recipe.descriptionEn : recipe.descriptionAr) : '') || (dashboard ? DASHBOARD_SEO.description : seasons ? SEASONS_SEO.description : options.index ? RECIPE_INDEX_SEO.description : DEFAULT_SEO.description),
    path,
    type: recipe ? 'article' : 'website',
    image: recipe?.image || '/wajba-logo.png',
    robots: notFound || dashboard ? 'noindex,follow' : 'index,follow',
    recipe,
  };
}

export function getPublicRecipeRoute(recipes: Recipe[], pathname = window.location.pathname): {recipe?: Recipe; isRecipePath: boolean} {
  const match = pathname.match(/^\/recipes\/([^/]+)\/?$/);
  if (!match) return {isRecipePath: false};

  let recipeId: string;
  try {
    recipeId = decodeURIComponent(match[1]);
  } catch {
    return {isRecipePath: true};
  }
  return {
    recipe: recipes.find((candidate) => candidate.id === recipeId),
    isRecipePath: true,
  };
}

function upsertMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = content;
}

function upsertCanonical(href: string | null) {
  const existing = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!href) {
    existing?.remove();
    return;
  }

  const link = existing || document.head.appendChild(document.createElement('link'));
  link.rel = 'canonical';
  link.href = href;
}

function recipeJsonLd(recipe: Recipe, url: string, image: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: recipe.titleAr,
    alternateName: recipe.titleEn,
    description: recipe.descriptionAr,
    image: [image],
    url,
    author: { '@type': 'Organization', name: 'Wajba' },
    recipeCuisine: recipe.region,
    prepTime: `PT${recipe.prepTimeMinutes}M`,
    cookTime: `PT${recipe.cookTimeMinutes}M`,
    totalTime: `PT${recipe.prepTimeMinutes + recipe.cookTimeMinutes}M`,
    recipeYield: `${recipe.servings} servings`,
    recipeIngredient: recipe.ingredients.map((ingredient) => ingredient.unitEn === UNSPECIFIED_UNIT ? ingredient.nameAr : `${ingredient.amount} ${ingredient.unitAr} ${ingredient.nameAr}`),
    recipeInstructions: recipe.instructionsAr.map((text) => ({
      '@type': 'HowToStep',
      text,
    })),
  };
}

export function updateSeo(recipe?: Recipe, notFound = false, dashboard = false, seasons = false, options: Parameters<typeof getSeoMetadata>[5] = {}) {
  const metadata = getSeoMetadata(recipe, window.location.origin, notFound, dashboard, seasons, options);
  const canonicalUrl = notFound || dashboard ? null : new URL(metadata.path, window.location.origin).href;
  const socialImageUrl = new URL(metadata.image, window.location.origin).href;
  const recipeImageUrl = recipe ? new URL(recipe.image, window.location.origin).href : socialImageUrl;

  document.title = metadata.title;
  upsertMeta('name', 'description', metadata.description);
  upsertMeta('name', 'robots', metadata.robots);
  upsertMeta('property', 'og:title', metadata.title);
  upsertMeta('property', 'og:description', metadata.description);
  upsertMeta('property', 'og:type', metadata.type);
  upsertMeta('property', 'og:url', canonicalUrl || window.location.href);
  upsertMeta('property', 'og:image', socialImageUrl);
  upsertMeta('property', 'og:image:alt', recipe ? (options.language === 'en' ? recipe.titleEn : recipe.titleAr) : 'شعار وجبة Wajba');
  for (const prop of ['type', 'width', 'height']) {
    document.head.querySelector(`meta[property="og:image:${prop}"]`)?.remove();
  }
  upsertMeta('name', 'twitter:card', recipe ? 'summary_large_image' : 'summary');
  upsertMeta('name', 'twitter:title', metadata.title);
  upsertMeta('name', 'twitter:description', metadata.description);
  upsertMeta('name', 'twitter:image', socialImageUrl);
  upsertCanonical(canonicalUrl);

  document.head.querySelectorAll('script[data-wajba-seo-schema]').forEach((element) => element.remove());
  if (recipe && canonicalUrl) {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.dataset.wajbaSeoSchema = 'true';
    script.textContent = JSON.stringify(recipeJsonLd(recipe, canonicalUrl, recipeImageUrl));
    document.head.appendChild(script);
  }
}

export function getRecipeJsonLd(recipe: Recipe, siteUrl?: string) {
  const baseUrl = siteBaseUrl(siteUrl);
  const url = baseUrl ? `${baseUrl}/recipes/${encodeURIComponent(recipe.id)}` : undefined;
  const image = /^https?:\/\//.test(recipe.image) ? recipe.image : baseUrl ? new URL(recipe.image, baseUrl).href : recipe.image;
  return recipeJsonLd(recipe, url || `/recipes/${encodeURIComponent(recipe.id)}`, image);
}
