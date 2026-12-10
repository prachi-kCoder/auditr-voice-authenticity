/**
 * Demo engine: produces realistic, clearly-labelled SIMULATED results for each
 * of the five verdict tiers. Nothing here inspects audio. The output is seeded
 * from the file's name and size, so the same file always gives the same demo
 * result, and a scenario can be forced to preview any tier.
 *
 * Real results come from `live.ts`; every result carries `mode` so the UI can
 * never present a simulation as a real analysis.
 */
import {
  AuthenticityResult,
  Signal,
  SourceType,
  VERDICT_ORDER,
  VERDICTS,
  VerdictKey,
  Visuals,
  clamp,
  clampToVerdictBand,
  computeRiskScore,
  qualityLabel,
  recommendationFor,
} from "./model";

export function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rng = () => number;
const between = (rng: Rng, lo: number, hi: number) => lo + rng() * (hi - lo);
const pick = <T,>(rng: Rng, items: T[]): T => items[Math.floor(rng() * items.length)];

/** Relative likelihood of each tier when no scenario is forced. */
const WEIGHTS: Record<VerdictKey, number> = {
  authentic: 30,
  likely_authentic: 25,
  suspicious: 20,
  likely_synthetic: 15,
  synthetic: 10,
};

/** Confidence (in the verdict) and signal-quality ranges per tier. */
const PROFILE: Record<VerdictKey, { confidence: [number, number]; quality: [number, number] }> = {
  authentic: { confidence: [91, 98], quality: [72, 95] },
  likely_authentic: { confidence: [73, 88], quality: [58, 85] },
  suspicious: { confidence: [51, 68], quality: [35, 65] },
  likely_synthetic: { confidence: [74, 89], quality: [50, 80] },
  synthetic: { confidence: [91, 99], quality: [55, 90] },
};

const SUMMARY: Record<VerdictKey, string> = {
  authentic:
    "The recording has the natural irregularities of a live human speaker: organic breathing, varied pitch and a full, naturally rolling-off spectrum. No synthesis artefacts were found.",
  likely_authentic:
    "The voice is consistent with a live human speaker. A few minor irregularities, typical of phone or messaging-app compression, were noted but none point to synthesis.",
  suspicious:
    "The recording mixes natural and unusual characteristics. Some features are more uniform than typical speech, but audio quality limits how certain this assessment can be.",
  likely_synthetic:
    "Several independent indicators point to generated or heavily manipulated speech, including reduced pitch variation and an unusual energy distribution in the upper spectrum.",
  synthetic:
    "The recording shows consistent markers of machine-generated speech across spectral, prosodic and temporal checks, with none of the micro-variations expected from a live speaker.",
};

const EXPLANATION_LEAD: Record<VerdictKey, string> = {
  authentic: "Classified as authentic because the indicators below agree with live human speech.",
  likely_authentic: "Classified as likely authentic: the evidence favours a live speaker with small caveats.",
  suspicious: "Classified as suspicious because the evidence is mixed and does not clearly favour either outcome.",
  likely_synthetic: "Classified as likely synthetic because multiple independent indicators agree.",
  synthetic: "Classified as synthetic because every major check agrees on a generated voice.",
};

const SIGNAL_POOL: Record<VerdictKey, (rng: Rng) => Signal[]> = {
  authentic: () => [
    { label: "Natural breathing and pauses", detail: "Irregular, speaker-like pauses and audible breaths.", severity: "info" },
    { label: "Organic pitch variation", detail: "Micro-variations in pitch typical of a live voice.", severity: "info" },
    { label: "Full-band spectrum", detail: "Smooth high-frequency roll-off with no band anomalies.", severity: "info" },
    { label: "Consistent room acoustics", detail: "Background and reverberation stay stable throughout.", severity: "info" },
  ],
  likely_authentic: () => [
    { label: "Natural pitch variation", detail: "Pitch movement is within normal human range.", severity: "info" },
    { label: "Plausible breathing pattern", detail: "Pauses and breaths look speaker-generated.", severity: "info" },
    {
      label: "Mild codec compression",
      detail: "Compression artefacts typical of phone or voice-note codecs; not indicative of synthesis.",
      severity: "warn",
    },
    { label: "Stable background noise", detail: "Noise floor is consistent across phrases.", severity: "info" },
  ],
  suspicious: (rng) => [
    { label: "Unusually steady pitch", detail: "Pitch is more stable than typical conversational speech.", severity: "warn" },
    {
      label: "Spectral discontinuity",
      detail: `A short discontinuity near ${between(rng, 1.2, 3.4).toFixed(1)} s could be an edit or codec glitch.`,
      severity: "warn",
    },
    { label: "Heavy compression", detail: "Strong compression limits how conclusive the analysis can be.", severity: "warn" },
    { label: "Natural breathing present", detail: "Some speaker-like pauses were detected.", severity: "info" },
  ],
  likely_synthetic: (rng) => [
    { label: "Reduced pitch micro-variation", detail: "Pitch contour is smoother than live speech.", severity: "alert" },
    { label: "Band energy anomaly", detail: "Unusual energy concentration between 4 and 6 kHz.", severity: "alert" },
    { label: "Unnatural silence gaps", detail: "Pauses are too clean and evenly spaced.", severity: "warn" },
    {
      label: "Phrase-boundary artefacts",
      detail: `Noise-floor shifts at phrase boundaries, notably near ${between(rng, 1.4, 3.2).toFixed(1)} s.`,
      severity: "warn",
    },
  ],
  synthetic: (rng) => [
    { label: "No breath or mouth noise", detail: "Expected human articulation sounds are absent.", severity: "alert" },
    { label: "Vocoder-like harmonics", detail: "Periodic spectral structure consistent with neural voice generation.", severity: "alert" },
    { label: "Over-smooth pitch contour", detail: "Pitch lacks natural micro-variation.", severity: "alert" },
    {
      label: "Abrupt noise-floor resets",
      detail: `Background noise resets abruptly near ${between(rng, 1.4, 3.2).toFixed(1)} s, consistent with spliced or generated segments.`,
      severity: "alert",
    },
  ],
};

const QUALITY_NOTES = {
  Excellent: "Clean, full-bandwidth signal with low noise. Highly suitable for analysis.",
  Good: "Clear signal with minor noise or compression. Suitable for analysis.",
  Fair: "Noticeable noise or compression. Results are usable but less certain.",
  Poor: "Very noisy or heavily compressed signal. Treat results with extra caution.",
} as const;

const SYNTH_TYPES = ["Text-to-Speech", "Voice Cloning", "Voice Conversion"];

export function pickVerdict(rng: Rng): VerdictKey {
  const total = VERDICT_ORDER.reduce((sum, key) => sum + WEIGHTS[key], 0);
  let roll = rng() * total;
  for (const key of VERDICT_ORDER) {
    roll -= WEIGHTS[key];
    if (roll < 0) return key;
  }
  return "authentic";
}

const SPECTRAL_HUMAN = [20, 45, 60, 55, 40, 30, 25, 20, 15];
const SPECTRAL_SYNTH = [25, 55, 70, 68, 85, 82, 78, 30, 20];
const TEMPORAL_HUMAN = [30, 65, 70, 55, 60, 45, 50];
const TEMPORAL_SYNTH = [45, 70, 72, 71, 70, 68, 69];

/** Chart data that blends from "human" to "synthetic" shaped curves by probability. */
export function demoVisuals(probability: number, rng: Rng): Visuals {
  const t = clamp(probability / 100, 0, 1);
  const mix = (human: number, synth: number) => Math.round(human * (1 - t) + synth * t + between(rng, -3, 3));
  return {
    spectral: SPECTRAL_HUMAN.map((h, i) => ({ frequency: i * 1000, amplitude: Math.max(0, mix(h, SPECTRAL_SYNTH[i])) })),
    temporal: TEMPORAL_HUMAN.map((h, i) => ({ time: i * 0.5, energy: Math.max(0, mix(h, TEMPORAL_SYNTH[i])) })),
  };
}

export interface DemoInput {
  fileName?: string;
  sizeBytes?: number;
  source: SourceType;
  /** Force a specific tier (used by the scenario picker). */
  scenario?: VerdictKey;
}

export function generateDemoResult(input: DemoInput): AuthenticityResult {
  const seed = hashSeed(`${input.fileName ?? "sample"}:${input.sizeBytes ?? 0}:${input.scenario ?? ""}`);
  const rng = mulberry32(seed);

  const verdict = input.scenario ?? pickVerdict(rng);
  const meta = VERDICTS[verdict];
  const profile = PROFILE[verdict];

  const deepfakeProbability = clampToVerdictBand(verdict, between(rng, meta.probabilityBand[0], meta.probabilityBand[1]));
  const confidence = Math.round(between(rng, profile.confidence[0], profile.confidence[1]) * 10) / 10;
  const qualityScore = Math.round(between(rng, profile.quality[0], profile.quality[1]));
  const label = qualityLabel(qualityScore);

  const signals = SIGNAL_POOL[verdict](rng);
  const keyFactors = signals
    .filter((s) => s.severity !== "info" || meta.risk === "low")
    .slice(0, 3)
    .map((s) => s.label.toLowerCase());

  const isSynthetic = meta.risk === "high" || meta.risk === "critical";

  return {
    verdict,
    riskScore: computeRiskScore(verdict, deepfakeProbability, qualityScore),
    deepfakeProbability,
    confidence,
    authenticityScore: clamp(100 - deepfakeProbability, 1, 99),
    signalQuality: { score: qualityScore, label, notes: QUALITY_NOTES[label] },
    summary: SUMMARY[verdict],
    explanation: `${EXPLANATION_LEAD[verdict]} Key factors: ${keyFactors.join("; ")}.`,
    recommendation: recommendationFor(verdict, input.source),
    signals,
    attribution: isSynthetic
      ? { type: pick(rng, SYNTH_TYPES), likelihood: Math.round(between(rng, 60, 92) * 10) / 10 }
      : undefined,
    visuals: demoVisuals(deepfakeProbability, rng),
    mode: "demo",
    latencyMs: Math.round(between(rng, 280, 880)),
  };
}

const SCENARIO_BLURBS: Record<VerdictKey, string> = {
  authentic: "Natural speech, very high confidence",
  likely_authentic: "Human voice with minor compression",
  suspicious: "Mixed signals, low confidence",
  likely_synthetic: "Multiple synthesis indicators",
  synthetic: "Clear machine-generated markers",
};

/** Scenario picker entries, with the confidence range each outcome produces. */
export const DEMO_SCENARIOS: Array<{ key: VerdictKey; blurb: string; confidence: [number, number] }> = VERDICT_ORDER.map(
  (key) => ({ key, blurb: SCENARIO_BLURBS[key], confidence: PROFILE[key].confidence }),
);

/** Sample file names for pre-filled dashboard data. */
const SAMPLE_FILES: Array<{ name: string; source: SourceType }> = [
  { name: "unknown-caller-bank.m4a", source: "live_call" },
  { name: "ceo-urgent-transfer.wav", source: "live_call" },
  { name: "delivery-agent-call.mp3", source: "live_call" },
  { name: "family-voice-note.aac", source: "voice_note" },
  { name: "whatsapp-ptt-0412.m4a", source: "voice_note" },
  { name: "friend-asks-for-money.mp3", source: "voice_note" },
  { name: "candidate-screening-01.wav", source: "upload" },
  { name: "candidate-screening-02.wav", source: "upload" },
  { name: "celebrity-endorsement-clip.mp3", source: "upload" },
  { name: "mic-check-recording", source: "recording" },
  { name: "q4-support-calls-batch.wav", source: "batch" },
  { name: "vendor-verification.m4a", source: "live_call" },
];

export interface SampleRecordInput {
  source: SourceType;
  fileName: string;
  fileSizeBytes: number;
  createdAt: Date;
  result: AuthenticityResult;
}

/** Deterministic demo history spread over the last 13 days, for previewing the dashboard. */
export function generateSampleHistory(count = 24, now: Date = new Date()): SampleRecordInput[] {
  const rng = mulberry32(20261210);
  return Array.from({ length: count }, (_, i) => {
    const file = SAMPLE_FILES[i % SAMPLE_FILES.length];
    const fileName = i < SAMPLE_FILES.length ? file.name : file.name.replace(/(\.\w+)?$/, `-${i}$1`);
    const createdAt = new Date(now);
    createdAt.setDate(createdAt.getDate() - Math.floor(rng() * 13));
    createdAt.setHours(8 + Math.floor(rng() * 11), Math.floor(rng() * 60), 0, 0);
    if (createdAt > now) createdAt.setTime(now.getTime() - 60_000);
    const sizeBytes = Math.round(between(rng, 80_000, 4_000_000));
    return {
      source: file.source,
      fileName,
      fileSizeBytes: sizeBytes,
      createdAt,
      result: generateDemoResult({ fileName, sizeBytes, source: file.source }),
    };
  });
}
