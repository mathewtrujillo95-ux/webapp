import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body: { servings?: number; loggedAt?: string } = await req.json();

  if (body.servings !== undefined && body.servings <= 0) {
    return NextResponse.json({ error: "servings must be positive" }, { status: 400 });
  }

  const entry = await prisma.logEntry.update({
    where: { id },
    data: {
      servings: body.servings,
      loggedAt: body.loggedAt ? new Date(body.loggedAt) : undefined,
    },
    include: { food: true },
  });

  return NextResponse.json({ entry });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.logEntry.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
