/**
 * Demo / Live mode. Live is only possible when VITE_AUDITR_API_URL is set;
 * without it the app is always in demo mode. When live is configured the user's
 * choice is remembered per browser (default: live).
 */
import { AnalysisMode } from "./model";
import { liveApiBase } from "./live";

const STORAGE_KEY = "auditr:analysis-mode";
const listeners = new Set<() => void>();

export const isLiveConfigured = () => liveApiBase() !== "";

export function getAnalysisMode(): AnalysisMode {
  if (!isLiveConfigured()) return "demo";
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "demo" ? "demo" : "live";
  } catch {
    return "live";
  }
}

export function setAnalysisMode(mode: AnalysisMode): void {
  if (!isLiveConfigured()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Storage unavailable (private mode): the choice simply won't persist.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeAnalysisMode(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
