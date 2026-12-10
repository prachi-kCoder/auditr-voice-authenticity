import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Download, RotateCcw, Shield, Star, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useAnalysisHistory } from "@/hooks/use-analysis-history";
import type { AnalysisRecord } from "@/lib/analysis/history";
import { downloadReport } from "@/lib/analysis/download";
import {
  AuthenticityResult,
  RISK_LABELS,
  SignalSeverity,
  VERDICTS,
  confidenceLabel,
} from "@/lib/analysis/model";
import { RISK_CHIP, TONE_STYLES } from "@/lib/analysis/ui";
import { cn } from "@/lib/utils";

export type ResultVariant = "call" | "voice_note";

interface VerdictResultCardProps {
  result: AuthenticityResult;
  variant: ResultVariant;
  /** History record for this result, enabling Save / Download report. */
  record?: AnalysisRecord | null;
  onReset?: () => void;
  resetLabel?: string;
}

/** Circular score gauge that animates from empty to its value. */
const ScoreRing = ({ value, label, color }: { value: number; label: string; color: string }) => {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(value));
    return () => cancelAnimationFrame(frame);
  }, [value]);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="relative mx-auto h-36 w-36" role="img" aria-label={`${label}: ${value} out of 100`}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="hsl(var(--border))" strokeWidth="9" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - shown / 100)}
          style={{ transition: "stroke-dashoffset 900ms ease-out" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold tabular-nums text-foreground">{value}</span>
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">out of 100</span>
      </div>
    </div>
  );
};

const Tile = ({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) => (
  <div className={cn("space-y-3 rounded-lg bg-background/50 p-4 md:p-5", className)}>
    <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
    {children}
  </div>
);

const SEVERITY: Record<SignalSeverity, { icon: typeof CheckCircle2; className: string }> = {
  info: { icon: CheckCircle2, className: "text-success" },
  warn: { icon: AlertTriangle, className: "text-warning" },
  alert: { icon: XCircle, className: "text-destructive" },
};

const VerdictResultCard = ({ result, variant, record, onReset, resetLabel }: VerdictResultCardProps) => {
  const meta = VERDICTS[result.verdict];
  const tone = TONE_STYLES[meta.tone];
  const StatusIcon = meta.tone === "success" ? CheckCircle2 : meta.tone === "warning" ? AlertTriangle : XCircle;
  const { records, toggleSaved } = useAnalysisHistory();
  const saved = record ? (records.find((r) => r.id === record.id)?.saved ?? false) : false;
  const isCall = variant === "call";

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
      <Card className={cn("border-2 p-5 transition-all duration-500 md:p-8", tone.border, tone.softBg, tone.glow)}>
        <div className="mb-5 flex flex-wrap items-center justify-center gap-2 text-xs">
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-3 py-1 font-medium",
              result.mode === "demo" ? "border-warning/40 bg-warning/10 text-warning" : "border-primary/40 bg-primary/10 text-primary",
            )}
          >
            {result.mode === "demo" ? "Demo: simulated result, not a real analysis" : "Live analysis"}
          </span>
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            Analysed in {(result.latencyMs / 1000).toFixed(2)} s
          </span>
        </div>

        <div className="mb-6 space-y-3 text-center">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-background/50 md:h-20 md:w-20">
            <StatusIcon className={cn("h-10 w-10 md:h-12 md:w-12", tone.text)} />
          </div>
          <div>
            <h2 className="text-2xl font-bold md:text-3xl">{meta.label}</h2>
            <p className="text-sm text-muted-foreground md:text-base">{meta.headline}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {isCall ? (
            <Tile title="Risk score">
              <ScoreRing value={result.riskScore} label="Risk score" color={tone.color} />
              <p className="text-center">
                <span className={cn("inline-block rounded-full border px-3 py-0.5 text-xs font-semibold", RISK_CHIP[meta.risk])}>
                  {RISK_LABELS[meta.risk]} risk
                </span>
              </p>
            </Tile>
          ) : (
            <Tile title="Speaker authenticity score">
              <ScoreRing value={result.authenticityScore} label="Speaker authenticity score" color={tone.color} />
              <p className="text-center text-xs text-muted-foreground">Higher means more likely a real speaker</p>
            </Tile>
          )}

          <Tile title="Deepfake probability">
            <div className={cn("text-4xl font-bold tabular-nums", tone.text)}>{result.deepfakeProbability}%</div>
            <Progress value={result.deepfakeProbability} className="h-2" aria-label="Deepfake probability" />
            <p className="text-xs text-muted-foreground">Likelihood the voice is AI-generated or cloned</p>
          </Tile>

          {isCall ? (
            <Tile title="Confidence level">
              <div className="text-4xl font-bold tabular-nums text-foreground">{result.confidence}%</div>
              <Progress value={result.confidence} className="h-2" aria-label="Confidence" />
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{confidenceLabel(result.confidence)}</span> confidence in
                this verdict
              </p>
            </Tile>
          ) : (
            <Tile title="Signal quality">
              {result.signalQuality ? (
                <>
                  <div className="text-4xl font-bold tabular-nums text-foreground">{result.signalQuality.score}%</div>
                  <Progress value={result.signalQuality.score} className="h-2" aria-label="Signal quality" />
                  <p className="text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{result.signalQuality.label}</span> signal
                  </p>
                </>
              ) : (
                <>
                  <div className="text-4xl font-bold text-muted-foreground">N/A</div>
                  <p className="text-xs text-muted-foreground">The analysis service did not report signal quality.</p>
                </>
              )}
            </Tile>
          )}

          <Tile title={isCall ? "Decision" : "Verdict"}>
            <div className={cn("text-2xl font-bold", tone.text)}>{meta.shortLabel}</div>
            <p className="text-xs text-muted-foreground">
              {isCall ? `${result.confidence}% confidence` : `${result.confidence}% confidence in this verdict`}
            </p>
            <span className={cn("inline-block rounded-full border px-3 py-0.5 text-xs font-semibold", RISK_CHIP[meta.risk])}>
              {RISK_LABELS[meta.risk]} risk
            </span>
          </Tile>
        </div>
      </Card>

      <Card className="space-y-5 border-2 border-border p-5 md:p-6">
        <div>
          <h3 className="mb-2 text-lg font-bold md:text-xl">{isCall ? "Decision explanation" : "Analysis summary"}</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">{isCall ? result.explanation : result.summary}</p>
          {!isCall && result.signalQuality?.notes && (
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">Signal quality:</span> {result.signalQuality.notes}
            </p>
          )}
        </div>

        {result.signals.length > 0 && (
          <div>
            <h4 className="mb-3 text-sm font-semibold text-foreground">Indicators</h4>
            <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {result.signals.map((signal) => {
                const { icon: Icon, className } = SEVERITY[signal.severity];
                return (
                  <li key={signal.label} className="flex items-start gap-3 rounded-lg bg-background/50 p-3">
                    <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", className)} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{signal.label}</p>
                      <p className="text-xs text-muted-foreground">{signal.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </Card>

      <Card className={cn("border-2 p-5 md:p-6", tone.border, tone.mediumBg)}>
        <div className="flex items-start gap-3">
          <Shield className={cn("mt-0.5 h-5 w-5 shrink-0", tone.text)} />
          <div>
            <h4 className="mb-1 font-semibold">{isCall ? "What to do now" : "Recommended next step"}</h4>
            <p className="text-sm">{result.recommendation}</p>
          </div>
        </div>
      </Card>

      <p className="text-center text-xs text-muted-foreground">
        Automated analysis is one input to a decision, not proof. Confirm anything high-stakes through a second channel.
      </p>

      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        {record && (
          <>
            <Button variant={saved ? "secondary" : "outline"} onClick={() => toggleSaved(record.id)} aria-pressed={saved}>
              <Star className={cn("h-4 w-4", saved && "fill-current text-warning")} />
              {saved ? "Saved to reports" : "Save report"}
            </Button>
            <Button variant="outline" onClick={() => downloadReport(record)}>
              <Download className="h-4 w-4" />
              Download report
            </Button>
          </>
        )}
        {onReset && (
          <Button variant="hero" onClick={onReset}>
            <RotateCcw className="h-4 w-4" />
            {resetLabel ?? "Analyze another"}
          </Button>
        )}
      </div>
    </div>
  );
};

export default VerdictResultCard;
