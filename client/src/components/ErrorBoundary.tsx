import { Component, type ErrorInfo, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ui]', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="fatal">
        <h1>Something broke.</h1>
        <p>Your progress is stored on this device and was not lost.</p>
        <pre>{this.state.error.message}</pre>
        <button type="button" className="pill" onClick={() => location.reload()}>
          Reload
        </button>
      </div>
    );
  }
}
