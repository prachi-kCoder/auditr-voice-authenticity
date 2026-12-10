/**
 * Tailwind class maps and chart colours for tones and risk levels. Full class
 * names are written out so Tailwind's scanner can see them.
 */
import { RiskLevel, Tone } from "./model";

export interface ToneStyle {
  text: string;
  border: string;
  softBg: string;
  mediumBg: string;
  chip: string;
  glow: string;
  /** CSS colour for SVG/charts. */
  color: string;
}

export const TONE_STYLES: Record<Tone, ToneStyle> = {
  success: {
    text: "text-success",
    border: "border-success",
    softBg: "bg-success/5",
    mediumBg: "bg-success/10",
    chip: "border-success/40 bg-success/10 text-success",
    glow: "shadow-glow-success",
    color: "hsl(var(--success))",
  },
  warning: {
    text: "text-warning",
    border: "border-warning",
    softBg: "bg-warning/5",
    mediumBg: "bg-warning/10",
    chip: "border-warning/40 bg-warning/10 text-warning",
    glow: "shadow-glow",
    color: "hsl(var(--warning))",
  },
  danger: {
    text: "text-destructive",
    border: "border-destructive",
    softBg: "bg-destructive/5",
    mediumBg: "bg-destructive/10",
    chip: "border-destructive/40 bg-destructive/10 text-destructive",
    glow: "shadow-glow-danger",
    color: "hsl(var(--destructive))",
  },
};

export const RISK_COLORS: Record<RiskLevel, string> = {
  low: "hsl(var(--success))",
  medium: "hsl(var(--warning))",
  high: "hsl(var(--risk-high))",
  critical: "hsl(var(--destructive))",
};

export const RISK_CHIP: Record<RiskLevel, string> = {
  low: "border-success/40 bg-success/10 text-success",
  medium: "border-warning/40 bg-warning/10 text-warning",
  high: "border-risk-high/40 bg-risk-high/10 text-risk-high",
  critical: "border-destructive/40 bg-destructive/10 text-destructive",
};
