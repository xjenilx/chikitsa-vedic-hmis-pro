import React from 'react';
import { AlertOctagon, RefreshCw } from 'lucide-react';

interface Props {
  children: React.ReactNode;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
    this.handleReload = this.handleReload.bind(this);
    this.handleDismiss = this.handleDismiss.bind(this);
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, info.componentStack);
  }

  handleReload() {
    this.setState({ hasError: false, error: undefined });
    this.props.onReset?.();
    window.location.reload();
  }

  handleDismiss() {
    this.setState({ hasError: false, error: undefined });
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8">
        <div className="max-w-lg w-full bg-white rounded-[4rem] p-16 shadow-2xl border border-slate-100 text-center animate-fade-in">
          <div className="h-20 w-20 mx-auto mb-8 rounded-[2rem] bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertOctagon className="h-10 w-10" />
          </div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase mb-4">System Fault</h2>
          <p className="text-slate-500 font-medium mb-2">
            An unexpected error occurred while rendering this module.
          </p>
          {this.state.error && (
            <pre className="text-[11px] text-rose-600 bg-rose-50 rounded-2xl p-4 mt-6 overflow-x-auto text-left custom-scrollbar">
              {this.state.error.message}
            </pre>
          )}
          <div className="flex gap-4 justify-center mt-10">
            <button
              onClick={this.handleDismiss}
              className="px-8 py-4 rounded-2xl bg-slate-100 text-slate-700 font-black uppercase text-xs tracking-widest hover:bg-slate-200 transition-all"
            >
              Try Again
            </button>
            <button
              onClick={this.handleReload}
              className="px-8 py-4 rounded-2xl bg-slate-900 text-white font-black uppercase text-xs tracking-widest hover:bg-blue-600 transition-all shadow-xl flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" /> Reload App
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
