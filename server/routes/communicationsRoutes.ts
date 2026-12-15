import crypto from 'node:crypto';
import path from 'node:path';
import type express from 'express';
import nodemailer from 'nodemailer';
import { isBlockedPrivateHost, normalizeBaseUrl } from '../utils/networkSecurity';
import {
  callUpstreamRequest,
  extractMessageId,
  formatChatId,
  mapWaStatus,
  redactPayloadForLog,
  sanitizeJsonString,
} from '../utils/gatewayHelpers';
import { executeSendWhatsAppText } from './waPilotRoutes';

function isValidEmailAddress(email: string): boolean {
  const trimmed = String(email || '').trim();
  if (!trimmed || trimmed.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

function parseEmailList(raw: string): { ok: true; emails: string[] } | { ok: false; error: string } {
  const parts = String(raw || '')
    .split(/[,;\s]+/)
    .map(s => s.trim())
    .filter(Boolean);
  if (parts.length === 0) {
    return { ok: false, error: 'Recipient email address is required.' };
  }
  for (const p of parts) {
    if (!isValidEmailAddress(p)) {
      return { ok: false, error: `Invalid email address "${p}".` };
    }
  }
  return { ok: true, emails: parts };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function plainTextToSafeHtml(text: string): string {
  const safe = escapeHtml(text || '');
  return `<div dir="auto" style="font-family:Segoe UI,Tahoma,Arial,sans-serif;font-size:14px;line-height:1.7;color:#1e293b;white-space:pre-wrap;">${safe.replace(
    /\n/g,
    '<br />'
  )}</div>`;
}

function resolveEmailConfig(body: Record<string, unknown>) {
  const raw = (body.emailConfig && typeof body.emailConfig === 'object' ? body.emailConfig : {}) as Record<string, unknown>;
  const providerRaw = typeof raw.provider === 'string' ? raw.provider : 'smtp';
  const provider =
    providerRaw === 'resend' || providerRaw === 'sendgrid' || providerRaw === 'custom'
      ? providerRaw
      : ('smtp' as const);

  const timeoutSec = Math.min(120, Math.max(5, Number(body.requestTimeout) || 30));
  const smtpHost = ((typeof raw.smtpHost === 'string' ? raw.smtpHost : '') || process.env.SMTP_HOST || '').trim();
  const smtpPort = Math.min(65535, Math.max(1, Number(raw.smtpPort) || Number(process.env.SMTP_PORT) || 465));
  const smtpSecure = raw.smtpSecure !== undefined ? Boolean(raw.smtpSecure) : smtpPort === 465;
  const smtpUser = ((typeof raw.smtpUser === 'string' ? raw.smtpUser : '') || process.env.SMTP_USER || '').trim();
  const smtpPass = (typeof raw.smtpPass === 'string' ? raw.smtpPass : '') || process.env.SMTP_PASS || '';
  const fromEmail = ((typeof raw.fromEmail === 'string' ? raw.fromEmail : '') || process.env.SMTP_FROM || smtpUser).trim();
  const fromName = (typeof raw.fromName === 'string' ? raw.fromName : '').trim();
  const replyTo = (typeof raw.replyTo === 'string' ? raw.replyTo : '').trim();
  const apiKey = ((typeof raw.apiKey === 'string' ? raw.apiKey : '') || process.env.EMAIL_API_KEY || '').trim();
  const apiUrl = (typeof raw.apiUrl === 'string' ? raw.apiUrl : '').trim();
  const customBaseUrl = (typeof raw.customBaseUrl === 'string' ? raw.customBaseUrl : '').trim();
  const customTestUrl = (typeof raw.customTestUrl === 'string' ? raw.customTestUrl : '').trim();
  const customAuthRaw = typeof raw.customAuthType === 'string' ? raw.customAuthType : 'bearer';
  const customAuthType =
    customAuthRaw === 'x_api_key' || customAuthRaw === 'header_token' || customAuthRaw === 'none'
      ? customAuthRaw
      : ('bearer' as const);

  return {
    provider,
    timeoutSec,
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpUser,
    smtpPass,
    fromEmail,
    fromName,
    replyTo,
    apiKey,
    apiUrl,
    customBaseUrl,
    customTestUrl,
    customAuthType,
  };
}

function validateSmtpHost(host: string): { ok: true; host: string } | { ok: false; error: string } {
  const clean = String(host || '').trim();
  if (!clean || /[\s/\\@:?#]/.test(clean)) {
    return { ok: false, error: 'Invalid SMTP server hostname.' };
  }
  if (isBlockedPrivateHost(clean)) {
    return { ok: false, error: 'Blocked private or local host in SMTP configuration.' };
  }
  return { ok: true, host: clean };
}

function resolveSmsConfig(body: Record<string, unknown>) {
  const raw = (body.smsConfig && typeof body.smsConfig === 'object' ? body.smsConfig : {}) as Record<string, unknown>;
  const providerRaw = typeof raw.provider === 'string' ? raw.provider : 'twilio';
  const provider =
    providerRaw === 'unifonic' || providerRaw === 'taqnyat' || providerRaw === 'custom'
      ? providerRaw
      : ('twilio' as const);

  const timeoutSec = Math.min(120, Math.max(5, Number(body.requestTimeout) || 30));
  const accountSid = ((typeof raw.accountSid === 'string' ? raw.accountSid : '') || process.env.SMS_ACCOUNT_SID || '').trim();
  const authToken = ((typeof raw.authToken === 'string' ? raw.authToken : '') || process.env.SMS_AUTH_TOKEN || '').trim();
  const senderId = ((typeof raw.senderId === 'string' ? raw.senderId : '') || process.env.SMS_SENDER_ID || '').trim();
  const apiBaseUrl = (typeof raw.apiBaseUrl === 'string' ? raw.apiBaseUrl : '').trim();
  const sendUrl = (typeof raw.sendUrl === 'string' ? raw.sendUrl : '').trim();
  const statusUrl = (typeof raw.statusUrl === 'string' ? raw.statusUrl : '').trim();
  const customAuthRaw = typeof raw.customAuthType === 'string' ? raw.customAuthType : 'bearer';
  const customAuthType =
    customAuthRaw === 'token_header' ||
    customAuthRaw === 'x_api_key' ||
    customAuthRaw === 'body_token' ||
    customAuthRaw === 'query_token' ||
    customAuthRaw === 'none'
      ? customAuthRaw
      : ('bearer' as const);
  const customContentType = raw.customContentType === 'form' ? ('form' as const) : ('json' as const);
  const customPhoneField = (typeof raw.customPhoneField === 'string' && raw.customPhoneField.trim()) || 'to';
  const customMessageField = (typeof raw.customMessageField === 'string' && raw.customMessageField.trim()) || 'message';
  const customSenderField = (typeof raw.customSenderField === 'string' && raw.customSenderField.trim()) || 'sender';

  return {
    provider,
    timeoutSec,
    accountSid,
    authToken,
    senderId,
    apiBaseUrl,
    sendUrl,
    statusUrl,
    customAuthType,
    customContentType,
    customPhoneField,
    customMessageField,
    customSenderField,
  };
}

function interpolateSmsTemplateUrl(
  tpl: string,
  baseUrl: string,
  accountSid: string,
  senderId: string,
  fallbackUrl: string
): { ok: true; url: string } | { ok: false; error: string } {
  let resolved = (tpl || fallbackUrl).trim();
  resolved = resolved
    .replace(/\{\{?\s*API_BASE_URL\s*\}?\}/gi, baseUrl.replace(/\/+$/, ''))
    .replace(/\{\{?\s*ACCOUNT_SID\s*\}?\}/gi, encodeURIComponent(accountSid))
    .replace(/\{\{?\s*APP_SID\s*\}?\}/gi, encodeURIComponent(accountSid))
    .replace(/\{\{?\s*SENDER_ID\s*\}?\}/gi, encodeURIComponent(senderId));
  return normalizeBaseUrl(resolved, fallbackUrl);
}

interface OtpChallengeRecord {
  challengeId: string;
  channel: 'whatsapp' | 'sms' | 'email';
  targetKey: string;
  salt: string;
  codeHash: Buffer;
  expiresAt: number;
  attemptsLeft: number;
  createdAt: number;
}

const otpChallengeStore = new Map<string, OtpChallengeRecord>();
const otpCooldownMap = new Map<string, number>();

function pruneExpiredOtpChallenges() {
  const now = Date.now();
  for (const [id, rec] of otpChallengeStore.entries()) {
    if (rec.expiresAt <= now) {
      otpChallengeStore.delete(id);
    }
  }
  for (const [key, until] of otpCooldownMap.entries()) {
    if (until <= now) {
      otpCooldownMap.delete(key);
    }
  }
}

function hashOtpCode(salt: string, code: string): Buffer {
  return crypto.createHash('sha256').update(`${salt}:${code}`).digest();
}

function maskOtpDestination(target: string, channel: 'whatsapp' | 'sms' | 'email'): string {
  const raw = String(target || '').trim();
  if (!raw) return '';
  if (channel === 'email') {
    const [local, domain] = raw.split('@');
    if (!domain) return '***';
    const visible = local.slice(0, Math.min(2, local.length));
    return `${visible}${'*'.repeat(Math.max(2, local.length - visible.length))}@${domain}`;
  }
  const digits = raw.replace(/\D/g, '');
  if (digits.length <= 4) return '*'.repeat(digits.length || 4);
  return `${'*'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

async function executeSendEmail(
  body: Record<string, unknown>
): Promise<{ httpStatusCode: number; payload: Record<string, unknown> }> {
  const cfg = resolveEmailConfig(body);
  const toRaw = typeof body.to === 'string' ? body.to : '';
  const toRes = parseEmailList(toRaw);
  if (!toRes.ok) {
    return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: toRes.error } };
  }

  const subject = (typeof body.subject === 'string' ? body.subject : '').replace(/[\r\n]+/g, ' ').trim() || 'Notification';
  const text = (typeof body.text === 'string' ? body.text : '').trim();
  const recipientName = (typeof body.recipientName === 'string' ? body.recipientName : '').trim();
  const fileBase64Raw = typeof body.fileBase64 === 'string' ? body.fileBase64.trim() : '';
  const rawFilename = (typeof body.filename === 'string' ? body.filename : '').trim() || 'document.pdf';
  const filename = path.basename(rawFilename).replace(/[\r\n<>:"/\\|?*]+/g, '_') || 'document.pdf';
  const mimeType = (typeof body.mimeType === 'string' ? body.mimeType : '').trim() || 'application/pdf';

  if (!text && !fileBase64Raw) {
    return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: 'Email message body or attachment is required.' } };
  }

  let attachmentBuffer: Buffer | null = null;
  let cleanBase64 = '';
  if (fileBase64Raw) {
    cleanBase64 = fileBase64Raw.includes(',') ? fileBase64Raw.split(',')[1] : fileBase64Raw;
    attachmentBuffer = Buffer.from(cleanBase64, 'base64');
    if (!attachmentBuffer.length || attachmentBuffer.length > 15 * 1024 * 1024) {
      return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: 'Attachment file is empty or exceeds 15MB limit.' } };
    }
  }

  const senderEmail = cfg.fromEmail || cfg.smtpUser;
  if (!isValidEmailAddress(senderEmail)) {
    return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: 'Valid sender From Email address is required.' } };
  }

  const safeFromName = cfg.fromName.replace(/["\r\n]+/g, '').trim();
  const formattedFrom = safeFromName ? `"${safeFromName}" <${senderEmail}>` : senderEmail;
  const htmlBody = plainTextToSafeHtml(text);

  if (cfg.provider === 'smtp') {
    const hostRes = validateSmtpHost(cfg.smtpHost);
    if (!hostRes.ok) {
      return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: hostRes.error } };
    }
    if (!cfg.smtpUser || !cfg.smtpPass) {
      return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: 'SMTP credentials are required.' } };
    }
    try {
      const transporter = nodemailer.createTransport({
        host: hostRes.host,
        port: cfg.smtpPort,
        secure: cfg.smtpSecure,
        auth: { user: cfg.smtpUser, pass: cfg.smtpPass },
        connectionTimeout: cfg.timeoutSec * 1000,
        greetingTimeout: cfg.timeoutSec * 1000,
      });
      const info = await transporter.sendMail({
        from: formattedFrom,
        to: toRes.emails.join(', '),
        replyTo: cfg.replyTo && isValidEmailAddress(cfg.replyTo) ? cfg.replyTo : undefined,
        subject,
        text,
        html: htmlBody,
        attachments: attachmentBuffer
          ? [{ filename, content: attachmentBuffer, contentType: mimeType }]
          : undefined,
      });
      return {
        httpStatusCode: 200,
        payload: {
          ok: true,
          status: 'Sent',
          httpStatus: 200,
          messageId: info.messageId || `smtp-${Date.now()}`,
          requestUrl: `smtp://${hostRes.host}:${cfg.smtpPort}`,
          requestJson: sanitizeJsonString({
            provider: 'smtp',
            from: formattedFrom,
            to: toRes.emails,
            subject,
            hasAttachment: Boolean(attachmentBuffer),
            filename: attachmentBuffer ? filename : undefined,
          }),
          responseJson: sanitizeJsonString({
            messageId: info.messageId,
            accepted: info.accepted,
            rejected: info.rejected,
            response: info.response,
          }),
          errorMessage: '',
        },
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'SMTP send failed';
      return {
        httpStatusCode: 502,
        payload: {
          ok: false,
          status: 'Failed',
          httpStatus: 502,
          requestUrl: `smtp://${hostRes.host}:${cfg.smtpPort}`,
          errorMessage: msg,
        },
      };
    }
  }

  if (cfg.provider === 'resend') {
    if (!cfg.apiKey) {
      return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: 'Resend API Key is required.' } };
    }
    const urlRes = normalizeBaseUrl(cfg.apiUrl || 'https://api.resend.com/emails', 'https://api.resend.com/emails');
    if (!urlRes.ok) {
      return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: urlRes.error } };
    }
    const payload: Record<string, unknown> = {
      from: formattedFrom,
      to: toRes.emails,
      subject,
      text,
      html: htmlBody,
    };
    if (cfg.replyTo && isValidEmailAddress(cfg.replyTo)) {
      payload.reply_to = cfg.replyTo;
    }
    if (attachmentBuffer) {
      payload.attachments = [{ filename, content: cleanBase64 }];
    }
    const result = await callUpstreamRequest({
      method: 'POST',
      url: urlRes.url,
      headers: { Authorization: `Bearer ${cfg.apiKey}` },
      jsonBody: payload,
      timeoutSec: cfg.timeoutSec,
    });
    const respObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
    return {
      httpStatusCode: result.ok ? 200 : result.httpStatus || 502,
      payload: {
        ok: result.ok,
        status: result.ok ? 'Sent' : 'Failed',
        httpStatus: result.httpStatus,
        messageId: extractMessageId(result.data),
        requestUrl: urlRes.url,
        requestJson: sanitizeJsonString(redactPayloadForLog({ ...payload, attachments: attachmentBuffer ? [filename] : undefined })),
        responseJson: sanitizeJsonString(result.data),
        errorMessage: result.ok ? '' : String(respObj.message || respObj.error || `Resend API error (${result.httpStatus})`),
      },
    };
  }

  if (cfg.provider === 'sendgrid') {
    if (!cfg.apiKey) {
      return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: 'SendGrid API Key is required.' } };
    }
    const urlRes = normalizeBaseUrl(
      cfg.apiUrl || 'https://api.sendgrid.com/v3/mail/send',
      'https://api.sendgrid.com/v3/mail/send'
    );
    if (!urlRes.ok) {
      return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: urlRes.error } };
    }
    const payload: Record<string, unknown> = {
      personalizations: [
        {
          to: toRes.emails.map((email, idx) => ({
            email,
            ...(idx === 0 && recipientName ? { name: recipientName } : {}),
          })),
        },
      ],
      from: { email: senderEmail, ...(cfg.fromName ? { name: cfg.fromName } : {}) },
      subject,
      content: [
        { type: 'text/plain', value: text || subject },
        { type: 'text/html', value: htmlBody },
      ],
    };
    if (cfg.replyTo && isValidEmailAddress(cfg.replyTo)) {
      payload.reply_to = { email: cfg.replyTo };
    }
    if (attachmentBuffer) {
      payload.attachments = [{ content: cleanBase64, type: mimeType, filename, disposition: 'attachment' }];
    }
    const result = await callUpstreamRequest({
      method: 'POST',
      url: urlRes.url,
      headers: { Authorization: `Bearer ${cfg.apiKey}` },
      jsonBody: payload,
      timeoutSec: cfg.timeoutSec,
    });
    const respObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
    const sgErr =
      Array.isArray(respObj.errors) && respObj.errors[0] && typeof respObj.errors[0] === 'object'
        ? String((respObj.errors[0] as Record<string, unknown>).message || '')
        : '';
    return {
      httpStatusCode: result.ok ? 200 : result.httpStatus || 502,
      payload: {
        ok: result.ok,
        status: result.ok ? 'Sent' : 'Failed',
        httpStatus: result.httpStatus,
        messageId: extractMessageId(result.data) || (result.ok ? `sg-${Date.now()}` : ''),
        requestUrl: urlRes.url,
        requestJson: sanitizeJsonString({ to: toRes.emails, subject, attachment: attachmentBuffer ? filename : undefined }),
        responseJson: sanitizeJsonString(result.data),
        errorMessage: result.ok ? '' : sgErr || String(respObj.message || respObj.error || `SendGrid error (${result.httpStatus})`),
      },
    };
  }

  const resolvedSendUrl = (cfg.apiUrl || '{API_BASE_URL}/send-email')
    .replace(/\{\{?\s*API_BASE_URL\s*\}?\}/gi, cfg.customBaseUrl.replace(/\/+$/, ''));
  const urlRes = normalizeBaseUrl(resolvedSendUrl, resolvedSendUrl);
  if (!urlRes.ok) {
    return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: urlRes.error } };
  }
  const headers: Record<string, string> = {};
  if (cfg.apiKey) {
    if (cfg.customAuthType === 'x_api_key') headers['X-API-Key'] = cfg.apiKey;
    else if (cfg.customAuthType === 'header_token') headers['token'] = cfg.apiKey;
    else if (cfg.customAuthType === 'bearer') headers['Authorization'] = `Bearer ${cfg.apiKey}`;
  }
  const payload: Record<string, unknown> = {
    from: senderEmail,
    fromName: cfg.fromName,
    replyTo: cfg.replyTo,
    to: toRes.emails[0],
    recipients: toRes.emails,
    recipientName,
    subject,
    text,
    html: htmlBody,
  };
  if (attachmentBuffer) {
    payload.attachmentBase64 = cleanBase64;
    payload.filename = filename;
    payload.mimeType = mimeType;
  }
  const result = await callUpstreamRequest({
    method: 'POST',
    url: urlRes.url,
    headers,
    jsonBody: payload,
    timeoutSec: cfg.timeoutSec,
  });
  const respObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
  return {
    httpStatusCode: result.ok ? 200 : result.httpStatus || 502,
    payload: {
      ok: result.ok,
      status: result.ok ? 'Sent' : 'Failed',
      httpStatus: result.httpStatus,
      messageId: extractMessageId(result.data) || (result.ok ? `email-${Date.now()}` : ''),
      requestUrl: urlRes.url,
      requestJson: sanitizeJsonString(redactPayloadForLog(payload)),
      responseJson: sanitizeJsonString(result.data),
      errorMessage: result.ok ? '' : String(respObj.message || respObj.error || `Custom Email API error (${result.httpStatus})`),
    },
  };
}

async function executeSendSms(
  body: Record<string, unknown>
): Promise<{ httpStatusCode: number; payload: Record<string, unknown> }> {
  const cfg = resolveSmsConfig(body);
  const phone = typeof body.phone === 'string' ? body.phone : '';
  const text = typeof body.text === 'string' ? body.text : '';
  const defaultCountryCode = String(body.defaultCountryCode ?? '20').replace(/\D/g, '');

  const formatted = formatChatId(phone, defaultCountryCode, false);
  if (!formatted.ok) {
    return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: formatted.error } };
  }
  if (!text.trim()) {
    return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: 'SMS message text is required.' } };
  }

  if (cfg.provider === 'twilio') {
    if (!cfg.accountSid || !cfg.authToken || !cfg.senderId) {
      return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: 'Twilio Account SID, Auth Token, and From Number/Sender are required.' } };
    }
    const urlRes = interpolateSmsTemplateUrl(
      cfg.sendUrl,
      cfg.apiBaseUrl || 'https://api.twilio.com/2010-04-01',
      cfg.accountSid,
      cfg.senderId,
      'https://api.twilio.com/2010-04-01/Accounts/{ACCOUNT_SID}/Messages.json'
    );
    if (!urlRes.ok) return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: urlRes.error } };

    const basicAuth = Buffer.from(`${cfg.accountSid}:${cfg.authToken}`).toString('base64');
    const formPayload = {
      To: `+${formatted.normalizedDigits}`,
      From: cfg.senderId,
      Body: text.trim(),
    };
    const result = await callUpstreamRequest({
      method: 'POST',
      url: urlRes.url,
      headers: { Authorization: `Basic ${basicAuth}` },
      formUrlEncoded: formPayload,
      timeoutSec: cfg.timeoutSec,
    });
    const respObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
    return {
      httpStatusCode: result.ok ? 200 : result.httpStatus || 502,
      payload: {
        ok: result.ok,
        status: result.ok ? mapWaStatus(respObj.status, 'Sent') : 'Failed',
        httpStatus: result.httpStatus,
        messageId: String(respObj.sid || extractMessageId(result.data) || ''),
        phoneNumber: formatted.normalizedDigits,
        requestUrl: urlRes.url,
        requestJson: sanitizeJsonString(formPayload),
        responseJson: sanitizeJsonString(result.data),
        errorMessage: result.ok ? '' : String(respObj.message || respObj.error || `Twilio SMS error (${result.httpStatus})`),
      },
    };
  }

  if (cfg.provider === 'unifonic') {
    if (!cfg.accountSid || !cfg.senderId) {
      return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: 'Unifonic AppSid and Sender ID are required.' } };
    }
    const urlRes = interpolateSmsTemplateUrl(
      cfg.sendUrl,
      cfg.apiBaseUrl || 'https://el.cloud.unifonic.com/rest',
      cfg.accountSid,
      cfg.senderId,
      'https://el.cloud.unifonic.com/rest/SMS/messages'
    );
    if (!urlRes.ok) return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: urlRes.error } };

    const formPayload = {
      AppSid: cfg.accountSid,
      SenderID: cfg.senderId,
      Recipient: formatted.normalizedDigits,
      Body: text.trim(),
    };
    const result = await callUpstreamRequest({
      method: 'POST',
      url: urlRes.url,
      formUrlEncoded: formPayload,
      timeoutSec: cfg.timeoutSec,
    });
    const respObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
    const success = result.ok && respObj.success !== false;
    return {
      httpStatusCode: success ? 200 : result.httpStatus || 502,
      payload: {
        ok: success,
        status: success ? 'Sent' : 'Failed',
        httpStatus: result.httpStatus,
        messageId: extractMessageId(result.data),
        phoneNumber: formatted.normalizedDigits,
        requestUrl: urlRes.url,
        requestJson: sanitizeJsonString(redactPayloadForLog(formPayload)),
        responseJson: sanitizeJsonString(result.data),
        errorMessage: success ? '' : String(respObj.message || respObj.errorCode || `Unifonic SMS error (${result.httpStatus})`),
      },
    };
  }

  if (cfg.provider === 'taqnyat') {
    if (!cfg.authToken || !cfg.senderId) {
      return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: 'Taqnyat Bearer Token and Sender ID are required.' } };
    }
    const urlRes = interpolateSmsTemplateUrl(
      cfg.sendUrl,
      cfg.apiBaseUrl || 'https://api.taqnyat.sa/v1',
      cfg.accountSid,
      cfg.senderId,
      'https://api.taqnyat.sa/v1/messages'
    );
    if (!urlRes.ok) return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: urlRes.error } };

    const jsonPayload = {
      recipients: [formatted.normalizedDigits],
      body: text.trim(),
      sender: cfg.senderId,
    };
    const result = await callUpstreamRequest({
      method: 'POST',
      url: urlRes.url,
      headers: { Authorization: `Bearer ${cfg.authToken}` },
      jsonBody: jsonPayload,
      timeoutSec: cfg.timeoutSec,
    });
    const respObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
    return {
      httpStatusCode: result.ok ? 200 : result.httpStatus || 502,
      payload: {
        ok: result.ok,
        status: result.ok ? 'Sent' : 'Failed',
        httpStatus: result.httpStatus,
        messageId: extractMessageId(result.data),
        phoneNumber: formatted.normalizedDigits,
        requestUrl: urlRes.url,
        requestJson: sanitizeJsonString(jsonPayload),
        responseJson: sanitizeJsonString(result.data),
        errorMessage: result.ok ? '' : String(respObj.message || respObj.error || `Taqnyat SMS error (${result.httpStatus})`),
      },
    };
  }

  const urlRes = interpolateSmsTemplateUrl(
    cfg.sendUrl,
    cfg.apiBaseUrl,
    cfg.accountSid,
    cfg.senderId,
    '{API_BASE_URL}/send-sms'
  );
  if (!urlRes.ok) return { httpStatusCode: 400, payload: { ok: false, status: 'Failed', error: urlRes.error } };

  let finalUrl = urlRes.url;
  const headers: Record<string, string> = {};
  const rawPayload: Record<string, unknown> = {
    [cfg.customPhoneField]: formatted.normalizedDigits,
    [cfg.customMessageField]: text.trim(),
  };
  if (cfg.senderId) {
    rawPayload[cfg.customSenderField] = cfg.senderId;
  }
  if (cfg.accountSid) {
    rawPayload.accountSid = cfg.accountSid;
  }
  if (cfg.authToken) {
    if (cfg.customAuthType === 'bearer') headers['Authorization'] = `Bearer ${cfg.authToken}`;
    else if (cfg.customAuthType === 'token_header') headers['token'] = cfg.authToken;
    else if (cfg.customAuthType === 'x_api_key') headers['X-API-Key'] = cfg.authToken;
    else if (cfg.customAuthType === 'body_token') rawPayload.token = cfg.authToken;
    else if (cfg.customAuthType === 'query_token') {
      const sep = finalUrl.includes('?') ? '&' : '?';
      finalUrl = `${finalUrl}${sep}token=${encodeURIComponent(cfg.authToken)}`;
    }
  }

  const result =
    cfg.customContentType === 'form'
      ? await callUpstreamRequest({
          method: 'POST',
          url: finalUrl,
          headers,
          formUrlEncoded: Object.fromEntries(Object.entries(rawPayload).map(([k, v]) => [k, String(v ?? '')])),
          timeoutSec: cfg.timeoutSec,
        })
      : await callUpstreamRequest({
          method: 'POST',
          url: finalUrl,
          headers,
          jsonBody: rawPayload,
          timeoutSec: cfg.timeoutSec,
        });

  const respObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
  return {
    httpStatusCode: result.ok ? 200 : result.httpStatus || 502,
    payload: {
      ok: result.ok,
      status: result.ok ? mapWaStatus(respObj.status, 'Sent') : 'Failed',
      httpStatus: result.httpStatus,
      messageId: extractMessageId(result.data) || (result.ok ? `sms-${Date.now()}` : ''),
      phoneNumber: formatted.normalizedDigits,
      requestUrl: urlRes.url,
      requestJson: sanitizeJsonString(redactPayloadForLog(rawPayload)),
      responseJson: sanitizeJsonString(result.data),
      errorMessage: result.ok ? '' : String(respObj.message || respObj.error || `Custom SMS API error (${result.httpStatus})`),
    },
  };
}

async function handleSmsStatusOrTest(req: express.Request, res: express.Response) {
  const body = (req.body || {}) as Record<string, unknown>;
  const cfg = resolveSmsConfig(body);

  if (cfg.provider === 'twilio') {
    if (!cfg.accountSid || !cfg.authToken) {
      return res.status(400).json({ ok: false, error: 'Twilio Account SID and Auth Token are required.' });
    }
    const urlRes = interpolateSmsTemplateUrl(
      cfg.statusUrl,
      cfg.apiBaseUrl || 'https://api.twilio.com/2010-04-01',
      cfg.accountSid,
      cfg.senderId,
      'https://api.twilio.com/2010-04-01/Accounts/{ACCOUNT_SID}.json'
    );
    if (!urlRes.ok) return res.status(400).json({ ok: false, error: urlRes.error });
    const basicAuth = Buffer.from(`${cfg.accountSid}:${cfg.authToken}`).toString('base64');
    const result = await callUpstreamRequest({
      method: 'GET',
      url: urlRes.url,
      headers: { Authorization: `Basic ${basicAuth}` },
      timeoutSec: cfg.timeoutSec,
    });
    const respObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
    return res.status(result.ok ? 200 : result.httpStatus || 502).json({
      ok: result.ok,
      status: result.ok ? String(respObj.status || 'Connected') : 'Failed',
      httpStatus: result.httpStatus,
      data: result.data,
      error: result.ok ? undefined : String(respObj.message || respObj.error || 'Twilio connection check failed.'),
    });
  }

  if (cfg.provider === 'unifonic') {
    if (!cfg.accountSid) {
      return res.status(400).json({ ok: false, error: 'Unifonic AppSid is required.' });
    }
    const urlRes = interpolateSmsTemplateUrl(
      cfg.statusUrl,
      cfg.apiBaseUrl || 'https://el.cloud.unifonic.com/rest',
      cfg.accountSid,
      cfg.senderId,
      'https://el.cloud.unifonic.com/rest/Account/GetBalance'
    );
    if (!urlRes.ok) return res.status(400).json({ ok: false, error: urlRes.error });
    const result = await callUpstreamRequest({
      method: 'POST',
      url: urlRes.url,
      formUrlEncoded: { AppSid: cfg.accountSid },
      timeoutSec: cfg.timeoutSec,
    });
    const respObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
    const success = result.ok && respObj.success !== false;
    return res.status(success ? 200 : result.httpStatus || 502).json({
      ok: success,
      status: success ? 'Connected' : 'Failed',
      httpStatus: result.httpStatus,
      data: result.data,
      error: success ? undefined : String(respObj.message || respObj.errorCode || 'Unifonic balance check failed.'),
    });
  }

  if (cfg.provider === 'taqnyat') {
    if (!cfg.authToken) {
      return res.status(400).json({ ok: false, error: 'Taqnyat Bearer Token is required.' });
    }
    const urlRes = interpolateSmsTemplateUrl(
      cfg.statusUrl,
      cfg.apiBaseUrl || 'https://api.taqnyat.sa/v1',
      cfg.accountSid,
      cfg.senderId,
      'https://api.taqnyat.sa/v1/messages/balance'
    );
    if (!urlRes.ok) return res.status(400).json({ ok: false, error: urlRes.error });
    const result = await callUpstreamRequest({
      method: 'GET',
      url: urlRes.url,
      headers: { Authorization: `Bearer ${cfg.authToken}` },
      timeoutSec: cfg.timeoutSec,
    });
    const respObj = (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
    return res.status(result.ok ? 200 : result.httpStatus || 502).json({
      ok: result.ok,
      status: result.ok ? 'Connected' : 'Failed',
      httpStatus: result.httpStatus,
      data: result.data,
      error: result.ok ? undefined : String(respObj.message || respObj.error || 'Taqnyat balance check failed.'),
    });
  }

  const sendUrlRes = interpolateSmsTemplateUrl(
    cfg.sendUrl,
    cfg.apiBaseUrl,
    cfg.accountSid,
    cfg.senderId,
    '{API_BASE_URL}/send-sms'
  );
  if (!sendUrlRes.ok) return res.status(400).json({ ok: false, error: sendUrlRes.error });

  if (!cfg.statusUrl.trim()) {
    return res.json({
      ok: true,
      status: 'Connected',
      httpStatus: 200,
      data: { endpoint: sendUrlRes.url },
      message: 'Custom SMS endpoint validated.',
    });
  }

  const statusUrlRes = interpolateSmsTemplateUrl(
    cfg.statusUrl,
    cfg.apiBaseUrl,
    cfg.accountSid,
    cfg.senderId,
    '{API_BASE_URL}/status'
  );
  if (!statusUrlRes.ok) return res.status(400).json({ ok: false, error: statusUrlRes.error });

  let finalUrl = statusUrlRes.url;
  const headers: Record<string, string> = {};
  if (cfg.authToken) {
    if (cfg.customAuthType === 'bearer') headers['Authorization'] = `Bearer ${cfg.authToken}`;
    else if (cfg.customAuthType === 'token_header') headers['token'] = cfg.authToken;
    else if (cfg.customAuthType === 'x_api_key') headers['X-API-Key'] = cfg.authToken;
    else if (cfg.customAuthType === 'query_token') {
      const sep = finalUrl.includes('?') ? '&' : '?';
      finalUrl = `${finalUrl}${sep}token=${encodeURIComponent(cfg.authToken)}`;
    }
  }
  const result = await callUpstreamRequest({
    method: 'GET',
    url: finalUrl,
    headers,
    timeoutSec: cfg.timeoutSec,
  });
  return res.status(result.ok ? 200 : result.httpStatus || 502).json({
    ok: result.ok,
    status: result.ok ? 'Connected' : 'Failed',
    httpStatus: result.httpStatus,
    data: result.data,
    error: result.ok ? undefined : 'Custom SMS status check failed.',
  });
}

export function registerCommunicationsRoutes(app: express.Express) {
  app.post('/api/communications/email/test', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const cfg = resolveEmailConfig(body);

    if (cfg.provider === 'smtp') {
      const hostRes = validateSmtpHost(cfg.smtpHost);
      if (!hostRes.ok) {
        return res.status(400).json({ ok: false, error: hostRes.error });
      }
      if (!cfg.smtpUser || !cfg.smtpPass) {
        return res.status(400).json({ ok: false, error: 'SMTP username and password/app-password are required.' });
      }
      try {
        const transporter = nodemailer.createTransport({
          host: hostRes.host,
          port: cfg.smtpPort,
          secure: cfg.smtpSecure,
          auth: { user: cfg.smtpUser, pass: cfg.smtpPass },
          connectionTimeout: cfg.timeoutSec * 1000,
          greetingTimeout: cfg.timeoutSec * 1000,
        });
        await transporter.verify();
        return res.json({
          ok: true,
          status: 'Connected',
          httpStatus: 200,
          data: { host: hostRes.host, port: cfg.smtpPort, user: cfg.smtpUser },
          message: `SMTP connection verified (${hostRes.host}:${cfg.smtpPort})`,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'SMTP verification failed';
        return res.status(502).json({ ok: false, status: 'Failed', httpStatus: 502, error: msg });
      }
    }

    if (cfg.provider === 'resend') {
      if (!cfg.apiKey) {
        return res.status(400).json({ ok: false, error: 'Resend API Key is required.' });
      }
      const sendUrlRes = normalizeBaseUrl(cfg.apiUrl || 'https://api.resend.com/emails', 'https://api.resend.com/emails');
      if (!sendUrlRes.ok) {
        return res.status(400).json({ ok: false, error: sendUrlRes.error });
      }
      const origin = new URL(sendUrlRes.url).origin;
      const result = await callUpstreamRequest({
        method: 'GET',
        url: `${origin}/domains`,
        headers: { Authorization: `Bearer ${cfg.apiKey}` },
        timeoutSec: cfg.timeoutSec,
      });
      return res.status(result.ok ? 200 : result.httpStatus || 502).json({
        ok: result.ok,
        status: result.ok ? 'Connected' : 'Failed',
        httpStatus: result.httpStatus,
        data: result.data,
        error: result.ok ? undefined : 'Resend API connection check failed.',
      });
    }

    if (cfg.provider === 'sendgrid') {
      if (!cfg.apiKey) {
        return res.status(400).json({ ok: false, error: 'SendGrid API Key is required.' });
      }
      const sendUrlRes = normalizeBaseUrl(
        cfg.apiUrl || 'https://api.sendgrid.com/v3/mail/send',
        'https://api.sendgrid.com/v3/mail/send'
      );
      if (!sendUrlRes.ok) {
        return res.status(400).json({ ok: false, error: sendUrlRes.error });
      }
      const origin = new URL(sendUrlRes.url).origin;
      const result = await callUpstreamRequest({
        method: 'GET',
        url: `${origin}/v3/user/account`,
        headers: { Authorization: `Bearer ${cfg.apiKey}` },
        timeoutSec: cfg.timeoutSec,
      });
      return res.status(result.ok ? 200 : result.httpStatus || 502).json({
        ok: result.ok,
        status: result.ok ? 'Connected' : 'Failed',
        httpStatus: result.httpStatus,
        data: result.data,
        error: result.ok ? undefined : 'SendGrid API connection check failed.',
      });
    }

    const sendTemplate = (cfg.apiUrl || '{API_BASE_URL}/send-email')
      .replace(/\{\{?\s*API_BASE_URL\s*\}?\}/gi, cfg.customBaseUrl.replace(/\/+$/, ''));
    const sendUrlRes = normalizeBaseUrl(sendTemplate, sendTemplate);
    if (!sendUrlRes.ok) {
      return res.status(400).json({ ok: false, error: sendUrlRes.error });
    }
    const testTemplate = (cfg.customTestUrl || '')
      .replace(/\{\{?\s*API_BASE_URL\s*\}?\}/gi, cfg.customBaseUrl.replace(/\/+$/, ''))
      .trim();
    if (!testTemplate) {
      return res.json({
        ok: true,
        status: 'Connected',
        httpStatus: 200,
        data: { endpoint: sendUrlRes.url },
        message: 'Custom Email endpoint validated.',
      });
    }
    const testUrlRes = normalizeBaseUrl(testTemplate, testTemplate);
    if (!testUrlRes.ok) {
      return res.status(400).json({ ok: false, error: testUrlRes.error });
    }
    const headers: Record<string, string> = {};
    if (cfg.apiKey) {
      if (cfg.customAuthType === 'x_api_key') headers['X-API-Key'] = cfg.apiKey;
      else if (cfg.customAuthType === 'header_token') headers['token'] = cfg.apiKey;
      else if (cfg.customAuthType === 'bearer') headers['Authorization'] = `Bearer ${cfg.apiKey}`;
    }
    const result = await callUpstreamRequest({
      method: 'GET',
      url: testUrlRes.url,
      headers,
      timeoutSec: cfg.timeoutSec,
    });
    return res.status(result.ok ? 200 : result.httpStatus || 502).json({
      ok: result.ok,
      status: result.ok ? 'Connected' : 'Failed',
      httpStatus: result.httpStatus,
      data: result.data,
      error: result.ok ? undefined : 'Custom Email API test failed.',
    });
  });

  app.post('/api/communications/email/send', async (req, res) => {
    const out = await executeSendEmail((req.body || {}) as Record<string, unknown>);
    return res.status(out.httpStatusCode).json(out.payload);
  });

  app.post('/api/communications/sms/test', handleSmsStatusOrTest);
  app.post('/api/communications/sms/status', handleSmsStatusOrTest);

  app.post('/api/communications/sms/send', async (req, res) => {
    const out = await executeSendSms((req.body || {}) as Record<string, unknown>);
    return res.status(out.httpStatusCode).json(out.payload);
  });

  app.post('/api/auth/otp/send', async (req, res) => {
    pruneExpiredOtpChallenges();
    const body = (req.body || {}) as Record<string, unknown>;
    const channelRaw = typeof body.channel === 'string' ? body.channel.trim().toLowerCase() : 'whatsapp';
    if (channelRaw !== 'whatsapp' && channelRaw !== 'sms' && channelRaw !== 'email') {
      return res.status(400).json({ ok: false, error: 'Invalid OTP channel. Choose whatsapp, sms, or email.' });
    }
    const channel: 'whatsapp' | 'sms' | 'email' = channelRaw;
    const rawTarget = typeof body.target === 'string' ? body.target.trim() : '';
    if (!rawTarget) {
      return res.status(400).json({
        ok: false,
        error: channel === 'email' ? 'Recipient email address is required for OTP.' : 'Recipient phone number is required for OTP.',
      });
    }

    const defaultCountryCode = String(body.defaultCountryCode ?? '20').replace(/\D/g, '');
    let normalizedTarget = rawTarget;
    if (channel === 'email') {
      if (!isValidEmailAddress(rawTarget)) {
        return res.status(400).json({ ok: false, error: `Invalid email address "${rawTarget}".` });
      }
      normalizedTarget = rawTarget.toLowerCase();
    } else {
      const fmt = formatChatId(rawTarget, defaultCountryCode, false);
      if (!fmt.ok) {
        return res.status(400).json({ ok: false, error: fmt.error });
      }
      normalizedTarget = fmt.normalizedDigits;
    }

    const cooldownSec = Math.min(120, Math.max(10, Number(body.resendCooldownSeconds) || 30));
    const targetKey = `${channel}:${normalizedTarget}`;
    const cooldownUntil = otpCooldownMap.get(targetKey) || 0;
    const now = Date.now();
    if (cooldownUntil > now) {
      const retryAfterSeconds = Math.ceil((cooldownUntil - now) / 1000);
      return res.status(429).json({
        ok: false,
        retryAfterSeconds,
        error: `Please wait ${retryAfterSeconds} seconds before requesting another OTP.`,
      });
    }

    const codeLength = Number(body.codeLength) === 4 ? 4 : 6;
    const expiryMinutes = Math.min(30, Math.max(1, Number(body.expiryMinutes) || 5));
    const maxAttempts = Math.min(10, Math.max(1, Number(body.maxAttempts) || 5));

    const otpDigits = crypto.randomInt(0, Math.pow(10, codeLength)).toString().padStart(codeLength, '0');
    const recipientName = (typeof body.recipientName === 'string' ? body.recipientName.trim() : '') || (channel === 'email' ? rawTarget : normalizedTarget);
    const companyName = (typeof body.companyName === 'string' ? body.companyName.trim() : '') || 'ERP Click';

    const defaultTpl =
      'مرحباً {{ name }}، رمز التحقق (OTP) لتسجيل الدخول إلى {{ company.name }} هو: {{ otp }}\nصالح لمدة {{ expiry }} دقائق.';
    const rawTemplate =
      typeof body.messageTemplate === 'string' && body.messageTemplate.trim()
        ? body.messageTemplate.trim()
        : defaultTpl;
    const rawSubjectTpl =
      typeof body.emailSubject === 'string' && body.emailSubject.trim()
        ? body.emailSubject.trim()
        : 'رمز التحقق (OTP) لتسجيل الدخول - {{ company.name }}';

    const fillOtpVars = (tpl: string) => {
      const replaced = tpl
        .replace(/\{\{\s*otp\s*\}\}/gi, otpDigits)
        .replace(/\{\{\s*code\s*\}\}/gi, otpDigits)
        .replace(/\{\{\s*name\s*\}\}/gi, recipientName)
        .replace(/\{\{\s*company\.name\s*\}\}/gi, companyName)
        .replace(/\{\{\s*expiry\s*\}\}/gi, String(expiryMinutes));
      return /\{\{\s*(otp|code)\s*\}\}/i.test(tpl) ? replaced : `${replaced}\n${otpDigits}`;
    };

    const messageBody = fillOtpVars(rawTemplate);
    const emailSubject = rawSubjectTpl
      .replace(/\{\{\s*name\s*\}\}/gi, recipientName)
      .replace(/\{\{\s*company\.name\s*\}\}/gi, companyName)
      .replace(/\{\{\s*expiry\s*\}\}/gi, String(expiryMinutes));

    otpCooldownMap.set(targetKey, now + cooldownSec * 1000);

    let dispatchResult: { httpStatusCode: number; payload: Record<string, unknown> };
    if (channel === 'email') {
      dispatchResult = await executeSendEmail({
        ...body,
        to: rawTarget,
        recipientName,
        subject: emailSubject,
        text: messageBody,
      });
    } else if (channel === 'sms') {
      dispatchResult = await executeSendSms({
        ...body,
        phone: rawTarget,
        text: messageBody,
      });
    } else {
      dispatchResult = await executeSendWhatsAppText({
        ...body,
        phone: rawTarget,
        text: messageBody,
      });
    }

    if (!dispatchResult.payload.ok) {
      otpCooldownMap.delete(targetKey);
      return res.status(dispatchResult.httpStatusCode || 502).json({
        ok: false,
        channel,
        maskedTarget: maskOtpDestination(rawTarget, channel),
        httpStatus: dispatchResult.payload.httpStatus || dispatchResult.httpStatusCode,
        requestUrl: dispatchResult.payload.requestUrl,
        error: String(dispatchResult.payload.errorMessage || dispatchResult.payload.error || 'Failed to send OTP via configured gateway.'),
      });
    }

    const challengeId = crypto.randomUUID();
    const salt = crypto.randomBytes(16).toString('hex');
    const expiresAt = now + expiryMinutes * 60 * 1000;

    otpChallengeStore.set(challengeId, {
      challengeId,
      channel,
      targetKey,
      salt,
      codeHash: hashOtpCode(salt, otpDigits),
      expiresAt,
      attemptsLeft: maxAttempts,
      createdAt: now,
    });

    return res.json({
      ok: true,
      challengeId,
      channel,
      maskedTarget: maskOtpDestination(rawTarget, channel),
      expiresAt,
      expiresInSeconds: expiryMinutes * 60,
      resendCooldownSeconds: cooldownSec,
      messageId: dispatchResult.payload.messageId,
      httpStatus: dispatchResult.payload.httpStatus || 200,
      requestUrl: dispatchResult.payload.requestUrl,
    });
  });

  app.post('/api/auth/otp/verify', (req, res) => {
    pruneExpiredOtpChallenges();
    const body = (req.body || {}) as Record<string, unknown>;
    const challengeId = typeof body.challengeId === 'string' ? body.challengeId.trim() : '';
    const code = typeof body.code === 'string' ? body.code.trim() : '';

    if (!challengeId || !code) {
      return res.status(400).json({ ok: false, error: 'Challenge ID and OTP code are required.' });
    }

    const record = otpChallengeStore.get(challengeId);
    if (!record) {
      return res.status(400).json({
        ok: false,
        expired: true,
        error: 'OTP challenge is invalid or expired. Please request a new code.',
      });
    }

    if (Date.now() > record.expiresAt) {
      otpChallengeStore.delete(challengeId);
      return res.status(400).json({
        ok: false,
        expired: true,
        error: 'OTP code has expired. Please request a new code.',
      });
    }

    const candidateHash = hashOtpCode(record.salt, code);
    const isMatch =
      candidateHash.length === record.codeHash.length &&
      crypto.timingSafeEqual(candidateHash, record.codeHash);

    if (!isMatch) {
      record.attemptsLeft -= 1;
      if (record.attemptsLeft <= 0) {
        otpChallengeStore.delete(challengeId);
        return res.status(400).json({
          ok: false,
          attemptsLeft: 0,
          exhausted: true,
          error: 'Maximum OTP attempts exceeded. Please request a new code.',
        });
      }
      return res.status(400).json({
        ok: false,
        attemptsLeft: record.attemptsLeft,
        exhausted: false,
        error: 'Invalid OTP code.',
      });
    }

    otpChallengeStore.delete(challengeId);
    return res.json({
      ok: true,
      verified: true,
      channel: record.channel,
    });
  });
}
