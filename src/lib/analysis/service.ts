/**
 * Single entry point for analysing audio. Pages never talk to the demo engine
 * or the live API directly: they call `analyzeAudio` and get an
 * `AuthenticityResult` whose `mode` says where it came from.
 */
import { generateDemoResult } from "./demo";
import { AnalysisError, liveApiBase, mapApiResponse, postAudio } from "./live";
import { getAnalysisMode } from "./mode";
import { AnalysisMode, AuthenticityResult, SourceType, VerdictKey } from "./model";

export type ProgressStage = "preparing" | "uploading" | "extracting" | "scoring" | "done";

export interface ProgressUpdate {
  stage: ProgressStage;
  /** 0-100 */
  percent: number;
  label: string;
}

export interface AnalyzeOptions {
  source: SourceType;
  /** Demo only: force a specific outcome tier (used by the sample picker). */
  scenario?: VerdictKey;
  signal?: AbortSignal;
  onProgress?: (update: ProgressUpdate) => void;
  /** Override the active mode (mainly for tests). */
  mode?: AnalysisMode;
  /** Demo only: total simulated duration in ms. */
  demoDurationMs?: number;
}

const STAGE_LABELS: Record<ProgressStage, string> = {
  preparing: "Preparing audio",
  uploading: "Uploading audio",
  extracting: "Extracting voice features",
  scoring: "Scoring deepfake indicators",
  done: "Analysis complete",
};

const update = (stage: ProgressStage, percent: number): ProgressUpdate => ({
  stage,
  percent: Math.round(percent),
  label: STAGE_LABELS[stage],
});

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new AnalysisError("aborted", "Analysis cancelled."));
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new AnalysisError("aborted", "Analysis cancelled."));
      },
      { once: true },
    );
  });

/** Simulated progress for demo mode. Nothing is uploaded; this only paces the UI. */
async function runDemoProgress(options: AnalyzeOptions) {
  const total = options.demoDurationMs ?? 2600;
  if (total <= 0) return;
  const tick = 100;
  const steps = Math.max(1, Math.round(total / tick));
  for (let i = 1; i <= steps; i++) {
    await sleep(total / steps, options.signal);
    const pct = (i / steps) * 100;
    const stage = pct < 25 ? "preparing" : pct < 70 ? "extracting" : "scoring";
    options.onProgress?.(update(stage, Math.min(pct, 99)));
  }
}

const fileNameOf = (input: Blob | null) => (input && "name" in input ? String((input as File).name) : undefined);

export async function analyzeAudio(input: Blob | null, options: AnalyzeOptions): Promise<AuthenticityResult> {
  const mode = options.mode ?? getAnalysisMode();

  if (mode === "demo") {
    options.onProgress?.(update("preparing", 0));
    await runDemoProgress(options);
    const result = generateDemoResult({
      fileName: fileNameOf(input),
      sizeBytes: input?.size,
      source: options.source,
      scenario: options.scenario,
    });
    options.onProgress?.(update("done", 100));
    return result;
  }

  const base = liveApiBase();
  if (!base) throw new AnalysisError("not_configured", "Live analysis isn't configured for this deployment.");
  if (!input) throw new AnalysisError("invalid_response", "No audio was provided.");

  const path = options.source === "live_call" ? "/v1/screen" : "/v1/analyze";
  const form = new FormData();
  form.append("file", input, fileNameOf(input) ?? "recording");

  const started = performance.now();
  options.onProgress?.(update("uploading", 0));
  const body = await postAudio(`${base}${path}`, form, {
    signal: options.signal,
    onUploadProgress: (fraction) => {
      // Upload is the first 60% of the bar; the rest is the service working.
      options.onProgress?.(fraction >= 1 ? update("scoring", 70) : update("uploading", fraction * 60));
    },
  });
  const result = mapApiResponse(body, { source: options.source, latencyMs: Math.round(performance.now() - started) });
  options.onProgress?.(update("done", 100));
  return result;
}

export { AnalysisError };
