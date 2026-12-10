import { useCallback, useEffect, useRef, useState } from "react";
import { AnalysisRecord, historyStore } from "@/lib/analysis/history";
import { AnalysisError, ProgressUpdate, analyzeAudio } from "@/lib/analysis/service";
import { AuthenticityResult, SourceType, VerdictKey } from "@/lib/analysis/model";

export type RunStatus = "idle" | "running" | "done" | "error";

export interface RunOptions {
  source: SourceType;
  fileName: string;
  /** Demo only: force a specific outcome (sample picker). */
  scenario?: VerdictKey;
}

/**
 * Runs one analysis at a time for a page: tracks progress, supports cancel,
 * and records each completed result (scores only, never audio) in the history.
 */
export function useAnalysisRunner() {
  const [status, setStatus] = useState<RunStatus>("idle");
  const [progress, setProgress] = useState<ProgressUpdate | null>(null);
  const [result, setResult] = useState<AuthenticityResult | null>(null);
  const [record, setRecord] = useState<AnalysisRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const run = useCallback(async (input: Blob | null, options: RunOptions) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setStatus("running");
    setError(null);
    setResult(null);
    setRecord(null);
    setProgress({ stage: "preparing", percent: 0, label: "Preparing audio" });

    try {
      const next = await analyzeAudio(input, {
        source: options.source,
        scenario: options.scenario,
        signal: controller.signal,
        onProgress: (update) => {
          if (!controller.signal.aborted) setProgress(update);
        },
      });
      if (controller.signal.aborted) return null;
      setRecord(
        historyStore.add({
          source: options.source,
          fileName: options.fileName,
          fileSizeBytes: input?.size,
          result: next,
        }),
      );
      setResult(next);
      setStatus("done");
      return next;
    } catch (caught) {
      if (caught instanceof AnalysisError && caught.code === "aborted") {
        setStatus("idle");
        return null;
      }
      setError(
        caught instanceof AnalysisError
          ? caught.message
          : "Something went wrong while analyzing this audio. Please try again.",
      );
      setStatus("error");
      return null;
    }
  }, []);

  const cancel = useCallback(() => controllerRef.current?.abort(), []);

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    setStatus("idle");
    setProgress(null);
    setResult(null);
    setRecord(null);
    setError(null);
  }, []);

  return { status, progress, result, record, error, isRunning: status === "running", run, cancel, reset };
}
