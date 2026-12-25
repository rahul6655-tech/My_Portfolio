import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('[ui error]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-white px-6 text-center dark:bg-night">
          <h1 className="text-[28px] font-black text-dark dark:text-white">Something went wrong</h1>
          <p className="mt-2 max-w-md text-[15px] text-light dark:text-slate-400">
            An unexpected display error occurred. Refresh the page to continue.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-primary mt-6 rounded-lg px-6"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
