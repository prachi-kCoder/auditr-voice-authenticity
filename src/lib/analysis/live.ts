/**
 * Live provider: sends audio to a real Auditr analysis service.
 *
 * Written against the contract documented in `src/pages/ApiDocs.tsx`
 * (`POST /v1/screen` for quick screening, `POST /v1/analyze` for full
 * analysis, multipart field `file`). That contract has NOT been verified
 * against a running service, because none exists in this repository, so
 * anything the service doesn't send is left absent rather than invented.
 *
 * Security: this runs in the browser, so never put an API key in a VITE_
 * variable. Point VITE_AUDITR_API_URL at a service (or a server-side proxy such
 * as an edge function) that holds credentials itself.
 */
import {
  AuthenticityResult,
  Signal,
  SourceType,
  VERDICTS,
  VERDICT_ORDER,
  VerdictKey,
  clamp,
  clampToVerdictBand,
  computeRiskScore,
  qualityLabel,
  recommendationFor,
} from "./model";

export type AnalysisErrorCode =
  | "not_configured"
  | "network"
  | "timeout"
  | "rejected"
  | "too_large"
  | "rate_limited"
  | "server"
  | "invalid_response"
  | "aborted";

export class AnalysisError extends Error {
  code: AnalysisErrorCode;
  constructor(code: AnalysisErrorCode, message: string) {
    super(message);
    this.name = "AnalysisError";
    this.code = code;
  }
}

/** Base URL of the analysis service, or "" when live analysis isn't configured. */
export function liveApiBase(): string {
  const raw = import.meta.env?.VITE_AUDITR_API_URL;
  return typeof raw === "string" ? raw.trim().replace(/\/+$/, "") : "";
}

/** Accepts a 0-1 fraction or a 0-100 percentage. A bare `1` is read as 100%. */
function normalizeScore(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return undefined;
  return value <= 1 ? value * 100 : Math.min(value, 100);
}

function normalizeVerdict(value: unknown): VerdictKey | undefined {
  if (typeof value !== "string") return undefined;
  const key = value.trim().toLowerCase().replace(/[\s-]+/g, "_") as VerdictKey;
  return VERDICT_ORDER.includes(key) ? key : undefined;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function flaggedRegionSignals(body: Record<string, unknown>, severity: Signal["severity"]): Signal[] {
  const xai = body.xai;
  if (!isRecord(xai) || !Array.isArray(xai.flagged_regions)) return [];
  const signals: Signal[] = [];
  for (const region of xai.flagged_regions.slice(0, 6)) {
    if (!isRecord(region) || typeof region.reason !== "string") continue;
    const start = typeof region.start_ms === "number" ? region.start_ms / 1000 : undefined;
    const end = typeof region.end_ms === "number" ? region.end_ms / 1000 : undefined;
    const when = start != null && end != null ? `${start.toFixed(1)}–${end.toFixed(1)} s` : "Time not reported";
    signals.push({ label: region.reason, detail: when, severity });
  }
  return signals;
}

/** Convert a service response into an AuthenticityResult. Throws `invalid_response` if unusable. */
export function mapApiResponse(
  body: unknown,
  context: { source: SourceType; latencyMs: number },
): AuthenticityResult {
  if (!isRecord(body)) throw new AnalysisError("invalid_response", "The analysis service returned an unreadable response.");

  const verdict = normalizeVerdict(body.verdict);
  const confidence = normalizeScore(body.confidence);
  if (!verdict || confidence == null) {
    throw new AnalysisError("invalid_response", "The analysis service response was missing a verdict or confidence.");
  }

  const meta = VERDICTS[verdict];
  // The documented contract only guarantees a verdict + confidence in that verdict, so
  // when no explicit probability is sent we derive it from the verdict's direction.
  const derived = meta.risk === "low" ? 100 - confidence : meta.risk === "medium" ? 50 : confidence;
  const probability = clampToVerdictBand(verdict, normalizeScore(body.deepfake_probability) ?? derived);

  const qualityScore = normalizeScore(body.signal_quality);
  const signals = flaggedRegionSignals(body, meta.risk === "critical" || meta.risk === "high" ? "alert" : "warn");

  const summary =
    typeof body.summary === "string" && body.summary.trim()
      ? body.summary.trim()
      : `The analysis service classified this audio as ${meta.label.toLowerCase()} with ${Math.round(confidence)}% confidence.`;

  const explanation = signals.length
    ? `Flagged by the service: ${signals.map((s) => s.label.toLowerCase()).join("; ")}.`
    : meta.risk === "low"
      ? "The service did not flag any suspicious regions."
      : "The service did not report which regions drove this verdict.";

  return {
    verdict,
    riskScore: computeRiskScore(verdict, probability, qualityScore),
    deepfakeProbability: probability,
    confidence: Math.round(confidence * 10) / 10,
    authenticityScore: clamp(Math.round(100 - probability), 1, 99),
    signalQuality:
      qualityScore == null
        ? undefined
        : {
            score: Math.round(qualityScore),
            label: qualityLabel(qualityScore),
            notes: "Signal quality as reported by the analysis service.",
          },
    summary,
    explanation,
    recommendation: recommendationFor(verdict, context.source),
    signals,
    mode: "live",
    latencyMs: typeof body.latency_ms === "number" ? Math.round(body.latency_ms) : context.latencyMs,
  };
}

interface PostOptions {
  signal?: AbortSignal;
  /** 0-1 fraction of the request body that has been sent. */
  onUploadProgress?: (fraction: number) => void;
  timeoutMs?: number;
}

/** POST multipart form data with real upload progress (fetch can't report upload progress). */
export function postAudio(url: string, form: FormData, options: PostOptions = {}): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.responseType = "json";
    xhr.timeout = options.timeoutMs ?? 60_000;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) options.onUploadProgress?.(event.loaded / event.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve(xhr.response);
      if (xhr.status === 401 || xhr.status === 403)
        return reject(new AnalysisError("rejected", "The analysis service refused this request."));
      if (xhr.status === 413) return reject(new AnalysisError("too_large", "This audio file is too large for the service."));
      if (xhr.status === 429)
        return reject(new AnalysisError("rate_limited", "Too many requests. Please wait a moment and try again."));
      reject(new AnalysisError("server", "The analysis service had a problem. Please try again."));
    };
    xhr.onerror = () =>
      reject(new AnalysisError("network", "Couldn't reach the analysis service. Check your connection and try again."));
    xhr.ontimeout = () => reject(new AnalysisError("timeout", "The analysis took too long. Please try again."));
    xhr.onabort = () => reject(new AnalysisError("aborted", "Analysis cancelled."));

    if (options.signal) {
      if (options.signal.aborted) return reject(new AnalysisError("aborted", "Analysis cancelled."));
      options.signal.addEventListener("abort", () => xhr.abort(), { once: true });
    }
    xhr.send(form);
  });
}
