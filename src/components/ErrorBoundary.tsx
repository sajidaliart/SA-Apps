import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './ui/primitives';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let msg = 'Something went wrong while loading this page.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error) msg = parsed.error;
    } catch {
      if (error.message) msg = error.message;
    }
    return { hasError: true, message: msg };
  }

  componentDidCatch(error: Error) {
    console.error('AppVault UI error boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-6 py-16 text-center">
          <AlertTriangle className="h-10 w-10 text-[#B45309]" />
          <h1 className="mt-4 font-display text-xl font-semibold text-[#0F172A]">
            Unable to display this view
          </h1>
          <p className="mt-2 text-sm text-slate-600">{this.state.message}</p>
          <Button
            className="mt-6"
            variant="secondary"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              window.location.href = '/';
            }}
          >
            <RotateCcw className="h-4 w-4" />
            Return Home
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
