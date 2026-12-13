/* Zugriff auf die Claude-Laufzeit (nur verfügbar, wenn die App als Claude-Artefakt läuft) */

interface ClaudeRuntime {
  use?: (name: string) => Promise<unknown>;
  hot?: { snapshot?: (fn: () => unknown) => void; ready?: (fn: (data: unknown) => void) => void; data?: unknown };
}

export function runtime(): ClaudeRuntime | null {
  const c = (window as unknown as { claude?: ClaudeRuntime }).claude;
  return c && typeof c === 'object' ? c : null;
}

const cache = new Map<string, Promise<unknown>>();

/** Fähigkeit anfordern; liefert null, wenn sie hier nicht verfügbar ist */
export function getCapability<T = unknown>(name: string, timeoutMs = 20000): Promise<T | null> {
  let p = cache.get(name);
  if (!p) {
    const rt = runtime();
    if (!rt?.use) p = Promise.resolve(null);
    else {
      p = Promise.race([
        rt.use(name).then((v) => v ?? null).catch(() => null),
        new Promise((r) => setTimeout(() => r(null), timeoutMs)),
      ]);
    }
    cache.set(name, p);
  }
  return p as Promise<T | null>;
}

export interface SampleFn {
  (input: string | { role: 'user' | 'assistant'; content: string }[], opts?: Record<string, unknown>): Promise<{ text: string; truncated?: boolean }>;
  limits?: () => Promise<unknown>;
}
