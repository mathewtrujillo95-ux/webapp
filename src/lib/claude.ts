import Anthropic from "@anthropic-ai/sdk";
import { getAnthropicApiKey } from "@/lib/settings";
import type { FoodResult } from "@/lib/types";

const SUPPORTED_MEDIA_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"] as const;
type SupportedMediaType = (typeof SUPPORTED_MEDIA_TYPES)[number];

const MAX_FILE_BYTES = 10 * 1024 * 1024;

const FOOD_SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string", description: "Short, specific name of the food or dish shown" },
    servingSizeGrams: {
      anyOf: [{ type: "number" }, { type: "null" }],
      description: "Estimated serving size in grams for what's shown, or null if not estimable",
    },
    caloriesPerServing: { type: "number", description: "Estimated calories for that serving" },
    proteinGrams: { type: "number", description: "Estimated protein in grams for that serving" },
    carbsGrams: { type: "number", description: "Estimated carbohydrates in grams for that serving" },
    fatGrams: { type: "number", description: "Estimated fat in grams for that serving" },
  },
  required: [
    "name",
    "servingSizeGrams",
    "caloriesPerServing",
    "proteinGrams",
    "carbsGrams",
    "fatGrams",
  ],
  additionalProperties: false,
};

type AnalyzedFood = {
  name: string;
  servingSizeGrams: number | null;
  caloriesPerServing: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
};

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export class MissingApiKeyError extends Error {}

// Runs entirely in the browser: the API key comes from the user's own
// localStorage (entered on the Settings page) and the request goes straight
// from their device to Anthropic. Nothing passes through any server of ours.
export async function analyzeFoodPhoto(file: File): Promise<FoodResult> {
  if (!SUPPORTED_MEDIA_TYPES.includes(file.type as SupportedMediaType)) {
    throw new Error("unsupported image type");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("image too large (max 10MB)");
  }

  const apiKey = getAnthropicApiKey();
  if (!apiKey) {
    throw new MissingApiKeyError("Add your Anthropic API key in Settings first.");
  }

  const anthropic = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const base64 = await fileToBase64(file);

  const response = await anthropic.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 1024,
    output_config: {
      format: { type: "json_schema", schema: FOOD_SCHEMA },
    },
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: file.type as SupportedMediaType,
              data: base64,
            },
          },
          {
            type: "text",
            text: "Identify the food in this photo and estimate its nutrition for the visible serving: calories, protein, carbs, and fat in grams, and the serving size in grams if you can estimate it. Give your best estimate even if uncertain.",
          },
        ],
      },
    ],
  });

  const textBlock = response.content.find((block) => block.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("model did not return a text block");
  }

  const analyzed: AnalyzedFood = JSON.parse(textBlock.text);

  return {
    source: "claude",
    externalId: null,
    name: analyzed.name,
    servingSizeGrams: analyzed.servingSizeGrams,
    caloriesPerServing: analyzed.caloriesPerServing,
    proteinGrams: analyzed.proteinGrams,
    carbsGrams: analyzed.carbsGrams,
    fatGrams: analyzed.fatGrams,
  };
}
