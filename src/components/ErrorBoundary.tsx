import { Component, type ErrorInfo, type ReactNode } from 'react';

/** Props for the `ErrorBoundary` fallback component. */
export interface ErrorBoundaryProps {
  children: ReactNode;
  title: string;
  body: string;
  retryLabel: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * React error boundary catching unexpected rendering errors and presenting a recoverable state.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  /**
   * Transitions the boundary into fallback mode when a child component throws.
   *
   * @returns Updated error state.
   */
  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  /**
   * Lifecycle hook required by React error boundaries; intentionally avoids console logging.
   */
  public componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error state is surfaced via accessible UI fallback without leaking internals to console.
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
    this.props.onReset?.();
  };

  /**
   * Renders either child content or a clean accessible recovery panel.
   *
   * @returns Rendered React node.
   */
  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 p-6 text-rose-950 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-100"
        >
          <h2 className="text-lg font-semibold">{this.props.title}</h2>
          <p className="mt-2 text-sm leading-relaxed">{this.props.body}</p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-4 inline-flex min-h-[40px] items-center rounded-lg bg-rose-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-rose-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 dark:bg-rose-300 dark:text-rose-950 dark:hover:bg-rose-200"
          >
            {this.props.retryLabel}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
