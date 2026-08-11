"use client";

import { useEffect, useState } from "react";
import type { AddEntryPayload, FoodResult } from "@/lib/types";

const EMPTY_MANUAL = {
  name: "",
  servingSizeGrams: "",
  caloriesPerServing: "",
  proteinGrams: "",
  carbsGrams: "",
  fatGrams: "",
};

export default function AddEntryPanel({
  onAdd,
}: {
  onAdd: (payload: AddEntryPayload) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FoodResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selected, setSelected] = useState<FoodResult | null>(null);
  const [manualMode, setManualMode] = useState(false);
  const [manual, setManual] = useState(EMPTY_MANUAL);
  const [manualSource, setManualSource] = useState<"manual" | "claude">("manual");
  const [servings, setServings] = useState("1");
  const [submitting, setSubmitting] = useState(false);
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  useEffect(() => {
    if (!query.trim()) {
      return;
    }
    const handle = setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const res = await fetch(`/api/foods/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        setResults(data.results ?? []);
        if (data.error) setSearchError(data.error);
      } catch {
        setSearchError("Food search is unavailable right now.");
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => clearTimeout(handle);
  }, [query]);

  function reset() {
    setQuery("");
    setResults([]);
    setSelected(null);
    setManualMode(false);
    setManual(EMPTY_MANUAL);
    setManualSource("manual");
    setServings("1");
    setPhotoError(null);
  }

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setAnalyzingPhoto(true);
    setPhotoError(null);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch("/api/foods/analyze-image", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok || !data.result) {
        setPhotoError(data.error ?? "Couldn't analyze that photo.");
        return;
      }
      const food: FoodResult = data.result;
      setManual({
        name: food.name,
        servingSizeGrams: food.servingSizeGrams != null ? String(food.servingSizeGrams) : "",
        caloriesPerServing: String(food.caloriesPerServing),
        proteinGrams: String(food.proteinGrams),
        carbsGrams: String(food.carbsGrams),
        fatGrams: String(food.fatGrams),
      });
      setManualSource("claude");
      setManualMode(true);
    } catch {
      setPhotoError("Couldn't analyze that photo. Try again or enter it manually.");
    } finally {
      setAnalyzingPhoto(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const food: FoodResult | null = manualMode
      ? {
          source: manualSource,
          externalId: null,
          name: manual.name,
          servingSizeGrams: manual.servingSizeGrams ? Number(manual.servingSizeGrams) : null,
          caloriesPerServing: Number(manual.caloriesPerServing) || 0,
          proteinGrams: Number(manual.proteinGrams) || 0,
          carbsGrams: Number(manual.carbsGrams) || 0,
          fatGrams: Number(manual.fatGrams) || 0,
        }
      : selected;

    if (!food || !food.name || Number(servings) <= 0) return;

    setSubmitting(true);
    try {
      await onAdd({ food: { new: food }, servings: Number(servings) });
      reset();
    } finally {
      setSubmitting(false);
    }
  }

  const chosen = manualMode ? manual.name : selected?.name;

  return (
    <div className="rounded-lg border border-black/10 dark:border-white/15 p-3 space-y-3">
      {!chosen && (
        <>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for a food…"
            className="w-full rounded border border-black/15 dark:border-white/20 bg-transparent px-3 py-2 text-sm"
          />
          {searching && <p className="text-xs opacity-60">Searching…</p>}
          {query.trim() && searchError && <p className="text-xs text-red-600">{searchError}</p>}
          {query.trim() && results.length > 0 && (
            <ul className="divide-y divide-black/5 dark:divide-white/10 max-h-56 overflow-y-auto rounded border border-black/10 dark:border-white/10">
              {results.map((r) => (
                <li key={r.externalId}>
                  <button
                    type="button"
                    onClick={() => setSelected(r)}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    <div className="font-medium">{r.name}</div>
                    <div className="text-xs opacity-60">
                      {Math.round(r.caloriesPerServing)} kcal · P{Math.round(r.proteinGrams)}g
                      · C{Math.round(r.carbsGrams)}g · F{Math.round(r.fatGrams)}g
                      {r.servingSizeGrams ? ` per ${r.servingSizeGrams}g` : " per serving"}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setManualMode(true)}
              className="text-xs underline opacity-70 hover:opacity-100"
            >
              Can&apos;t find it? Enter manually
            </button>
            <label className="text-xs underline opacity-70 hover:opacity-100 cursor-pointer">
              {analyzingPhoto ? "Analyzing photo…" : "Snap or upload a photo"}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoChange}
                disabled={analyzingPhoto}
                className="hidden"
              />
            </label>
          </div>
          {photoError && <p className="text-xs text-red-600">{photoError}</p>}
        </>
      )}

      {manualMode && !selected && (
        <form onSubmit={handleSubmit} className="space-y-2">
          {manualSource === "claude" && (
            <p className="text-xs opacity-60">
              Claude&apos;s best guess from your photo — adjust anything before adding.
            </p>
          )}
          <input
            required
            placeholder="Food name"
            value={manual.name}
            onChange={(e) => setManual({ ...manual, name: e.target.value })}
            className="w-full rounded border border-black/15 dark:border-white/20 bg-transparent px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="0"
              step="any"
              placeholder="Calories"
              value={manual.caloriesPerServing}
              onChange={(e) => setManual({ ...manual, caloriesPerServing: e.target.value })}
              className="rounded border border-black/15 dark:border-white/20 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="0"
              step="any"
              placeholder="Serving size (g, optional)"
              value={manual.servingSizeGrams}
              onChange={(e) => setManual({ ...manual, servingSizeGrams: e.target.value })}
              className="rounded border border-black/15 dark:border-white/20 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="0"
              step="any"
              placeholder="Protein (g)"
              value={manual.proteinGrams}
              onChange={(e) => setManual({ ...manual, proteinGrams: e.target.value })}
              className="rounded border border-black/15 dark:border-white/20 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="0"
              step="any"
              placeholder="Carbs (g)"
              value={manual.carbsGrams}
              onChange={(e) => setManual({ ...manual, carbsGrams: e.target.value })}
              className="rounded border border-black/15 dark:border-white/20 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="0"
              step="any"
              placeholder="Fat (g)"
              value={manual.fatGrams}
              onChange={(e) => setManual({ ...manual, fatGrams: e.target.value })}
              className="rounded border border-black/15 dark:border-white/20 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <AddEntryFields
            servings={servings}
            setServings={setServings}
            submitting={submitting}
            onCancel={reset}
          />
        </form>
      )}

      {selected && (
        <form onSubmit={handleSubmit} className="space-y-2">
          <div className="text-sm font-medium">{selected.name}</div>
          <AddEntryFields
            servings={servings}
            setServings={setServings}
            submitting={submitting}
            onCancel={reset}
          />
        </form>
      )}
    </div>
  );
}

function AddEntryFields({
  servings,
  setServings,
  submitting,
  onCancel,
}: {
  servings: string;
  setServings: (v: string) => void;
  submitting: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        type="number"
        min="0"
        step="any"
        value={servings}
        onChange={(e) => setServings(e.target.value)}
        className="w-24 rounded border border-black/15 dark:border-white/20 bg-transparent px-2 py-1.5 text-sm"
        aria-label="Servings"
      />
      <span className="text-xs opacity-60">servings</span>
      <button
        type="submit"
        disabled={submitting}
        className="rounded bg-black text-white dark:bg-white dark:text-black px-3 py-1.5 text-sm font-medium disabled:opacity-50"
      >
        {submitting ? "Adding…" : "Add"}
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="text-xs underline opacity-70 hover:opacity-100"
      >
        Cancel
      </button>
    </div>
  );
}
