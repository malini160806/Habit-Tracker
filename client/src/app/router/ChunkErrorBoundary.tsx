import { Component, type ReactNode } from 'react'
import { WifiOff } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'
import { Button } from '@/components/ui/Button'

/** A route whose lazy chunk was never fetched before the device went offline (or hit
 *  a flaky connection) throws "Failed to fetch dynamically imported module" — an
 *  uncaught error with no boundary around it previously crashed the ENTIRE app to a
 *  blank screen (confirmed live: Scenario 8's offline device navigated to a page it
 *  hadn't visited yet, and the whole React tree unmounted). Vite/React's routes being
 *  individually code-split means this can happen to any not-yet-visited page on a
 *  real flaky connection, not just in tests — this boundary catches exactly that
 *  failure mode and offers a retry instead of a dead page; any other render error
 *  still propagates (never silently swallowed). */
export class ChunkErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError(error: unknown) {
    const message = error instanceof Error ? error.message : String(error)
    if (/Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(message)) {
      return { failed: true }
    }
    throw error
  }

  render() {
    if (this.state.failed) {
      return (
        <EmptyState
          icon={WifiOff}
          title="Couldn't load this page"
          description="This page hasn't been opened on this device yet, so it needs a connection the first time. Reconnect and try again."
          action={<Button size="sm" onClick={() => window.location.reload()}>Retry</Button>}
        />
      )
    }
    return this.props.children
  }
}
