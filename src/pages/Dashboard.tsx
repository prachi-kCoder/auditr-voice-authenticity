import Header from "@/components/Header";
import AudioAnalyzer from "@/components/AudioAnalyzer";
import BatchAnalyzer from "@/components/BatchAnalyzer";
import AnalysisHistory from "@/components/dashboard/AnalysisHistory";
import InsightsOverview from "@/components/dashboard/InsightsOverview";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAnalysisHistory } from "@/hooks/use-analysis-history";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PhoneCall, Mic2 } from "lucide-react";

const Dashboard = () => {
  const { records } = useAnalysisHistory();
  const savedCount = records.filter((r) => r.saved).length;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="pt-24 px-4 sm:px-6 lg:px-8 pb-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">Forensic Audio Analysis</h1>
              <p className="text-muted-foreground">
                Analyze audio files with forensic-grade AI detection — free and open to everyone
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" asChild>
                <Link to="/live-call-screening"><PhoneCall className="h-4 w-4" />Screen a call</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/voice-note-verification"><Mic2 className="h-4 w-4" />Verify a voice note</Link>
              </Button>
            </div>
          </div>

          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="mx-auto mb-8 grid h-auto w-full max-w-2xl grid-cols-2 sm:grid-cols-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="single">Single</TabsTrigger>
              <TabsTrigger value="batch">Batch</TabsTrigger>
              <TabsTrigger value="saved">Saved{savedCount ? ` (${savedCount})` : ""}</TabsTrigger>
            </TabsList>
            <TabsContent value="overview" className="space-y-6">
              <InsightsOverview />
              {records.length > 0 && (
                <AnalysisHistory title="Recent analyses" limit={10} emptyHint="Completed analyses appear here." />
              )}
            </TabsContent>
            <TabsContent value="single">
              <AudioAnalyzer />
            </TabsContent>
            <TabsContent value="batch">
              <BatchAnalyzer />
            </TabsContent>
            <TabsContent value="saved">
              <AnalysisHistory
                savedOnly
                title="Saved reports"
                emptyHint="Tap the star on any analysis to keep it here, and download its report anytime."
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
