import { useSyncExternalStore } from "react";
import { getAnalysisMode, isLiveConfigured, setAnalysisMode, subscribeAnalysisMode } from "@/lib/analysis/mode";

/** Current demo/live mode. `liveConfigured` is false when no analysis service URL is set. */
export function useAnalysisMode() {
  const mode = useSyncExternalStore(subscribeAnalysisMode, getAnalysisMode, () => "demo" as const);
  return { mode, liveConfigured: isLiveConfigured(), setMode: setAnalysisMode };
}
