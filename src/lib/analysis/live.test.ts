import { afterEach, describe, expect, it, vi } from "vitest";
import { AnalysisError, liveApiBase, mapApiResponse } from "./live";
import { VERDICTS } from "./model";
import { analyzeAudio, ProgressUpdate } from "./service";

afterEach(() => vi.unstubAllEnvs());

describe("mapApiResponse (contract documented in ApiDocs)", () => {
  it("maps the documented /v1/analyze example", () => {
    const result = mapApiResponse(
      {
        id: "ana_8x7k2m",
        status: "complete",
        verdict: "SYNTHETIC",
        confidence: 0.952,
        xai: { flagged_regions: [{ start_ms: 1200, end_ms: 3400, reason: "Unnatural pitch transition" }] },
      },
      { source: "voice_note", latencyMs: 900 },
    );
    expect(result.mode).toBe("live");
    expect(result.verdict).toBe("synthetic");
    expect(result.confidence).toBe(95.2);
    expect(result.deepfakeProbability).toBeGreaterThanOrEqual(85);
    expect(result.signals).toEqual([
      { label: "Unnatural pitch transition", detail: "1.2–3.4 s", severity: "alert" },
    ]);
    // Not sent by the service, so it must not be invented.
    expect(result.signalQuality).toBeUndefined();
    expect(result.visuals).toBeUndefined();
  });

  it("maps the documented /v1/screen example and prefers the service's latency", () => {
    const result = mapApiResponse(
      { id: "scr_p3n9q1", verdict: "LIKELY_SYNTHETIC", confidence: 0.87, latency_ms: 340 },
      { source: "live_call", latencyMs: 1200 },
    );
    expect(result.verdict).toBe("likely_synthetic");
    expect(result.latencyMs).toBe(340);
    expect(result.recommendation).toMatch(/call/i);
  });

  it("derives probability from the verdict direction and keeps it inside the verdict band", () => {
    const authentic = mapApiResponse({ verdict: "likely_authentic", confidence: 0.9 }, { source: "upload", latencyMs: 1 });
    const [lo, hi] = VERDICTS.likely_authentic.probabilityBand;
    expect(authentic.deepfakeProbability).toBeGreaterThanOrEqual(lo);
    expect(authentic.deepfakeProbability).toBeLessThanOrEqual(hi);

    const explicit = mapApiResponse(
      { verdict: "suspicious", confidence: 60, deepfake_probability: 0.45, signal_quality: 0.7 },
      { source: "upload", latencyMs: 1 },
    );
    expect(explicit.deepfakeProbability).toBe(45);
    expect(explicit.signalQuality?.score).toBe(70);
  });

  it("accepts hyphenated verdicts and percentage-scale confidence", () => {
    const result = mapApiResponse({ verdict: "likely-synthetic", confidence: 87 }, { source: "upload", latencyMs: 1 });
    expect(result.verdict).toBe("likely_synthetic");
    expect(result.confidence).toBe(87);
  });

  it("rejects unusable responses instead of guessing", () => {
    const ctx = { source: "upload" as const, latencyMs: 1 };
    for (const bad of [null, "ok", [], {}, { verdict: "MAYBE", confidence: 0.9 }, { verdict: "synthetic" }]) {
      expect(() => mapApiResponse(bad, ctx)).toThrowError(AnalysisError);
    }
  });
});

describe("liveApiBase", () => {
  it("is empty when unset and trims trailing slashes when set", () => {
    vi.stubEnv("VITE_AUDITR_API_URL", "");
    expect(liveApiBase()).toBe("");
    vi.stubEnv("VITE_AUDITR_API_URL", " https://api.example.test// ");
    expect(liveApiBase()).toBe("https://api.example.test");
  });
});

describe("analyzeAudio", () => {
  it("returns a labelled demo result and reports progress ending at 100", async () => {
    const updates: ProgressUpdate[] = [];
    const result = await analyzeAudio(null, {
      source: "live_call",
      scenario: "likely_synthetic",
      mode: "demo",
      demoDurationMs: 0,
      onProgress: (u) => updates.push(u),
    });
    expect(result.mode).toBe("demo");
    expect(result.verdict).toBe("likely_synthetic");
    expect(updates.at(-1)).toMatchObject({ stage: "done", percent: 100 });
  });

  it("paces demo progress through all stages and can be cancelled", async () => {
    const stages = new Set<string>();
    await analyzeAudio(null, {
      source: "voice_note",
      mode: "demo",
      demoDurationMs: 300,
      onProgress: (u) => stages.add(u.stage),
    });
    expect([...stages]).toEqual(expect.arrayContaining(["preparing", "extracting", "scoring", "done"]));

    const controller = new AbortController();
    const pending = analyzeAudio(null, { source: "voice_note", mode: "demo", demoDurationMs: 5000, signal: controller.signal });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ code: "aborted" });
  });

  it("refuses live analysis when no service is configured", async () => {
    vi.stubEnv("VITE_AUDITR_API_URL", "");
    await expect(analyzeAudio(new Blob(["x"]), { source: "upload", mode: "live" })).rejects.toMatchObject({
      code: "not_configured",
    });
  });
});
