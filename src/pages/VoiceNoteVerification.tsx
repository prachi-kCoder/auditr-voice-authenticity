import { useState } from "react";
import { AlertCircle, FileAudio, Info, MessageSquareText, ShieldCheck } from "lucide-react";
import Header from "@/components/Header";
import AudioUpload from "@/components/AudioUpload";
import AnalysisModeBanner from "@/components/analysis/AnalysisModeBanner";
import AnalysisProgress from "@/components/analysis/AnalysisProgress";
import DemoScenarioPicker from "@/components/analysis/DemoScenarioPicker";
import VerdictResultCard from "@/components/analysis/VerdictResultCard";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAnalysisMode } from "@/hooks/use-analysis-mode";
import { useAnalysisRunner } from "@/hooks/use-analysis-runner";
import { MESSAGING_AUDIO } from "@/lib/analysis/formats";
import { VERDICTS, VerdictKey } from "@/lib/analysis/model";

const VoiceNoteVerification = () => {
  const { mode } = useAnalysisMode();
  const runner = useAnalysisRunner();
  const [file, setFile] = useState<File | null>(null);
  // Bumping this remounts the uploader so its selected-file state clears.
  const [uploaderKey, setUploaderKey] = useState(0);

  const showInput = runner.status === "idle" || runner.status === "error";

  const resetAll = () => {
    runner.reset();
    setFile(null);
    setUploaderKey((k) => k + 1);
  };

  const verify = () => {
    if (file) void runner.run(file, { source: "voice_note", fileName: file.name });
  };

  const previewScenario = (scenario: VerdictKey) =>
    void runner.run(null, { source: "voice_note", fileName: `Sample: ${VERDICTS[scenario].label}`, scenario });

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="px-4 pb-16 pt-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="space-y-3 text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
              <MessageSquareText className="h-4 w-4" />
              WhatsApp, Telegram, iMessage and more
            </div>
            <h1 className="bg-gradient-primary bg-clip-text text-3xl font-bold text-transparent sm:text-4xl md:text-5xl">
              Voice Note Verification
            </h1>
            <p className="mx-auto max-w-2xl text-muted-foreground sm:text-lg">
              Got a voice note asking for money, codes or urgent help? Check whether the speaker is genuine before you act.
            </p>
          </div>

          <AnalysisModeBanner />

          {showInput && (
            <>
              {runner.error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Verification failed</AlertTitle>
                  <AlertDescription>{runner.error}</AlertDescription>
                </Alert>
              )}

              <Card className="space-y-4 p-5 sm:p-6">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <FileAudio className="h-5 w-5 text-primary" />
                  Upload the voice note
                </h2>
                <AudioUpload
                  key={uploaderKey}
                  inputId="voice-note-upload"
                  title="Drop a voice note here"
                  accept={MESSAGING_AUDIO.accept}
                  extensions={[...MESSAGING_AUDIO.extensions]}
                  mimeTypes={[...MESSAGING_AUDIO.mimeTypes]}
                  formatsLabel={MESSAGING_AUDIO.label}
                  onFileSelect={setFile}
                  onClear={() => setFile(null)}
                />
                <p className="flex items-start gap-2 text-xs text-muted-foreground">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Voice notes saved as .opus or .ogg (common on WhatsApp) aren't supported yet. Convert them to MP3 or
                  M4A first.
                </p>
                <div className="flex justify-center pt-2">
                  <Button variant="hero" size="lg" className="w-full sm:w-auto sm:min-w-[220px]" disabled={!file} onClick={verify}>
                    <ShieldCheck className="h-5 w-5" />
                    Verify voice note
                  </Button>
                </div>
              </Card>

              {mode === "demo" && <DemoScenarioPicker onPick={previewScenario} />}
            </>
          )}

          {runner.status === "running" && (
            <AnalysisProgress progress={runner.progress} mode={mode} onCancel={runner.cancel} />
          )}

          {runner.status === "done" && runner.result && (
            <VerdictResultCard
              result={runner.result}
              variant="voice_note"
              record={runner.record}
              onReset={resetAll}
              resetLabel="Verify another voice note"
            />
          )}
        </div>
      </main>
    </div>
  );
};

export default VoiceNoteVerification;
