"use client";

import { useEffect, useState } from "react";
import { getAnthropicApiKey, setAnthropicApiKey } from "@/lib/settings";

export default function SettingsPage() {
  const [key, setKey] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    // Genuinely client-only value (read from this browser's localStorage),
    // so this can't move to render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setKey(getAnthropicApiKey());
    setLoaded(true);
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAnthropicApiKey(key.trim());
    setSaved(true);
  }

  if (!loaded) {
    return <p className="text-sm opacity-60">Loading…</p>;
  }

  return (
    <div className="max-w-sm space-y-4">
      <h1 className="text-lg font-semibold">Settings</h1>
      <div className="space-y-3">
        <div>
          <h2 className="text-sm font-medium mb-1">Anthropic API key</h2>
          <p className="text-xs opacity-60">
            Used only to analyze food photos you snap — the request goes straight from this
            device to Anthropic. The key is stored solely in this browser and is never sent
            anywhere else. Get one at{" "}
            <span className="underline">console.anthropic.com/settings/keys</span>.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-2">
          <input
            type="password"
            autoComplete="off"
            value={key}
            onChange={(e) => {
              setKey(e.target.value);
              setSaved(false);
            }}
            placeholder="sk-ant-…"
            className="w-full rounded border border-black/15 dark:border-white/20 bg-transparent px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded bg-black text-white dark:bg-white dark:text-black px-4 py-2 text-sm font-medium"
          >
            Save
          </button>
          {saved && <span className="text-xs text-green-600 ml-2">Saved</span>}
        </form>
      </div>
    </div>
  );
}
