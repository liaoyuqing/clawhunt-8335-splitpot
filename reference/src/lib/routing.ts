export type Route = 'home' | 'pool'

/** Two hash routes: #/ (or empty) is home, #/pool is the splitter. Anything else falls back to home. */
export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '').replace(/\/+$/, '')
  return path === '/pool' ? 'pool' : 'home'
}
