import type React from "react";
import { useState, useEffect } from "react";
export function useStored<T>(
  key: string,
  initial: T | (() => T),
  migrate?: (value: T) => T,
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    const fallback =
      typeof initial === "function" ? (initial as () => T)() : initial;
    try {
      const raw = localStorage.getItem(`mai:${key}`);
      if (!raw) return fallback;
      const value = JSON.parse(raw);
      if (Array.isArray(fallback) && !Array.isArray(value)) return fallback;
      return migrate ? migrate(value) : value;
    } catch {
      return fallback;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(`mai:${key}`, JSON.stringify(state));
    } catch {
      window.dispatchEvent(new CustomEvent("storage-error"));
    }
  }, [key, state]);
  return [state, setState];
}
