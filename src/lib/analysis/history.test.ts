import { describe, expect, it, vi } from "vitest";
import { generateDemoResult } from "./demo";
import { HISTORY_STORAGE_KEY, HistoryStore, MAX_RECORDS, StorageLike } from "./history";
import { buildReport, computeStats, filterRecords } from "./insights";
import { SourceType, VerdictKey } from "./model";

const memoryStorage = (initial?: string): StorageLike & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(HISTORY_STORAGE_KEY, initial);
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
};

const add = (
  store: HistoryStore,
  fileName: string,
  source: SourceType,
  scenario: VerdictKey,
  createdAt = new Date(2026, 11, 9, 12),
) =>
  store.add({
    source,
    fileName,
    fileSizeBytes: 1000,
    createdAt,
    result: generateDemoResult({ fileName, sizeBytes: 1000, source, scenario }),
  });

describe("HistoryStore", () => {
  it("persists metadata without chart data or audio", () => {
    const storage = memoryStorage();
    const store = new HistoryStore(storage);
    const record = add(store, "voice.m4a", "voice_note", "suspicious");

    expect(record.saved).toBe(false);
    expect("visuals" in record.result).toBe(false);
    const persisted = JSON.parse(storage.data.get(HISTORY_STORAGE_KEY)!);
    expect(persisted).toHaveLength(1);
    expect(JSON.stringify(persisted)).not.toContain("visuals");

    // A fresh store (page reload) sees the same history.
    expect(new HistoryStore(storage).getSnapshot()).toHaveLength(1);
  });

  it("toggles saved, removes and clears, notifying subscribers with a new snapshot", () => {
    const store = new HistoryStore(memoryStorage());
    const listener = vi.fn();
    store.subscribe(listener);

    const before = store.getSnapshot();
    expect(store.getSnapshot()).toBe(before); // stable between changes

    const a = add(store, "a.wav", "upload", "authentic");
    const b = add(store, "b.wav", "upload", "synthetic");
    expect(store.getSnapshot()).not.toBe(before);
    expect(store.getSnapshot().map((r) => r.id)).toEqual([b.id, a.id]);

    store.toggleSaved(a.id);
    expect(store.getSnapshot().find((r) => r.id === a.id)?.saved).toBe(true);
    store.remove(b.id);
    expect(store.getSnapshot()).toHaveLength(1);
    store.clear();
    expect(store.getSnapshot()).toHaveLength(0);
    expect(listener).toHaveBeenCalledTimes(5);
  });

  it("survives corrupt or hostile storage contents", () => {
    expect(new HistoryStore(memoryStorage("{not json")).getSnapshot()).toEqual([]);
    expect(new HistoryStore(memoryStorage('{"a":1}')).getSnapshot()).toEqual([]);
    expect(new HistoryStore(memoryStorage('[{"id":1},null,"x",{"id":"ok"}]')).getSnapshot()).toEqual([]);
    expect(new HistoryStore(null).getSnapshot()).toEqual([]);

    const failing: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => undefined,
    };
    const store = new HistoryStore(failing);
    expect(() => add(store, "a.wav", "upload", "authentic")).not.toThrow();
    expect(store.getSnapshot()).toHaveLength(1);
  });

  it("caps history but never evicts saved reports", () => {
    const store = new HistoryStore(memoryStorage());
    const keep = add(store, "keep.wav", "upload", "synthetic", new Date(2026, 0, 1));
    store.toggleSaved(keep.id);
    for (let i = 0; i < MAX_RECORDS + 20; i++) add(store, `f${i}.wav`, "upload", "authentic", new Date(2026, 5, 1, 0, 0, i % 60));
    const snapshot = store.getSnapshot();
    expect(snapshot).toHaveLength(MAX_RECORDS);
    expect(snapshot.some((r) => r.id === keep.id)).toBe(true);
  });
});

describe("filterRecords", () => {
  const store = new HistoryStore(memoryStorage());
  add(store, "boss-call.m4a", "live_call", "synthetic");
  add(store, "family-note.aac", "voice_note", "authentic");
  add(store, "candidate.wav", "upload", "suspicious");
  const saved = add(store, "ceo-clip.mp3", "upload", "likely_synthetic");
  store.toggleSaved(saved.id);
  const records = store.getSnapshot();

  it("filters by risk, source and saved", () => {
    expect(filterRecords(records, { risk: "critical" }).map((r) => r.fileName)).toEqual(["boss-call.m4a"]);
    expect(filterRecords(records, { risk: "low" }).map((r) => r.fileName)).toEqual(["family-note.aac"]);
    expect(filterRecords(records, { source: "upload" })).toHaveLength(2);
    expect(filterRecords(records, { savedOnly: true }).map((r) => r.fileName)).toEqual(["ceo-clip.mp3"]);
    expect(filterRecords(records, { risk: "all", source: "all" })).toHaveLength(4);
  });

  it("searches file name, verdict and source, case-insensitively, and combines filters", () => {
    expect(filterRecords(records, { query: "BOSS" })).toHaveLength(1);
    expect(filterRecords(records, { query: "likely synthetic" }).map((r) => r.fileName)).toEqual(["ceo-clip.mp3"]);
    expect(filterRecords(records, { query: "voice note" }).map((r) => r.fileName)).toEqual(["family-note.aac"]);
    expect(filterRecords(records, { query: "clip", risk: "low" })).toHaveLength(0);
    expect(filterRecords(records, { query: "   " })).toHaveLength(4);
  });
});

describe("computeStats", () => {
  it("summarises counts, averages and the 14-day activity series", () => {
    const store = new HistoryStore(memoryStorage());
    const now = new Date(2026, 11, 9, 18);
    add(store, "today.wav", "live_call", "synthetic", new Date(2026, 11, 9, 9));
    add(store, "today2.wav", "voice_note", "authentic", new Date(2026, 11, 9, 11));
    add(store, "lastweek.wav", "upload", "suspicious", new Date(2026, 11, 5, 11));
    add(store, "old.wav", "batch", "likely_authentic", new Date(2026, 10, 1, 11));
    store.toggleSaved(store.getSnapshot()[0].id);

    const stats = computeStats(store.getSnapshot(), now);
    expect(stats.total).toBe(4);
    expect(stats.last7Days).toBe(3);
    expect(stats.flagged).toBe(2); // synthetic + suspicious
    expect(stats.saved).toBe(1);
    expect(stats.demoCount).toBe(4);
    expect(stats.liveCount).toBe(0);
    expect(stats.byVerdict.synthetic).toBe(1);
    expect(stats.byRisk.low).toBe(2);
    expect(stats.bySource.upload).toBe(1);
    expect(stats.daily).toHaveLength(14);
    expect(stats.daily.at(-1)).toEqual({ date: "Dec 9", count: 2 });
    expect(stats.daily.reduce((n, d) => n + d.count, 0)).toBe(3); // "old" is outside the window
    expect(stats.avgRisk).toBeGreaterThan(0);
  });

  it("handles an empty history", () => {
    const stats = computeStats([], new Date(2026, 11, 9));
    expect(stats).toMatchObject({ total: 0, avgRisk: 0, avgConfidence: 0, flagged: 0 });
    expect(stats.daily).toHaveLength(14);
  });
});

describe("buildReport", () => {
  it("flags demo reports as simulated", () => {
    const store = new HistoryStore(null);
    const report = buildReport(add(store, "x.wav", "upload", "synthetic"));
    expect(report.notice).toMatch(/DEMO/);
    expect(report.verdict).toBe("Synthetic");
    expect(report.riskLevel).toBe("critical");
  });
});

describe("generateSampleHistory", () => {
  it("makes labelled demo records spread over recent days that never exceed now", async () => {
    const { generateSampleHistory } = await import("./demo");
    const now = new Date(2026, 11, 10, 12);
    const samples = generateSampleHistory(24, now);
    expect(samples).toHaveLength(24);
    expect(new Set(samples.map((s) => s.fileName)).size).toBe(24);
    for (const s of samples) {
      expect(s.result.mode).toBe("demo");
      expect(s.createdAt.getTime()).toBeLessThanOrEqual(now.getTime());
    }
    const stats = computeStats(
      samples.map((s, i) => ({ id: String(i), createdAt: s.createdAt.toISOString(), source: s.source, fileName: s.fileName, mode: "demo" as const, saved: false, result: s.result })),
      now,
    );
    expect(stats.total).toBe(24);
    expect(stats.daily.reduce((n, d) => n + d.count, 0)).toBe(24);
  });
});
