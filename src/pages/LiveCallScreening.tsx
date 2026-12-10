import { useState } from "react";
import { format } from "date-fns";
import { AlertCircle, EyeOff, Info, Lock, Mic, RefreshCw, ShieldCheck, Trash2, Upload } from "lucide-react";
import Header from "@/components/Header";
import AudioRecorder from "@/components/AudioRecorder";
import AudioUpload from "@/components/AudioUpload";
import AnalysisModeBanner from "@/components/analysis/AnalysisModeBanner";
import AnalysisProgress from "@/components/analysis/AnalysisProgress";
import DemoScenarioPicker from "@/components/analysis/DemoScenarioPicker";
import VerdictResultCard from "@/components/analysis/VerdictResultCard";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAnalysisMode } from "@/hooks/use-analysis-mode";
import { useAnalysisRunner } from "@/hooks/use-analysis-runner";
import { MESSAGING_AUDIO } from "@/lib/analysis/formats";
import { VERDICTS, VerdictKey } from "@/lib/analysis/model";

const PHRASE_WORDS = [
  "maple", "harbor", "seven", "lantern", "copper", "violet", "meadow", "anchor", "river", "pepper",
  "orbit", "canvas", "falcon", "jasmine", "granite", "ember", "willow", "quartz", "marble", "saffron",
];

/** A random phrase the caller can't have pre-recorded or pre-generated. */
const makePhrase = (): string => {
  const words = new Set<string>();
  while (words.size < 4) {
    const n = typeof crypto !== "undefined" && crypto.getRandomValues
      ? crypto.getRandomValues(new Uint32Array(1))[0]
      : Math.floor(Math.random() * 2 ** 32);
    words.add(PHRASE_WORDS[n % PHRASE_WORDS.length]);
  }
  return [...words].join(" ");
};

interface Sample {
  blob: Blob;
  name: string;
}

const LiveCallScreening = () => {
  const { mode } = useAnalysisMode();
  const runner = useAnalysisRunner();
  const [sample, setSample] = useState<Sample | null>(null);
  const [inputTab, setInputTab] = useState("record");
  // Bumping this remounts the recorder/uploader so their internal state clears.
  const [inputKey, setInputKey] = useState(0);
  const [phrase, setPhrase] = useState(makePhrase);

  const showInput = runner.status === "idle" || runner.status === "error";

  const resetAll = () => {
    runner.reset();
    setSample(null);
    setInputKey((k) => k + 1);
    setPhrase(makePhrase());
  };

  const screen = () => {
    if (sample) void runner.run(sample.blob, { source: "live_call", fileName: sample.name });
  };

  const previewScenario = (scenario: VerdictKey) =>
    void runner.run(null, { source: "live_call", fileName: `Sample: ${VERDICTS[scenario].label}`, scenario });

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="px-4 pb-16 pt-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="space-y-3 text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
              <ShieldCheck className="h-4 w-4" />
              Security-first screening
            </div>
            <h1 className="bg-gradient-primary bg-clip-text text-3xl font-bold text-transparent sm:text-4xl md:text-5xl">
              Live Call Screening
            </h1>
            <p className="mx-auto max-w-2xl text-muted-foreground sm:text-lg">
              Not sure who's really on the line? Capture a few seconds of the caller's voice and get a risk score,
              deepfake probability and a plain-language decision.
            </p>
          </div>

          <AnalysisModeBanner />

          <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>Why can't Auditr listen to the call itself?</AlertTitle>
            <AlertDescription>
              Phone operating systems (iOS and Android) generally don't let apps or websites capture call audio
              directly. Instead, put the call on speaker and record a short sample with your microphone, or upload a
              recording you already have. Recording laws differ by place, so make sure you're allowed to record.
            </AlertDescription>
          </Alert>

          {showInput && (
            <>
              {runner.error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Screening failed</AlertTitle>
                  <AlertDescription>{runner.error}</AlertDescription>
                </Alert>
              )}

              <Card className="space-y-4 p-5 sm:p-6">
                <h2 className="text-lg font-semibold">1. Ask the caller to say a phrase</h2>
                <p className="text-sm text-muted-foreground">
                  A cloned or pre-recorded voice can't know this phrase in advance. Ask them to read it aloud, then
                  capture it below.
                </p>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <p
                    className="flex-1 rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-center font-mono text-lg font-semibold tracking-wide text-primary"
                    aria-label="Challenge phrase"
                  >
                    {phrase}
                  </p>
                  <Button variant="outline" onClick={() => setPhrase(makePhrase())}>
                    <RefreshCw className="h-4 w-4" />
                    New phrase
                  </Button>
                </div>
              </Card>

              <Card className="space-y-4 p-5 sm:p-6">
                <h2 className="text-lg font-semibold">2. Capture a short voice sample</h2>
                <p className="text-sm text-muted-foreground">5–15 seconds of the caller speaking is enough.</p>
                <Tabs
                  value={inputTab}
                  onValueChange={(value) => {
                    setInputTab(value);
                    setSample(null);
                    setInputKey((k) => k + 1);
                  }}
                >
                  <TabsList className="mb-4 grid w-full grid-cols-2">
                    <TabsTrigger value="record" className="gap-2">
                      <Mic className="h-4 w-4" /> Record
                    </TabsTrigger>
                    <TabsTrigger value="upload" className="gap-2">
                      <Upload className="h-4 w-4" /> Upload
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="record">
                    <AudioRecorder
                      key={`rec-${inputKey}`}
                      maxDurationSec={30}
                      onRecordingComplete={(blob) =>
                        setSample({ blob, name: `Call sample ${format(new Date(), "MMM d, HH:mm")}` })
                      }
                      onDiscard={() => setSample(null)}
                    />
                  </TabsContent>
                  <TabsContent value="upload">
                    <AudioUpload
                      key={`up-${inputKey}`}
                      inputId="call-sample-upload"
                      title="Drop a call recording here"
                      accept={MESSAGING_AUDIO.accept}
                      extensions={[...MESSAGING_AUDIO.extensions]}
                      mimeTypes={[...MESSAGING_AUDIO.mimeTypes]}
                      formatsLabel={MESSAGING_AUDIO.label}
                      onFileSelect={(file) => setSample({ blob: file, name: file.name })}
                      onClear={() => setSample(null)}
                    />
                  </TabsContent>
                </Tabs>

                <div className="flex justify-center pt-2">
                  <Button variant="hero" size="lg" className="w-full sm:w-auto sm:min-w-[220px]" disabled={!sample} onClick={screen}>
                    <ShieldCheck className="h-5 w-5" />
                    Screen this caller
                  </Button>
                </div>
              </Card>

              <ul className="grid grid-cols-1 gap-3 text-sm text-muted-foreground sm:grid-cols-3">
                <li className="flex items-center gap-2 rounded-lg border border-border bg-card/50 p-3">
                  <Lock className="h-4 w-4 shrink-0 text-primary" /> No sign-in required
                </li>
                <li className="flex items-center gap-2 rounded-lg border border-border bg-card/50 p-3">
                  <EyeOff className="h-4 w-4 shrink-0 text-primary" /> History keeps scores, never audio
                </li>
                <li className="flex items-center gap-2 rounded-lg border border-border bg-card/50 p-3">
                  <Trash2 className="h-4 w-4 shrink-0 text-primary" /> Clear your history anytime
                </li>
              </ul>

              {mode === "demo" && <DemoScenarioPicker onPick={previewScenario} />}
            </>
          )}

          {runner.status === "running" && (
            <AnalysisProgress progress={runner.progress} mode={mode} onCancel={runner.cancel} />
          )}

          {runner.status === "done" && runner.result && (
            <VerdictResultCard
              result={runner.result}
              variant="call"
              record={runner.record}
              onReset={resetAll}
              resetLabel="Screen another caller"
            />
          )}
        </div>
      </main>
    </div>
  );
};

export default LiveCallScreening;
