# Food Log — Product & Technical Spec

## 1. Overview

A fully local, installable web app (PWA) for logging food and tracking calories and macronutrients (protein, carbs, fat) against daily goals. Single-user, single-device — all data lives only in that device's browser storage; nothing is sent to or stored on any server.

## 2. Goals (v1)

- Log meals/foods eaten throughout the day, each with calories + macros.
- Search a food database to auto-fill nutrition info instead of typing it by hand every time.
- See daily totals (calories and macros consumed) vs. a daily goal.
- Browse past days' logs.

## 3. Non-Goals (v1)

- Multi-user accounts / authentication.
- Barcode scanning.
- Social features (sharing, friends, feeds).
- Syncing data across devices (data is intentionally local to one device/browser).
- Weekly/monthly trend charts (may come later — see §8).

## 4. Tech Stack

- **Framework:** Next.js (App Router, static export) + TypeScript — no server/backend at runtime
- **Storage:** Browser `localStorage` on the device — no database, no network round-trip for data
- **Installability:** PWA (manifest + service worker) — installable to a phone home screen, works fully offline after first load
- **Styling:** Tailwind CSS
- **Food search:** USDA FoodData Central API, called directly from the browser (free, no auth-heavy setup, good macro data). Fallback: manual entry if a food isn't found.
- **Photo macro estimation:** Claude (Anthropic API), called directly from the browser using a key the user enters and stores in their own browser's `localStorage` (Settings page) — never sent through any server of ours.

## 5. Data Model

### Food
Represents a reusable food item (from search or manually created), with nutrition facts normalized per 100g or per serving.

- `id`
- `name`
- `source` (`"usda"` | `"manual"`)
- `externalId` (USDA fdcId, nullable for manual entries)
- `servingSizeGrams` (nullable — some foods are per-serving only)
- `caloriesPerServing`
- `proteinGrams`
- `carbsGrams`
- `fatGrams`

### LogEntry
Represents one logged instance of eating a food.

- `id`
- `foodId` (FK → Food)
- `loggedAt` (timestamp)
- `servings` (float, e.g. 1.5)

Computed per entry: `calories = food.caloriesPerServing * servings` (same pattern for macros).

### DailyGoal
- `id`
- `calories`
- `proteinGrams`
- `carbsGrams`
- `fatGrams`

(Single row for v1 since there's one user; becomes per-user later.)

## 6. Core Features

### 6.1 Log a food
- Search box hits USDA FoodData Central; results show name + calories/macros per serving.
- Selecting a result opens an "add to log" form: servings, date/time (defaults to now).
- Manual entry fallback: user types name + calories/macros/serving directly if search has no match.

### 6.2 Daily view
- Default view is "today," with a date picker/prev-next to browse other days.
- Single combined list for the day, ordered by time logged (no meal-type grouping).
- Each entry shows food name, servings, calories, macros; editable/deletable.
- Running totals for the day (calories + each macro) shown against the daily goal, with remaining amount.

### 6.3 Goal setting
- Simple settings page to set/update the daily calorie and macro goals.

## 7. Client-side modules (no server, no API routes)

- `src/lib/storage.ts` — all reads/writes to `localStorage` for `Food`, `LogEntry`, `DailyGoal`.
- `src/lib/usda.ts` — `searchUsdaFoods(query)`, calls the USDA API directly from the browser.
- `src/lib/claude.ts` — `analyzeFoodPhoto(file)`, calls the Anthropic API directly from the browser using the user's own key.
- `src/lib/settings.ts` — get/set the user's Anthropic API key in `localStorage`.

## 8. Future Scope (explicitly out of v1)

- User accounts + auth (multi-user), and/or a real backend if cross-device sync is ever wanted.
- Weekly/monthly trend dashboards and charts.
- Barcode scanning for packaged foods.
- Favorite/recent foods for faster re-logging.
- Export/import of local data (e.g. for backup or moving to a new phone).
