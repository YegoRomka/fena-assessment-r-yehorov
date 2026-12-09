import { useEffect, useState } from 'react';

type State = { kind: 'loading' } | { kind: 'ok'; status: string } | { kind: 'error'; error: string };

export function App() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    const controller = new AbortController();

    fetch('/api/health', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const body = (await response.json()) as { status: string };

        setState({ kind: 'ok', status: body.status });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        setState({ kind: 'error', error: error instanceof Error ? error.message : String(error) });
      });

    return () => controller.abort();
  }, []);

  if (state.kind === 'loading') {
    return <p>Loading…</p>;
  }

  if (state.kind === 'error') {
    return <p>Backend is not available: {state.error}</p>;
  }

  return <h1>Backend status: {state.status}</h1>;
}
