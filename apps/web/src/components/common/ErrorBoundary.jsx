import React from 'react';

// Shows a readable message instead of a blank white screen when a page crashes.
export class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }
    static getDerivedStateFromError() {
        return { hasError: true };
    }
    componentDidCatch(error, info) {
        console.error('Page crashed:', error, info?.componentStack);
    }
    render() {
        if (!this.state.hasError)
            return this.props.children;
        return (<div className="max-w-md mx-auto my-24 px-4 text-center" role="alert">
        <h1 className="text-xl font-bold text-[#172B25]">Something went wrong</h1>
        <p className="mt-2 text-sm text-[#526059]">This page could not be displayed. Please refresh. If it keeps happening, log out and log in again.</p>
        <button type="button" onClick={() => window.location.reload()} className="mt-5 px-5 py-2 rounded-lg bg-[#3dcfff] text-[#062B38] text-sm font-semibold cursor-pointer">
          Refresh page
        </button>
      </div>);
    }
}
