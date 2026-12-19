import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

function formatFriendlyMessage(raw: string): string {
  try {
    const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
    if (parsed && parsed.error) {
      return `Connection or permission error (${parsed.operationType ?? 'sync'}): ${parsed.error}`;
    }
  } catch {
    // not JSON
  }
  return raw || 'Something went wrong while running Hug a Housemate.';
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: formatFriendlyMessage(error.message),
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled UI Error:', error, info);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="w-screen h-dvh bg-[#221710] flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-3xl bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12] p-6 text-center">
            <h1 className="font-display text-2xl font-bold text-[#D92654]">Oops! Kuya Hit a Snag</h1>
            <p className="mt-2 text-sm font-bold text-[#4A3222] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-5 py-2.5 rounded-2xl bg-[#D92654] hover:bg-[#C41E49] text-white font-display font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
