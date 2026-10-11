import { useCallback, useEffect, useState } from "react";

export interface Settings {
  volume: number; // 0..1 output gain
  defaultDuration: 15 | 30 | 60;
  keepHistory: boolean;
}
export const DEFAULT_SETTINGS: Settings = { volume: 0.5, defaultDuration: 30, keepHistory: true };

export interface HistoryEntry {
  id: string;
  tool: "Water Eject" | "Speaker Test" | "Tone Generator" | "Sound Meter";
  at: number;
  seconds: number;
  outcome: "completed" | "stopped";
  detail?: string;
}

const SKEY = "cw.settings";
const HKEY = "cw.history";
const EVT = "cw-store";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

export function getSettings(): Settings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  return read(SKEY, DEFAULT_SETTINGS);
}

export function useSettings() {
  const [s, setS] = useState<Settings>(DEFAULT_SETTINGS);
  useEffect(() => {
    const load = () => setS(getSettings());
    load();
    window.addEventListener(EVT, load);
    return () => window.removeEventListener(EVT, load);
  }, []);
  const update = useCallback((patch: Partial<Settings>) => {
    const next = { ...getSettings(), ...patch };
    localStorage.setItem(SKEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVT));
  }, []);
  return [s, update] as const;
}

function readHistory(): HistoryEntry[] {
  try {
    return JSON.parse(localStorage.getItem(HKEY) ?? "[]");
  } catch {
    return [];
  }
}

export function logSession(e: Omit<HistoryEntry, "id" | "at">) {
  if (typeof window === "undefined" || !getSettings().keepHistory) return;
  if (e.seconds < 1) return;
  const list = [{ ...e, id: crypto.randomUUID(), at: Date.now() }, ...readHistory()].slice(0, 100);
  localStorage.setItem(HKEY, JSON.stringify(list));
  window.dispatchEvent(new Event(EVT));
}

export function clearHistory() {
  localStorage.removeItem(HKEY);
  window.dispatchEvent(new Event(EVT));
}

export function useHistory() {
  const [h, setH] = useState<HistoryEntry[]>([]);
  useEffect(() => {
    const load = () => setH(readHistory());
    load();
    window.addEventListener(EVT, load);
    return () => window.removeEventListener(EVT, load);
  }, []);
  return h;
}
