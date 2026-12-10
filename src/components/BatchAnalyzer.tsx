import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Play, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import BatchUpload from "./BatchUpload";
import BatchSummaryDashboard from "./BatchSummaryDashboard";
import AnalysisModeBanner from "@/components/analysis/AnalysisModeBanner";
import { analyzeAudio } from "@/lib/analysis/service";
import { historyStore } from "@/lib/analysis/history";
import { toBatchData } from "@/lib/analysis/adapters";

export interface BatchAnalysisData {
  fileName: string;
  fileSize: number;
  isAuthentic: boolean;
  confidence: number;
  processingTime: number;
  sourceAttribution: {
    type: string;
    confidence: number;
    vendor: string;
  };
  threatLevel: "low" | "medium" | "high" | "critical";
}

const BatchAnalyzer = () => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState<BatchAnalysisData[]>([]);
  const [currentFiles, setCurrentFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState(0);
  const { toast } = useToast();

  const analyzeBatch = async () => {
    if (currentFiles.length === 0) {
      toast({
        title: "No files selected",
        description: "Please select audio files to analyze.",
        variant: "destructive",
      });
      return;
    }

    setIsAnalyzing(true);
    setProgress(0);
    setResults([]);

    const newResults: BatchAnalysisData[] = [];
    let failed = 0;

    for (let i = 0; i < currentFiles.length; i++) {
      const file = currentFiles[i];
      try {
        const result = await analyzeAudio(file, { source: "batch", demoDurationMs: 700 });
        historyStore.add({ source: "batch", fileName: file.name, fileSizeBytes: file.size, result });
        newResults.push(toBatchData(result, file));
        setResults([...newResults]);
      } catch {
        failed++;
      }
      setProgress(((i + 1) / currentFiles.length) * 100);
    }

    setIsAnalyzing(false);
    
    toast({
      title: "Batch analysis complete",
      description: failed
        ? `${newResults.length} analyzed, ${failed} failed. Check your connection and retry the failed files.`
        : `Successfully analyzed ${currentFiles.length} audio file${currentFiles.length !== 1 ? 's' : ''}.`,
      variant: failed ? "destructive" : undefined,
    });
  };

  const handleFilesSelect = (files: File[]) => {
    setCurrentFiles(files);
    setResults([]);
    setProgress(0);
  };

  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4 text-foreground">
            Batch Audio Analysis
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Upload and analyze multiple audio files simultaneously for comprehensive forensic evaluation
          </p>
        </div>

        <div className="space-y-8">
          <AnalysisModeBanner />
          <BatchUpload onFilesSelect={handleFilesSelect} />

          {currentFiles.length > 0 && !results.length && (
            <div className="flex justify-center">
              <Button
                onClick={analyzeBatch}
                disabled={isAnalyzing}
                size="lg"
                className="min-w-[200px]"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Analyzing... {Math.round(progress)}%
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5 mr-2" />
                    Analyze All Files
                  </>
                )}
              </Button>
            </div>
          )}

          {results.length > 0 && (
            <BatchSummaryDashboard 
              results={results} 
              isAnalyzing={isAnalyzing}
              progress={progress}
            />
          )}
        </div>
      </div>
    </section>
  );
};

export default BatchAnalyzer;
