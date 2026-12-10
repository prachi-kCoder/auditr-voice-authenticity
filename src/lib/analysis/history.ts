/**
 * Analysis history, kept in this browser's localStorage.
 *
 * Why local: Auditr is open-access (no sign-in), so a shared database table
 * would hold anonymous people's voice analyses with no way to scope them to an
 * owner. Only scores and metadata are stored, never audio. When authentication
 * is added, swap this store for a per-user table behind the same interface.
 */
import { AnalysisMode, AuthenticityResult, SourceType, VERDICT_ORDER } from "./model";

export const HISTORY_STORAGE_KEY = "auditr:history:v1";
export const MAX_RECORDS = 200;

export type StoredResult = Omit<AuthenticityResult, "visuals">;

export interface AnalysisRecord {
  id: string;
  createdAt: string; // ISO timestamp
  source: SourceType;
  fileName: string;
  fileSizeBytes?: number;
  mode: AnalysisMode;
  /** Bookmarked by the user as a saved report. */
  saved: boolean;
  result: StoredResult;
}

export interface NewRecordInput {
  source: SourceType;
  fileName: string;
  fileSizeBytes?: number;
  result: AuthenticityResult;
  createdAt?: Date;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const isStoredRecord = (value: unknown): value is AnalysisRecord => {
  if (typeof value !== "object" || value === null) return false;
  const r = value as Partial<AnalysisRecord>;
  return (
    typeof r.id === "string" &&
    typeof r.createdAt === "string" &&
    typeof r.fileName === "string" &&
    typeof r.source === "string" &&
    typeof r.result === "object" &&
    r.result !== null &&
    VERDICT_ORDER.includes((r.result as StoredResult).verdict)
  );
};

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export class HistoryStore {
  private records: AnalysisRecord[] = [];
  private listeners = new Set<() => void>();

  constructor(private storage: StorageLike | null) {
    this.records = this.load();
  }

  /** Stable reference between changes, as `useSyncExternalStore` requires. */
  getSnapshot = (): AnalysisRecord[] => this.records;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  add(input: NewRecordInput): AnalysisRecord {
    const { visuals: _visuals, ...stored } = input.result;
    const record: AnalysisRecord = {
      id: newId(),
      createdAt: (input.createdAt ?? new Date()).toISOString(),
      source: input.source,
      fileName: input.fileName,
      fileSizeBytes: input.fileSizeBytes,
      mode: input.result.mode,
      saved: false,
      result: stored,
    };
    this.commit([record, ...this.records]);
    return record;
  }

  toggleSaved(id: string): void {
    this.commit(this.records.map((r) => (r.id === id ? { ...r, saved: !r.saved } : r)));
  }

  remove(id: string): void {
    this.commit(this.records.filter((r) => r.id !== id));
  }

  clear(): void {
    this.commit([]);
  }

  /** Re-read storage (another tab changed it). */
  reload(): void {
    this.records = this.load();
    this.listeners.forEach((l) => l());
  }

  private load(): AnalysisRecord[] {
    if (!this.storage) return [];
    try {
      const raw = this.storage.getItem(HISTORY_STORAGE_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(isStoredRecord) : [];
    } catch {
      return [];
    }
  }

  private commit(next: AnalysisRecord[]): void {
    // Newest first; keep saved reports even when trimming to the cap.
    const trimmed =
      next.length > MAX_RECORDS
        ? [...next.filter((r) => r.saved), ...next.filter((r) => !r.saved)]
            .slice(0, MAX_RECORDS)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : next;
    this.records = trimmed;
    try {
      this.storage?.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Quota exceeded or storage blocked: keep working in memory for this session.
    }
    this.listeners.forEach((l) => l());
  }
}

function browserStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export const historyStore = new HistoryStore(browserStorage());

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === HISTORY_STORAGE_KEY) historyStore.reload();
  });
}
