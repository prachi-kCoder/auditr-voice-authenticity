/**
 * Adapters that feed the unified `AuthenticityResult` into the pre-existing
 * Single-analysis (`AnalysisData`) and Batch (`BatchAnalysisData`) components,
 * so those screens keep their UI while sharing one analysis service.
 */
import type { AnalysisData } from "@/components/AnalysisResult";
import type { BatchAnalysisData } from "@/components/BatchAnalyzer";
import { AuthenticityResult, VERDICTS, RiskLevel } from "./model";

export function toAnalysisData(result: AuthenticityResult): AnalysisData {
  const meta = VERDICTS[result.verdict];
  const isAuthentic = meta.risk === "low";
  const synthetic = meta.risk === "high" || meta.risk === "critical";

  return {
    isAuthentic,
    confidence: result.confidence,
    details: `${result.summary} ${result.explanation}`,
    sourceAttribution: {
      type: synthetic ? (result.attribution?.type ?? "Synthetic speech") : "Human Voice",
      vendor: synthetic ? "Not identified" : "N/A",
      likelihood: synthetic ? (result.attribution?.likelihood ?? result.deepfakeProbability) : result.authenticityScore,
    },
    acousticEnvironment: {
      qualityScore: result.signalQuality ? Math.round(result.signalQuality.score) / 10 : 0,
      backgroundNoise: result.signalQuality?.notes ?? "Signal quality not reported",
      artifacts: result.signals.filter((s) => s.severity === "warn").map((s) => s.label),
      manipulationPoints: result.signals.filter((s) => s.severity === "alert").map((s) => s.label),
    },
    spectralData: result.visuals?.spectral ?? [],
    temporalData: result.visuals?.temporal ?? [],
    verdictLabel: meta.label,
    verdictDescription: meta.headline,
    tone: meta.tone,
    recommendation: result.recommendation,
    mode: result.mode,
    hasSignalQuality: result.signalQuality != null,
  };
}

const THREAT_BY_RISK: Record<RiskLevel, BatchAnalysisData["threatLevel"]> = {
  low: "low",
  medium: "medium",
  high: "high",
  critical: "critical",
};

export function toBatchData(result: AuthenticityResult, file: { name: string; size: number }): BatchAnalysisData {
  const meta = VERDICTS[result.verdict];
  const synthetic = meta.risk === "high" || meta.risk === "critical";
  return {
    fileName: file.name,
    fileSize: file.size,
    isAuthentic: meta.risk === "low",
    confidence: result.confidence,
    processingTime: result.latencyMs / 1000,
    sourceAttribution: {
      type: synthetic ? (result.attribution?.type ?? "Synthetic speech") : "Human Voice",
      confidence: synthetic ? (result.attribution?.likelihood ?? result.deepfakeProbability) : result.authenticityScore,
      vendor: synthetic ? "Not identified" : "N/A",
    },
    threatLevel: THREAT_BY_RISK[meta.risk],
  };
}
