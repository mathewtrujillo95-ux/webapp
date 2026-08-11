import { NextRequest, NextResponse } from "next/server";
import { anthropic } from "@/lib/anthropic";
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

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get("image");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "image file is required" }, { status: 400 });
  }
  if (!SUPPORTED_MEDIA_TYPES.includes(file.type as SupportedMediaType)) {
    return NextResponse.json({ error: "unsupported image type" }, { status: 400 });
  }
  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: "image too large (max 10MB)" }, { status: 400 });
  }

  const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");

  try {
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

    const result: FoodResult = {
      source: "claude",
      externalId: null,
      name: analyzed.name,
      servingSizeGrams: analyzed.servingSizeGrams,
      caloriesPerServing: analyzed.caloriesPerServing,
      proteinGrams: analyzed.proteinGrams,
      carbsGrams: analyzed.carbsGrams,
      fatGrams: analyzed.fatGrams,
    };

    return NextResponse.json({ result });
  } catch {
    return NextResponse.json(
      { error: "Couldn't analyze that photo. Try again or enter it manually." },
      { status: 502 }
    );
  }
}
