import { Component } from "react";

export default class AppErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="detail-page" role="alert">
          <div className="container">
            <h1 className="detail-title">Something went wrong</h1>
            <p className="detail-lede">
              The application could not continue. Reload the page to try again.
            </p>
            <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
              Reload page
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
