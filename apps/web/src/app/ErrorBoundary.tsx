import { Component, type ReactNode } from 'react';

interface Props {
  /** What to show instead; receives the error so the fallback can explain it. */
  fallback: ReactNode | ((error: unknown, retry: () => void) => ReactNode);
  children: ReactNode;
}

interface State {
  error: unknown;
  failed: boolean;
}

/** Keeps one failing part of the interface from taking the whole page down. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null, failed: false };

  static getDerivedStateFromError(error: unknown): State {
    return { error, failed: true };
  }

  override componentDidCatch(error: unknown) {
    console.error(error);
  }

  private readonly retry = () => {
    this.setState({ error: null, failed: false });
  };

  override render() {
    if (!this.state.failed) return this.props.children;
    const { fallback } = this.props;
    return typeof fallback === 'function' ? fallback(this.state.error, this.retry) : fallback;
  }
}
