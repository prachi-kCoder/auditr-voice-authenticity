import { useSyncExternalStore } from "react";
import { historyStore } from "@/lib/analysis/history";

/** Subscribe a component to the browser-local analysis history. */
export function useAnalysisHistory() {
  const records = useSyncExternalStore(historyStore.subscribe, historyStore.getSnapshot, historyStore.getSnapshot);
  return {
    records,
    toggleSaved: (id: string) => historyStore.toggleSaved(id),
    remove: (id: string) => historyStore.remove(id),
    clear: () => historyStore.clear(),
  };
}
