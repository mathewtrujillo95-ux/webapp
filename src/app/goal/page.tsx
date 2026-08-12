"use client";

import { useEffect, useState } from "react";
import { fetchJson } from "@/lib/fetchJson";
import type { Goal } from "@/lib/types";

export default function GoalPage() {
  const [form, setForm] = useState({ calories: "", proteinGrams: "", carbsGrams: "", fatGrams: "" });
  const [loading, setLoading] = useState(true);
  const [waking, setWaking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchJson<{ goal: Goal }>("/api/goal", undefined, { onRetry: () => setWaking(true) }).then(
      (d) => {
        setForm({
          calories: String(d.goal.calories),
          proteinGrams: String(d.goal.proteinGrams),
          carbsGrams: String(d.goal.carbsGrams),
          fatGrams: String(d.goal.fatGrams),
        });
        setLoading(false);
        setWaking(false);
      }
    );
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    await fetchJson("/api/goal", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        calories: Number(form.calories),
        proteinGrams: Number(form.proteinGrams),
        carbsGrams: Number(form.carbsGrams),
        fatGrams: Number(form.fatGrams),
      }),
    });
    setSaving(false);
    setSaved(true);
  }

  if (loading) {
    return (
      <p className="text-sm opacity-60">
        {waking
          ? "Waking up the database… this can take up to a minute on the free tier."
          : "Loading…"}
      </p>
    );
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
          disabled={saving}
          className="rounded bg-black text-white dark:bg-white dark:text-black px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save"}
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
