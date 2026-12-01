// -----------------------------------------------------------------------
// ErrorBoundary.jsx
// WHAT: Catches React rendering errors in child component trees and
//       shows a graceful fallback UI instead of a blank page.
// WHY:  Prevents the entire app from crashing when one component fails.
// -----------------------------------------------------------------------
import { Component } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-12 text-center">
          <AlertTriangle size={32} className="mb-4 text-critical" />
          <h2 className="font-display text-lg font-medium text-heading">
            Something went wrong
          </h2>
          <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted">
            An unexpected error occurred while loading this component. This
            could be due to invalid data or a temporary network issue.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex items-center gap-2 border border-line bg-surface px-4 py-2 text-[12px] font-medium text-text transition-colors hover:border-faint"
          >
            <RefreshCw size={13} />
            Reload page
          </button>
          {process.env.NODE_ENV === "development" && this.state.error && (
            <details className="mt-4 w-full max-w-lg overflow-hidden rounded-sm border border-line bg-surface text-left">
              <summary className="cursor-pointer bg-surface-2 px-3 py-2 text-[11px] font-mono text-faint">
                Error details
              </summary>
              <pre className="whitespace-pre-wrap break-words p-3 text-[10px] text-muted">
                {this.state.error.toString()}
                {"\n\n"}
                {this.state.error.stack}
              </pre>
            </details>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
