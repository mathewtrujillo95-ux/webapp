import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const DEFAULT_GOAL = {
  calories: 2000,
  proteinGrams: 150,
  carbsGrams: 200,
  fatGrams: 65,
};

async function getOrCreateGoal() {
  const existing = await prisma.dailyGoal.findFirst();
  if (existing) return existing;
  return prisma.dailyGoal.create({ data: DEFAULT_GOAL });
}

export async function GET() {
  const goal = await getOrCreateGoal();
  return NextResponse.json({ goal });
}

export async function PUT(req: NextRequest) {
  const body: {
    calories: number;
    proteinGrams: number;
    carbsGrams: number;
    fatGrams: number;
  } = await req.json();

  for (const key of ["calories", "proteinGrams", "carbsGrams", "fatGrams"] as const) {
    if (typeof body[key] !== "number" || body[key] < 0) {
      return NextResponse.json({ error: `${key} must be a non-negative number` }, { status: 400 });
    }
  }

  const current = await getOrCreateGoal();
  const goal = await prisma.dailyGoal.update({
    where: { id: current.id },
    data: body,
  });

  return NextResponse.json({ goal });
}
