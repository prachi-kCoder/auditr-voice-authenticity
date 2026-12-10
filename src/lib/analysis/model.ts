/**
 * Shared analysis model used by every Auditr analysis surface (Live Call
 * Screening, Voice Note Verification, the dashboard and the history store).
 *
 * The five verdict tiers are the single source of truth: risk level, colour
 * tone, probability band and wording all derive from them, so the UI, the
 * filters and the charts can never disagree about what a result means.
 */

export type VerdictKey =
  | "authentic"
  | "likely_authentic"
  | "suspicious"
  | "likely_synthetic"
  | "synthetic";

export type RiskLevel = "low" | "medium" | "high" | "critical";
export type SourceType = "live_call" | "voice_note" | "upload" | "recording" | "batch";
/** `demo` = simulated sample output. `live` = produced by a connected Auditr service. */
export type AnalysisMode = "demo" | "live";
export type Tone = "success" | "warning" | "danger";
export type SignalSeverity = "info" | "warn" | "alert";
export type QualityLabel = "Poor" | "Fair" | "Good" | "Excellent";

export interface Signal {
  label: string;
  detail: string;
  severity: SignalSeverity;
}

export interface SignalQuality {
  /** 0-100 */
  score: number;
  label: QualityLabel;
  notes: string;
}

export interface Visuals {
  spectral: Array<{ frequency: number; amplitude: number }>;
  temporal: Array<{ time: number; energy: number }>;
}

export interface AuthenticityResult {
  verdict: VerdictKey;
  /** 0-100, higher = riskier to trust. Always consistent with the verdict's risk level. */
  riskScore: number;
  /** 0-100 */
  deepfakeProbability: number;
  /** 0-100: how confident the engine is in `verdict`. */
  confidence: number;
  /** 0-100 speaker authenticity (the complement of deepfake probability). */
  authenticityScore: number;
  /** Absent when the analysis service did not report it; never invented. */
  signalQuality?: SignalQuality;
  summary: string;
  explanation: string;
  recommendation: string;
  signals: Signal[];
  attribution?: { type: string; likelihood: number };
  /** Chart data. Transient: stripped before a result is persisted. */
  visuals?: Visuals;
  mode: AnalysisMode;
  latencyMs: number;
}

export interface VerdictMeta {
  key: VerdictKey;
  label: string;
  shortLabel: string;
  risk: RiskLevel;
  tone: Tone;
  /** Deepfake probability range (inclusive) that maps to this verdict. */
  probabilityBand: [number, number];
  headline: string;
}

export const VERDICT_ORDER: VerdictKey[] = [
  "authentic",
  "likely_authentic",
  "suspicious",
  "likely_synthetic",
  "synthetic",
];

export const VERDICTS: Record<VerdictKey, VerdictMeta> = {
  authentic: {
    key: "authentic",
    label: "Authentic Voice",
    shortLabel: "Authentic",
    risk: "low",
    tone: "success",
    probabilityBand: [1, 14],
    headline: "This audio appears to be genuine human speech",
  },
  likely_authentic: {
    key: "likely_authentic",
    label: "Likely Authentic",
    shortLabel: "Likely authentic",
    risk: "low",
    tone: "success",
    probabilityBand: [15, 34],
    headline: "This audio is probably genuine, with minor irregularities",
  },
  suspicious: {
    key: "suspicious",
    label: "Suspicious",
    shortLabel: "Suspicious",
    risk: "medium",
    tone: "warning",
    probabilityBand: [35, 59],
    headline: "Some indicators warrant caution before you trust this audio",
  },
  likely_synthetic: {
    key: "likely_synthetic",
    label: "Likely Synthetic",
    shortLabel: "Likely synthetic",
    risk: "high",
    tone: "danger",
    probabilityBand: [60, 84],
    headline: "This audio shows strong signs of AI generation or manipulation",
  },
  synthetic: {
    key: "synthetic",
    label: "Synthetic",
    shortLabel: "Synthetic",
    risk: "critical",
    tone: "danger",
    probabilityBand: [85, 99],
    headline: "This audio is almost certainly AI-generated",
  },
};

export const RISK_ORDER: RiskLevel[] = ["low", "medium", "high", "critical"];

/** Risk-score range (inclusive) for each risk level. */
export const RISK_BANDS: Record<RiskLevel, [number, number]> = {
  low: [0, 29],
  medium: [30, 59],
  high: [60, 79],
  critical: [80, 100],
};

export const RISK_LABELS: Record<RiskLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const SOURCE_LABELS: Record<SourceType, string> = {
  live_call: "Live call",
  voice_note: "Voice note",
  upload: "File upload",
  recording: "Recording",
  batch: "Batch",
};

export const SOURCE_ORDER: SourceType[] = ["live_call", "voice_note", "upload", "recording", "batch"];

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export function verdictFromProbability(probability: number): VerdictKey {
  if (probability < 15) return "authentic";
  if (probability < 35) return "likely_authentic";
  if (probability < 60) return "suspicious";
  if (probability < 85) return "likely_synthetic";
  return "synthetic";
}

export function confidenceLabel(confidence: number): "High" | "Medium" | "Low" {
  if (confidence >= 85) return "High";
  if (confidence >= 65) return "Medium";
  return "Low";
}

export function qualityLabel(score: number): QualityLabel {
  if (score >= 80) return "Excellent";
  if (score >= 60) return "Good";
  if (score >= 40) return "Fair";
  return "Poor";
}

/** Anything above "low" risk deserves the user's attention. */
export function isFlagged(verdict: VerdictKey): boolean {
  return VERDICTS[verdict].risk !== "low";
}

/**
 * Risk score blends deepfake probability with how poor the signal was (a poor
 * signal makes the verdict less trustworthy), then is clamped into the band of
 * the verdict's risk level so the number can never contradict the label.
 */
export function computeRiskScore(verdict: VerdictKey, probability: number, qualityScore?: number): number {
  const base =
    qualityScore == null ? probability : 0.85 * probability + 0.15 * (100 - clamp(qualityScore, 0, 100));
  const [lo, hi] = RISK_BANDS[VERDICTS[verdict].risk];
  return clamp(Math.round(base), lo, hi);
}

export function clampToVerdictBand(verdict: VerdictKey, probability: number): number {
  const [lo, hi] = VERDICTS[verdict].probabilityBand;
  return clamp(Math.round(probability), lo, hi);
}

const CALL_ADVICE: Record<VerdictKey, string> = {
  authentic: "No action needed. The voice shows natural human characteristics.",
  likely_authentic:
    "Probably safe. For anything involving money or credentials, still confirm through a second channel.",
  suspicious:
    "Be cautious. Don't act on requests for money, codes or credentials until you confirm the caller through a number you already trust.",
  likely_synthetic:
    "Do not act on this request. End the call and reach the person on a number you already know and trust.",
  synthetic:
    "Treat this call as fraudulent. Share nothing, send nothing, end the call, and report it to your bank or security team.",
};

const MESSAGE_ADVICE: Record<VerdictKey, string> = {
  authentic: "No action needed. The voice shows natural human characteristics.",
  likely_authentic:
    "Probably genuine. If the message asks for money or sensitive details, confirm with the sender another way.",
  suspicious:
    "Be cautious. Verify with the sender through a different channel before acting on this recording.",
  likely_synthetic:
    "Do not act on this recording. Contact the supposed sender directly using details you already trust.",
  synthetic:
    "Treat this recording as fabricated. Don't forward it as genuine, and report it to the platform or your security team.",
};

export function recommendationFor(verdict: VerdictKey, source: SourceType): string {
  return source === "live_call" ? CALL_ADVICE[verdict] : MESSAGE_ADVICE[verdict];
}
