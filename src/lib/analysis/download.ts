import type { AnalysisRecord } from "./history";
import { buildReport } from "./insights";

/** Download one analysis as a JSON report (scores and metadata only, never audio). */
export function downloadReport(record: AnalysisRecord): void {
  const blob = new Blob([JSON.stringify(buildReport(record), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `auditr-report-${record.id}.json`;
  link.click();
  URL.revokeObjectURL(url);
}
