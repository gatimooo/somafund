import { Component } from 'react';
import { Button } from '@/components/ui/button';

// Last line of defence: if any screen hits an unexpected error, show a calm
// message with a way forward instead of a blank page.
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto grid max-w-xl justify-items-start gap-4 px-4 py-16">
        <h1 className="text-3xl font-bold tracking-tight">Something went wrong</h1>
        <p className="text-muted-foreground">
          The page hit an unexpected problem. Your information is safe. Reloading usually fixes it.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button className="min-h-11" onClick={() => window.location.reload()}>Reload the page</Button>
          <Button asChild variant="outline" className="min-h-11 border-input">
            <a href="/">Go to the funds list</a>
          </Button>
        </div>
      </main>
    );
  }
}
