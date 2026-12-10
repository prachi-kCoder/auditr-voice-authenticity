import { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppErrorBoundary from "@/components/AppErrorBoundary";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import ApiDocs from "./pages/ApiDocs";
import LiveCallScreening from "./pages/LiveCallScreening";
import VoiceNoteVerification from "./pages/VoiceNoteVerification";
import UseCases from "./pages/UseCases";
import NotFound from "./pages/NotFound";

// Auth pages import the Supabase client, which throws on load when the deployment has no
// VITE_SUPABASE_* variables. Loading them lazily keeps that failure away from every other page.
const Login = lazy(() => import("./pages/auth/Login"));
const Signup = lazy(() => import("./pages/auth/Signup"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));

const queryClient = new QueryClient();

const Loading = () => (
  <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground" role="status">
    Loading…
  </div>
);

const Auth = ({ children }: { children: React.ReactNode }) => (
  <AppErrorBoundary
    title="Sign-in isn't available"
    message="Accounts aren't configured for this deployment. Auditr works without signing in, so you can head back and keep analysing audio."
  >
    <Suspense fallback={<Loading />}>{children}</Suspense>
  </AppErrorBoundary>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AppErrorBoundary>
          <Routes>
            <Route path="/" element={<Index />} />
            {/* Auth pages are kept only as static pages — they are not required to use the app */}
            <Route path="/auth/login" element={<Auth><Login /></Auth>} />
            <Route path="/auth/signup" element={<Auth><Signup /></Auth>} />
            <Route path="/auth/forgot-password" element={<Auth><ForgotPassword /></Auth>} />
            <Route path="/reset-password" element={<Auth><ResetPassword /></Auth>} />
            <Route path="/auth/reset-password" element={<Auth><ResetPassword /></Auth>} />
            {/* The app is open to everyone — no authentication required */}
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/live-call-screening" element={<LiveCallScreening />} />
            <Route path="/voice-note-verification" element={<VoiceNoteVerification />} />
            <Route path="/use-cases" element={<UseCases />} />
            <Route path="/api-docs" element={<ApiDocs />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AppErrorBoundary>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
