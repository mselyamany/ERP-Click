import crypto from 'node:crypto';
import type express from 'express';
import {
  DEFAULT_WA_PILOT_BASE_URL,
  normalizeBaseUrl,
  safeCompareSecret,
} from '../utils/networkSecurity';
import {
  callUpstreamRequest,
  extractMessageId,
  formatChatId,
  mapWaStatus,
  plainPhone,
  redactPayloadForLog,
  sanitizeJsonString,
} from '../utils/gatewayHelpers';

const ULTRAMSG_DEFAULT_BASE_URL = 'https://api.ultramsg.com';
const META_CLOUD_DEFAULT_BASE_URL = 'https://graph.facebook.com/v21.0';

type WhatsAppProvider = 'wa_pilot' | 'ultramsg' | 'meta_cloud' | 'custom';

interface IncomingWebhookEvent {
  id: string;
  event: string;
  messageId: string;
  from: string;
  phoneNumber: string;
  senderName?: string;
  provider?: string;
  text: string;
  messageType: 'Text' | 'Image' | 'File' | 'Video' | 'Webhook';
  fileUrl?: string;
  rawPayload: unknown;
  receivedAt: string;
}

const incomingEventsBuffer: IncomingWebhookEvent[] = [];
const seenWebhookMessageIds = new Set<string>();

let runtimeWebhookConfig: {
  webhookKey: string;
  incomingEnabled: boolean;
  allowAnySource: boolean;
  metaVerifyToken: string;
} = {
  webhookKey: (process.env.WA_PILOT_WEBHOOK_KEY || '').trim(),
  incomingEnabled: true,
  allowAnySource: true,
  metaVerifyToken: (process.env.META_WA_VERIFY_TOKEN || '').trim(),
};

const WA_PILOT_DEFAULT_TPLS = new Set([
  'https://api.wapilot.net/api/v2/{INSTANCE_ID}/send-message',
  'https://api.wapilot.net/api/v2/{INSTANCE_ID}/send-file',
  'https://api.wapilot.net/api/v2/{INSTANCE_ID}/send-image',
  'https://api.wapilot.net/api/v2/{INSTANCE_ID}/send-video',
  'https://api.wapilot.net/api/v2/instances/{INSTANCE_ID}/status',
]);

const ULTRAMSG_DEFAULT_TPLS = new Set([
  'https://api.ultramsg.com/{INSTANCE_ID}/messages/chat',
  'https://api.ultramsg.com/{INSTANCE_ID}/messages/document',
  'https://api.ultramsg.com/{INSTANCE_ID}/messages/image',
  'https://api.ultramsg.com/{INSTANCE_ID}/messages/video',
  'https://api.ultramsg.com/{INSTANCE_ID}/instance/status',
]);

const META_CLOUD_DEFAULT_TPLS = new Set([
  'https://graph.facebook.com/v21.0/{PHONE_NUMBER_ID}/messages',
  'https://graph.facebook.com/v21.0/{PHONE_NUMBER_ID}/media',
  'https://graph.facebook.com/v21.0/{PHONE_NUMBER_ID}',
]);

function getProvider(body: Record<string, unknown>): WhatsAppProvider {
  const raw = typeof body.provider === 'string' ? body.provider : 'wa_pilot';
  if (raw === 'ultramsg' || raw === 'meta_cloud' || raw === 'custom') return raw;
  return 'wa_pilot';
}

function resolveCredentials(body: Record<string, unknown>) {
  const provider = getProvider(body);
  const baseUrlRes = normalizeBaseUrl(
    typeof body.apiBaseUrl === 'string' ? body.apiBaseUrl : process.env.WA_PILOT_API_BASE_URL,
    DEFAULT_WA_PILOT_BASE_URL
  );
  const apiToken = (
    (typeof body.apiToken === 'string' ? body.apiToken : '') ||
    process.env.WA_PILOT_API_TOKEN ||
    ''
  ).trim();
  const instanceId = (
    (typeof body.instanceId === 'string' ? body.instanceId : '') ||
    process.env.WA_PILOT_INSTANCE_ID ||
    ''
  ).trim();
  const timeoutSec = Math.min(120, Math.max(5, Number(body.requestTimeout) || 30));
  const defaultCountryCode = String(body.defaultCountryCode ?? '20').replace(/\D/g, '');
  const appendCUs = Boolean(body.appendCUs);
  const instancePhone = typeof body.instancePhone === 'string' ? body.instancePhone : '';

  const waPilotOverrides = {
    messageUrl: typeof body.messageUrl === 'string' ? body.messageUrl.trim() : '',
    documentUrl: typeof body.documentUrl === 'string' ? body.documentUrl.trim() : '',
    imageUrl: typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '',
    videoUrl: typeof body.videoUrl === 'string' ? body.videoUrl.trim() : '',
    statusUrl: typeof body.statusUrl === 'string' ? body.statusUrl.trim() : '',
  };

  const ultraMsgRaw = (body.ultraMsg && typeof body.ultraMsg === 'object' ? body.ultraMsg : {}) as Record<
    string,
    unknown
  >;
  const metaCloudRaw = (body.metaCloud && typeof body.metaCloud === 'object' ? body.metaCloud : {}) as Record<
    string,
    unknown
  >;
  const customApiRaw = (body.customApi && typeof body.customApi === 'object' ? body.customApi : {}) as Record<
    string,
    unknown
  >;

  return {
    provider,
    baseUrlRes,
    apiToken,
    instanceId,
    timeoutSec,
    defaultCountryCode,
    appendCUs,
    instancePhone,
    waPilotOverrides,
    ultraMsgRaw,
    metaCloudRaw,
    customApiRaw,
  };
}

function interpolateInstancePlaceholder(rawUrl: string, instanceId: string): string {
  if (!rawUrl || !instanceId) return rawUrl;
  return rawUrl.replace(
    /\{\{\s*instance_?id\s*\}\}|\{\s*instance_?id\s*\}|instancexxxx/gi,
    encodeURIComponent(instanceId)
  );
}

function extractUltraMsgInstanceFromUrl(urlStr: string): string {
  const match = urlStr.match(/\/(instance[^/?#{}]+)/i);
  if (!match) return '';
  if (match[1].toLowerCase() === 'instancexxxx') return '';
  return match[1];
}

function buildWaPilotUrl(
  creds: ReturnType<typeof resolveCredentials>,
  overrideUrl: string,
  suffixPath: string
): { ok: true; url: string } | { ok: false; error: string } {
  const cleanOverride = overrideUrl.trim();
  if (cleanOverride && !WA_PILOT_DEFAULT_TPLS.has(cleanOverride)) {
    const resolved = interpolateInstancePlaceholder(cleanOverride, creds.instanceId);
    if (/\{\{?\s*instance_?id\s*\}?\}/i.test(resolved)) {
      return { ok: false, error: 'WA Pilot Instance ID is required for the endpoint URL.' };
    }
    return normalizeBaseUrl(resolved, DEFAULT_WA_PILOT_BASE_URL);
  }
  if (!creds.baseUrlRes.ok) return creds.baseUrlRes;
  if (!creds.instanceId) {
    return { ok: false, error: 'API Token and Instance ID are required.' };
  }
  return { ok: true, url: `${creds.baseUrlRes.url}/${suffixPath}` };
}

function resolveUltraMsgConfig(creds: ReturnType<typeof resolveCredentials>) {
  const um = creds.ultraMsgRaw;
  const rawBase = typeof um.apiBaseUrl === 'string' ? um.apiBaseUrl.trim() : '';
  const messageUrl = typeof um.messageUrl === 'string' ? um.messageUrl.trim() : '';
  const documentUrl = typeof um.documentUrl === 'string' ? um.documentUrl.trim() : '';
  const imageUrl = typeof um.imageUrl === 'string' ? um.imageUrl.trim() : '';
  const videoUrl = typeof um.videoUrl === 'string' ? um.videoUrl.trim() : '';
  const statusUrl = typeof um.statusUrl === 'string' ? um.statusUrl.trim() : '';
  const instanceId = (
    (typeof um.instanceId === 'string' ? um.instanceId.trim() : '') ||
    extractUltraMsgInstanceFromUrl(messageUrl) ||
    extractUltraMsgInstanceFromUrl(documentUrl) ||
    extractUltraMsgInstanceFromUrl(rawBase)
  ).trim();
  const baseRes = normalizeBaseUrl(
    interpolateInstancePlaceholder(rawBase, instanceId) || ULTRAMSG_DEFAULT_BASE_URL,
    ULTRAMSG_DEFAULT_BASE_URL
  );
  const apiToken = (typeof um.apiToken === 'string' ? um.apiToken : '').trim();
  const instancePhone = typeof um.instancePhone === 'string' ? um.instancePhone.trim() : '';
  const baseCustomized = Boolean(rawBase && rawBase.replace(/\/+$/, '') !== ULTRAMSG_DEFAULT_BASE_URL);

  const buildUrl = (overrideUrl: string, suffix: string): { ok: true; url: string } | { ok: false; error: string } => {
    const cleanOverride = overrideUrl.trim();
    const shouldUseOverride = Boolean(cleanOverride) && (!baseCustomized || !ULTRAMSG_DEFAULT_TPLS.has(cleanOverride));
    if (shouldUseOverride) {
      const resolvedOverride = interpolateInstancePlaceholder(cleanOverride, instanceId);
      if (/\{\{?\s*instance_?id\s*\}?\}/i.test(resolvedOverride)) {
        return {
          ok: false,
          error: 'UltraMsg Instance ID is required to replace {INSTANCE_ID} in the endpoint URL.',
        };
      }
      return normalizeBaseUrl(resolvedOverride, ULTRAMSG_DEFAULT_BASE_URL);
    }
    if (!baseRes.ok) return baseRes;
    if (!instanceId) {
      return { ok: false, error: 'UltraMsg Instance ID (or explicit endpoint URL) is required.' };
    }
    const baseClean = baseRes.url.endsWith(`/${instanceId}`)
      ? baseRes.url
      : `${baseRes.url}/${encodeURIComponent(instanceId)}`;
    return { ok: true, url: `${baseClean}/${suffix}` };
  };

  return {
    baseRes,
    instanceId,
    apiToken,
    instancePhone,
    messageUrl,
    documentUrl,
    imageUrl,
    videoUrl,
    statusUrl,
    buildUrl,
  };
}

function parseUltraMsgResult(result: { ok: boolean; httpStatus: number; data: unknown }) {
  const rawList = Array.isArray(result.data) ? result.data : null;
  const respObj = (
    rawList && rawList[0] && typeof rawList[0] === 'object'
      ? rawList[0]
      : result.data && typeof result.data === 'object'
      ? result.data
      : {}
  ) as Record<string, unknown>;

  const rawError = respObj.error;
  let errorDetail = '';
  if (typeof rawError === 'string' && rawError.trim()) {
    errorDetail = rawError.trim();
  } else if (rawError && typeof rawError === 'object') {
    errorDetail = JSON.stringify(rawError);
  }

  const explicitlyFailed = respObj.sent === 'false' || respObj.sent === false;
  const explicitlySent = respObj.sent === 'true' || respObj.sent === true || respObj.message === 'ok';
  const sentOk = result.ok && !errorDetail && !explicitlyFailed && (explicitlySent || result.httpStatus === 200);

  const errorMessage = sentOk
    ? ''
    : errorDetail ||
      (typeof respObj.message === 'string' && respObj.message.trim()) ||
      `UltraMsg API error (HTTP ${result.httpStatus})`;

  const messageId = extractMessageId(respObj) || extractMessageId(result.data);
  const derivedStatus = sentOk ? mapWaStatus(respObj.sent || respObj.status || 'sent', 'Sent') : 'Failed';

  return { sentOk, errorMessage, messageId, derivedStatus };
}

function resolveMetaCloudConfig(creds: ReturnType<typeof resolveCredentials>) {
  const mc = creds.metaCloudRaw;
  const rawBase =
    (typeof mc.apiBaseUrl === 'string' ? mc.apiBaseUrl.trim() : '') ||
    process.env.META_WA_API_BASE_URL ||
    META_CLOUD_DEFAULT_BASE_URL;
  const baseRes = normalizeBaseUrl(rawBase, META_CLOUD_DEFAULT_BASE_URL);
  const phoneNumberId = (
    (typeof mc.phoneNumberId === 'string' ? mc.phoneNumberId : '') ||
    process.env.META_WA_PHONE_NUMBER_ID ||
    ''
  ).trim();
  const wabaId = (
    (typeof mc.wabaId === 'string' ? mc.wabaId : '') ||
    process.env.META_WA_WABA_ID ||
    ''
  ).trim();
  const apiToken = (
    (typeof mc.apiToken === 'string' ? mc.apiToken : '') ||
    process.env.META_WA_API_TOKEN ||
    ''
  ).trim();
  const instancePhone = typeof mc.instancePhone === 'string' ? mc.instancePhone.trim() : '';
  const verifyToken = (
    (typeof mc.verifyToken === 'string' ? mc.verifyToken : '') ||
    process.env.META_WA_VERIFY_TOKEN ||
    ''
  ).trim();
  const messagesUrl = typeof mc.messagesUrl === 'string' ? mc.messagesUrl.trim() : '';
  const mediaUrl = typeof mc.mediaUrl === 'string' ? mc.mediaUrl.trim() : '';
  const statusUrl = typeof mc.statusUrl === 'string' ? mc.statusUrl.trim() : '';
  const baseCustomized = Boolean(rawBase && rawBase.replace(/\/+$/, '') !== META_CLOUD_DEFAULT_BASE_URL);

  const buildUrl = (overrideUrl: string, suffix: string): { ok: true; url: string } | { ok: false; error: string } => {
    const cleanOverride = overrideUrl.trim();
    const shouldUseOverride = Boolean(cleanOverride) && (!baseCustomized || !META_CLOUD_DEFAULT_TPLS.has(cleanOverride));
    if (shouldUseOverride) {
      const resolved = cleanOverride.replace(
        /\{\{?\s*phone_?number_?id\s*\}?\}/gi,
        phoneNumberId ? encodeURIComponent(phoneNumberId) : ''
      );
      if (!phoneNumberId && /\{\{?\s*phone_?number_?id\s*\}?\}/i.test(cleanOverride)) {
        return { ok: false, error: 'Meta Phone Number ID is required.' };
      }
      return normalizeBaseUrl(resolved, META_CLOUD_DEFAULT_BASE_URL);
    }
    if (!baseRes.ok) return baseRes;
    if (!phoneNumberId) {
      return { ok: false, error: 'Meta Phone Number ID is required.' };
    }
    return { ok: true, url: `${baseRes.url}/${encodeURIComponent(phoneNumberId)}${suffix}` };
  };

  return {
    baseRes,
    phoneNumberId,
    wabaId,
    apiToken,
    instancePhone,
    verifyToken,
    messagesUrl,
    mediaUrl,
    statusUrl,
    buildUrl,
  };
}

function extractMetaErrorMessage(data: unknown, httpStatus: number): string {
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (obj.error && typeof obj.error === 'object') {
      const err = obj.error as Record<string, unknown>;
      if (typeof err.message === 'string' && err.message.trim()) {
        return err.message.trim();
      }
    }
    if (typeof obj.error === 'string' && obj.error.trim()) return obj.error.trim();
    if (typeof obj.message === 'string' && obj.message.trim()) return obj.message.trim();
  }
  return `Meta WhatsApp Cloud API error (HTTP ${httpStatus})`;
}

function extractMetaMessageId(data: unknown): string {
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (Array.isArray(obj.messages) && obj.messages[0] && typeof obj.messages[0] === 'object') {
      const m = obj.messages[0] as Record<string, unknown>;
      if (typeof m.id === 'string' && m.id.trim()) return m.id.trim();
    }
  }
  return extractMessageId(data);
}

function resolveCustomApiConfig(creds: ReturnType<typeof resolveCredentials>) {
  const ca = creds.customApiRaw;
  const instanceId = typeof ca.instanceId === 'string' ? ca.instanceId.trim() : '';
  const apiToken = typeof ca.apiToken === 'string' ? ca.apiToken.trim() : '';
  const instancePhone = typeof ca.instancePhone === 'string' ? ca.instancePhone.trim() : '';
  const providerName = typeof ca.providerName === 'string' ? ca.providerName.trim() : 'Custom API';
  const authType = typeof ca.authType === 'string' ? ca.authType : 'bearer';
  const authHeaderName = typeof ca.authHeaderName === 'string' ? ca.authHeaderName.trim() : '';
  const contentType = ca.contentType === 'form' ? 'form' : 'json';
  const apiBaseUrl = typeof ca.apiBaseUrl === 'string' ? ca.apiBaseUrl.trim().replace(/\/+$/, '') : '';

  const interpolate = (rawUrl: string) =>
    rawUrl
      .replace(/\{\{\s*api_?base_?url\s*\}\}|\{\s*api_?base_?url\s*\}/gi, apiBaseUrl)
      .replace(/\{\{\s*instance_?id\s*\}\}|\{\s*instance_?id\s*\}/gi, encodeURIComponent(instanceId));

  const validateUrl = (raw?: unknown): { ok: true; url: string } | { ok: false; error: string } => {
    const str = typeof raw === 'string' ? raw.trim() : '';
    if (!str) return { ok: false, error: 'Endpoint URL is required.' };
    const resolved = interpolate(str).trim();
    if (!resolved || resolved.startsWith('/')) {
      return { ok: false, error: 'Custom API Base URL or full endpoint URL is required.' };
    }
    return normalizeBaseUrl(resolved, resolved);
  };

  const extraHeaders: Record<string, string> = {};
  if (typeof ca.extraHeadersJson === 'string' && ca.extraHeadersJson.trim()) {
    try {
      const parsed = JSON.parse(ca.extraHeadersJson);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
          const lower = k.toLowerCase();
          if (!['host', 'content-length', 'connection'].includes(lower) && typeof v === 'string') {
            extraHeaders[k] = v;
          }
        }
      }
    } catch {
      // ignore invalid JSON in extraHeadersJson
    }
  }

  const explicitSendText = typeof ca.sendTextUrl === 'string' ? ca.sendTextUrl.trim() : '';
  const explicitSendMedia = typeof ca.sendMediaUrl === 'string' ? ca.sendMediaUrl.trim() : '';
  const explicitTestUrl = typeof ca.testUrl === 'string' ? ca.testUrl.trim() : '';

  const derivedSendText =
    explicitSendText ||
    (apiBaseUrl
      ? /\/(send|chat|message|messages)\b/i.test(apiBaseUrl)
        ? apiBaseUrl
        : `${apiBaseUrl}/send-text`
      : '');
  const derivedSendMedia =
    explicitSendMedia ||
    (apiBaseUrl
      ? /\/(send|chat|message|messages)\b/i.test(apiBaseUrl)
        ? apiBaseUrl
        : `${apiBaseUrl}/send-media`
      : '');
  const derivedTestUrl = explicitTestUrl || (apiBaseUrl ? `${apiBaseUrl}/status` : '');

  return {
    providerName,
    apiBaseUrl,
    instanceId,
    apiToken,
    instancePhone,
    authType,
    authHeaderName,
    contentType,
    phoneField: (typeof ca.phoneField === 'string' && ca.phoneField.trim()) || 'to',
    textField: (typeof ca.textField === 'string' && ca.textField.trim()) || 'body',
    mediaField: (typeof ca.mediaField === 'string' && ca.mediaField.trim()) || 'document',
    filenameField: (typeof ca.filenameField === 'string' && ca.filenameField.trim()) || 'filename',
    captionField: (typeof ca.captionField === 'string' && ca.captionField.trim()) || 'caption',
    testUrlRaw: derivedTestUrl,
    sendTextUrlRaw: derivedSendText,
    sendMediaUrlRaw: derivedSendMedia,
    extraHeaders,
    validateUrl,
  };
}

function applyCustomAuth(
  url: string,
  ca: ReturnType<typeof resolveCustomApiConfig>,
  payload: Record<string, unknown>
): { finalUrl: string; headers: Record<string, string>; bodyPayload: Record<string, unknown> } {
  let finalUrl = url;
  const headers: Record<string, string> = { ...ca.extraHeaders };
  const bodyPayload: Record<string, unknown> = { ...payload };

  if (ca.apiToken) {
    if (ca.authType === 'bearer') {
      headers[ca.authHeaderName || 'Authorization'] = `Bearer ${ca.apiToken}`;
    } else if (ca.authType === 'token_header') {
      headers[ca.authHeaderName || 'token'] = ca.apiToken;
    } else if (ca.authType === 'x_api_key') {
      headers[ca.authHeaderName || 'X-API-Key'] = ca.apiToken;
    } else if (ca.authType === 'body_token') {
      bodyPayload.token = ca.apiToken;
    } else if (ca.authType === 'query_token') {
      const sep = finalUrl.includes('?') ? '&' : '?';
      finalUrl = `${finalUrl}${sep}token=${encodeURIComponent(ca.apiToken)}`;
    }
  }

  return { finalUrl, headers, bodyPayload };
}

function findMatchingInstance(payload: unknown, instanceId: string): Record<string, unknown> | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as Record<string, unknown>;
  let items = obj.instances ?? obj.data ?? obj;
  if (items && !Array.isArray(items) && typeof items === 'object') {
    items = [items];
  }
  if (!Array.isArray(items)) return null;
  const wanted = instanceId.trim();
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const candidates = new Set([
      String(rec.id ?? '').trim(),
      String(rec.instance_uniquename ?? '').trim(),
      String(rec.instance_id ?? '').trim(),
    ]);
    if (candidates.has(wanted)) {
      return rec;
    }
  }
  return null;
}

function processIncomingWebhookPayload(rawBody: Record<string, unknown>, rawQuery: Record<string, unknown>) {
  const payload: Record<string, unknown> = { ...rawQuery, ...rawBody };

  if (payload.object === 'whatsapp_business_account' || Array.isArray(payload.entry)) {
    const entries = Array.isArray(payload.entry) ? payload.entry : [];
    const added: IncomingWebhookEvent[] = [];

    for (const entryItem of entries) {
      if (!entryItem || typeof entryItem !== 'object') continue;
      const changes = Array.isArray((entryItem as Record<string, unknown>).changes)
        ? ((entryItem as Record<string, unknown>).changes as unknown[])
        : [];
      for (const ch of changes) {
        if (!ch || typeof ch !== 'object') continue;
        const value = ((ch as Record<string, unknown>).value || {}) as Record<string, unknown>;
        const contacts = Array.isArray(value.contacts) ? (value.contacts as Record<string, unknown>[]) : [];
        const messages = Array.isArray(value.messages) ? (value.messages as Record<string, unknown>[]) : [];

        for (const msg of messages) {
          const messageId = String(msg.id || `meta-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`).trim();
          if (seenWebhookMessageIds.has(messageId)) continue;

          const rawFrom = String(msg.from || '').trim();
          const phoneNumber = plainPhone(rawFrom);
          const matchedContact = contacts.find(
            c => plainPhone(String(c.wa_id || '')) === phoneNumber
          );
          const profileObj =
            matchedContact?.profile && typeof matchedContact.profile === 'object'
              ? (matchedContact.profile as Record<string, unknown>)
              : null;
          const senderName = typeof profileObj?.name === 'string' ? profileObj.name.trim() : undefined;

          const rawType = String(msg.type || 'text').toLowerCase();
          let messageType: IncomingWebhookEvent['messageType'] = 'Text';
          let text = '';
          let fileUrl: string | undefined;

          if (rawType === 'text' && msg.text && typeof msg.text === 'object') {
            text = String((msg.text as Record<string, unknown>).body || '').trim();
          } else if (rawType === 'image' && msg.image && typeof msg.image === 'object') {
            messageType = 'Image';
            const img = msg.image as Record<string, unknown>;
            text = String(img.caption || '[Image]').trim();
            if (typeof img.id === 'string') fileUrl = `meta-media:${img.id}`;
          } else if (rawType === 'video' && msg.video && typeof msg.video === 'object') {
            messageType = 'Video';
            const vid = msg.video as Record<string, unknown>;
            text = String(vid.caption || '[Video]').trim();
            if (typeof vid.id === 'string') fileUrl = `meta-media:${vid.id}`;
          } else if (rawType === 'document' && msg.document && typeof msg.document === 'object') {
            messageType = 'File';
            const doc = msg.document as Record<string, unknown>;
            text = String(doc.caption || doc.filename || '[Document]').trim();
            if (typeof doc.id === 'string') fileUrl = `meta-media:${doc.id}`;
          } else if (rawType === 'button' && msg.button && typeof msg.button === 'object') {
            text = String((msg.button as Record<string, unknown>).text || '[Button]').trim();
          } else if (rawType === 'interactive' && msg.interactive && typeof msg.interactive === 'object') {
            const inter = msg.interactive as Record<string, unknown>;
            const reply = (inter.button_reply || inter.list_reply || {}) as Record<string, unknown>;
            text = String(reply.title || reply.id || '[Interactive]').trim();
          } else {
            messageType = 'Webhook';
            text = `[${rawType || 'message'}]`;
          }

          seenWebhookMessageIds.add(messageId);
          const evt: IncomingWebhookEvent = {
            id: `in-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            event: 'meta_message',
            messageId,
            from: rawFrom || phoneNumber || 'meta',
            phoneNumber: phoneNumber || rawFrom || 'meta',
            senderName,
            provider: 'meta_cloud',
            text: text || `[${messageType}]`,
            messageType,
            fileUrl,
            rawPayload: payload,
            receivedAt: new Date().toISOString(),
          };

          incomingEventsBuffer.unshift(evt);
          added.push(evt);
        }
      }
    }

    if (incomingEventsBuffer.length > 200) {
      incomingEventsBuffer.length = 200;
    }

    if (added.length > 0) {
      return { status: 'received' as const, count: added.length, event: added[0] };
    }
    return { status: 'acknowledged' as const, provider: 'meta_cloud' };
  }

  const nestedData =
    payload.payload && typeof payload.payload === 'object'
      ? (payload.payload as Record<string, unknown>)
      : payload.data && typeof payload.data === 'object'
      ? (payload.data as Record<string, unknown>)
      : payload;

  const fromMe = Boolean(nestedData.fromMe ?? payload.fromMe);
  if (fromMe) {
    return { status: 'ignored', reason: 'fromMe' as const };
  }

  const eventName = String(
    payload.event_type || payload.event || nestedData.event || 'message'
  );

  const detectedProvider = payload.event_type
    ? 'ultramsg'
    : payload.payload
    ? 'wa_pilot'
    : String(payload.provider || payload.source || 'external');

  const rawFrom = String(
    nestedData.from ||
      nestedData.chatId ||
      nestedData.sender ||
      nestedData.phone ||
      nestedData.mobile ||
      payload.from ||
      payload.phone ||
      payload.sender ||
      payload.mobile ||
      ''
  ).trim();

  const text = String(
    nestedData.body ||
      nestedData.text ||
      nestedData.message ||
      nestedData.msg ||
      nestedData.content ||
      nestedData.caption ||
      payload.body ||
      payload.text ||
      payload.message ||
      payload.msg ||
      payload.content ||
      payload.caption ||
      ''
  ).trim();

  const rawType = String(nestedData.type || payload.type || '').toLowerCase();
  const messageType: IncomingWebhookEvent['messageType'] =
    rawType.includes('image')
      ? 'Image'
      : rawType.includes('video')
      ? 'Video'
      : rawType.includes('document') || rawType.includes('file') || rawType.includes('pdf')
      ? 'File'
      : text
      ? 'Text'
      : 'Webhook';

  const mediaObj =
    nestedData.media && typeof nestedData.media === 'object'
      ? (nestedData.media as Record<string, unknown>)
      : null;
  const fileUrl =
    typeof mediaObj?.url === 'string'
      ? mediaObj.url
      : typeof nestedData.media === 'string' && nestedData.media.startsWith('http')
      ? nestedData.media
      : typeof nestedData.mediaUrl === 'string'
      ? nestedData.mediaUrl
      : typeof payload.mediaUrl === 'string'
      ? payload.mediaUrl
      : undefined;

  const messageId = String(
    nestedData.id ||
      payload.message_id ||
      nestedData.message_id ||
      payload.messageId ||
      `wh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  ).trim();

  if (seenWebhookMessageIds.has(messageId)) {
    return { status: 'duplicate' as const, messageId };
  }

  const senderName = String(
    nestedData.pushname || nestedData.notifyName || nestedData.senderName || payload.senderName || ''
  ).trim();

  const phoneNumber = plainPhone(rawFrom);
  seenWebhookMessageIds.add(messageId);
  const evt: IncomingWebhookEvent = {
    id: `in-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    event: eventName,
    messageId,
    from: rawFrom || phoneNumber || 'external',
    phoneNumber: phoneNumber || rawFrom || 'external',
    senderName: senderName || undefined,
    provider: detectedProvider,
    text: text || `[${messageType}]`,
    messageType,
    fileUrl,
    rawPayload: payload,
    receivedAt: new Date().toISOString(),
  };

  incomingEventsBuffer.unshift(evt);
  if (incomingEventsBuffer.length > 200) {
    incomingEventsBuffer.length = 200;
  }

  return { status: 'received' as const, event: evt };
}

export async function executeSendWhatsAppText(
  body: Record<string, unknown>
): Promise<{ httpStatusCode: number; payload: Record<string, unknown> }> {
  const creds = resolveCredentials(body);
  const phone = typeof body.phone === 'string' ? body.phone : '';
  const text = typeof body.text === 'string' ? body.text : '';

  if (!text.trim()) {
    return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: 'Message text is required.' } };
  }

  const formatted = formatChatId(phone, creds.defaultCountryCode, creds.appendCUs);
  if (!formatted.ok) {
    return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: formatted.error } };
  }

  const idempotencyKey =
    (typeof body.idempotencyKey === 'string' && body.idempotencyKey.trim()) || crypto.randomUUID();

  if (creds.provider === 'meta_cloud') {
    const mc = resolveMetaCloudConfig(creds);
    if (!mc.baseRes.ok) {
      return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: mc.baseRes.error } };
    }
    if (!mc.apiToken || !mc.phoneNumberId) {
      return {
        httpStatusCode: 400,
        payload: {
          ok: false,
          status: 'Failed',
          error: 'Meta Phone Number ID and Access Token are required.',
        },
      };
    }
    const ownDigits = plainPhone(mc.instancePhone);
    if (ownDigits && formatted.normalizedDigits && formatted.normalizedDigits === ownDigits) {
      return {
        httpStatusCode: 400,
        payload: {
          ok: false,
          status: 'Failed',
          error: 'Cannot send a WhatsApp message to the same number as the connected WhatsApp instance.',
        },
      };
    }

    const msgUrlRes = mc.buildUrl(mc.messagesUrl, '/messages');
    if (!msgUrlRes.ok) {
      return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: msgUrlRes.error } };
    }
    const requestUrl = msgUrlRes.url;
    const requestPayload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: formatted.normalizedDigits,
      type: 'text',
      text: {
        preview_url: false,
        body: text.trim(),
      },
    };

    const result = await callUpstreamRequest({
      method: 'POST',
      url: requestUrl,
      headers: { Authorization: `Bearer ${mc.apiToken}` },
      jsonBody: requestPayload,
      timeoutSec: creds.timeoutSec,
    });

    const messageId = extractMetaMessageId(result.data);
    const errorMessage = result.ok ? '' : extractMetaErrorMessage(result.data, result.httpStatus);

    return {
      httpStatusCode: result.ok ? 200 : result.httpStatus || 502,
      payload: {
        ok: result.ok,
        status: result.ok ? 'Sent' : 'Failed',
        httpStatus: result.httpStatus,
        messageId,
        idempotencyKey,
        chatId: formatted.normalizedDigits,
        phoneNumber: formatted.normalizedDigits,
        requestUrl,
        requestJson: sanitizeJsonString(requestPayload),
        responseJson: sanitizeJsonString(result.data),
        errorMessage,
      },
    };
  }

  if (creds.provider === 'ultramsg') {
    const um = resolveUltraMsgConfig(creds);
    if (!um.apiToken) {
      return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: 'UltraMsg API Token is required.' } };
    }
    const ownDigits = plainPhone(um.instancePhone);
    if (ownDigits && formatted.normalizedDigits && formatted.normalizedDigits === ownDigits) {
      return {
        httpStatusCode: 400,
        payload: {
          ok: false,
          status: 'Failed',
          error: 'Cannot send a WhatsApp message to the same number as the connected WhatsApp instance.',
        },
      };
    }
    const urlRes = um.buildUrl(um.messageUrl, 'messages/chat');
    if (!urlRes.ok) {
      return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: urlRes.error } };
    }

    const formPayload: Record<string, string> = {
      token: um.apiToken,
      to: formatted.chatId,
      body: text.trim(),
    };

    const result = await callUpstreamRequest({
      method: 'POST',
      url: urlRes.url,
      formUrlEncoded: formPayload,
      timeoutSec: creds.timeoutSec,
    });

    const { sentOk, errorMessage, messageId, derivedStatus } = parseUltraMsgResult(result);

    return {
      httpStatusCode: sentOk ? 200 : result.httpStatus || 502,
      payload: {
        ok: sentOk,
        status: derivedStatus,
        httpStatus: result.httpStatus,
        messageId,
        idempotencyKey,
        chatId: formatted.chatId,
        phoneNumber: formatted.normalizedDigits,
        requestUrl: urlRes.url,
        requestJson: sanitizeJsonString(redactPayloadForLog(formPayload)),
        responseJson: sanitizeJsonString(result.data),
        errorMessage,
      },
    };
  }

  if (creds.provider === 'custom') {
    const ca = resolveCustomApiConfig(creds);
    const ownDigits = plainPhone(ca.instancePhone);
    if (ownDigits && formatted.normalizedDigits && formatted.normalizedDigits === ownDigits) {
      return {
        httpStatusCode: 400,
        payload: {
          ok: false,
          status: 'Failed',
          error: 'Cannot send a WhatsApp message to the same number as the connected WhatsApp instance.',
        },
      };
    }
    const urlRes = ca.validateUrl(ca.sendTextUrlRaw);
    if (!urlRes.ok) {
      return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: urlRes.error } };
    }
    const rawPayload: Record<string, unknown> = {
      [ca.phoneField]: formatted.chatId,
      [ca.textField]: text.trim(),
    };
    const { finalUrl, headers, bodyPayload } = applyCustomAuth(urlRes.url, ca, rawPayload);

    const result =
      ca.contentType === 'form'
        ? await callUpstreamRequest({
            method: 'POST',
            url: finalUrl,
            headers,
            formUrlEncoded: Object.fromEntries(
              Object.entries(bodyPayload).map(([k, v]) => [k, String(v ?? '')])
            ),
            timeoutSec: creds.timeoutSec,
          })
        : await callUpstreamRequest({
            method: 'POST',
            url: finalUrl,
            headers,
            jsonBody: bodyPayload,
            timeoutSec: creds.timeoutSec,
          });

    const respObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
    const hasExplicitError = Boolean(respObj.error && respObj.sent !== 'true' && respObj.sent !== true);
    const isOk = result.ok && !hasExplicitError;
    const messageId = extractMessageId(result.data);
    const derivedStatus = isOk ? mapWaStatus(respObj.status || respObj.sent || respObj.ack, 'Sent') : 'Failed';
    const errorMessage = isOk
      ? ''
      : String(respObj.error || respObj.message || `Custom API error (${result.httpStatus})`);

    return {
      httpStatusCode: isOk ? 200 : result.httpStatus || 502,
      payload: {
        ok: isOk,
        status: derivedStatus,
        httpStatus: result.httpStatus,
        messageId,
        idempotencyKey,
        chatId: formatted.chatId,
        phoneNumber: formatted.normalizedDigits,
        requestUrl: finalUrl,
        requestJson: sanitizeJsonString(redactPayloadForLog(bodyPayload)),
        responseJson: sanitizeJsonString(result.data),
        errorMessage,
      },
    };
  }

  // Default Provider: WA Pilot v2
  if (!creds.baseUrlRes.ok) {
    return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: creds.baseUrlRes.error } };
  }
  if (!creds.apiToken || !creds.instanceId) {
    return {
      httpStatusCode: 400,
      payload: {
        ok: false,
        status: 'Failed',
        error: 'WA Pilot API Token and Instance ID must be configured.',
      },
    };
  }

  const ownDigits = plainPhone(creds.instancePhone);
  if (ownDigits && formatted.normalizedDigits && formatted.normalizedDigits === ownDigits) {
    return {
      httpStatusCode: 400,
      payload: {
        ok: false,
        status: 'Failed',
        error: 'Cannot send a WhatsApp message to the same number as the connected WhatsApp instance.',
      },
    };
  }

  const msgUrlRes = buildWaPilotUrl(
    creds,
    creds.waPilotOverrides.messageUrl,
    `${encodeURIComponent(creds.instanceId)}/send-message`
  );
  if (!msgUrlRes.ok) {
    return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: msgUrlRes.error } };
  }
  const requestUrl = msgUrlRes.url;
  const requestPayload = {
    chat_id: formatted.chatId,
    text: text.trim(),
  };

  const result = await callUpstreamRequest({
    method: 'POST',
    url: requestUrl,
    headers: { token: creds.apiToken, 'Idempotency-Key': idempotencyKey },
    jsonBody: requestPayload,
    timeoutSec: creds.timeoutSec,
  });

  const respObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
  const messageId = extractMessageId(result.data);
  const derivedStatus = result.ok
    ? mapWaStatus(respObj.status || respObj.ack, 'Sent')
    : 'Failed';
  const errorMessage = result.ok
    ? ''
    : String(respObj.message || respObj.error || `WA Pilot API error (${result.httpStatus})`);

  return {
    httpStatusCode: result.ok ? 200 : result.httpStatus || 502,
    payload: {
      ok: result.ok,
      status: derivedStatus,
      httpStatus: result.httpStatus,
      messageId,
      idempotencyKey,
      chatId: formatted.chatId,
      phoneNumber: formatted.normalizedDigits,
      requestUrl,
      requestJson: sanitizeJsonString(requestPayload),
      responseJson: sanitizeJsonString(result.data),
      errorMessage,
    },
  };
}

export function registerWaPilotRoutes(app: express.Express) {
  app.get('/api/wa-pilot/env-status', (_req, res) => {
    res.json({
      hasEnvToken: Boolean((process.env.WA_PILOT_API_TOKEN || '').trim()),
      hasEnvInstanceId: Boolean((process.env.WA_PILOT_INSTANCE_ID || '').trim()),
      hasEnvWebhookKey: Boolean((process.env.WA_PILOT_WEBHOOK_KEY || '').trim()),
      defaultBaseUrl: (process.env.WA_PILOT_API_BASE_URL || DEFAULT_WA_PILOT_BASE_URL).trim() || DEFAULT_WA_PILOT_BASE_URL,
    });
  });

  app.post('/api/wa-pilot/register-webhook-config', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const envKey = (process.env.WA_PILOT_WEBHOOK_KEY || '').trim();
    const envMetaVerify = (process.env.META_WA_VERIFY_TOKEN || '').trim();
    runtimeWebhookConfig = {
      webhookKey: envKey || (typeof body.webhookKey === 'string' ? body.webhookKey.trim() : ''),
      incomingEnabled: body.incomingEnabled !== false,
      allowAnySource: body.allowAnySource !== false,
      metaVerifyToken:
        envMetaVerify || (typeof body.metaVerifyToken === 'string' ? body.metaVerifyToken.trim() : ''),
    };
    res.json({
      ok: true,
      incomingEnabled: runtimeWebhookConfig.incomingEnabled,
      allowAnySource: runtimeWebhookConfig.allowAnySource,
    });
  });

  app.post('/api/wa-pilot/test-connection', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const creds = resolveCredentials(body);

    if (creds.provider === 'meta_cloud') {
      const mc = resolveMetaCloudConfig(creds);
      if (!mc.baseRes.ok) {
        return res.status(400).json({ success: false, error: mc.baseRes.error });
      }
      if (!mc.apiToken) {
        return res.status(400).json({ success: false, error: 'Meta WhatsApp Access Token is required.' });
      }
      if (!mc.phoneNumberId) {
        return res.status(400).json({ success: false, error: 'Meta Phone Number ID is required.' });
      }

      const statusUrlRes = mc.buildUrl(mc.statusUrl, '');
      if (!statusUrlRes.ok) {
        return res.status(400).json({ success: false, error: statusUrlRes.error });
      }
      const sep = statusUrlRes.url.includes('?') ? '&' : '?';
      const url = `${statusUrlRes.url}${sep}fields=id,display_phone_number,verified_name,quality_rating`;
      const result = await callUpstreamRequest({
        method: 'GET',
        url,
        headers: { Authorization: `Bearer ${mc.apiToken}` },
        timeoutSec: creds.timeoutSec,
      });

      if (!result.ok) {
        return res.status(result.httpStatus || 502).json({
          success: false,
          httpStatus: result.httpStatus,
          error: extractMetaErrorMessage(result.data, result.httpStatus),
          response: result.data,
        });
      }

      const dataObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
      const instancePhone = plainPhone(String(dataObj.display_phone_number || '')) || mc.instancePhone;

      return res.json({
        success: true,
        httpStatus: result.httpStatus,
        instance: result.data,
        instancePhone,
        message: 'Meta WhatsApp Business Cloud API connected successfully.',
      });
    }

    if (creds.provider === 'ultramsg') {
      const um = resolveUltraMsgConfig(creds);
      if (!um.apiToken) {
        return res.status(400).json({ success: false, error: 'UltraMsg Token is required.' });
      }
      const statusUrlRes = um.buildUrl(um.statusUrl, `instance/status?token=${encodeURIComponent(um.apiToken)}`);
      if (!statusUrlRes.ok) {
        return res.status(400).json({ success: false, error: statusUrlRes.error });
      }
      const statusUrl = /[?&]token=/i.test(statusUrlRes.url)
        ? statusUrlRes.url
        : `${statusUrlRes.url}${statusUrlRes.url.includes('?') ? '&' : '?'}token=${encodeURIComponent(um.apiToken)}`;
      const result = await callUpstreamRequest({
        method: 'GET',
        url: statusUrl,
        timeoutSec: creds.timeoutSec,
      });
      const dataObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
      if (!result.ok || dataObj.error) {
        return res.status(result.httpStatus || 502).json({
          success: false,
          httpStatus: result.httpStatus,
          error: String(dataObj.error || dataObj.message || `HTTP ${result.httpStatus}`),
          response: result.data,
        });
      }

      let instancePhone = um.instancePhone;
      const meUrlRes = um.buildUrl('', `instance/me?token=${encodeURIComponent(um.apiToken)}`);
      if (meUrlRes.ok) {
        const meRes = await callUpstreamRequest({
          method: 'GET',
          url: meUrlRes.url,
          timeoutSec: creds.timeoutSec,
        });
        if (meRes.ok && meRes.data && typeof meRes.data === 'object') {
          const meObj = meRes.data as Record<string, unknown>;
          const rawMe = meObj.id || meObj.phone || meObj.number || '';
          const parsedPhone = plainPhone(String(rawMe));
          if (parsedPhone) instancePhone = parsedPhone;
        }
      }

      return res.json({
        success: true,
        httpStatus: result.httpStatus,
        instance: result.data,
        instancePhone,
        message: 'UltraMsg connection successful.',
      });
    }

    if (creds.provider === 'custom') {
      const ca = resolveCustomApiConfig(creds);
      if (!ca.sendTextUrlRaw) {
        return res.status(400).json({ success: false, error: 'Custom API Send Text URL is required.' });
      }
      const sendUrlCheck = ca.validateUrl(ca.sendTextUrlRaw);
      if (!sendUrlCheck.ok) {
        return res.status(400).json({ success: false, error: sendUrlCheck.error });
      }
      if (!ca.testUrlRaw) {
        return res.json({
          success: true,
          httpStatus: 200,
          instancePhone: ca.instancePhone,
          message: 'Custom API endpoint URL validated (no Test URL configured).',
        });
      }
      const testUrlRes = ca.validateUrl(ca.testUrlRaw);
      if (!testUrlRes.ok) {
        return res.status(400).json({ success: false, error: testUrlRes.error });
      }
      const { finalUrl, headers } = applyCustomAuth(testUrlRes.url, ca, {});
      const result = await callUpstreamRequest({
        method: 'GET',
        url: finalUrl,
        headers,
        timeoutSec: creds.timeoutSec,
      });
      if (!result.ok) {
        const errObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
        return res.status(result.httpStatus || 502).json({
          success: false,
          httpStatus: result.httpStatus,
          error: String(errObj.message || errObj.error || `HTTP ${result.httpStatus}`),
          response: result.data,
        });
      }
      return res.json({
        success: true,
        httpStatus: result.httpStatus,
        instance: result.data,
        instancePhone: ca.instancePhone,
        message: `${ca.providerName} connected successfully.`,
      });
    }

    if (!creds.baseUrlRes.ok) {
      return res.status(400).json({ success: false, error: creds.baseUrlRes.error });
    }
    if (!creds.apiToken) {
      return res.status(400).json({ success: false, error: 'API Token is required.' });
    }
    if (!creds.instanceId) {
      return res.status(400).json({ success: false, error: 'Instance ID / Unique Name is required.' });
    }

    const url = `${creds.baseUrlRes.url}/instances`;
    const result = await callUpstreamRequest({
      method: 'GET',
      url,
      headers: { token: creds.apiToken },
      timeoutSec: creds.timeoutSec,
    });

    if (!result.ok) {
      const errDetail =
        (result.data as Record<string, unknown>)?.message ||
        (result.data as Record<string, unknown>)?.error ||
        `HTTP ${result.httpStatus}`;
      return res.status(result.httpStatus || 502).json({
        success: false,
        httpStatus: result.httpStatus,
        error: String(errDetail),
        response: result.data,
      });
    }

    const matched = findMatchingInstance(result.data, creds.instanceId);
    if (!matched) {
      return res.status(404).json({
        success: false,
        httpStatus: result.httpStatus,
        error: 'The configured Instance ID was not found in the instances available to this API Token.',
        response: result.data,
      });
    }

    const rawPhone =
      matched.me_id || matched.phone || matched.phone_number || matched.wid || '';
    const instancePhone = plainPhone(String(rawPhone));

    return res.json({
      success: true,
      httpStatus: result.httpStatus,
      instance: matched,
      instancePhone,
      message: 'Connection successful. The configured instance is accessible.',
    });
  });

  app.post('/api/wa-pilot/instance-status', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const creds = resolveCredentials(body);

    if (creds.provider === 'meta_cloud') {
      const mc = resolveMetaCloudConfig(creds);
      if (!mc.baseRes.ok) {
        return res.status(400).json({ success: false, error: mc.baseRes.error });
      }
      if (!mc.apiToken || !mc.phoneNumberId) {
        return res.status(400).json({
          success: false,
          error: 'Meta Phone Number ID and Access Token are required.',
        });
      }
      const statusUrlRes = mc.buildUrl(mc.statusUrl, '');
      if (!statusUrlRes.ok) {
        return res.status(400).json({ success: false, error: statusUrlRes.error });
      }
      const sep = statusUrlRes.url.includes('?') ? '&' : '?';
      const url = `${statusUrlRes.url}${sep}fields=id,display_phone_number,verified_name,quality_rating,messaging_limit_tier,name_status`;
      const result = await callUpstreamRequest({
        method: 'GET',
        url,
        headers: { Authorization: `Bearer ${mc.apiToken}` },
        timeoutSec: creds.timeoutSec,
      });
      if (!result.ok) {
        return res.status(result.httpStatus || 502).json({
          success: false,
          httpStatus: result.httpStatus,
          error: extractMetaErrorMessage(result.data, result.httpStatus),
          response: result.data,
        });
      }
      return res.json({ success: true, httpStatus: result.httpStatus, statusPayload: result.data });
    }

    if (creds.provider === 'ultramsg') {
      const um = resolveUltraMsgConfig(creds);
      if (!um.apiToken) {
        return res.status(400).json({ success: false, error: 'UltraMsg Token is required.' });
      }
      const statusUrlRes = um.buildUrl(um.statusUrl, `instance/status?token=${encodeURIComponent(um.apiToken)}`);
      if (!statusUrlRes.ok) {
        return res.status(400).json({ success: false, error: statusUrlRes.error });
      }
      const statusUrl = /[?&]token=/i.test(statusUrlRes.url)
        ? statusUrlRes.url
        : `${statusUrlRes.url}${statusUrlRes.url.includes('?') ? '&' : '?'}token=${encodeURIComponent(um.apiToken)}`;
      const result = await callUpstreamRequest({
        method: 'GET',
        url: statusUrl,
        timeoutSec: creds.timeoutSec,
      });
      if (!result.ok) {
        const errObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
        return res.status(result.httpStatus || 502).json({
          success: false,
          httpStatus: result.httpStatus,
          error: String(errObj.message || errObj.error || `HTTP ${result.httpStatus}`),
          response: result.data,
        });
      }
      return res.json({ success: true, httpStatus: result.httpStatus, statusPayload: result.data });
    }

    if (creds.provider === 'custom') {
      const ca = resolveCustomApiConfig(creds);
      if (!ca.testUrlRaw) {
        return res.status(400).json({ success: false, error: 'Custom API Base URL or Test / Status URL is required.' });
      }
      const testUrlRes = ca.validateUrl(ca.testUrlRaw);
      if (!testUrlRes.ok) {
        return res.status(400).json({ success: false, error: testUrlRes.error });
      }
      const { finalUrl, headers } = applyCustomAuth(testUrlRes.url, ca, {});
      const result = await callUpstreamRequest({
        method: 'GET',
        url: finalUrl,
        headers,
        timeoutSec: creds.timeoutSec,
      });
      if (!result.ok) {
        const errObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
        return res.status(result.httpStatus || 502).json({
          success: false,
          httpStatus: result.httpStatus,
          error: String(errObj.message || errObj.error || `HTTP ${result.httpStatus}`),
          response: result.data,
        });
      }
      return res.json({ success: true, httpStatus: result.httpStatus, statusPayload: result.data });
    }

    if (!creds.apiToken || !creds.instanceId) {
      return res.status(400).json({ success: false, error: 'API Token and Instance ID are required.' });
    }
    const statusUrlRes = buildWaPilotUrl(
      creds,
      creds.waPilotOverrides.statusUrl,
      `instances/${encodeURIComponent(creds.instanceId)}/status`
    );
    if (!statusUrlRes.ok) {
      return res.status(400).json({ success: false, error: statusUrlRes.error });
    }

    const result = await callUpstreamRequest({
      method: 'GET',
      url: statusUrlRes.url,
      headers: { token: creds.apiToken },
      timeoutSec: creds.timeoutSec,
    });

    if (!result.ok) {
      const errDetail =
        (result.data as Record<string, unknown>)?.message ||
        (result.data as Record<string, unknown>)?.error ||
        `HTTP ${result.httpStatus}`;
      return res.status(result.httpStatus || 502).json({
        success: false,
        httpStatus: result.httpStatus,
        error: String(errDetail),
        response: result.data,
      });
    }

    return res.json({
      success: true,
      httpStatus: result.httpStatus,
      statusPayload: result.data,
    });
  });

  app.post('/api/wa-pilot/send-text', async (req, res) => {
    const out = await executeSendWhatsAppText((req.body || {}) as Record<string, unknown>);
    return res.status(out.httpStatusCode).json(out.payload);
  });

  app.post('/api/wa-pilot/send-media', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const creds = resolveCredentials(body);

    const phone = typeof body.phone === 'string' ? body.phone : '';
    const caption = typeof body.caption === 'string' ? body.caption : '';
    const mediaType = (typeof body.mediaType === 'string' ? body.mediaType : 'file').toLowerCase();
    const fileBase64Raw = typeof body.fileBase64 === 'string' ? body.fileBase64 : '';
    const filename = (typeof body.filename === 'string' ? body.filename : 'document.pdf').trim() || 'document.pdf';
    const mimeType =
      (typeof body.mimeType === 'string' ? body.mimeType : 'application/pdf').trim() || 'application/pdf';

    if (!fileBase64Raw) {
      return res.status(400).json({ ok: false, status: 'Failed', error: 'File payload is required.' });
    }

    const formatted = formatChatId(phone, creds.defaultCountryCode, creds.appendCUs);
    if (!formatted.ok) {
      return res.status(400).json({ ok: false, status: 'Failed', error: formatted.error });
    }

    const cleanBase64 = fileBase64Raw.includes(',') ? fileBase64Raw.split(',', 2)[1] : fileBase64Raw;
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.length === 0) {
      return res.status(400).json({ ok: false, status: 'Failed', error: 'Invalid base64 media content.' });
    }

    const dataUrl = `data:${mimeType};base64,${cleanBase64}`;
    const idempotencyKey =
      (typeof body.idempotencyKey === 'string' && body.idempotencyKey.trim()) || crypto.randomUUID();

    if (creds.provider === 'meta_cloud') {
      const mc = resolveMetaCloudConfig(creds);
      if (!mc.baseRes.ok) {
        return res.status(400).json({ ok: false, status: 'Failed', error: mc.baseRes.error });
      }
      if (!mc.apiToken || !mc.phoneNumberId) {
        return res.status(400).json({
          ok: false,
          status: 'Failed',
          error: 'Meta Phone Number ID and Access Token are required.',
        });
      }
      const ownDigits = plainPhone(mc.instancePhone);
      if (ownDigits && formatted.normalizedDigits && formatted.normalizedDigits === ownDigits) {
        return res.status(400).json({
          ok: false,
          status: 'Failed',
          error: 'Cannot send a WhatsApp message to the same number as the connected WhatsApp instance.',
        });
      }

      const mediaUploadUrlRes = mc.buildUrl(mc.mediaUrl, '/media');
      if (!mediaUploadUrlRes.ok) {
        return res.status(400).json({ ok: false, status: 'Failed', error: mediaUploadUrlRes.error });
      }
      const uploadUrl = mediaUploadUrlRes.url;
      const uploadForm = new FormData();
      uploadForm.append('messaging_product', 'whatsapp');
      uploadForm.append('type', mimeType);
      uploadForm.append('file', new Blob([buffer], { type: mimeType }), filename);

      const uploadResult = await callUpstreamRequest({
        method: 'POST',
        url: uploadUrl,
        headers: { Authorization: `Bearer ${mc.apiToken}` },
        formData: uploadForm,
        timeoutSec: creds.timeoutSec,
      });

      const uploadedObj = (
        uploadResult.data && typeof uploadResult.data === 'object' ? uploadResult.data : {}
      ) as Record<string, unknown>;
      const mediaId = typeof uploadedObj.id === 'string' ? uploadedObj.id.trim() : '';

      if (!uploadResult.ok || !mediaId) {
        const errMessage = extractMetaErrorMessage(uploadResult.data, uploadResult.httpStatus);
        return res.status(uploadResult.httpStatus || 502).json({
          ok: false,
          status: 'Failed',
          httpStatus: uploadResult.httpStatus,
          idempotencyKey,
          chatId: formatted.normalizedDigits,
          phoneNumber: formatted.normalizedDigits,
          requestUrl: uploadUrl,
          requestJson: sanitizeJsonString({ step: 'media_upload', filename, mimeType, sizeBytes: buffer.length }),
          responseJson: sanitizeJsonString(uploadResult.data),
          errorMessage: errMessage,
        });
      }

      const metaType = mediaType === 'image' ? 'image' : mediaType === 'video' ? 'video' : 'document';
      const mediaPayload: Record<string, unknown> = { id: mediaId };
      if (metaType === 'document') {
        mediaPayload.filename = filename;
      }
      if (caption.trim()) {
        mediaPayload.caption = caption.trim();
      }

      const msgUrlRes = mc.buildUrl(mc.messagesUrl, '/messages');
      if (!msgUrlRes.ok) {
        return res.status(400).json({ ok: false, status: 'Failed', error: msgUrlRes.error });
      }
      const requestUrl = msgUrlRes.url;
      const requestPayload: Record<string, unknown> = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: formatted.normalizedDigits,
        type: metaType,
        [metaType]: mediaPayload,
      };

      const result = await callUpstreamRequest({
        method: 'POST',
        url: requestUrl,
        headers: { Authorization: `Bearer ${mc.apiToken}` },
        jsonBody: requestPayload,
        timeoutSec: creds.timeoutSec,
      });

      const messageId = extractMetaMessageId(result.data);
      const errorMessage = result.ok ? '' : extractMetaErrorMessage(result.data, result.httpStatus);

      return res.status(result.ok ? 200 : result.httpStatus || 502).json({
        ok: result.ok,
        status: result.ok ? 'Sent' : 'Failed',
        httpStatus: result.httpStatus,
        messageId,
        idempotencyKey,
        chatId: formatted.normalizedDigits,
        phoneNumber: formatted.normalizedDigits,
        requestUrl,
        requestJson: sanitizeJsonString(requestPayload),
        responseJson: sanitizeJsonString(result.data),
        errorMessage,
      });
    }

    if (creds.provider === 'ultramsg') {
      const um = resolveUltraMsgConfig(creds);
      if (!um.apiToken) {
        return res.status(400).json({ ok: false, status: 'Failed', error: 'UltraMsg API Token is required.' });
      }
      const ownDigits = plainPhone(um.instancePhone);
      if (ownDigits && formatted.normalizedDigits && formatted.normalizedDigits === ownDigits) {
        return res.status(400).json({
          ok: false,
          status: 'Failed',
          error: 'Cannot send a WhatsApp message to the same number as the connected WhatsApp instance.',
        });
      }

      const overrideUrl =
        mediaType === 'image' ? um.imageUrl : mediaType === 'video' ? um.videoUrl : um.documentUrl;
      const suffix =
        mediaType === 'image'
          ? 'messages/image'
          : mediaType === 'video'
          ? 'messages/video'
          : 'messages/document';
      const urlRes = um.buildUrl(overrideUrl, suffix);
      if (!urlRes.ok) {
        return res.status(400).json({ ok: false, status: 'Failed', error: urlRes.error });
      }

      const formPayload: Record<string, string> = {
        token: um.apiToken,
        to: formatted.chatId,
      };
      if (mediaType === 'image') {
        formPayload.image = dataUrl;
        if (caption.trim()) formPayload.caption = caption.trim().slice(0, 1024);
      } else if (mediaType === 'video') {
        formPayload.video = dataUrl;
        if (caption.trim()) formPayload.caption = caption.trim().slice(0, 1024);
      } else {
        formPayload.filename = filename;
        formPayload.document = dataUrl;
        formPayload.caption = (caption.trim() || filename).slice(0, 1024);
      }

      let result = await callUpstreamRequest({
        method: 'POST',
        url: urlRes.url,
        formUrlEncoded: formPayload,
        timeoutSec: creds.timeoutSec,
      });

      let parsed = parseUltraMsgResult(result);
      if (
        !parsed.sentOk &&
        /base64|document|image|video|format|invalid/i.test(parsed.errorMessage) &&
        !/token|instance/i.test(parsed.errorMessage)
      ) {
        const retryPayload = { ...formPayload };
        if (mediaType === 'image') retryPayload.image = cleanBase64;
        else if (mediaType === 'video') retryPayload.video = cleanBase64;
        else retryPayload.document = cleanBase64;

        result = await callUpstreamRequest({
          method: 'POST',
          url: urlRes.url,
          formUrlEncoded: retryPayload,
          timeoutSec: creds.timeoutSec,
        });
        parsed = parseUltraMsgResult(result);
      }

      const { sentOk, errorMessage, messageId, derivedStatus } = parsed;

      return res.status(sentOk ? 200 : result.httpStatus || 502).json({
        ok: sentOk,
        status: derivedStatus,
        httpStatus: result.httpStatus,
        messageId,
        idempotencyKey,
        chatId: formatted.chatId,
        phoneNumber: formatted.normalizedDigits,
        requestUrl: urlRes.url,
        requestJson: sanitizeJsonString(redactPayloadForLog(formPayload)),
        responseJson: sanitizeJsonString(result.data),
        errorMessage,
      });
    }

    if (creds.provider === 'custom') {
      const ca = resolveCustomApiConfig(creds);
      const ownDigits = plainPhone(ca.instancePhone);
      if (ownDigits && formatted.normalizedDigits && formatted.normalizedDigits === ownDigits) {
        return res.status(400).json({
          ok: false,
          status: 'Failed',
          error: 'Cannot send a WhatsApp message to the same number as the connected WhatsApp instance.',
        });
      }
      const targetRaw = ca.sendMediaUrlRaw || ca.sendTextUrlRaw;
      const urlRes = ca.validateUrl(targetRaw);
      if (!urlRes.ok) {
        return res.status(400).json({ ok: false, status: 'Failed', error: urlRes.error });
      }
      const rawPayload: Record<string, unknown> = {
        [ca.phoneField]: formatted.chatId,
        [ca.mediaField]: dataUrl,
        [ca.filenameField]: filename,
      };
      if (caption.trim()) {
        rawPayload[ca.captionField] = caption.trim();
      }
      const { finalUrl, headers, bodyPayload } = applyCustomAuth(urlRes.url, ca, rawPayload);

      const result =
        ca.contentType === 'form'
          ? await callUpstreamRequest({
              method: 'POST',
              url: finalUrl,
              headers,
              formUrlEncoded: Object.fromEntries(
                Object.entries(bodyPayload).map(([k, v]) => [k, String(v ?? '')])
              ),
              timeoutSec: creds.timeoutSec,
            })
          : await callUpstreamRequest({
              method: 'POST',
              url: finalUrl,
              headers,
              jsonBody: bodyPayload,
              timeoutSec: creds.timeoutSec,
            });

      const respObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
      const hasExplicitError = Boolean(respObj.error && respObj.sent !== 'true' && respObj.sent !== true);
      const isOk = result.ok && !hasExplicitError;
      const messageId = extractMessageId(result.data);
      const derivedStatus = isOk ? mapWaStatus(respObj.status || respObj.sent || respObj.ack, 'Sent') : 'Failed';
      const errorMessage = isOk
        ? ''
        : String(respObj.error || respObj.message || `Custom API error (${result.httpStatus})`);

      return res.status(isOk ? 200 : result.httpStatus || 502).json({
        ok: isOk,
        status: derivedStatus,
        httpStatus: result.httpStatus,
        messageId,
        idempotencyKey,
        chatId: formatted.chatId,
        phoneNumber: formatted.normalizedDigits,
        requestUrl: finalUrl,
        requestJson: sanitizeJsonString(redactPayloadForLog(bodyPayload)),
        responseJson: sanitizeJsonString(result.data),
        errorMessage,
      });
    }

    if (!creds.baseUrlRes.ok) {
      return res.status(400).json({ ok: false, status: 'Failed', error: creds.baseUrlRes.error });
    }
    if (!creds.apiToken || !creds.instanceId) {
      return res.status(400).json({
        ok: false,
        status: 'Failed',
        error: 'WA Pilot API Token and Instance ID must be configured.',
      });
    }

    const ownDigits = plainPhone(creds.instancePhone);
    if (ownDigits && formatted.normalizedDigits && formatted.normalizedDigits === ownDigits) {
      return res.status(400).json({
        ok: false,
        status: 'Failed',
        error: 'Cannot send a WhatsApp message to the same number as the connected WhatsApp instance.',
      });
    }

    const endpoint =
      mediaType === 'image'
        ? 'send-image'
        : mediaType === 'video'
        ? 'send-video'
        : 'send-file';
    const overrideMediaUrl =
      mediaType === 'image'
        ? creds.waPilotOverrides.imageUrl
        : mediaType === 'video'
        ? creds.waPilotOverrides.videoUrl
        : creds.waPilotOverrides.documentUrl;
    const mediaUrlRes = buildWaPilotUrl(
      creds,
      overrideMediaUrl,
      `${encodeURIComponent(creds.instanceId)}/${endpoint}`
    );
    if (!mediaUrlRes.ok) {
      return res.status(400).json({ ok: false, status: 'Failed', error: mediaUrlRes.error });
    }

    const formData = new FormData();
    formData.append('chat_id', formatted.chatId);
    if (caption.trim()) {
      formData.append('caption', caption.trim());
    }
    const blob = new Blob([buffer], { type: mimeType });
    formData.append('media', blob, filename);

    const requestUrl = mediaUrlRes.url;

    const result = await callUpstreamRequest({
      method: 'POST',
      url: requestUrl,
      headers: { token: creds.apiToken, 'Idempotency-Key': idempotencyKey },
      formData,
      timeoutSec: creds.timeoutSec,
    });

    const respObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
    const messageId = extractMessageId(result.data);
    const derivedStatus = result.ok
      ? mapWaStatus(respObj.status || respObj.ack, 'Sent')
      : 'Failed';
    const errorMessage = result.ok
      ? ''
      : String(respObj.message || respObj.error || `WA Pilot API error (${result.httpStatus})`);

    return res.status(result.ok ? 200 : result.httpStatus || 502).json({
      ok: result.ok,
      status: derivedStatus,
      httpStatus: result.httpStatus,
      messageId,
      idempotencyKey,
      chatId: formatted.chatId,
      phoneNumber: formatted.normalizedDigits,
      requestUrl,
      requestJson: sanitizeJsonString({
        chat_id: formatted.chatId,
        caption: caption.trim(),
        filename,
        mimeType,
        sizeBytes: buffer.length,
      }),
      responseJson: sanitizeJsonString(result.data),
      errorMessage,
    });
  });

  app.post('/api/wa-pilot/message-status', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const creds = resolveCredentials(body);
    const messageId = typeof body.messageId === 'string' ? body.messageId.trim() : '';

    if (creds.provider === 'meta_cloud') {
      return res.json({
        ok: false,
        status: 'Unknown',
        httpStatus: 200,
        errorMessage: 'Meta Cloud API pushes delivery/read statuses automatically via Webhook.',
      });
    }

    if (creds.provider === 'ultramsg') {
      const um = resolveUltraMsgConfig(creds);
      if (!um.apiToken || !messageId) {
        return res.status(400).json({ ok: false, error: 'UltraMsg Token and Message ID are required.' });
      }
      const urlRes = um.buildUrl('', `messages?token=${encodeURIComponent(um.apiToken)}&id=${encodeURIComponent(messageId)}`);
      if (!urlRes.ok) {
        return res.status(400).json({ ok: false, error: urlRes.error });
      }
      const result = await callUpstreamRequest({
        method: 'GET',
        url: urlRes.url,
        timeoutSec: creds.timeoutSec,
      });
      const respObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
      const list = Array.isArray(respObj.messages) ? respObj.messages : Array.isArray(result.data) ? result.data : null;
      const first = (list && list[0] && typeof list[0] === 'object' ? list[0] : respObj) as Record<string, unknown>;
      const status = result.ok
        ? mapWaStatus(first.status || first.ack || first.state, 'Sent')
        : 'Unknown';
      return res.status(result.ok ? 200 : result.httpStatus || 502).json({
        ok: result.ok,
        status,
        httpStatus: result.httpStatus,
        responseJson: sanitizeJsonString(result.data),
        errorMessage: result.ok ? '' : String(respObj.error || respObj.message || 'Status check failed'),
      });
    }

    if (creds.provider === 'custom') {
      return res.json({
        ok: false,
        status: 'Unknown',
        httpStatus: 200,
        errorMessage: 'Status polling endpoint is not configured for custom API.',
      });
    }

    if (!creds.baseUrlRes.ok) {
      return res.status(400).json({ ok: false, error: creds.baseUrlRes.error });
    }
    if (!creds.apiToken || !creds.instanceId || !messageId) {
      return res.status(400).json({ ok: false, error: 'Token, Instance ID, and Message ID are required.' });
    }

    const requestUrl = `${creds.baseUrlRes.url}/${encodeURIComponent(creds.instanceId)}/messages/${encodeURIComponent(
      messageId
    )}`;
    const result = await callUpstreamRequest({
      method: 'GET',
      url: requestUrl,
      headers: { token: creds.apiToken },
      timeoutSec: creds.timeoutSec,
    });

    const respObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
    const status = result.ok
      ? mapWaStatus(respObj.status || respObj.ack || respObj.state, 'Sent')
      : 'Unknown';

    return res.status(result.ok ? 200 : result.httpStatus || 502).json({
      ok: result.ok,
      status,
      httpStatus: result.httpStatus,
      responseJson: sanitizeJsonString(result.data),
      errorMessage: result.ok ? '' : String(respObj.message || respObj.error || 'Status check failed'),
    });
  });

  app.post('/api/wa-pilot/retry-message', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const creds = resolveCredentials(body);
    const messageId = typeof body.messageId === 'string' ? body.messageId.trim() : '';

    if (creds.provider !== 'wa_pilot') {
      return res.status(400).json({
        ok: false,
        error: 'Retry by messageId is specific to WA Pilot; resend the message instead.',
      });
    }

    if (!creds.baseUrlRes.ok) {
      return res.status(400).json({ ok: false, error: creds.baseUrlRes.error });
    }
    if (!creds.apiToken || !creds.instanceId || !messageId) {
      return res.status(400).json({ ok: false, error: 'Token, Instance ID, and Message ID are required.' });
    }

    const requestUrl = `${creds.baseUrlRes.url}/${encodeURIComponent(creds.instanceId)}/messages/${encodeURIComponent(
      messageId
    )}/retry`;
    const result = await callUpstreamRequest({
      method: 'POST',
      url: requestUrl,
      headers: { token: creds.apiToken },
      timeoutSec: creds.timeoutSec,
    });

    const respObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
    const status = result.ok ? mapWaStatus(respObj.status, 'Pending') : 'Failed';

    return res.status(result.ok ? 200 : result.httpStatus || 502).json({
      ok: result.ok,
      status,
      httpStatus: result.httpStatus,
      responseJson: sanitizeJsonString(result.data),
      errorMessage: result.ok ? '' : String(respObj.message || respObj.error || 'Retry failed'),
    });
  });

  const handleWebhookRequest = (req: express.Request, res: express.Response) => {
    if (req.method === 'GET' && typeof req.query['hub.challenge'] === 'string') {
      const verifyToken = String(req.query['hub.verify_token'] || '').trim();
      const expectedVerify = (
        runtimeWebhookConfig.metaVerifyToken ||
        process.env.META_WA_VERIFY_TOKEN ||
        runtimeWebhookConfig.webhookKey ||
        ''
      ).trim();
      if (!runtimeWebhookConfig.allowAnySource && expectedVerify && !safeCompareSecret(expectedVerify, verifyToken)) {
        return res.status(403).send('Invalid Meta verify_token');
      }
      return res.status(200).send(req.query['hub.challenge']);
    }

    const expectedKey = (process.env.WA_PILOT_WEBHOOK_KEY || runtimeWebhookConfig.webhookKey || '').trim();
    const providedKey = String(
      req.query.key ||
        req.header('x-wa-pilot-key') ||
        req.header('x-webhook-key') ||
        (req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>).key : '') ||
        ''
    ).trim();

    if (!runtimeWebhookConfig.allowAnySource) {
      if (!expectedKey || !providedKey || !safeCompareSecret(expectedKey, providedKey)) {
        return res.status(403).json({ ok: false, error: 'Webhook key not configured or invalid webhook key.' });
      }
    }

    if (!runtimeWebhookConfig.incomingEnabled) {
      return res.json({ ok: true, status: 'ignored', reason: 'incoming_disabled' });
    }

    const rawBody = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawQuery = (req.query && typeof req.query === 'object' ? req.query : {}) as Record<string, unknown>;

    const hasMessageInput = Boolean(
      rawBody.from ||
        rawBody.phone ||
        rawBody.sender ||
        rawBody.body ||
        rawBody.text ||
        rawBody.message ||
        rawBody.payload ||
        rawBody.data ||
        rawQuery.from ||
        rawQuery.phone ||
        rawQuery.text ||
        rawQuery.message
    );
    if (req.method === 'GET' && !hasMessageInput) {
      return res.json({ ok: true, status: 'ready', allowAnySource: runtimeWebhookConfig.allowAnySource });
    }

    const outcome = processIncomingWebhookPayload(rawBody, rawQuery);
    return res.json({ ok: true, ...outcome });
  };

  app.all('/api/wa-pilot/webhook', handleWebhookRequest);
  app.all('/api/whatsapp/webhook', handleWebhookRequest);

  app.get('/api/wa-pilot/webhook-events', (_req, res) => {
    res.json({ events: incomingEventsBuffer });
  });
}
