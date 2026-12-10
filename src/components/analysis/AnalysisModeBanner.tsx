import { FlaskConical, Radio } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useAnalysisMode } from "@/hooks/use-analysis-mode";
import { cn } from "@/lib/utils";

/**
 * Always-visible statement of where results come from, so a simulated Demo
 * result can never be mistaken for a real analysis.
 */
const AnalysisModeBanner = ({ className }: { className?: string }) => {
  const { mode, liveConfigured, setMode } = useAnalysisMode();
  const isDemo = mode === "demo";

  return (
    <div
      role="status"
      className={cn(
        "flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between",
        isDemo ? "border-warning/40 bg-warning/10" : "border-primary/40 bg-primary/10",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        {isDemo ? (
          <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
        ) : (
          <Radio className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        )}
        <div className="text-sm">
          <p className="font-semibold text-foreground">{isDemo ? "Demo mode" : "Live analysis"}</p>
          <p className="text-muted-foreground">
            {isDemo
              ? liveConfigured
                ? "Results are simulated samples generated in your browser. Nothing is uploaded. Switch off Demo mode for real analysis."
                : "Results are simulated samples generated in your browser and nothing is uploaded. Connect an Auditr analysis service to enable live analysis."
              : "Audio is sent to your configured Auditr analysis service. Only scores are saved to your history, never the audio."}
          </p>
        </div>
      </div>

      {liveConfigured && (
        <label className="flex shrink-0 items-center gap-2 text-sm font-medium text-foreground">
          <Switch checked={isDemo} onCheckedChange={(checked) => setMode(checked ? "demo" : "live")} />
          Demo mode
        </label>
      )}
    </div>
  );
};

export default AnalysisModeBanner;
