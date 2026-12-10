import { Component, ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
  /** Shown instead of the generic message, e.g. for a feature that needs configuration. */
  title?: string;
  message?: string;
}

interface State {
  error: Error | null;
}

/** Keeps one broken page from blanking the whole app; shows a readable message instead. */
class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error("Auditr render error:", error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md space-y-4 text-center" role="alert">
          <AlertTriangle className="mx-auto h-12 w-12 text-warning" />
          <h1 className="text-2xl font-bold text-foreground">{this.props.title ?? "Something went wrong"}</h1>
          <p className="text-sm text-muted-foreground">
            {this.props.message ?? "This page couldn't load. You can go back and keep using the rest of Auditr."}
          </p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Button variant="hero" onClick={() => (window.location.href = "/")}>
              Back to home
            </Button>
            <Button variant="outline" onClick={() => window.location.reload()}>
              Reload
            </Button>
          </div>
        </div>
      </div>
    );
  }
}

export default AppErrorBoundary;
