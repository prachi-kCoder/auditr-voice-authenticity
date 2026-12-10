import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { USE_CASES } from "@/lib/useCases";
import { cn } from "@/lib/utils";
import UseCaseArt from "./UseCaseArt";

/** Tabbed explorer: pick a use case to see its illustration, explanation, workflow and call to action. */
const UseCaseExplorer = ({ headingLevel = 2 }: { headingLevel?: 1 | 2 }) => {
  const navigate = useNavigate();
  const [activeId, setActiveId] = useState<string>(USE_CASES[0].id);
  const active = USE_CASES.find((u) => u.id === activeId) ?? USE_CASES[0];
  const Heading = headingLevel === 1 ? "h1" : "h2";

  return (
    <section id="use-cases" className="scroll-mt-16 py-20 bg-card/30">
      <div className="container mx-auto px-4">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <Heading className="mb-4 text-3xl font-bold md:text-4xl">
            One engine,{" "}
            <span className="bg-gradient-primary bg-clip-text text-transparent">five ways to stay safe</span>
          </Heading>
          <p className="text-muted-foreground md:text-lg">
            Pick a scenario to see how Auditr fits into it and how the check works.
          </p>
        </div>

        <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[280px_1fr]">
          <div
            role="tablist"
            aria-label="Use cases"
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0"
          >
            {USE_CASES.map((u) => {
              const Icon = u.icon;
              const selected = u.id === active.id;
              return (
                <button
                  key={u.id}
                  role="tab"
                  type="button"
                  id={`tab-${u.id}`}
                  aria-selected={selected}
                  aria-controls={`panel-${u.id}`}
                  onClick={() => setActiveId(u.id)}
                  className={cn(
                    "flex shrink-0 items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm font-medium transition-all",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selected
                      ? "border-primary bg-primary/10 text-primary shadow-glow"
                      : "border-border bg-card/60 text-foreground/80 hover:border-primary/50",
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className="whitespace-nowrap lg:whitespace-normal">{u.title}</span>
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            id={`panel-${active.id}`}
            aria-labelledby={`tab-${active.id}`}
            key={active.id}
            className="overflow-hidden rounded-xl border-2 border-border bg-card animate-in fade-in slide-in-from-bottom-2"
          >
            <div className="bg-primary/5">
              <UseCaseArt id={active.id} className="mx-auto h-44 w-full sm:h-56" />
            </div>
            <div className="grid gap-6 p-5 sm:p-8 md:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <h3 className="text-2xl font-bold">{active.title}</h3>
                  <p className="text-sm font-medium text-primary">{active.tagline}</p>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">{active.explanation}</p>
                <Button variant="hero" size="lg" className="w-full sm:w-auto" onClick={() => navigate(active.cta.to)}>
                  {active.cta.label}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
              <div>
                <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Workflow</h4>
                <ol className="space-y-3">
                  {active.steps.map((step, i) => (
                    <li key={step.title} className="flex gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                        {i + 1}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{step.title}</p>
                        <p className="text-xs text-muted-foreground">{step.detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default UseCaseExplorer;
