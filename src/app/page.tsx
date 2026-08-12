"use client";

import { useEffect, useState } from "react";
import AddEntryPanel from "@/components/AddEntryPanel";
import LogEntryRow from "@/components/LogEntryRow";
import TotalsBar from "@/components/TotalsBar";
import { formatDateLabel, shiftDateStr, todayStr } from "@/lib/date";
import { addEntry, deleteEntry, getEntriesForDate, getGoal, updateEntryServings } from "@/lib/storage";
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

  useEffect(() => {
    // Genuinely client-only values (today's date, and data read from this
    // browser's localStorage), so this can't move to render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDate(todayStr());
    setGoal(getGoal());
  }, []);

  function refresh(d: string) {
    const { entries, totals } = getEntriesForDate(d);
    setEntries(entries);
    setTotals(totals);
  }

  useEffect(() => {
    if (!date) return;
    // Reads from localStorage (an external system keyed by the current
    // date), not something derivable from props/state during render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh(date);
  }, [date]);

  if (!date) {
    return <p className="text-sm opacity-60">Loading…</p>;
  }
  const currentDate = date;

  async function handleAdd(payload: AddEntryPayload) {
    addEntry({ ...payload, loggedAt: `${currentDate}T12:00:00` });
    refresh(currentDate);
  }

  async function handleUpdateServings(id: string, servings: number) {
    updateEntryServings(id, servings);
    refresh(currentDate);
  }

  async function handleDelete(id: string) {
    deleteEntry(id);
    refresh(currentDate);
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
    </div>
  );
}
