import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { FoodResult } from "@/lib/types";

function dayRange(dateStr: string) {
  const start = new Date(`${dateStr}T00:00:00`);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

export async function GET(req: NextRequest) {
  const dateStr = req.nextUrl.searchParams.get("date");
  if (!dateStr) {
    return NextResponse.json({ error: "date is required" }, { status: 400 });
  }

  const { start, end } = dayRange(dateStr);
  const entries = await prisma.logEntry.findMany({
    where: { loggedAt: { gte: start, lt: end } },
    include: { food: true },
    orderBy: { loggedAt: "asc" },
  });

  const totals = entries.reduce(
    (acc, entry) => {
      acc.calories += entry.food.caloriesPerServing * entry.servings;
      acc.proteinGrams += entry.food.proteinGrams * entry.servings;
      acc.carbsGrams += entry.food.carbsGrams * entry.servings;
      acc.fatGrams += entry.food.fatGrams * entry.servings;
      return acc;
    },
    { calories: 0, proteinGrams: 0, carbsGrams: 0, fatGrams: 0 }
  );

  return NextResponse.json({ entries, totals });
}

type CreateLogBody = {
  food: { foodId: string } | { new: FoodResult };
  servings: number;
  loggedAt?: string;
};

export async function POST(req: NextRequest) {
  const body: CreateLogBody = await req.json();

  if (!body.servings || body.servings <= 0) {
    return NextResponse.json({ error: "servings must be positive" }, { status: 400 });
  }

  let foodId: string;
  if ("foodId" in body.food) {
    foodId = body.food.foodId;
  } else {
    const f = body.food.new;
    if (f.source === "usda" && f.externalId) {
      const existing = await prisma.food.findFirst({
        where: { source: "usda", externalId: f.externalId },
      });
      if (existing) {
        foodId = existing.id;
      } else {
        const created = await prisma.food.create({
          data: {
            name: f.name,
            source: f.source,
            externalId: f.externalId,
            servingSizeGrams: f.servingSizeGrams,
            caloriesPerServing: f.caloriesPerServing,
            proteinGrams: f.proteinGrams,
            carbsGrams: f.carbsGrams,
            fatGrams: f.fatGrams,
          },
        });
        foodId = created.id;
      }
    } else {
      const created = await prisma.food.create({
        data: {
          name: f.name,
          source: f.source,
          externalId: null,
          servingSizeGrams: f.servingSizeGrams,
          caloriesPerServing: f.caloriesPerServing,
          proteinGrams: f.proteinGrams,
          carbsGrams: f.carbsGrams,
          fatGrams: f.fatGrams,
        },
      });
      foodId = created.id;
    }
  }

  const entry = await prisma.logEntry.create({
    data: {
      foodId,
      servings: body.servings,
      loggedAt: body.loggedAt ? new Date(body.loggedAt) : new Date(),
    },
    include: { food: true },
  });

  return NextResponse.json({ entry }, { status: 201 });
}
