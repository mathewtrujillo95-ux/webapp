export type FoodResult = {
  source: "usda" | "manual" | "claude";
  externalId: string | null;
  name: string;
  servingSizeGrams: number | null;
  caloriesPerServing: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
};

export type FoodRecord = FoodResult & { id: string };

export type LogEntryWithFood = {
  id: string;
  foodId: string;
  food: FoodRecord;
  loggedAt: string;
  servings: number;
};

export type DailyTotals = {
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
};

export type Goal = DailyTotals & { id: string };

export type AddEntryPayload = {
  food: { new: FoodResult };
  servings: number;
};
