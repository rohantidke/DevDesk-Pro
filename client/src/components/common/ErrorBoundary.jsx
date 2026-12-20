import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Component } from 'react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('Unhandled UI error:', error?.message || error);
  }

  handleReload = () => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-white p-6 text-center">
          <div className="mb-4 rounded-full bg-red-50 p-3 text-[#dc2626]">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-semibold text-[#0f172a]">Something went wrong</h1>
          <p className="mt-2 max-w-md text-sm text-[#64748b]">
            An unexpected display error occurred. Reloading the page usually resolves this.
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-6 inline-flex items-center gap-2 rounded-[10px] bg-[#2563eb] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1d4ed8]"
          >
            <RefreshCw className="h-4 w-4" />
            Reload application
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
