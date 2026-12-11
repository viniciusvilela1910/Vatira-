let cachedServerHasKey: boolean | null = null;

export async function checkServerHasGeminiKey(): Promise<boolean> {
  if (cachedServerHasKey !== null) return cachedServerHasKey;

  // Em hospedagem estática (ex.: GitHub Pages), não há servidor Express /api
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname.endsWith('github.io') || window.location.protocol === 'file:')
  ) {
    cachedServerHasKey = false;
    return false;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 900);
    const res = await fetch('/api/health', { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) {
      cachedServerHasKey = false;
      return false;
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      cachedServerHasKey = false;
      return false;
    }
    const data = (await res.json()) as { ok?: boolean; hasApiKey?: boolean };
    cachedServerHasKey = Boolean(data.ok && data.hasApiKey);
    return cachedServerHasKey;
  } catch {
    cachedServerHasKey = false;
    return false;
  }
}
