# Food Log — Product & Technical Spec

## 1. Overview

A web app for logging food and tracking calories and macronutrients (protein, carbs, fat) against daily goals. Single-user for v1 (no accounts/auth) — designed so auth can be added later without a rewrite.

## 2. Goals (v1)

- Log meals/foods eaten throughout the day, each with calories + macros.
- Search a food database to auto-fill nutrition info instead of typing it by hand every time.
- See daily totals (calories and macros consumed) vs. a daily goal.
- Browse past days' logs.

## 3. Non-Goals (v1)

- Multi-user accounts / authentication.
- Barcode scanning.
- Mobile app (web only; responsive layout is fine).
- Social features (sharing, friends, feeds).
- Weekly/monthly trend charts (may come later — see §8).

## 4. Tech Stack

- **Framework:** Next.js (App Router) + TypeScript
- **Database:** SQLite via Prisma ORM — zero-config locally, easy migration path to Postgres later if multi-user/auth is added
- **Styling:** Tailwind CSS
- **Food search:** USDA FoodData Central API (free, no auth-heavy setup, good macro data). Fallback: manual entry if a food isn't found.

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

## 7. API Routes (Next.js route handlers)

- `GET /api/foods/search?q=...` — proxy to USDA API, normalize response shape to `Food`.
- `POST /api/foods` — create a manual `Food`.
- `POST /api/log` — create a `LogEntry`.
- `GET /api/log?date=YYYY-MM-DD` — fetch entries + computed totals for a day.
- `PATCH /api/log/:id` / `DELETE /api/log/:id` — edit/remove an entry.
- `GET /api/goal` / `PUT /api/goal` — read/update the daily goal.

## 8. Future Scope (explicitly out of v1)

- User accounts + auth (multi-user), migrate DB to Postgres.
- Weekly/monthly trend dashboards and charts.
- Barcode scanning for packaged foods.
- Favorite/recent foods for faster re-logging.
- Mobile app / PWA installability.
