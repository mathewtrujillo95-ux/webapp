import { NextRequest, NextResponse } from "next/server";
import { searchUsdaFoods } from "@/lib/usda";

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get("q")?.trim();
  if (!query) {
    return NextResponse.json({ results: [] });
  }

  try {
    const results = await searchUsdaFoods(query);
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json(
      { results: [], error: "Food search is unavailable right now." },
      { status: 502 }
    );
  }
}
