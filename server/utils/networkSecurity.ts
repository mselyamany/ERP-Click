import crypto from 'node:crypto';

export const DEFAULT_WA_PILOT_BASE_URL = 'https://api.wapilot.net/api/v2';

export function isLoopbackOrMetadataHost(rawHost: string): boolean {
  const host = String(rawHost || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  return (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.internal') ||
    /^127\./.test(host) ||
    /^169\.254\./.test(host)
  );
}

export function isBlockedPrivateHost(rawHost: string): boolean {
  const host = String(rawHost || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  return (
    isLoopbackOrMetadataHost(host) ||
    host.endsWith('.local') ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  );
}

export function normalizeBaseUrl(
  rawUrl?: string,
  fallbackUrl = DEFAULT_WA_PILOT_BASE_URL
): { ok: true; url: string } | { ok: false; error: string } {
  const candidate = (rawUrl || fallbackUrl).trim();
  if (!candidate) {
    return { ok: true, url: fallbackUrl };
  }
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, error: 'Invalid API URL format.' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'API URL must use HTTP or HTTPS.' };
  }
  if (isBlockedPrivateHost(parsed.hostname)) {
    return { ok: false, error: 'Blocked private or local host in API URL.' };
  }
  return { ok: true, url: parsed.toString().replace(/\/+$/, '') };
}

export function safeCompareSecret(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function maskSecretHint(secret: string): string {
  const clean = secret.trim();
  if (!clean) return '';
  if (clean.length <= 8) return '••••';
  return `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
}
