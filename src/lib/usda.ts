import type { FoodResult } from "@/lib/types";

const NUTRIENT_IDS = {
  calories: 1008,
  protein: 1003,
  fat: 1004,
  carbs: 1005,
};

type UsdaFoodNutrient = {
  nutrientId: number;
  value: number;
};

type UsdaLabelNutrients = {
  calories?: { value: number };
  protein?: { value: number };
  fat?: { value: number };
  carbohydrates?: { value: number };
};

type UsdaSearchItem = {
  fdcId: number;
  description: string;
  servingSize?: number;
  servingSizeUnit?: string;
  foodNutrients?: UsdaFoodNutrient[];
  labelNutrients?: UsdaLabelNutrients;
};

function nutrientValue(nutrients: UsdaFoodNutrient[], nutrientId: number) {
  return nutrients.find((n) => n.nutrientId === nutrientId)?.value ?? 0;
}

function normalizeUsdaItem(item: UsdaSearchItem): FoodResult | null {
  if (item.labelNutrients) {
    const { calories, protein, fat, carbohydrates } = item.labelNutrients;
    if (calories === undefined) return null;
    const servingSizeGrams =
      item.servingSizeUnit?.toLowerCase() === "g" ? item.servingSize ?? null : null;
    return {
      source: "usda",
      externalId: String(item.fdcId),
      name: item.description,
      servingSizeGrams,
      caloriesPerServing: calories.value,
      proteinGrams: protein?.value ?? 0,
      carbsGrams: carbohydrates?.value ?? 0,
      fatGrams: fat?.value ?? 0,
    };
  }

  if (!item.foodNutrients?.length) return null;

  return {
    source: "usda",
    externalId: String(item.fdcId),
    name: item.description,
    servingSizeGrams: 100,
    caloriesPerServing: nutrientValue(item.foodNutrients, NUTRIENT_IDS.calories),
    proteinGrams: nutrientValue(item.foodNutrients, NUTRIENT_IDS.protein),
    carbsGrams: nutrientValue(item.foodNutrients, NUTRIENT_IDS.carbs),
    fatGrams: nutrientValue(item.foodNutrients, NUTRIENT_IDS.fat),
  };
}

// Called directly from the browser — this is a static, server-less app now,
// so there's no backend to proxy through. The FDC API is a public, free,
// rate-limited-by-key endpoint (not a secret), so shipping the key in the
// client bundle is the accepted tradeoff for a fully local app.
export async function searchUsdaFoods(query: string): Promise<FoodResult[]> {
  const apiKey = process.env.NEXT_PUBLIC_USDA_API_KEY || "DEMO_KEY";
  const url = new URL("https://api.nal.usda.gov/fdc/v1/foods/search");
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("query", query);
  url.searchParams.set("pageSize", "15");

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`USDA search failed with status ${res.status}`);
  }

  const data: { foods?: UsdaSearchItem[] } = await res.json();
  return (data.foods ?? [])
    .map(normalizeUsdaItem)
    .filter((f): f is FoodResult => f !== null);
}
