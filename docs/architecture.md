# Architecture

## Summary

Wajba is a client-rendered React application built and served by Vite. `App.tsx` composes the feature views, keeps shared state, and delegates persistence and derived grocery calculations to utility modules.

## Main Modules

| Module | Responsibility |
|---|---|
| `src/main.tsx` | Mount React under `#root` |
| `src/App.tsx` | URL-based landing/dashboard routing, shared state, navigation, and handlers |
| `src/components/` | User-facing views and modals |
| `src/pwa/` | Platform detection, install state, help/fallback flows, and service-worker source |
| `src/components/Pwa*.tsx` | In-flow install promotion, persistent recovery action, and installation help dialog |
| `src/data/recipes.ts` | Bundled runtime recipe catalog |
| `src/data/seasons.ts` | Seasonal produce dataset ported from Mawsimha (read-only data, no network) |
| `src/utils/season.ts` | Cairo month, Arabic ingredient alias matcher, recipe seasonal score |
| `src/components/SeasonalView.tsx` | In Season view; adds produce to grocery through the custom-extra handler |
| `src/utils/storage.ts` | `localStorage`, seed data, shared-plan URL decoding/encoding, pantry and backup state |
| `src/utils/aggregator.ts` | Convert planned recipes into normalized grocery items and subtract compatible pantry quantities |
| `src/utils/sheets.ts` | CSV generation/download and optional remote POST |

## Data / Control Flow

1. `src/main.tsx` mounts `App`.
2. `/` renders the public landing page; `/dashboard` opens the schedule as the dashboard home, while `/dashboard/recipes` and the other tab routes render the remaining dashboard views.
3. Dashboard navigation stays in the header on larger screens and uses a fixed mobile bottom bar with a secondary-destination menu on smaller screens.
4. `App` loads language, theme, plans, favorites, votes, custom recipes, grocery state, and timers from browser storage.
5. `App` combines custom recipes with `INITIAL_RECIPES` from `src/data/recipes.ts`.
6. Planner views update weekly/monthly plans; the aggregator derives grocery items from assigned recipe IDs and servings.
7. UI actions save updated state back to `localStorage`; the planner starts empty, and its clear actions target the current local week or displayed month without deleting unrelated schedule periods.
8. `/dashboard/seasons` renders `SeasonalView` from the static `PRODUCE` dataset. It stores nothing new: "add to grocery" calls the existing custom-extra handler (id `season_<produceId>`), and the in-season grocery hint and the recipe "Seasonal this month" filter are computed at render time from `src/utils/season.ts` using the Cairo month.
9. Family sync actions encode a weekly plan into a URL, download files, or send a JSON payload to a user-provided Apps Script URL.

## PWA Installation

`PwaProvider` registers the production service worker, captures Chromium's install prompt when available, detects standalone launches, and persists dismissal/recovery state. The UI keeps a transient in-flow promotion separate from a persistent install/recovery action in the landing header and dashboard navigation. Android WebViews receive an external-browser intent plus a copyable URL fallback; iOS WebViews receive Safari/Add to Home Screen guidance because the host controls whether an external browser can be opened.

The worker precaches the dashboard shell, static PWA assets and the entry bundle graph (including its bundled recipe catalog), not every dashboard screen. Previously loaded same-origin asset bundles can be reused. It serves a dedicated offline page for public navigation failures and never caches API/auth responses, downloads, or user data.

## Diagram

```mermaid
flowchart TD
  Entry["src/main.tsx"] --> App["src/App.tsx"]
  Catalog["src/data/recipes.ts"] --> App
  App --> Views["components: recipes, planner, grocery, timer"]
  App --> Storage["utils/storage.ts"]
  App --> Grocery["utils/aggregator.ts"]
  Views --> Sheets["utils/sheets.ts"]
  Storage --> Browser["Browser localStorage / URL"]
  Sheets --> AppsScript["Optional user Apps Script URL"]
```

## External Services

- Optional app-hosted Better Auth Google sign-in at `/api/auth`, using the existing Neon `neon_auth` schema: `src/auth/client.ts` and `src/components/AccountPanel.tsx`. Login does not upload device data automatically.
- Explicit account cloud backup/restore: `api/backup.ts` uses `server/auth.ts` to verify active, unbanned database sessions and scopes queries to the account ID. Previously issued Neon JWTs remain accepted during their lifetime. `public.wajba_backups` stores one JSON backup per account. Restore validates data and asks before replacing local state.
- Persistent family groups: `api/groups.ts` checks Google/Neon sessions and active membership for shared plans. `neon/001_family_groups.sql` defines groups, members, and invitation attempt limits. Invitations use random 10-character codes, expire after 30 days, and can be rotated or revoked without ending existing memberships. Owners can remove members; removed members cannot rejoin that group. Other members can leave.
- `FamilyGroups.tsx` lists groups and refreshes shared data each minute while visible. Publishing explicitly sends the weekly plan and only referenced custom recipes; applying validates and confirms replacement of the local week. Imported custom recipes receive fresh IDs to preserve existing recipes. Revision checks reject conflicting publishes. Invitation URLs use a fragment, retained in session storage through Google login. Snapshot links remain separate, require confirmation, and do not create memberships.
- `DATABASE_URL`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET` are server configuration. `NEON_AUTH_BASE_URL` is no longer used: all API routes, family groups included, accept only Better Auth sessions from same-origin `/api/auth`. Vite alone does not serve the Vercel API.
- Neon project: `winter-rice-52882717`, main branch `br-polished-mountain-b9wf1678`, AWS Frankfurt. Own Google OAuth client is connected and published for all Google users. Production runs on Vercel at https://wajjba.vercel.app.

- Google Apps Script Web App URL, optional and user-supplied.
- Unsplash/image URLs referenced by recipe data.
- Google Fonts loaded by `index.html`.
- `Unknown / verify`: whether Gemini is used in a separate runtime.

## Risks / Coupling

- Plans store recipe IDs; changing IDs can orphan saved plans.
- Browser storage is origin-scoped and has no server backup unless the user exports/syncs data.
- Pantry stock is explicitly maintained by the user; checking a grocery item never consumes pantry stock.
- Backup restore validates before replacement and excludes transient active timers.
- Google Sheets sync uses `fetch` with `no-cors`, so the client cannot inspect the remote response.
- `recipes_data.json`, `public/recipes_data.json`, generated JSON, and `src/data/recipes.ts` can drift; the runtime currently reads only the TypeScript catalog.
