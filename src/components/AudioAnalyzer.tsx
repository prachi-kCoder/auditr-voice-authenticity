import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import AudioUpload from "./AudioUpload";
import AudioRecorder from "./AudioRecorder";
import AnalysisResult from "./AnalysisResult";
import AnalysisModeBanner from "@/components/analysis/AnalysisModeBanner";
import AnalysisProgress from "@/components/analysis/AnalysisProgress";
import { useAnalysisMode } from "@/hooks/use-analysis-mode";
import { useAnalysisRunner } from "@/hooks/use-analysis-runner";
import { toAnalysisData } from "@/lib/analysis/adapters";
import { VERDICTS } from "@/lib/analysis/model";
import { useToast } from "@/hooks/use-toast";

const AudioAnalyzer = () => {
  const runner = useAnalysisRunner();
  const { mode } = useAnalysisMode();
  const [currentFile, setCurrentFile] = useState<File | Blob | null>(null);
  const { toast } = useToast();
  const isAnalyzing = runner.isRunning;
  const result = runner.result ? toAnalysisData(runner.result) : null;

  const analyzeAudio = async () => {
    if (!currentFile) {
      toast({
        title: "No audio file",
        description: "Please upload or record audio first.",
        variant: "destructive",
      });
      return;
    }
    const fileName = currentFile instanceof File ? currentFile.name : "Recording";
    const source = currentFile instanceof File ? "upload" : "recording";
    const next = await runner.run(currentFile, { source, fileName });
    if (next) {
      toast({ title: "Analysis complete", description: `Audio classified as ${VERDICTS[next.verdict].label.toLowerCase()}` });
    }
  };

  const handleFileSelect = (file: File) => {
    setCurrentFile(file);
    runner.reset();
  };

  const handleRecordingComplete = (blob: Blob) => {
    setCurrentFile(blob);
    runner.reset();
  };

  return (
    <div id="analyzer" className="bg-background py-12">
      <div className="container mx-auto px-4 max-w-5xl">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold mb-4 bg-gradient-primary bg-clip-text text-transparent">
            Audio Analysis
          </h2>
          <p className="text-lg text-muted-foreground">
            Upload or record audio to detect deepfake manipulation
          </p>
        </div>

        <AnalysisModeBanner className="mb-8" />

        <Tabs defaultValue="upload" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-8">
            <TabsTrigger value="upload">Upload File</TabsTrigger>
            <TabsTrigger value="record">Record Audio</TabsTrigger>
          </TabsList>
          
          <TabsContent value="upload" className="space-y-6">
            <AudioUpload onFileSelect={handleFileSelect} />
          </TabsContent>
          
          <TabsContent value="record" className="space-y-6">
            <AudioRecorder onRecordingComplete={handleRecordingComplete} />
          </TabsContent>
        </Tabs>

        {runner.error && (
          <p role="alert" className="mt-6 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-center text-sm text-destructive">
            {runner.error}
          </p>
        )}

        {currentFile && !result && !isAnalyzing && (
          <div className="mt-8 text-center">
            <Button variant="hero" size="lg" onClick={analyzeAudio} className="min-w-[200px]">
              Analyze Audio
            </Button>
          </div>
        )}

        {isAnalyzing && (
          <AnalysisProgress className="mt-8" progress={runner.progress} mode={mode} onCancel={runner.cancel} />
        )}

        {result && (
          <div className="mt-12">
            <AnalysisResult result={result} />
          </div>
        )}
      </div>
    </div>
  );
};

export default AudioAnalyzer;
