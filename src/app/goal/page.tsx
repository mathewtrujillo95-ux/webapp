"use client";

import { useEffect, useState } from "react";
import { getGoal, saveGoal } from "@/lib/storage";

export default function GoalPage() {
  const [form, setForm] = useState({ calories: "", proteinGrams: "", carbsGrams: "", fatGrams: "" });
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const goal = getGoal();
    // Genuinely client-only value (read from this browser's localStorage),
    // so this can't move to render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm({
      calories: String(goal.calories),
      proteinGrams: String(goal.proteinGrams),
      carbsGrams: String(goal.carbsGrams),
      fatGrams: String(goal.fatGrams),
    });
    setLoaded(true);
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    saveGoal({
      calories: Number(form.calories),
      proteinGrams: Number(form.proteinGrams),
      carbsGrams: Number(form.carbsGrams),
      fatGrams: Number(form.fatGrams),
    });
    setSaved(true);
  }

  if (!loaded) {
    return <p className="text-sm opacity-60">Loading…</p>;
  }

  return (
    <div className="max-w-sm space-y-4">
      <h1 className="text-lg font-semibold">Daily Goal</h1>
      <form onSubmit={handleSubmit} className="space-y-3">
        <Field label="Calories (kcal)" value={form.calories} onChange={(v) => setForm({ ...form, calories: v })} />
        <Field label="Protein (g)" value={form.proteinGrams} onChange={(v) => setForm({ ...form, proteinGrams: v })} />
        <Field label="Carbs (g)" value={form.carbsGrams} onChange={(v) => setForm({ ...form, carbsGrams: v })} />
        <Field label="Fat (g)" value={form.fatGrams} onChange={(v) => setForm({ ...form, fatGrams: v })} />
        <button
          type="submit"
          className="rounded bg-black text-white dark:bg-white dark:text-black px-4 py-2 text-sm font-medium"
        >
          Save
        </button>
        {saved && <span className="text-xs text-green-600 ml-2">Saved</span>}
      </form>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block text-sm">
      <span className="block mb-1 opacity-70">{label}</span>
      <input
        type="number"
        min="0"
        step="any"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded border border-black/15 dark:border-white/20 bg-transparent px-3 py-2"
      />
    </label>
  );
}
