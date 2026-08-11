import type { DailyTotals, Goal } from "@/lib/types";

function Stat({ label, consumed, goal, unit }: { label: string; consumed: number; goal: number; unit: string }) {
  const remaining = goal - consumed;
  const pct = goal > 0 ? Math.min(100, (consumed / goal) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="font-medium">{label}</span>
        <span className="opacity-60">
          {Math.round(consumed)} / {Math.round(goal)} {unit}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
        <div
          className="h-full bg-black dark:bg-white"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="text-xs opacity-50 mt-0.5">
        {remaining >= 0 ? `${Math.round(remaining)} ${unit} remaining` : `${Math.round(-remaining)} ${unit} over`}
      </div>
    </div>
  );
}

export default function TotalsBar({ totals, goal }: { totals: DailyTotals; goal: Goal }) {
  return (
    <div className="rounded-lg border border-black/10 dark:border-white/15 p-4 space-y-3">
      <Stat label="Calories" consumed={totals.calories} goal={goal.calories} unit="kcal" />
      <Stat label="Protein" consumed={totals.proteinGrams} goal={goal.proteinGrams} unit="g" />
      <Stat label="Carbs" consumed={totals.carbsGrams} goal={goal.carbsGrams} unit="g" />
      <Stat label="Fat" consumed={totals.fatGrams} goal={goal.fatGrams} unit="g" />
    </div>
  );
}
