import type {
  AddEntryPayload,
  DailyTotals,
  FoodRecord,
  FoodResult,
  Goal,
  LogEntryWithFood,
} from "@/lib/types";

const FOODS_KEY = "foodlog:foods";
const ENTRIES_KEY = "foodlog:entries";
const GOAL_KEY = "foodlog:goal";

type StoredEntry = {
  id: string;
  foodId: string;
  loggedAt: string;
  servings: number;
};

const DEFAULT_GOAL: Goal = {
  id: "goal",
  calories: 2000,
  proteinGrams: 150,
  carbsGrams: 200,
  fatGrams: 65,
};

function read<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

function newId(): string {
  return crypto.randomUUID();
}

function getFoods(): FoodRecord[] {
  return read<FoodRecord[]>(FOODS_KEY, []);
}

function getStoredEntries(): StoredEntry[] {
  return read<StoredEntry[]>(ENTRIES_KEY, []);
}

function findOrCreateFood(result: FoodResult): FoodRecord {
  const foods = getFoods();
  if (result.source === "usda" && result.externalId) {
    const existing = foods.find(
      (f) => f.source === "usda" && f.externalId === result.externalId
    );
    if (existing) return existing;
  }
  const food: FoodRecord = { ...result, id: newId() };
  foods.push(food);
  write(FOODS_KEY, foods);
  return food;
}

function dayRange(dateStr: string) {
  const start = new Date(`${dateStr}T00:00:00`).getTime();
  const end = start + 24 * 60 * 60 * 1000;
  return { start, end };
}

function toZeroTotals(): DailyTotals {
  return { calories: 0, proteinGrams: 0, carbsGrams: 0, fatGrams: 0 };
}

export function getGoal(): Goal {
  return read<Goal>(GOAL_KEY, DEFAULT_GOAL);
}

export function saveGoal(goal: Omit<Goal, "id">): Goal {
  const next: Goal = { id: "goal", ...goal };
  write(GOAL_KEY, next);
  return next;
}

export function getEntriesForDate(dateStr: string): {
  entries: LogEntryWithFood[];
  totals: DailyTotals;
} {
  const { start, end } = dayRange(dateStr);
  const foods = getFoods();
  const foodById = new Map(foods.map((f) => [f.id, f]));

  const entries = getStoredEntries()
    .filter((e) => {
      const t = new Date(e.loggedAt).getTime();
      return t >= start && t < end;
    })
    .map((e) => {
      const food = foodById.get(e.foodId);
      if (!food) return null;
      return { id: e.id, foodId: e.foodId, food, loggedAt: e.loggedAt, servings: e.servings };
    })
    .filter((e): e is LogEntryWithFood => e !== null)
    .sort((a, b) => a.loggedAt.localeCompare(b.loggedAt));

  const totals = entries.reduce((acc, entry) => {
    acc.calories += entry.food.caloriesPerServing * entry.servings;
    acc.proteinGrams += entry.food.proteinGrams * entry.servings;
    acc.carbsGrams += entry.food.carbsGrams * entry.servings;
    acc.fatGrams += entry.food.fatGrams * entry.servings;
    return acc;
  }, toZeroTotals());

  return { entries, totals };
}

export function addEntry(payload: AddEntryPayload & { loggedAt?: string }): LogEntryWithFood {
  const food = findOrCreateFood(payload.food.new);
  const entries = getStoredEntries();
  const entry: StoredEntry = {
    id: newId(),
    foodId: food.id,
    servings: payload.servings,
    loggedAt: payload.loggedAt ?? new Date().toISOString(),
  };
  entries.push(entry);
  write(ENTRIES_KEY, entries);
  return { id: entry.id, foodId: food.id, food, loggedAt: entry.loggedAt, servings: entry.servings };
}

export function updateEntryServings(id: string, servings: number): void {
  const entries = getStoredEntries();
  const entry = entries.find((e) => e.id === id);
  if (!entry) return;
  entry.servings = servings;
  write(ENTRIES_KEY, entries);
}

export function deleteEntry(id: string): void {
  const entries = getStoredEntries().filter((e) => e.id !== id);
  write(ENTRIES_KEY, entries);
}
