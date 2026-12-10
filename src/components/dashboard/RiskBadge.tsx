import { RISK_LABELS, RiskLevel } from "@/lib/analysis/model";
import { RISK_CHIP } from "@/lib/analysis/ui";
import { cn } from "@/lib/utils";

const RiskBadge = ({ risk, className }: { risk: RiskLevel; className?: string }) => (
  <span className={cn("inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold", RISK_CHIP[risk], className)}>
    {RISK_LABELS[risk]}
  </span>
);

export default RiskBadge;
