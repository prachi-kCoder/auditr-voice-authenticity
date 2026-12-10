import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, BarChart3, ShieldAlert, Star, FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAnalysisHistory } from "@/hooks/use-analysis-history";
import { generateSampleHistory } from "@/lib/analysis/demo";
import { historyStore } from "@/lib/analysis/history";
import { computeStats } from "@/lib/analysis/insights";
import { RISK_LABELS, RISK_ORDER, SOURCE_LABELS, SOURCE_ORDER } from "@/lib/analysis/model";
import { RISK_COLORS } from "@/lib/analysis/ui";

// Hues are deliberately distinct from each other and from the green/amber/orange/red risk colours,
// so a source slice is never mistaken for a risk level.
const SOURCE_COLORS = ["hsl(var(--primary))", "hsl(262 80% 68%)", "hsl(330 75% 65%)", "hsl(226 75% 68%)", "hsl(var(--muted-foreground))"];

const tooltipStyle = {
  backgroundColor: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "8px",
  color: "hsl(var(--foreground))",
};

const Stat = ({ icon: Icon, label, value, hint }: { icon: typeof Activity; label: string; value: string | number; hint: string }) => (
  <Card className="p-4 sm:p-5">
    <div className="flex items-center justify-between text-muted-foreground">
      <span className="text-sm font-medium">{label}</span>
      <Icon className="h-4 w-4" />
    </div>
    <p className="mt-2 text-3xl font-bold tabular-nums text-foreground">{value}</p>
    <p className="text-xs text-muted-foreground">{hint}</p>
  </Card>
);

const InsightsOverview = () => {
  const { records, clear } = useAnalysisHistory();
  const stats = useMemo(() => computeStats(records), [records]);

  const riskData = RISK_ORDER.map((r) => ({ key: r, name: RISK_LABELS[r], count: stats.byRisk[r] }));
  const sourceData = SOURCE_ORDER.map((s, i) => ({ name: SOURCE_LABELS[s], value: stats.bySource[s], fill: SOURCE_COLORS[i] })).filter((d) => d.value > 0);

  const loadSamples = () => generateSampleHistory().forEach((input) => historyStore.add(input));

  if (records.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-4 border-dashed p-10 text-center">
        <BarChart3 className="h-10 w-10 text-primary" />
        <div className="space-y-1">
          <h3 className="text-xl font-semibold">No analyses yet</h3>
          <p className="mx-auto max-w-md text-sm text-muted-foreground">
            Run an analysis in the Single or Batch tab, or try Live Call Screening and Voice Note Verification. Your results, risk
            distribution and usage appear here.
          </p>
        </div>
        <Button variant="hero" onClick={loadSamples}>
          <FlaskConical className="h-4 w-4" />
          Load sample data
        </Button>
        <p className="text-xs text-muted-foreground">Sample data is simulated and labelled Demo. You can clear it anytime.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Activity} label="Total analyses" value={stats.total} hint={`${stats.last7Days} in the last 7 days`} />
        <Stat icon={ShieldAlert} label="Flagged" value={stats.flagged} hint={`${stats.total ? Math.round((stats.flagged / stats.total) * 100) : 0}% need attention`} />
        <Stat icon={BarChart3} label="Avg. risk score" value={stats.avgRisk} hint={`Avg. confidence ${stats.avgConfidence}%`} />
        <Stat icon={Star} label="Saved reports" value={stats.saved} hint={stats.demoCount ? `${stats.demoCount} demo · ${stats.liveCount} live` : `${stats.liveCount} live`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-4 sm:p-6">
          <h3 className="mb-1 text-lg font-semibold">Risk distribution</h3>
          <p className="mb-4 text-xs text-muted-foreground">Analyses by risk level</p>
          <div className="h-64" role="img" aria-label={`Risk distribution: ${riskData.map((d) => `${d.name} ${d.count}`).join(", ")}`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riskData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} />
                <YAxis allowDecimals={false} stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "hsl(var(--muted) / 0.4)" }} formatter={(v: number) => [v, "Analyses"]} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {riskData.map((d) => (
                    <Cell key={d.key} fill={RISK_COLORS[d.key]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4 sm:p-6">
          <h3 className="mb-1 text-lg font-semibold">Where analyses come from</h3>
          <p className="mb-4 text-xs text-muted-foreground">Share by source type</p>
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="h-56 w-full sm:w-1/2" role="img" aria-label={`Source types: ${sourceData.map((d) => `${d.name} ${d.value}`).join(", ")}`}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={sourceData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={2} stroke="hsl(var(--card))">
                    {sourceData.map((d) => (
                      <Cell key={d.name} fill={d.fill} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="w-full space-y-2 text-sm sm:w-1/2">
              {sourceData.map((d) => (
                <li key={d.name} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: d.fill }} />
                    {d.name}
                  </span>
                  <span className="font-medium tabular-nums">{d.value}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <Card className="p-4 sm:p-6">
        <h3 className="mb-1 text-lg font-semibold">Usage, last 14 days</h3>
        <p className="mb-4 text-xs text-muted-foreground">Analyses run per day</p>
        <div className="h-56" role="img" aria-label="Analyses per day for the last 14 days">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.daily} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} interval="preserveStartEnd" />
              <YAxis allowDecimals={false} stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "hsl(var(--muted) / 0.4)" }} formatter={(v: number) => [v, "Analyses"]} />
              <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="flex justify-end">
        <Button variant="ghost" size="sm" onClick={clear} className="text-destructive hover:text-destructive">
          Clear all history
        </Button>
      </div>
    </div>
  );
};

export default InsightsOverview;
