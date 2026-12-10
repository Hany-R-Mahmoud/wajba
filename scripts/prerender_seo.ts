import {PublicRecipeIndex} from '../src/components/PublicRecipeIndex';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {INITIAL_RECIPES} from '../src/data/recipes';
import {PublicRecipePage} from '../src/components/PublicRecipePage';
import {PublicSeasonsPage} from '../src/components/PublicSeasonsPage';
import {DASHBOARD_SEO, RECIPE_INDEX_SEO, SEASONS_SEO, dashboardTitle, getRecipeJsonLd} from '../src/utils/seo';

const distDir = path.resolve('dist');
const siteUrl = process.env.SITE_URL || process.env.VITE_SITE_URL;

function html(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function xml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function validSiteUrl(value: string): string {
  const parsed = new URL(value);
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('SITE_URL must use http or https.');
  }
  if (['localhost', '127.0.0.1', '::1'].includes(parsed.hostname) || /example\.(com|org)$/i.test(parsed.hostname)) {
    throw new Error('SITE_URL must be the real production domain, not a placeholder.');
  }
  return parsed.toString().replace(/\/$/, '');
}

/** The homepage JSON-LD that Vite injects into index.html must not leak into other pages. */
const HOME_SCHEMA = /<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g;

function replaceTag(source: string, pattern: RegExp, replacement: string): string {
  return source.replace(pattern, replacement);
}

function routeHtml(template: string, recipe: (typeof INITIAL_RECIPES)[number], baseUrl?: string): string {
  const recipeUrl = `/recipes/${encodeURIComponent(recipe.id)}`;
  const canonical = baseUrl ? `${baseUrl}${recipeUrl}` : undefined;
  const socialImage = baseUrl ? new URL(recipe.image, baseUrl).href : recipe.image;
  const schema = JSON.stringify(getRecipeJsonLd(recipe, baseUrl)).replace(/</g, '\\u003c');
  let result = template
    .replace(/<noscript>[\s\S]*?<\/noscript>\n?/g, '')
    .replace(HOME_SCHEMA, '')
    .replace('<div id="root"></div>', `<div id="root">${renderToStaticMarkup(React.createElement(PublicRecipePage, {recipe, language: 'ar', siteOrigin: baseUrl}))}</div>`);

  result = replaceTag(result, /<title>[\s\S]*?<\/title>/, `<title>${html(`${recipe.titleAr} | وجبة`)}</title>`);
  result = replaceTag(result, /<meta name="description"[^>]*>/, `<meta name="description" content="${html(recipe.descriptionAr)}" />`);
  result = replaceTag(result, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${html(`${recipe.titleAr} | وجبة`)}" />`);
  result = replaceTag(result, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${html(recipe.descriptionAr)}" />`);
  result = replaceTag(result, /<meta property="og:type"[^>]*>/, '<meta property="og:type" content="article" />');
  result = replaceTag(result, /<meta property="og:image"[^>]*>/, `<meta property="og:image" content="${html(socialImage)}" />`);
  result = replaceTag(result, /<meta property="og:image:alt"[^>]*>/, `<meta property="og:image:alt" content="${html(recipe.titleAr)}" />`);
  result = replaceTag(result, /<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${html(`${recipe.titleAr} | وجبة`)}" />`);
  result = replaceTag(result, /<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${html(recipe.descriptionAr)}" />`);
  result = replaceTag(result, /<meta name="twitter:image"[^>]*>/, `<meta name="twitter:image" content="${html(socialImage)}" />`);
  result = replaceTag(result, /<meta name="robots"[^>]*>/, '<meta name="robots" content="index,follow" />');
  result = result.replace(/<meta property="og:image:(?:type|width|height)"[^>]*>\s*/g, '');
  result = result.replace(/<link rel="canonical"[^>]*>\n?/g, '');
  result = result.replace(/<meta property="og:url"[^>]*>\n?/g, '');
  result = result.replace('</head>', `${canonical ? `    <link rel="canonical" href="${html(canonical)}" />\n    <meta property="og:url" content="${html(canonical)}" />\n` : ''}    <script type="application/ld+json" data-wajba-seo-schema="true">${schema}</script>\n  </head>`);
  return result;
}

function seasonsHtml(template: string, baseUrl?: string): string {
  const canonical = baseUrl ? `${baseUrl}${SEASONS_SEO.path}` : undefined;
  const socialImage = baseUrl ? `${baseUrl}/wajba-logo.png` : '/wajba-logo.png';
  let result = template
    .replace(/<noscript>[\s\S]*?<\/noscript>\n?/g, '')
    .replace(HOME_SCHEMA, '')
    .replace('<div id="root"></div>', `<div id="root">${renderToStaticMarkup(React.createElement(PublicSeasonsPage, {language: 'ar'}))}</div>`);
  result = replaceTag(result, /<title>[\s\S]*?<\/title>/, `<title>${html(SEASONS_SEO.title)}</title>`);
  result = replaceTag(result, /<meta name="description"[^>]*>/, `<meta name="description" content="${html(SEASONS_SEO.description)}" />`);
  result = replaceTag(result, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${html(SEASONS_SEO.title)}" />`);
  result = replaceTag(result, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${html(SEASONS_SEO.description)}" />`);
  result = replaceTag(result, /<meta property="og:image"[^>]*>/, `<meta property="og:image" content="${html(socialImage)}" />`);
  result = replaceTag(result, /<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${html(SEASONS_SEO.title)}" />`);
  result = replaceTag(result, /<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${html(SEASONS_SEO.description)}" />`);
  result = replaceTag(result, /<meta name="twitter:image"[^>]*>/, `<meta name="twitter:image" content="${html(socialImage)}" />`);
  result = result.replace(/<link rel="canonical"[^>]*>\n?/g, '').replace(/<meta property="og:url"[^>]*>\n?/g, '');
  if (canonical) {
    result = result.replace('</head>', `    <link rel="canonical" href="${html(canonical)}" />\n    <meta property="og:url" content="${html(canonical)}" />\n  </head>`);
  }
  return result;
}

function generalHtml(template: string, details: { title: string; description: string; content: string; canonical?: string; noindex?: boolean; standalone?: boolean }) {
  const {title, description, content, canonical, noindex, standalone} = details;
  let result = template
    .replace(/<noscript>[\s\S]*?<\/noscript>\s*/g, '')
    .replace(HOME_SCHEMA, '')
    .replace(/<link rel="canonical"[^>]*>\s*/g, '')
    .replace(/<meta property="og:url"[^>]*>\s*/g, '')
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${html(title)}</title>`)
    .replace(/<meta (name|property)="(description|og:title|og:description|twitter:title|twitter:description)"[^>]*>/g,
      (_, attr, name) => `<meta ${attr}="${name}" content="${html(name.endsWith('title') ? title : description)}" />`)
    .replace('<div id="root"></div>', `<div id="root">${content}</div>`);
  if (canonical) result = result.replace('</head>', `<link rel="canonical" href="${html(canonical)}" /><meta property="og:url" content="${html(canonical)}" /></head>`);
  if (noindex) result = result.replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex,follow" />');
  if (standalone) result = result.replace(/<script\b[^>]*type="module"[^>]*><\/script>\s*/g, '').replace(/<link rel="modulepreload"[^>]*>\s*/g, '');
  return result;
}

function startPage(title: string, description: string, links: Array<[string, string]> = []) {
  return `<main class="mx-auto max-w-4xl px-6 py-12"><h1 class="text-3xl font-black">${html(title)}</h1><p class="my-4">${html(description)}</p><nav class="flex flex-wrap gap-4">${links.map(([href, label]) => `<a class="underline" href="${href}">${html(label)}</a>`).join('')}</nav></main>`;
}

async function writeCrawlerFiles(baseUrl: string) {
  const recipeUrls = INITIAL_RECIPES.map((recipe) => `${baseUrl}/recipes/${encodeURIComponent(recipe.id)}`);
  const urls = [`${baseUrl}/`, `${baseUrl}/recipes`, `${baseUrl}${SEASONS_SEO.path}`, `${baseUrl}/privacy.html`, `${baseUrl}/terms`, ...recipeUrls];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((url) => `  <url><loc>${xml(url)}</loc></url>`).join('\n')}\n</urlset>\n`;
  await writeFile(path.join(distDir, 'sitemap.xml'), sitemap, 'utf8');
  await writeFile(path.join(distDir, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`, 'utf8');

  const curatedRecipes = INITIAL_RECIPES.slice(0, 10);
  const llms = [
    '# Wajba',
    '',
    'Wajba is a bilingual Arabic and English MENA recipe library and meal planner with weekly planning, Ramadan mode, and grocery organization.',
    '',
    '## Important pages',
    `- Home: ${baseUrl}/`,
    `- Recipe library: ${baseUrl}/recipes`,
    `- Seasonal produce guide (Egypt, by month): ${baseUrl}${SEASONS_SEO.path}`,
    '',
    '## Selected recipe pages',
    ...curatedRecipes.map((recipe) => `- ${recipe.titleEn}: ${baseUrl}/recipes/${encodeURIComponent(recipe.id)}`),
    '',
    'The complete public recipe URL inventory is available in sitemap.xml.',
    '',
  ].join('\n');
  await writeFile(path.join(distDir, 'llms.txt'), llms, 'utf8');
}

async function main() {
  const template = await readFile(path.join(distDir, 'index.html'), 'utf8');
  const baseUrl = siteUrl ? validSiteUrl(siteUrl) : undefined;
  const links: Array<[string, string]> = [['/', 'الرئيسية'], ['/recipes', 'الوصفات'], ['/seasons', 'دليل المواسم']];
  const missing = 'الصفحة مش موجودة';
  await writeFile(path.join(distDir, '404.html'), generalHtml(template, {
    title: `${missing} | وجبة`, description: 'الصفحة المطلوبة مش موجودة. ارجع للرئيسية أو استكشف الوصفات.',
    content: startPage(missing, 'ارجع للرئيسية أو اختار وصفة من الدليل.', links), noindex: true, standalone: true,
  }), 'utf8');

  await mkdir(path.join(distDir, 'recipes'), {recursive: true});
  await writeFile(path.join(distDir, 'recipes', 'index.html'), generalHtml(template, {
    ...RECIPE_INDEX_SEO, canonical: baseUrl ? `${baseUrl}/recipes` : undefined,
    content: renderToStaticMarkup(React.createElement(PublicRecipeIndex, {language: 'ar'})),
  }), 'utf8');

  await mkdir(path.join(distDir, 'dashboard-pages'), {recursive: true});
  for (const section of ['', 'recipes', 'planner', 'grocery', 'seasons', 'pantry', 'leaderboard', 'settings']) {
    const title = dashboardTitle(`/dashboard/${section}`);
    await writeFile(path.join(distDir, section ? `dashboard-pages/${section}.html` : 'dashboard-shell.html'), generalHtml(template, {
      title, description: DASHBOARD_SEO.description, noindex: true, content: startPage(title, 'جارٍ فتح وجبة على جهازك…', links),
    }), 'utf8');
  }

  await writeFile(path.join(distDir, 'index.html'), template
    .replace(/<noscript>[\s\S]*?<\/noscript>\s*/g, '')
    .replace('<div id="root"></div>', `<div id="root">${startPage(
      'كل يوم أكلة من بيتنا. وأسبوعك على ذوقك.',
      'خطط وجبات عيلتك، اكتشف وصفات من مصر والشام والخليج والمغرب، وجهّز قائمة التسوق.',
      [['/dashboard', 'افتح المخطط'], ['/recipes', 'دليل الوصفات'], ['/seasons', 'دليل المواسم'], ['/privacy.html', 'الخصوصية'], ['/terms', 'شروط الاستخدام']],
    )}</div>`), 'utf8');

  const seasonsDir = path.join(distDir, 'seasons');
  await mkdir(seasonsDir, {recursive: true});
  await writeFile(path.join(seasonsDir, 'index.html'), seasonsHtml(template, baseUrl), 'utf8');

  for (const recipe of INITIAL_RECIPES) {
    const routeDir = path.join(distDir, 'recipes', recipe.id);
    await mkdir(routeDir, {recursive: true});
    await writeFile(path.join(routeDir, 'index.html'), routeHtml(template, recipe, baseUrl), 'utf8');
  }

  if (baseUrl) {
    await writeCrawlerFiles(baseUrl);
    console.log(`SEO pages, sitemap, robots.txt, and llms.txt generated for ${baseUrl}`);
  } else {
    console.warn('SITE_URL/VITE_SITE_URL is unset; generated recipe pages without production canonicals or crawler files.');
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
