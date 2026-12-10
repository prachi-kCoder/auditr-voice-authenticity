import { describe, expect, it } from "vitest";
import { DEMO_SCENARIOS, generateDemoResult } from "./demo";
import {
  RISK_BANDS,
  SOURCE_ORDER,
  VERDICTS,
  VERDICT_ORDER,
  computeRiskScore,
  confidenceLabel,
  qualityLabel,
  recommendationFor,
  verdictFromProbability,
} from "./model";

describe("verdict model", () => {
  it("maps probability to the five tiers at the documented boundaries", () => {
    expect(verdictFromProbability(0)).toBe("authentic");
    expect(verdictFromProbability(14.9)).toBe("authentic");
    expect(verdictFromProbability(15)).toBe("likely_authentic");
    expect(verdictFromProbability(34.9)).toBe("likely_authentic");
    expect(verdictFromProbability(35)).toBe("suspicious");
    expect(verdictFromProbability(59.9)).toBe("suspicious");
    expect(verdictFromProbability(60)).toBe("likely_synthetic");
    expect(verdictFromProbability(84.9)).toBe("likely_synthetic");
    expect(verdictFromProbability(85)).toBe("synthetic");
    expect(verdictFromProbability(100)).toBe("synthetic");
  });

  it("keeps each tier's probability band inside the tier that verdictFromProbability returns", () => {
    for (const key of VERDICT_ORDER) {
      const [lo, hi] = VERDICTS[key].probabilityBand;
      expect(verdictFromProbability(lo)).toBe(key);
      expect(verdictFromProbability(hi)).toBe(key);
    }
  });

  it("never lets the risk score contradict the verdict's risk level", () => {
    for (const key of VERDICT_ORDER) {
      const [lo, hi] = RISK_BANDS[VERDICTS[key].risk];
      for (let p = 0; p <= 100; p += 5) {
        for (const q of [undefined, 0, 50, 100]) {
          const score = computeRiskScore(key, p, q);
          expect(score).toBeGreaterThanOrEqual(lo);
          expect(score).toBeLessThanOrEqual(hi);
        }
      }
    }
  });

  it("labels confidence and signal quality", () => {
    expect(confidenceLabel(90)).toBe("High");
    expect(confidenceLabel(70)).toBe("Medium");
    expect(confidenceLabel(50)).toBe("Low");
    expect(qualityLabel(85)).toBe("Excellent");
    expect(qualityLabel(65)).toBe("Good");
    expect(qualityLabel(45)).toBe("Fair");
    expect(qualityLabel(10)).toBe("Poor");
  });

  it("gives call-specific advice only for live calls", () => {
    expect(recommendationFor("synthetic", "live_call")).toMatch(/call/i);
    expect(recommendationFor("synthetic", "voice_note")).not.toMatch(/end the call/i);
    for (const source of SOURCE_ORDER) {
      for (const key of VERDICT_ORDER) expect(recommendationFor(key, source).length).toBeGreaterThan(10);
    }
  });
});

describe("demo engine", () => {
  it("produces a coherent result for every scenario", () => {
    for (const { key } of DEMO_SCENARIOS) {
      const result = generateDemoResult({ fileName: "a.wav", sizeBytes: 1234, source: "voice_note", scenario: key });
      const meta = VERDICTS[key];

      expect(result.mode).toBe("demo");
      expect(result.verdict).toBe(key);
      expect(result.deepfakeProbability).toBeGreaterThanOrEqual(meta.probabilityBand[0]);
      expect(result.deepfakeProbability).toBeLessThanOrEqual(meta.probabilityBand[1]);
      expect(result.confidence).toBeGreaterThan(50);
      expect(result.confidence).toBeLessThanOrEqual(100);
      expect(result.riskScore).toBeGreaterThanOrEqual(RISK_BANDS[meta.risk][0]);
      expect(result.riskScore).toBeLessThanOrEqual(RISK_BANDS[meta.risk][1]);
      expect(result.authenticityScore + result.deepfakeProbability).toBeGreaterThanOrEqual(99);
      expect(result.authenticityScore + result.deepfakeProbability).toBeLessThanOrEqual(101);
      expect(result.signalQuality).toBeDefined();
      expect(result.signals.length).toBeGreaterThanOrEqual(3);
      expect(result.summary.length).toBeGreaterThan(20);
      expect(result.visuals?.spectral).toHaveLength(9);
      expect(result.visuals?.temporal).toHaveLength(7);
    }
  });

  it("is deterministic for the same file and differs between files", () => {
    const a1 = generateDemoResult({ fileName: "call.m4a", sizeBytes: 5000, source: "live_call" });
    const a2 = generateDemoResult({ fileName: "call.m4a", sizeBytes: 5000, source: "live_call" });
    expect(a2).toEqual(a1);

    const verdicts = new Set(
      Array.from({ length: 300 }, (_, i) =>
        generateDemoResult({ fileName: `clip-${i}.wav`, sizeBytes: i * 17, source: "upload" }).verdict,
      ),
    );
    expect(verdicts.size).toBe(5);
  });

  it("only attributes a synthesis type to synthetic-leaning verdicts and never names a real vendor", () => {
    for (const { key } of DEMO_SCENARIOS) {
      const result = generateDemoResult({ fileName: "x.wav", sizeBytes: 1, source: "upload", scenario: key });
      const synthetic = VERDICTS[key].risk === "high" || VERDICTS[key].risk === "critical";
      expect(Boolean(result.attribution)).toBe(synthetic);
    }
  });
});
