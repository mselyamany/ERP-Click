import {
  Client,
  CrmLead,
  EmailGatewayConfig,
  Patient,
  SmsGatewayConfig,
  Supplier,
  WaPilotSettings
} from '../types/erp';

export interface WaPilotEnvStatus {
  hasEnvToken: boolean;
  hasEnvInstanceId: boolean;
  hasEnvWebhookKey: boolean;
  defaultBaseUrl: string;
}

function buildGatewayPayload(settings: WaPilotSettings) {
  return {
    provider: settings.provider || 'wa_pilot',
    apiBaseUrl: settings.apiBaseUrl,
    apiToken: settings.apiToken,
    instanceId: settings.instanceId,
    instancePhone: settings.instancePhone,
    messageUrl: settings.messageUrl,
    documentUrl: settings.documentUrl,
    imageUrl: settings.imageUrl,
    videoUrl: settings.videoUrl,
    statusUrl: settings.statusUrl,
    ultraMsg: settings.ultraMsg,
    metaCloud: settings.metaCloud,
    customApi: settings.customApi,
    defaultCountryCode: settings.defaultCountryCode,
    appendCUs: settings.appendCUs,
    requestTimeout: settings.requestTimeout
  };
}

export async function fetchWaPilotEnvStatus(): Promise<WaPilotEnvStatus> {
  const res = await fetch('/api/wa-pilot/env-status');
  if (!res.ok) {
    return {
      hasEnvToken: false,
      hasEnvInstanceId: false,
      hasEnvWebhookKey: false,
      defaultBaseUrl: 'https://api.wapilot.net/api/v2'
    };
  }
  return res.json();
}

export async function registerWaPilotWebhookConfig(
  webhookKey: string,
  incomingEnabled: boolean,
  allowAnySource = true,
  metaVerifyToken = ''
): Promise<void> {
  try {
    await fetch('/api/wa-pilot/register-webhook-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ webhookKey, incomingEnabled, allowAnySource, metaVerifyToken })
    });
  } catch {
    // Ignore transient network errors when registering preview webhook key
  }
}

export async function apiTestWaPilotConnection(settings: WaPilotSettings) {
  const res = await fetch('/api/wa-pilot/test-connection', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(buildGatewayPayload(settings))
  });
  return res.json();
}

export async function apiGetWaPilotInstanceStatus(settings: WaPilotSettings) {
  const res = await fetch('/api/wa-pilot/instance-status', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(buildGatewayPayload(settings))
  });
  return res.json();
}

export async function apiSendWaPilotText(
  settings: WaPilotSettings,
  payload: { phone: string; text: string; idempotencyKey?: string }
) {
  const res = await fetch('/api/wa-pilot/send-text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...buildGatewayPayload(settings),
      phone: payload.phone,
      text: payload.text,
      idempotencyKey: payload.idempotencyKey
    })
  });
  return res.json();
}

export async function apiSendWaPilotMedia(
  settings: WaPilotSettings,
  payload: {
    phone: string;
    caption?: string;
    mediaType: 'file' | 'image' | 'video';
    fileBase64: string;
    filename: string;
    mimeType: string;
    idempotencyKey?: string;
  }
) {
  const res = await fetch('/api/wa-pilot/send-media', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...buildGatewayPayload(settings),
      phone: payload.phone,
      caption: payload.caption,
      mediaType: payload.mediaType,
      fileBase64: payload.fileBase64,
      filename: payload.filename,
      mimeType: payload.mimeType,
      idempotencyKey: payload.idempotencyKey
    })
  });
  return res.json();
}

export async function apiGetWaPilotMessageStatus(settings: WaPilotSettings, messageId: string) {
  const res = await fetch('/api/wa-pilot/message-status', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...buildGatewayPayload(settings),
      messageId
    })
  });
  return res.json();
}

export async function apiRetryWaPilotMessage(settings: WaPilotSettings, messageId: string) {
  const res = await fetch('/api/wa-pilot/retry-message', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...buildGatewayPayload(settings),
      messageId
    })
  });
  return res.json();
}

export async function apiFetchWaPilotWebhookEvents(): Promise<{
  events: Array<{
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
  }>;
}> {
  const res = await fetch('/api/wa-pilot/webhook-events');
  if (!res.ok) return { events: [] };
  return res.json();
}

export function resolveAutoPhoneFromDoc(
  doc: Record<string, unknown>,
  lookups: {
    clients: Client[];
    suppliers: Supplier[];
    crmLeads: CrmLead[];
    patients: Patient[];
  }
): string {
  const directFields = [
    'clientPhone',
    'customerPhone',
    'supplierPhone',
    'patientMobile',
    'phone',
    'mobile',
    'mobileNo',
    'whatsappNo'
  ];
  for (const field of directFields) {
    const val = doc[field];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }

  const clientId = doc.clientId || doc.customerId || (doc.partyType === 'client' ? doc.partyId : undefined);
  if (typeof clientId === 'string' && clientId) {
    const c = lookups.clients.find(item => item.id === clientId);
    if (c?.phone) return c.phone;
  }

  const supplierId = doc.supplierId || (doc.partyType === 'supplier' ? doc.partyId : undefined);
  if (typeof supplierId === 'string' && supplierId) {
    const s = lookups.suppliers.find(item => item.id === supplierId);
    if (s?.phone) return s.phone;
  }

  const leadId = doc.leadId || doc.id;
  if (typeof leadId === 'string' && doc.leadNo) {
    const l = lookups.crmLeads.find(item => item.id === leadId);
    if (l?.phone) return l.phone;
  }

  const patientId = doc.patientId;
  if (typeof patientId === 'string' && patientId) {
    const p = lookups.patients.find(item => item.id === patientId);
    if (p?.mobile) return p.mobile;
  }

  return '';
}

export function resolveAutoEmailFromDoc(
  doc: Record<string, unknown>,
  lookups: {
    clients: Client[];
    suppliers: Supplier[];
    crmLeads: CrmLead[];
    patients: Patient[];
  }
): string {
  const directFields = [
    'clientEmail',
    'customerEmail',
    'supplierEmail',
    'patientEmail',
    'partyEmail',
    'email'
  ];
  for (const field of directFields) {
    const val = doc[field];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }

  const clientId = doc.clientId || doc.customerId || (doc.partyType === 'client' ? doc.partyId : undefined);
  if (typeof clientId === 'string' && clientId) {
    const c = lookups.clients.find(item => item.id === clientId);
    if (c?.email) return c.email;
  }

  const supplierId = doc.supplierId || (doc.partyType === 'supplier' ? doc.partyId : undefined);
  if (typeof supplierId === 'string' && supplierId) {
    const s = lookups.suppliers.find(item => item.id === supplierId);
    if (s?.email) return s.email;
  }

  const leadId = doc.leadId || doc.id;
  if (typeof leadId === 'string' && doc.leadNo) {
    const l = lookups.crmLeads.find(item => item.id === leadId);
    if (l?.email) return l.email;
  }

  const patientId = doc.patientId;
  if (typeof patientId === 'string' && patientId) {
    const p = lookups.patients.find(item => item.id === patientId);
    if (p?.customerId) {
      const linkedClient = lookups.clients.find(item => item.id === p.customerId);
      if (linkedClient?.email) return linkedClient.email;
    }
  }

  return '';
}

export async function apiTestEmailConnection(emailConfig: EmailGatewayConfig, requestTimeout = 30) {
  const res = await fetch('/api/communications/email/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emailConfig, requestTimeout })
  });
  return res.json();
}

export async function apiSendEmail(
  emailConfig: EmailGatewayConfig,
  payload: {
    to: string;
    recipientName?: string;
    subject: string;
    text: string;
    fileBase64?: string;
    filename?: string;
    mimeType?: string;
  },
  requestTimeout = 30
) {
  const res = await fetch('/api/communications/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      emailConfig,
      requestTimeout,
      ...payload
    })
  });
  return res.json();
}

export async function apiTestSmsConnection(smsConfig: SmsGatewayConfig, requestTimeout = 30) {
  const res = await fetch('/api/communications/sms/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ smsConfig, requestTimeout })
  });
  return res.json();
}

export async function apiGetSmsStatus(smsConfig: SmsGatewayConfig, requestTimeout = 30) {
  const res = await fetch('/api/communications/sms/status', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ smsConfig, requestTimeout })
  });
  return res.json();
}

export async function apiSendSms(
  smsConfig: SmsGatewayConfig,
  payload: {
    phone: string;
    text: string;
    defaultCountryCode?: string;
  },
  requestTimeout = 30
) {
  const res = await fetch('/api/communications/sms/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      smsConfig,
      requestTimeout,
      ...payload
    })
  });
  return res.json();
}

export async function apiSendOtp(
  settings: WaPilotSettings,
  payload: {
    channel: 'whatsapp' | 'sms' | 'email';
    target: string;
    recipientName?: string;
    companyName?: string;
    codeLength?: 4 | 6;
    expiryMinutes?: number;
    maxAttempts?: number;
    resendCooldownSeconds?: number;
    emailSubject?: string;
    messageTemplate?: string;
  }
) {
  const res = await fetch('/api/auth/otp/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...buildGatewayPayload(settings),
      emailConfig: settings.emailConfig,
      smsConfig: settings.smsConfig,
      channel: payload.channel,
      target: payload.target,
      recipientName: payload.recipientName,
      companyName: payload.companyName,
      codeLength: payload.codeLength,
      expiryMinutes: payload.expiryMinutes,
      maxAttempts: payload.maxAttempts,
      resendCooldownSeconds: payload.resendCooldownSeconds,
      emailSubject: payload.emailSubject,
      messageTemplate: payload.messageTemplate
    })
  });
  return res.json();
}

export async function apiVerifyOtp(challengeId: string, code: string) {
  const res = await fetch('/api/auth/otp/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ challengeId, code })
  });
  return res.json();
}
