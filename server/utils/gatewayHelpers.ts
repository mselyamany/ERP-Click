export function plainPhone(phone: string): string {
  const value = String(phone || '').trim();
  if (!value) return '';
  if (value.includes('@')) {
    return value.split('@', 1)[0].replace(/\D/g, '');
  }
  return value.replace(/\D/g, '');
}

export function formatChatId(
  phone: string,
  defaultCountryCode: string,
  appendCUs: boolean
): { ok: true; chatId: string; normalizedDigits: string } | { ok: false; error: string } {
  const raw = String(phone || '').trim();
  if (!raw) {
    return { ok: false, error: 'Recipient phone number is required.' };
  }

  if (raw.endsWith('@c.us') || raw.endsWith('@g.us')) {
    return { ok: true, chatId: raw, normalizedDigits: plainPhone(raw) };
  }

  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (defaultCountryCode && digits.startsWith('0')) {
    digits = `${defaultCountryCode}${digits.replace(/^0+/, '')}`;
  }
  if (!digits || digits.length < 8 || digits.length > 15) {
    return {
      ok: false,
      error: `Invalid WhatsApp phone number "${raw}". Expected 8-15 digits with country code.`,
    };
  }

  return {
    ok: true,
    chatId: appendCUs ? `${digits}@c.us` : digits,
    normalizedDigits: digits,
  };
}

export function mapWaStatus(rawStatus: unknown, fallback = 'Sent'): string {
  if (!rawStatus) return fallback;
  const val = String(rawStatus).trim().toLowerCase();
  const map: Record<string, string> = {
    draft: 'Draft',
    queued: 'Queued',
    queue: 'Queued',
    pending: 'Pending',
    processing: 'Pending',
    sent: 'Sent',
    true: 'Sent',
    delivered: 'Delivered',
    read: 'Read',
    seen: 'Read',
    played: 'Read',
    success: 'Success',
    ok: 'Success',
    failed: 'Failed',
    error: 'Failed',
    invalid: 'Failed',
    unsent: 'Failed',
    undelivered: 'Failed',
    canceled: 'Canceled',
    cancelled: 'Canceled',
    received: 'Received',
  };
  return map[val] || fallback;
}

export function extractMessageId(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const obj = payload as Record<string, unknown>;
  for (const key of ['message_id', 'id', 'messageId', 'msgId']) {
    if (obj[key] !== undefined && obj[key] !== null && String(obj[key]).trim()) {
      return String(obj[key]).trim();
    }
  }
  const nested = obj.data || obj.message || obj.result;
  if (nested && typeof nested === 'object') {
    const nestedObj = nested as Record<string, unknown>;
    for (const key of ['message_id', 'id', 'messageId', 'msgId']) {
      if (nestedObj[key] !== undefined && nestedObj[key] !== null && String(nestedObj[key]).trim()) {
        return String(nestedObj[key]).trim();
      }
    }
  }
  return '';
}

export async function callUpstreamRequest(params: {
  method: 'GET' | 'POST';
  url: string;
  timeoutSec: number;
  headers?: Record<string, string>;
  jsonBody?: Record<string, unknown>;
  formUrlEncoded?: Record<string, string>;
  formData?: FormData;
}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutSec * 1000);
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(params.headers || {}),
  };

  let body: BodyInit | undefined;
  if (params.formData) {
    body = params.formData;
  } else if (params.formUrlEncoded) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = new URLSearchParams(params.formUrlEncoded).toString();
  } else if (params.jsonBody) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(params.jsonBody);
  }

  try {
    const response = await fetch(params.url, {
      method: params.method,
      headers,
      body,
      signal: controller.signal,
    });
    const rawText = await response.text();
    let parsed: unknown = rawText;
    try {
      parsed = rawText ? JSON.parse(rawText) : {};
    } catch {
      parsed = { raw: rawText };
    }
    return {
      ok: response.ok,
      httpStatus: response.status,
      data: parsed,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error calling upstream API';
    return {
      ok: false,
      httpStatus: 0,
      data: { error: message },
    };
  } finally {
    clearTimeout(timer);
  }
}

export function sanitizeJsonString(obj: unknown): string {
  try {
    return JSON.stringify(obj, null, 2);
  } catch {
    return String(obj);
  }
}

const SENSITIVE_LOG_KEYS = new Set([
  'token',
  'pass',
  'password',
  'smtppass',
  'apikey',
  'authtoken',
  'appsid',
  'authorization',
  'secret',
]);

export function redactPayloadForLog(payload: Record<string, unknown>): Record<string, unknown> {
  const copy: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(payload)) {
    const lk = k.toLowerCase();
    if (SENSITIVE_LOG_KEYS.has(lk) || lk.includes('password') || lk.includes('secret')) {
      copy[k] = v ? '***' : '';
    } else if (typeof v === 'string' && v.startsWith('data:') && v.length > 120) {
      copy[k] = `${v.slice(0, 60)}... (${v.length} chars)`;
    } else {
      copy[k] = v;
    }
  }
  return copy;
}
