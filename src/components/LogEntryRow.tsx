"use client";

import { useState } from "react";
import type { LogEntryWithFood } from "@/lib/types";

export default function LogEntryRow({
  entry,
  onUpdateServings,
  onDelete,
}: {
  entry: LogEntryWithFood;
  onUpdateServings: (id: string, servings: number) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [servings, setServings] = useState(String(entry.servings));
  const [busy, setBusy] = useState(false);

  const calories = entry.food.caloriesPerServing * entry.servings;
  const protein = entry.food.proteinGrams * entry.servings;
  const carbs = entry.food.carbsGrams * entry.servings;
  const fat = entry.food.fatGrams * entry.servings;

  async function commitServings() {
    const value = Number(servings);
    if (!value || value <= 0 || value === entry.servings) {
      setServings(String(entry.servings));
      return;
    }
    setBusy(true);
    try {
      await onUpdateServings(entry.id, value);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <div className="text-sm font-medium truncate">{entry.food.name}</div>
        <div className="text-xs opacity-60">
          {Math.round(calories)} kcal · P{Math.round(protein)}g · C{Math.round(carbs)}g · F
          {Math.round(fat)}g
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <input
          type="number"
          min="0"
          step="any"
          value={servings}
          disabled={busy}
          onChange={(e) => setServings(e.target.value)}
          onBlur={commitServings}
          className="w-16 rounded border border-black/15 dark:border-white/20 bg-transparent px-2 py-1 text-sm"
          aria-label="Servings"
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => onDelete(entry.id)}
          className="text-xs opacity-60 hover:opacity-100 hover:text-red-600"
        >
          Remove
        </button>
      </div>
    </li>
  );
}
