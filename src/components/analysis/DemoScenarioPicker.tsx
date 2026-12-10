import { FlaskConical } from "lucide-react";
import { Card } from "@/components/ui/card";
import { DEMO_SCENARIOS } from "@/lib/analysis/demo";
import { VERDICTS, VerdictKey } from "@/lib/analysis/model";
import { TONE_STYLES } from "@/lib/analysis/ui";
import { cn } from "@/lib/utils";

interface DemoScenarioPickerProps {
  onPick: (scenario: VerdictKey) => void;
  disabled?: boolean;
  className?: string;
}

/** Preview any of the five outcomes without recording or uploading audio. Demo mode only. */
const DemoScenarioPicker = ({ onPick, disabled, className }: DemoScenarioPickerProps) => (
  <Card className={cn("border-dashed p-5 sm:p-6", className)}>
    <div className="mb-4 flex items-start gap-3">
      <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
      <div>
        <h3 className="font-semibold text-foreground">No audio handy? Preview a sample result</h3>
        <p className="text-sm text-muted-foreground">
          Pick an outcome to see exactly how Auditr reports it. These are simulated samples.
        </p>
      </div>
    </div>

    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
      {DEMO_SCENARIOS.map(({ key, blurb, confidence }) => {
        const meta = VERDICTS[key];
        const tone = TONE_STYLES[meta.tone];
        return (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onClick={() => onPick(key)}
            className={cn(
              "rounded-lg border p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-glow",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
              tone.chip,
            )}
          >
            <span className="block text-sm font-semibold">{meta.label}</span>
            <span className="mt-1 block text-xs text-muted-foreground">{blurb}</span>
            <span className="mt-2 block font-mono text-xs tabular-nums text-foreground/80">
              {confidence[0]}–{confidence[1]}% confidence
            </span>
          </button>
        );
      })}
    </div>
  </Card>
);

export default DemoScenarioPicker;
