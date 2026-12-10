import type { UseCase } from "@/lib/useCases";

/**
 * Original illustrations drawn in SVG with the app's own colour tokens, so they
 * match the theme in light and dark and need no image hosting.
 */
const Wave = ({ x, y, bars, h = 40 }: { x: number; y: number; bars: number[]; h?: number }) => (
  <g>
    {bars.map((b, i) => (
      <rect
        key={i}
        x={x + i * 9}
        y={y - (b * h) / 200}
        width="5"
        height={(b * h) / 100}
        rx="2.5"
        fill="hsl(var(--primary))"
        opacity={0.5 + (b / 100) * 0.5}
      />
    ))}
  </g>
);

const BARS = [30, 60, 45, 80, 100, 70, 40, 75, 55, 35, 65, 85, 50, 30];

const Scenes: Record<UseCase["id"], JSX.Element> = {
  "live-call": (
    <>
      <rect x="150" y="30" width="100" height="160" rx="16" fill="hsl(var(--card))" stroke="hsl(var(--border))" strokeWidth="3" />
      <rect x="160" y="48" width="80" height="112" rx="6" fill="hsl(var(--background))" />
      <circle cx="200" cy="82" r="16" fill="hsl(var(--primary) / 0.25)" />
      <rect x="182" y="106" width="36" height="6" rx="3" fill="hsl(var(--muted-foreground) / 0.5)" />
      <Wave x={162} y={138} bars={[40, 80, 55, 100, 60, 90, 45, 70]} h={26} />
      <circle cx="200" cy="176" r="8" fill="hsl(var(--destructive))" />
      <path d="M84 120 q-34 0 -34 -34 M84 120 q-50 0 -50 -50 M316 120 q34 0 34 -34 M316 120 q50 0 50 -50" fill="none" stroke="hsl(var(--primary))" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
    </>
  ),
  "voice-note": (
    <>
      <rect x="60" y="62" width="280" height="56" rx="28" fill="hsl(var(--card))" stroke="hsl(var(--border))" strokeWidth="3" />
      <circle cx="94" cy="90" r="16" fill="hsl(var(--primary))" />
      <path d="M89 82 L103 90 L89 98 Z" fill="hsl(var(--primary-foreground))" />
      <Wave x={124} y={90} bars={BARS} h={36} />
      <rect x="60" y="136" width="170" height="40" rx="20" fill="hsl(var(--muted))" />
      <Wave x={78} y={156} bars={[50, 90, 60, 100, 45, 80, 55, 70, 40]} h={22} />
      <g transform="translate(286 136)">
        <circle cx="26" cy="26" r="26" fill="hsl(var(--success) / 0.2)" stroke="hsl(var(--success))" strokeWidth="3" />
        <path d="M14 27 L23 36 L39 18" fill="none" stroke="hsl(var(--success))" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </>
  ),
  recruitment: (
    <>
      <rect x="110" y="34" width="180" height="152" rx="12" fill="hsl(var(--card))" stroke="hsl(var(--border))" strokeWidth="3" />
      <circle cx="160" cy="84" r="20" fill="hsl(var(--primary) / 0.3)" />
      <path d="M128 132 q32 -34 64 0" fill="hsl(var(--primary) / 0.3)" />
      <rect x="204" y="68" width="68" height="8" rx="4" fill="hsl(var(--muted-foreground) / 0.5)" />
      <rect x="204" y="88" width="48" height="8" rx="4" fill="hsl(var(--muted-foreground) / 0.3)" />
      <rect x="126" y="150" width="148" height="8" rx="4" fill="hsl(var(--muted-foreground) / 0.3)" />
      <rect x="126" y="166" width="100" height="8" rx="4" fill="hsl(var(--muted-foreground) / 0.3)" />
      <g transform="translate(246 112)">
        <path d="M30 4 L56 14 V36 q0 24 -26 34 q-26 -10 -26 -34 V14 Z" fill="hsl(var(--success) / 0.2)" stroke="hsl(var(--success))" strokeWidth="3" />
        <path d="M18 36 L27 45 L43 27" fill="none" stroke="hsl(var(--success))" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </>
  ),
  celebrity: (
    <>
      <rect x="70" y="40" width="260" height="140" rx="12" fill="hsl(var(--card))" stroke="hsl(var(--border))" strokeWidth="3" />
      <circle cx="200" cy="92" r="26" fill="hsl(var(--muted))" />
      <path d="M160 160 q40 -50 80 0" fill="hsl(var(--muted))" />
      <path d="M176 70 q24 -22 48 0" fill="none" stroke="hsl(var(--destructive))" strokeWidth="3" strokeDasharray="5 5" />
      <rect x="100" y="64" width="40" height="40" rx="4" fill="none" stroke="hsl(var(--destructive))" strokeWidth="3" strokeDasharray="6 4" />
      <Wave x={92} y={160} bars={[40, 100, 30, 90, 50, 95, 35, 85, 45, 100, 40, 80]} h={30} />
      <g transform="translate(262 52)">
        <circle cx="24" cy="24" r="24" fill="hsl(var(--destructive) / 0.15)" stroke="hsl(var(--destructive))" strokeWidth="3" />
        <path d="M24 12 V28 M24 34 V36" stroke="hsl(var(--destructive))" strokeWidth="5" strokeLinecap="round" />
      </g>
    </>
  ),
  financial: (
    <>
      <rect x="64" y="56" width="150" height="100" rx="12" fill="hsl(var(--card))" stroke="hsl(var(--border))" strokeWidth="3" />
      <rect x="64" y="78" width="150" height="20" fill="hsl(var(--muted))" />
      <rect x="80" y="118" width="60" height="8" rx="4" fill="hsl(var(--muted-foreground) / 0.4)" />
      <rect x="80" y="134" width="36" height="8" rx="4" fill="hsl(var(--muted-foreground) / 0.3)" />
      <circle cx="288" cy="100" r="46" fill="hsl(var(--warning) / 0.15)" stroke="hsl(var(--warning))" strokeWidth="3" />
      <text x="288" y="116" textAnchor="middle" fontSize="44" fontWeight="700" fill="hsl(var(--warning))">$</text>
      <path d="M222 106 H240" stroke="hsl(var(--primary))" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 8" />
      <g transform="translate(150 140)">
        <path d="M30 4 L56 14 V36 q0 24 -26 34 q-26 -10 -26 -34 V14 Z" fill="hsl(var(--primary) / 0.2)" stroke="hsl(var(--primary))" strokeWidth="3" />
        <path d="M18 36 L27 45 L43 27" fill="none" stroke="hsl(var(--primary))" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </>
  ),
};

const UseCaseArt = ({ id, className }: { id: UseCase["id"]; className?: string }) => (
  <svg viewBox="0 0 400 220" className={`overflow-visible ${className ?? ""}`} role="img" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
    <circle cx="40" cy="30" r="90" fill="hsl(var(--primary) / 0.07)" />
    <circle cx="370" cy="200" r="100" fill="hsl(var(--accent) / 0.08)" />
    {Scenes[id]}
  </svg>
);

export default UseCaseArt;
