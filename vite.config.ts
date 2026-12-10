import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import path from 'path';
import {defineConfig} from 'vite';

function pwaServiceWorkerPlugin() {
  return {
    name: 'wajba-pwa-service-worker',
    generateBundle(_options: unknown, bundle: Record<string, {type: string; isEntry?: boolean; imports?: string[]}>) {
      const precacheEntries = new Set(['/dashboard-shell.html', '/offline.html']);
      const visit = (fileName: string) => {
        if (precacheEntries.has(`/${fileName}`)) return;
        precacheEntries.add(`/${fileName}`);
        for (const child of bundle[fileName]?.imports ?? []) if (bundle[child]) visit(child);
      };
      for (const [fileName, entry] of Object.entries(bundle)) {
        if (entry.isEntry || /^assets\/[^/]+\.css$/.test(fileName)) visit(fileName);
      }
      for (const publicFile of ['manifest.webmanifest', 'favicon.svg', 'wajba-icon-192.png', 'wajba-icon-512.png', 'wajba-icon-maskable-512.png', 'apple-touch-icon.png']) {
        if (existsSync(path.resolve(__dirname, 'public', publicFile))) precacheEntries.add(`/${publicFile}`);
      }
      const source = readFileSync(path.resolve(__dirname, 'src/pwa/service-worker.js'), 'utf8')
        .replace('__PRECACHE_ENTRIES__', JSON.stringify([...precacheEntries]))
        // Hashed chunk names change every build, so the cache name changes too and activate drops old caches.
        .replace('__CACHE_VERSION__', createHash('sha256').update([...precacheEntries].sort().join('\n')).digest('hex').slice(0, 10));
      this.emitFile({type: 'asset', fileName: 'sw.js', source});
    },
  };
}

function seoIndexTags() {
  const configuredSiteUrl = process.env.SITE_URL || process.env.VITE_SITE_URL;
  if (!configuredSiteUrl) {
    return {name: 'wajba-seo-index-tags'};
  }

  const parsedSiteUrl = new URL(configuredSiteUrl);
  if (!['http:', 'https:'].includes(parsedSiteUrl.protocol)) {
    throw new Error('VITE_SITE_URL must use http or https.');
  }

  const siteUrl = parsedSiteUrl.toString().replace(/\/$/, '');
  const htmlSiteUrl = siteUrl.replaceAll('&', '&amp;');
  const homepageSchema = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        name: 'Wajba',
        url: `${siteUrl}/`,
        description: 'خطط لوجبات عائلتك، واكتشف وصفات عربية أصيلة، ونظم قائمة التسوق الأسبوعية بسهولة.',
        inLanguage: ['ar', 'en'],
      },
      {
        '@type': 'WebApplication',
        '@id': `${siteUrl}/#application`,
        name: 'Wajba',
        url: `${siteUrl}/`,
        description: 'خطط لوجبات عائلتك، واكتشف وصفات عربية أصيلة، ونظم قائمة التسوق الأسبوعية بسهولة.',
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'Web',
        inLanguage: ['ar', 'en'],
      },
    ],
  }).replace(/</g, '\\u003c');

  return {
    name: 'wajba-seo-index-tags',
    transformIndexHtml(html: string) {
      const withAbsoluteImage = html.replaceAll('content="/wajba-logo.png"', `content="${htmlSiteUrl}/wajba-logo.png"`);
      return withAbsoluteImage.replace(
        '</head>',
        `    <link rel="canonical" href="${htmlSiteUrl}/" />\n    <meta property="og:url" content="${htmlSiteUrl}/" />\n    <script type="application/ld+json">${homepageSchema}</script>\n</head>`,
      );
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [pwaServiceWorkerPlugin(), react(), tailwindcss(), seoIndexTags()],
    build: {
      rollupOptions: {
        output: {
          // The recipe catalog changes rarely, so it gets its own long-lived cache entry.
          manualChunks(id: string) {
            if (id.includes('/src/data/recipes.ts')) return 'catalog';
            if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
