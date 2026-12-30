import { useState } from "react";

export type UiMode = "desk" | "legacy";

function readInitialMode(storageKey: string, fallback: UiMode): UiMode {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === "legacy" || saved === "desk") {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

export function useUiMode(storageKey: string, fallback: UiMode = "desk") {
  const [mode, setMode] = useState<UiMode>(() => readInitialMode(storageKey, fallback));

  const toggleMode = () => {
    setMode((prev) => {
      const next: UiMode = prev === "desk" ? "legacy" : "desk";
      try {
        localStorage.setItem(storageKey, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  return { mode, toggleMode };
}
