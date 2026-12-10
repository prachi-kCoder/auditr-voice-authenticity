import { Check, Loader2, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import type { ProgressStage, ProgressUpdate } from "@/lib/analysis/service";
import type { AnalysisMode } from "@/lib/analysis/model";
import { cn } from "@/lib/utils";

const STEPS = ["Prepare", "Extract features", "Score", "Report"] as const;

const stepIndex = (stage: ProgressStage): number => {
  switch (stage) {
    case "preparing":
    case "uploading":
      return 0;
    case "extracting":
      return 1;
    case "scoring":
      return 2;
    default:
      return 3;
  }
};

// Fixed pattern so the bars look like a voice waveform, not uniform noise.
const BARS = [30, 55, 40, 75, 90, 60, 45, 80, 100, 70, 50, 85, 65, 40, 70, 95, 55, 35, 60, 45, 30, 50, 25, 35];

interface AnalysisProgressProps {
  progress: ProgressUpdate | null;
  mode: AnalysisMode;
  onCancel?: () => void;
  className?: string;
}

/** Live-feeling analysis status: animated waveform, stage stepper and percent. */
const AnalysisProgress = ({ progress, mode, onCancel, className }: AnalysisProgressProps) => {
  const percent = progress?.percent ?? 0;
  const current = progress ? stepIndex(progress.stage) : 0;

  return (
    <Card className={cn("space-y-5 border-2 border-primary/40 bg-card/60 p-5 sm:p-6", className)}>
      <div className="flex items-center justify-center gap-[3px] h-14" aria-hidden="true">
        {BARS.map((height, i) => (
          <span
            key={i}
            className="w-1 rounded-full bg-gradient-primary animate-wave motion-reduce:animate-none"
            style={{ height: `${height}%`, animationDelay: `${i * 70}ms` }}
          />
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="flex items-center gap-2 font-medium text-foreground" aria-live="polite">
            <Loader2 className="h-4 w-4 animate-spin text-primary motion-reduce:animate-none" />
            {progress?.label ?? "Preparing audio"}
          </span>
          <span className="font-mono tabular-nums text-muted-foreground">{percent}%</span>
        </div>
        <Progress value={percent} className="h-2" aria-label="Analysis progress" />
      </div>

      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((step, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li
              key={step}
              className={cn(
                "flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors",
                done && "border-success/40 bg-success/10 text-success",
                active && "border-primary/50 bg-primary/10 text-primary",
                !done && !active && "border-border text-muted-foreground",
              )}
            >
              <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                {done ? <Check className="h-4 w-4" /> : <span className="text-[10px]">{i + 1}</span>}
              </span>
              {step}
            </li>
          );
        })}
      </ol>

      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <p className="text-xs text-muted-foreground">
          {mode === "demo"
            ? "Simulated analysis: nothing is uploaded and this result is a sample."
            : "Your audio is being analysed by your configured service."}
        </p>
        {onCancel && (
          <Button variant="ghost" size="sm" onClick={onCancel}>
            <X className="h-4 w-4" />
            Cancel
          </Button>
        )}
      </div>
    </Card>
  );
};

export default AnalysisProgress;
