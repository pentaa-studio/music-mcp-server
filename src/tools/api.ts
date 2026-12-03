/**
 * HTTP client for Trunks API
 */

const getBaseUrl = (overrides?: string): string => {
  const url = overrides ?? process.env.TRUNKS_API_URL ?? 'https://www.trunks.app';
  return String(url).replace(/\/$/, '');
};

export function createTrunksFetch(baseUrl?: string) {
  const base = getBaseUrl(baseUrl);
  return async function trunksFetch(
    path: string,
    options?: { method?: string; body?: unknown }
  ): Promise<{ ok: boolean; data: unknown }> {
    const url = `${base}${path.startsWith('/') ? path : `/${path}`}`;
    try {
      const res = await fetch(url, {
        method: options?.method || 'GET',
        headers:
          options?.body && (options.method === 'POST' || options.method === 'PUT')
            ? { 'Content-Type': 'application/json' }
            : undefined,
        body:
          options?.body && (options.method === 'POST' || options.method === 'PUT')
            ? JSON.stringify(options.body)
            : undefined,
      });
      const text = await res.text();
      let data: unknown;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        return {
          ok: false,
          data: {
            error: 'Invalid JSON response (API may have returned HTML)',
            status: res.status,
            hint: text.slice(0, 150),
          },
        };
      }
      return { ok: res.ok, data };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { ok: false, data: { error: `Request failed: ${message}` } };
    }
  };
}

/** Default trunksFetch using TRUNKS_API_URL env */
export const trunksFetch = createTrunksFetch();
