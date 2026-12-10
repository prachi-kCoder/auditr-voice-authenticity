/** Pure helpers that turn the history into dashboard filters and statistics. */
import { format, startOfDay, subDays } from "date-fns";
import type { AnalysisRecord } from "./history";
import {
  RISK_ORDER,
  RiskLevel,
  SOURCE_LABELS,
  SOURCE_ORDER,
  SourceType,
  VERDICTS,
  VERDICT_ORDER,
  VerdictKey,
  isFlagged,
} from "./model";

export interface RecordFilters {
  query?: string;
  risk?: RiskLevel | "all";
  source?: SourceType | "all";
  savedOnly?: boolean;
}

export const riskOf = (record: AnalysisRecord): RiskLevel => VERDICTS[record.result.verdict].risk;

export function filterRecords(records: AnalysisRecord[], filters: RecordFilters): AnalysisRecord[] {
  const query = filters.query?.trim().toLowerCase();
  return records.filter((record) => {
    if (filters.savedOnly && !record.saved) return false;
    if (filters.risk && filters.risk !== "all" && riskOf(record) !== filters.risk) return false;
    if (filters.source && filters.source !== "all" && record.source !== filters.source) return false;
    if (query) {
      const haystack = [
        record.fileName,
        VERDICTS[record.result.verdict].label,
        SOURCE_LABELS[record.source] ?? record.source,
        record.mode,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export interface HistoryStats {
  total: number;
  last7Days: number;
  flagged: number;
  saved: number;
  demoCount: number;
  liveCount: number;
  avgRisk: number;
  avgConfidence: number;
  byRisk: Record<RiskLevel, number>;
  byVerdict: Record<VerdictKey, number>;
  bySource: Record<SourceType, number>;
  /** Analyses per day for the last 14 days, oldest first. */
  daily: Array<{ date: string; count: number }>;
}

const zeroed = <K extends string>(keys: K[]) => Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;

export function computeStats(records: AnalysisRecord[], now: Date = new Date()): HistoryStats {
  const byRisk = zeroed(RISK_ORDER);
  const byVerdict = zeroed(VERDICT_ORDER);
  const bySource = zeroed(SOURCE_ORDER);
  const today = startOfDay(now);
  const weekAgo = subDays(today, 6);

  const dayKeys = Array.from({ length: 14 }, (_, i) => subDays(today, 13 - i));
  const dayCounts = new Map(dayKeys.map((d) => [d.getTime(), 0]));

  let last7Days = 0;
  let flagged = 0;
  let saved = 0;
  let demoCount = 0;
  let riskSum = 0;
  let confidenceSum = 0;

  for (const record of records) {
    byRisk[riskOf(record)]++;
    byVerdict[record.result.verdict]++;
    if (record.source in bySource) bySource[record.source]++;
    if (isFlagged(record.result.verdict)) flagged++;
    if (record.saved) saved++;
    if (record.mode === "demo") demoCount++;
    riskSum += record.result.riskScore;
    confidenceSum += record.result.confidence;

    const day = startOfDay(new Date(record.createdAt));
    if (day >= weekAgo) last7Days++;
    if (dayCounts.has(day.getTime())) dayCounts.set(day.getTime(), dayCounts.get(day.getTime())! + 1);
  }

  const total = records.length;
  return {
    total,
    last7Days,
    flagged,
    saved,
    demoCount,
    liveCount: total - demoCount,
    avgRisk: total ? Math.round(riskSum / total) : 0,
    avgConfidence: total ? Math.round((confidenceSum / total) * 10) / 10 : 0,
    byRisk,
    byVerdict,
    bySource,
    daily: dayKeys.map((d) => ({ date: format(d, "MMM d"), count: dayCounts.get(d.getTime()) ?? 0 })),
  };
}

/** A self-contained report (no audio) for the "download report" action. */
export function buildReport(record: AnalysisRecord) {
  return {
    // Spread first so the explicit fields below (notably the readable `verdict`) win.
    ...record.result,
    reportType: "auditr-analysis-report",
    generatedAt: new Date().toISOString(),
    analysedAt: record.createdAt,
    source: SOURCE_LABELS[record.source] ?? record.source,
    fileName: record.fileName,
    fileSizeBytes: record.fileSizeBytes,
    mode: record.mode,
    notice:
      record.mode === "demo"
        ? "DEMO: this result is a simulated sample and not a forensic finding."
        : "Automated analysis. Treat as one input to a decision, not as proof.",
    verdictKey: record.result.verdict,
    verdict: VERDICTS[record.result.verdict].label,
    riskLevel: riskOf(record),
  };
}
