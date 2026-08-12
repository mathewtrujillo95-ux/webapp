"use client";

import { useEffect, useState } from "react";
import AddEntryPanel from "@/components/AddEntryPanel";
import LogEntryRow from "@/components/LogEntryRow";
import TotalsBar from "@/components/TotalsBar";
import { formatDateLabel, shiftDateStr, todayStr } from "@/lib/date";
import { fetchJson } from "@/lib/fetchJson";
import type { AddEntryPayload, DailyTotals, Goal, LogEntryWithFood } from "@/lib/types";

const ZERO_TOTALS: DailyTotals = { calories: 0, proteinGrams: 0, carbsGrams: 0, fatGrams: 0 };

export default function Home() {
  // Starts null so the server-rendered shell and the client's first paint
  // match exactly; "today" is only known once JS runs in the browser, so it's
  // filled in by the mount effect below instead of an initializer, which
  // would freeze in whatever date the page happened to be built on and
  // mismatch the client's real "today" (a React hydration error).
  const [date, setDate] = useState<string | null>(null);
  const [entries, setEntries] = useState<LogEntryWithFood[]>([]);
  const [totals, setTotals] = useState<DailyTotals>(ZERO_TOTALS);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [loading, setLoading] = useState(true);
  const [waking, setWaking] = useState(false);

  useEffect(() => {
    // Genuinely client-only value (depends on the viewer's clock, not on
    // anything derivable from props/state), so this can't move to render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDate(todayStr());
  }, []);

  async function refresh(d: string) {
    const data = await fetchJson<{ entries: LogEntryWithFood[]; totals: DailyTotals }>(
      `/api/log?date=${d}`
    );
    setEntries(data.entries ?? []);
    setTotals(data.totals ?? ZERO_TOTALS);
  }

  useEffect(() => {
    if (!date) return;
    let ignore = false;
    fetchJson<{ entries: LogEntryWithFood[]; totals: DailyTotals }>(
      `/api/log?date=${date}`,
      undefined,
      { onRetry: () => !ignore && setWaking(true) }
    ).then((data) => {
      if (ignore) return;
      setEntries(data.entries ?? []);
      setTotals(data.totals ?? ZERO_TOTALS);
      setLoading(false);
      setWaking(false);
    });
    return () => {
      ignore = true;
    };
  }, [date]);

  useEffect(() => {
    fetchJson<{ goal: Goal }>("/api/goal").then((d) => setGoal(d.goal));
  }, []);

  if (!date) {
    return <p className="text-sm opacity-60">Loading…</p>;
  }
  const currentDate = date;

  async function handleAdd(payload: AddEntryPayload) {
    await fetchJson("/api/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, loggedAt: `${currentDate}T12:00:00` }),
    });
    await refresh(currentDate);
  }

  async function handleUpdateServings(id: string, servings: number) {
    await fetchJson(`/api/log/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ servings }),
    });
    await refresh(currentDate);
  }

  async function handleDelete(id: string) {
    await fetchJson(`/api/log/${id}`, { method: "DELETE" });
    await refresh(currentDate);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => setDate(shiftDateStr(currentDate, -1))}
          className="text-sm px-2 py-1 rounded hover:bg-black/5 dark:hover:bg-white/10"
          aria-label="Previous day"
        >
          ←
        </button>
        <div className="text-center">
          <div className="font-medium">{formatDateLabel(currentDate)}</div>
          {currentDate !== todayStr() && (
            <button onClick={() => setDate(todayStr())} className="text-xs underline opacity-60">
              Jump to today
            </button>
          )}
        </div>
        <button
          onClick={() => setDate(shiftDateStr(currentDate, 1))}
          className="text-sm px-2 py-1 rounded hover:bg-black/5 dark:hover:bg-white/10"
          aria-label="Next day"
        >
          →
        </button>
      </div>

      {goal && <TotalsBar totals={totals} goal={goal} />}

      {loading ? (
        <p className="text-sm opacity-60">
          {waking
            ? "Waking up the database… this can take up to a minute on the free tier."
            : "Loading…"}
        </p>
      ) : (
        <section className="space-y-2">
          {entries.length > 0 && (
            <ul className="divide-y divide-black/5 dark:divide-white/10">
              {entries.map((entry) => (
                <LogEntryRow
                  key={entry.id}
                  entry={entry}
                  onUpdateServings={handleUpdateServings}
                  onDelete={handleDelete}
                />
              ))}
            </ul>
          )}
          <AddEntryPanel onAdd={handleAdd} />
        </section>
      )}
    </div>
  );
}
