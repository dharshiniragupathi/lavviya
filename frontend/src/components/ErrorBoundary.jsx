import { Component } from 'react';
import { BrandLogo } from './BrandLogo';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('[LAAVIYA] UI error caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-warm-ivory flex items-center justify-center px-4">
          <div className="max-w-md w-full rounded-2xl border border-soft-sand bg-white p-8 text-center shadow-sm">
            <BrandLogo variant="dark" className="h-12 w-auto mx-auto mb-5" />
            <h1 className="font-display text-2xl text-deep-chocolate">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-muted-mocha">
              We hit an unexpected glitch loading this view. Please refresh the page to continue shopping.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-full bg-deep-chocolate px-7 py-3 text-xs font-medium uppercase tracking-[0.2em] text-warm-ivory hover:bg-muted-mocha transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
