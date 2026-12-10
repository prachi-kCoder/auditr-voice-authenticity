import { useMemo, useState } from "react";
import { format } from "date-fns";
import { Download, FileAudio, Search, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAnalysisHistory } from "@/hooks/use-analysis-history";
import { downloadReport } from "@/lib/analysis/download";
import { RecordFilters, filterRecords, riskOf } from "@/lib/analysis/insights";
import { RISK_LABELS, RISK_ORDER, RiskLevel, SOURCE_LABELS, SOURCE_ORDER, SourceType, VERDICTS } from "@/lib/analysis/model";
import { cn } from "@/lib/utils";
import RiskBadge from "./RiskBadge";

interface AnalysisHistoryProps {
  /** Show only bookmarked reports (the "Saved reports" view). */
  savedOnly?: boolean;
  /** Cap the list (the "Recent analyses" view). */
  limit?: number;
  title: string;
  emptyHint: string;
}

const AnalysisHistory = ({ savedOnly = false, limit, title, emptyHint }: AnalysisHistoryProps) => {
  const { records, toggleSaved, remove } = useAnalysisHistory();
  const [query, setQuery] = useState("");
  const [risk, setRisk] = useState<RiskLevel | "all">("all");
  const [source, setSource] = useState<SourceType | "all">("all");

  const filters: RecordFilters = { query, risk, source, savedOnly };
  const filtered = useMemo(() => filterRecords(records, filters), [records, query, risk, source, savedOnly]); // eslint-disable-line react-hooks/exhaustive-deps
  const visible = limit ? filtered.slice(0, limit) : filtered;
  const filtering = query.trim() !== "" || risk !== "all" || source !== "all";

  return (
    <Card className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "result" : "results"}
          {limit && filtered.length > limit ? ` (showing ${limit})` : ""}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_170px_170px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search file name, verdict or source"
            aria-label="Search analyses"
            className="pl-9"
          />
        </div>
        <Select value={risk} onValueChange={(v) => setRisk(v as RiskLevel | "all")}>
          <SelectTrigger aria-label="Filter by risk">
            <SelectValue placeholder="Risk" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All risk levels</SelectItem>
            {RISK_ORDER.map((r) => (
              <SelectItem key={r} value={r}>
                {RISK_LABELS[r]} risk
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={source} onValueChange={(v) => setSource(v as SourceType | "all")}>
          <SelectTrigger aria-label="Filter by source type">
            <SelectValue placeholder="Source" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sources</SelectItem>
            {SOURCE_ORDER.map((s) => (
              <SelectItem key={s} value={s}>
                {SOURCE_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border py-10 text-center">
          <FileAudio className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">{filtering ? "No analyses match your filters" : "Nothing here yet"}</p>
          <p className="max-w-sm text-xs text-muted-foreground">{filtering ? "Try a different search or clear the filters." : emptyHint}</p>
          {filtering && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery("");
                setRisk("all");
                setSource("all");
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {visible.map((record) => {
            const meta = VERDICTS[record.result.verdict];
            return (
              <li key={record.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <FileAudio className="h-5 w-5 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{record.fileName}</p>
                    <p className="text-xs text-muted-foreground">
                      {SOURCE_LABELS[record.source]} · {format(new Date(record.createdAt), "MMM d, HH:mm")}
                      {record.mode === "demo" && <span className="ml-2 rounded bg-warning/15 px-1.5 py-0.5 font-medium text-warning">Demo</span>}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:justify-end">
                  <div className="text-right">
                    <p className="text-sm font-semibold text-foreground">{meta.label}</p>
                    <p className="text-xs tabular-nums text-muted-foreground">
                      {record.result.confidence}% conf · risk {record.result.riskScore}
                    </p>
                  </div>
                  <RiskBadge risk={riskOf(record)} />
                  <div className="flex items-center">
                    <Button variant="ghost" size="icon" aria-label={record.saved ? "Remove from saved reports" : "Save report"} aria-pressed={record.saved} onClick={() => toggleSaved(record.id)}>
                      <Star className={cn("h-4 w-4", record.saved && "fill-current text-warning")} />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Download report" onClick={() => downloadReport(record)}>
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Delete analysis" onClick={() => remove(record.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
};

export default AnalysisHistory;
