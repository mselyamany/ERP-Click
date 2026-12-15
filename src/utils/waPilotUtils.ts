import {
  CampaignAudience,
  Client,
  CrmLead,
  CustomWhatsAppProviderConfig,
  DocTypeChannelControl,
  EmailGatewayConfig,
  Employee,
  MessagingChannel,
  MetaCloudProviderConfig,
  OtpConfig,
  SmsGatewayConfig,
  Supplier,
  UltraMsgProviderConfig,
  WaPilotDocType,
  WaPilotNotificationEvent,
  WaPilotNotificationRule,
  WaPilotSettings,
  WhatsAppProviderType
} from '../types/erp';

export const WA_PILOT_DEFAULT_BASE_URL = 'https://api.wapilot.net/api/v2';
export const WA_PILOT_DEFAULT_MESSAGE_URL = 'https://api.wapilot.net/api/v2/{INSTANCE_ID}/send-message';
export const WA_PILOT_DEFAULT_DOCUMENT_URL = 'https://api.wapilot.net/api/v2/{INSTANCE_ID}/send-file';
export const WA_PILOT_DEFAULT_IMAGE_URL = 'https://api.wapilot.net/api/v2/{INSTANCE_ID}/send-image';
export const WA_PILOT_DEFAULT_VIDEO_URL = 'https://api.wapilot.net/api/v2/{INSTANCE_ID}/send-video';
export const WA_PILOT_DEFAULT_STATUS_URL = 'https://api.wapilot.net/api/v2/instances/{INSTANCE_ID}/status';

export const ULTRAMSG_DEFAULT_BASE_URL = 'https://api.ultramsg.com';
export const ULTRAMSG_DEFAULT_MESSAGE_URL = 'https://api.ultramsg.com/{INSTANCE_ID}/messages/chat';
export const ULTRAMSG_DEFAULT_DOCUMENT_URL = 'https://api.ultramsg.com/{INSTANCE_ID}/messages/document';
export const ULTRAMSG_DEFAULT_IMAGE_URL = 'https://api.ultramsg.com/{INSTANCE_ID}/messages/image';
export const ULTRAMSG_DEFAULT_VIDEO_URL = 'https://api.ultramsg.com/{INSTANCE_ID}/messages/video';
export const ULTRAMSG_DEFAULT_STATUS_URL = 'https://api.ultramsg.com/{INSTANCE_ID}/instance/status';

export const META_CLOUD_DEFAULT_BASE_URL = 'https://graph.facebook.com/v21.0';
export const META_CLOUD_DEFAULT_MESSAGES_URL = 'https://graph.facebook.com/v21.0/{PHONE_NUMBER_ID}/messages';
export const META_CLOUD_DEFAULT_MEDIA_URL = 'https://graph.facebook.com/v21.0/{PHONE_NUMBER_ID}/media';
export const META_CLOUD_DEFAULT_STATUS_URL = 'https://graph.facebook.com/v21.0/{PHONE_NUMBER_ID}';

export const CUSTOM_DEFAULT_SEND_TEXT_URL = '{API_BASE_URL}/send-text';
export const CUSTOM_DEFAULT_SEND_MEDIA_URL = '{API_BASE_URL}/send-media';
export const CUSTOM_DEFAULT_TEST_URL = '{API_BASE_URL}/status';

// Email Defaults
export const EMAIL_SMTP_DEFAULT_HOST = 'smtp.gmail.com';
export const EMAIL_SMTP_DEFAULT_PORT = 465;
export const EMAIL_RESEND_DEFAULT_URL = 'https://api.resend.com/emails';
export const EMAIL_SENDGRID_DEFAULT_URL = 'https://api.sendgrid.com/v3/mail/send';
export const EMAIL_CUSTOM_DEFAULT_URL = '{API_BASE_URL}/send-email';
export const EMAIL_CUSTOM_DEFAULT_TEST_URL = '{API_BASE_URL}/status';

// SMS Defaults
export const SMS_TWILIO_DEFAULT_BASE_URL = 'https://api.twilio.com/2010-04-01';
export const SMS_TWILIO_DEFAULT_SEND_URL = 'https://api.twilio.com/2010-04-01/Accounts/{ACCOUNT_SID}/Messages.json';
export const SMS_TWILIO_DEFAULT_STATUS_URL = 'https://api.twilio.com/2010-04-01/Accounts/{ACCOUNT_SID}.json';

export const SMS_UNIFONIC_DEFAULT_BASE_URL = 'https://el.cloud.unifonic.com/rest';
export const SMS_UNIFONIC_DEFAULT_SEND_URL = 'https://el.cloud.unifonic.com/rest/SMS/messages';
export const SMS_UNIFONIC_DEFAULT_STATUS_URL = 'https://el.cloud.unifonic.com/rest/Account/GetBalance';

export const SMS_TAQNYAT_DEFAULT_BASE_URL = 'https://api.taqnyat.sa/v1';
export const SMS_TAQNYAT_DEFAULT_SEND_URL = 'https://api.taqnyat.sa/v1/messages';
export const SMS_TAQNYAT_DEFAULT_STATUS_URL = 'https://api.taqnyat.sa/v1/messages/balance';

export const SMS_CUSTOM_DEFAULT_SEND_URL = '{API_BASE_URL}/send-sms';
export const SMS_CUSTOM_DEFAULT_STATUS_URL = '{API_BASE_URL}/status';

export function createDefaultUltraMsgConfig(): UltraMsgProviderConfig {
  return {
    apiBaseUrl: ULTRAMSG_DEFAULT_BASE_URL,
    instanceId: '',
    apiToken: '',
    instancePhone: '',
    messageUrl: ULTRAMSG_DEFAULT_MESSAGE_URL,
    documentUrl: ULTRAMSG_DEFAULT_DOCUMENT_URL,
    imageUrl: ULTRAMSG_DEFAULT_IMAGE_URL,
    videoUrl: ULTRAMSG_DEFAULT_VIDEO_URL,
    statusUrl: ULTRAMSG_DEFAULT_STATUS_URL
  };
}

export function createDefaultMetaCloudConfig(): MetaCloudProviderConfig {
  return {
    apiBaseUrl: META_CLOUD_DEFAULT_BASE_URL,
    phoneNumberId: '',
    wabaId: '',
    apiToken: '',
    instancePhone: '',
    verifyToken: '',
    messagesUrl: META_CLOUD_DEFAULT_MESSAGES_URL,
    mediaUrl: META_CLOUD_DEFAULT_MEDIA_URL,
    statusUrl: META_CLOUD_DEFAULT_STATUS_URL
  };
}

export function createDefaultCustomApiConfig(): CustomWhatsAppProviderConfig {
  return {
    providerName: '',
    apiBaseUrl: '',
    apiToken: '',
    instanceId: '',
    instancePhone: '',
    testUrl: CUSTOM_DEFAULT_TEST_URL,
    sendTextUrl: CUSTOM_DEFAULT_SEND_TEXT_URL,
    sendMediaUrl: CUSTOM_DEFAULT_SEND_MEDIA_URL,
    authType: 'bearer',
    authHeaderName: 'Authorization',
    contentType: 'json',
    phoneField: 'to',
    textField: 'body',
    mediaField: 'document',
    filenameField: 'filename',
    captionField: 'caption',
    extraHeadersJson: ''
  };
}

export function createDefaultEmailConfig(): EmailGatewayConfig {
  return {
    enabled: false,
    provider: 'smtp',
    fromName: '',
    fromEmail: '',
    replyTo: '',
    smtpHost: EMAIL_SMTP_DEFAULT_HOST,
    smtpPort: EMAIL_SMTP_DEFAULT_PORT,
    smtpSecure: true,
    smtpUser: '',
    smtpPass: '',
    apiKey: '',
    apiUrl: EMAIL_RESEND_DEFAULT_URL,
    customBaseUrl: '',
    customTestUrl: EMAIL_CUSTOM_DEFAULT_TEST_URL,
    customAuthType: 'bearer'
  };
}

export function createDefaultSmsConfig(): SmsGatewayConfig {
  return {
    enabled: false,
    provider: 'twilio',
    senderId: '',
    accountSid: '',
    authToken: '',
    apiBaseUrl: SMS_TWILIO_DEFAULT_BASE_URL,
    sendUrl: SMS_TWILIO_DEFAULT_SEND_URL,
    statusUrl: SMS_TWILIO_DEFAULT_STATUS_URL,
    customAuthType: 'bearer',
    customContentType: 'json',
    customPhoneField: 'to',
    customMessageField: 'message',
    customSenderField: 'sender'
  };
}

export function createDefaultOtpConfig(): OtpConfig {
  return {
    enabled: false,
    channel: 'whatsapp',
    allowPhoneLogin: true,
    codeLength: 6,
    expiryMinutes: 5,
    maxAttempts: 5,
    resendCooldownSeconds: 30,
    emailSubject: 'رمز التحقق (OTP) لتسجيل الدخول - {{ company.name }}',
    messageTemplate:
      'مرحباً {{ name }}، رمز التحقق (OTP) لتسجيل الدخول إلى {{ company.name }} هو: {{ otp }}\nصالح لمدة {{ expiry }} دقائق.'
  };
}

export const ALL_WAPILOT_DOC_TYPES: WaPilotDocType[] = [
  'sales_invoice',
  'pos_invoice',
  'quotation',
  'sales_order',
  'payment_entry',
  'purchase_order',
  'purchase_invoice',
  'client',
  'supplier',
  'crm_lead',
  'maintenance_issue',
  'maintenance_visit',
  'work_order',
  'reception_booking',
  'campaign'
];

export function createDefaultDocTypeChannelControl(): DocTypeChannelControl {
  return {
    showSendButton: true,
    whatsapp: true,
    email: true,
    sms: true
  };
}

export function createDefaultDocTypeControls(): Record<WaPilotDocType, DocTypeChannelControl> {
  const result = {} as Record<WaPilotDocType, DocTypeChannelControl>;
  ALL_WAPILOT_DOC_TYPES.forEach(dt => {
    result[dt] = createDefaultDocTypeChannelControl();
  });
  return result;
}

export function generateWebhookKey(): string {
  const randomBytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(randomBytes);
    return Array.from(randomBytes, b => b.toString(16).padStart(2, '0')).join('');
  }
  return `wp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

export function createDefaultWaPilotSettings(companyId = 'comp-1'): WaPilotSettings {
  return {
    companyId,
    enabled: false,
    provider: 'wa_pilot',
    apiBaseUrl: WA_PILOT_DEFAULT_BASE_URL,
    apiToken: '',
    instanceId: '',
    instancePhone: '',
    messageUrl: WA_PILOT_DEFAULT_MESSAGE_URL,
    documentUrl: WA_PILOT_DEFAULT_DOCUMENT_URL,
    imageUrl: WA_PILOT_DEFAULT_IMAGE_URL,
    videoUrl: WA_PILOT_DEFAULT_VIDEO_URL,
    statusUrl: WA_PILOT_DEFAULT_STATUS_URL,
    ultraMsg: createDefaultUltraMsgConfig(),
    metaCloud: createDefaultMetaCloudConfig(),
    customApi: createDefaultCustomApiConfig(),
    emailConfig: createDefaultEmailConfig(),
    smsConfig: createDefaultSmsConfig(),
    otpConfig: createDefaultOtpConfig(),
    docTypeControls: createDefaultDocTypeControls(),
    defaultCountryCode: '20',
    appendCUs: false,
    requestTimeout: 30,
    webhookKey: generateWebhookKey(),
    webhookAllowAnySource: true,
    incomingMessagesEnabled: true,
    pollMessageStatus: true,
    statusPollLimit: 100
  };
}

export function normalizeWaPilotSettings(raw: Partial<WaPilotSettings> | undefined, companyId = 'comp-1'): WaPilotSettings {
  const defaults = createDefaultWaPilotSettings(companyId);
  const mergedDocControls = createDefaultDocTypeControls();
  if (raw?.docTypeControls) {
    ALL_WAPILOT_DOC_TYPES.forEach(dt => {
      const ov = raw.docTypeControls?.[dt];
      if (ov) {
        mergedDocControls[dt] = {
          showSendButton: ov.showSendButton !== false,
          whatsapp: ov.whatsapp !== false,
          email: ov.email !== false,
          sms: ov.sms !== false
        };
      }
    });
  }
  return {
    ...defaults,
    ...(raw || {}),
    companyId,
    provider: raw?.provider || 'wa_pilot',
    apiBaseUrl: raw?.apiBaseUrl?.trim() || defaults.apiBaseUrl,
    messageUrl: raw?.messageUrl?.trim() || defaults.messageUrl,
    documentUrl: raw?.documentUrl?.trim() || defaults.documentUrl,
    imageUrl: raw?.imageUrl?.trim() || defaults.imageUrl,
    videoUrl: raw?.videoUrl?.trim() || defaults.videoUrl,
    statusUrl: raw?.statusUrl?.trim() || defaults.statusUrl,
    ultraMsg: {
      ...defaults.ultraMsg!,
      ...(raw?.ultraMsg || {}),
      apiBaseUrl: raw?.ultraMsg?.apiBaseUrl?.trim() || defaults.ultraMsg!.apiBaseUrl,
      messageUrl: raw?.ultraMsg?.messageUrl?.trim() || defaults.ultraMsg!.messageUrl,
      documentUrl: raw?.ultraMsg?.documentUrl?.trim() || defaults.ultraMsg!.documentUrl,
      imageUrl: raw?.ultraMsg?.imageUrl?.trim() || defaults.ultraMsg!.imageUrl,
      videoUrl: raw?.ultraMsg?.videoUrl?.trim() || defaults.ultraMsg!.videoUrl,
      statusUrl: raw?.ultraMsg?.statusUrl?.trim() || defaults.ultraMsg!.statusUrl
    },
    metaCloud: {
      ...defaults.metaCloud!,
      ...(raw?.metaCloud || {}),
      apiBaseUrl: raw?.metaCloud?.apiBaseUrl?.trim() || defaults.metaCloud!.apiBaseUrl,
      messagesUrl: raw?.metaCloud?.messagesUrl?.trim() || defaults.metaCloud!.messagesUrl,
      mediaUrl: raw?.metaCloud?.mediaUrl?.trim() || defaults.metaCloud!.mediaUrl,
      statusUrl: raw?.metaCloud?.statusUrl?.trim() || defaults.metaCloud!.statusUrl
    },
    customApi: {
      ...defaults.customApi!,
      ...(raw?.customApi || {}),
      sendTextUrl: raw?.customApi?.sendTextUrl?.trim() || defaults.customApi!.sendTextUrl,
      sendMediaUrl: raw?.customApi?.sendMediaUrl?.trim() || defaults.customApi!.sendMediaUrl,
      testUrl: raw?.customApi?.testUrl?.trim() || defaults.customApi!.testUrl
    },
    emailConfig: {
      ...defaults.emailConfig!,
      ...(raw?.emailConfig || {}),
      smtpHost: raw?.emailConfig?.smtpHost?.trim() || defaults.emailConfig!.smtpHost,
      smtpPort: Number(raw?.emailConfig?.smtpPort) || defaults.emailConfig!.smtpPort,
      apiUrl: raw?.emailConfig?.apiUrl?.trim() || defaults.emailConfig!.apiUrl
    },
    smsConfig: {
      ...defaults.smsConfig!,
      ...(raw?.smsConfig || {}),
      apiBaseUrl: raw?.smsConfig?.apiBaseUrl?.trim() || defaults.smsConfig!.apiBaseUrl,
      sendUrl: raw?.smsConfig?.sendUrl?.trim() || defaults.smsConfig!.sendUrl,
      statusUrl: raw?.smsConfig?.statusUrl?.trim() || defaults.smsConfig!.statusUrl
    },
    otpConfig: {
      ...defaults.otpConfig!,
      ...(raw?.otpConfig || {}),
      enabled: Boolean(raw?.otpConfig?.enabled),
      channel:
        raw?.otpConfig?.channel === 'email' || raw?.otpConfig?.channel === 'sms'
          ? raw.otpConfig.channel
          : 'whatsapp',
      allowPhoneLogin: raw?.otpConfig?.allowPhoneLogin !== false,
      codeLength: raw?.otpConfig?.codeLength === 4 ? 4 : 6,
      expiryMinutes: Math.min(30, Math.max(1, Number(raw?.otpConfig?.expiryMinutes) || 5)),
      maxAttempts: Math.min(10, Math.max(1, Number(raw?.otpConfig?.maxAttempts) || 5)),
      resendCooldownSeconds: Math.min(120, Math.max(10, Number(raw?.otpConfig?.resendCooldownSeconds) || 30)),
      emailSubject: raw?.otpConfig?.emailSubject?.trim() || defaults.otpConfig!.emailSubject,
      messageTemplate: raw?.otpConfig?.messageTemplate?.trim() || defaults.otpConfig!.messageTemplate
    },
    docTypeControls: mergedDocControls,
    webhookAllowAnySource: raw?.webhookAllowAnySource !== undefined ? raw.webhookAllowAnySource : true
  };
}

export function getDocTypeChannelControl(
  settings: WaPilotSettings | undefined,
  docType?: WaPilotDocType
): DocTypeChannelControl {
  if (!docType) return createDefaultDocTypeChannelControl();
  const ov = settings?.docTypeControls?.[docType];
  if (!ov) return createDefaultDocTypeChannelControl();
  return {
    showSendButton: ov.showSendButton !== false,
    whatsapp: ov.whatsapp !== false,
    email: ov.email !== false,
    sms: ov.sms !== false
  };
}

export function getDocTypeAllowedChannels(
  settings: WaPilotSettings | undefined,
  docType?: WaPilotDocType
): { showButton: boolean; channels: MessagingChannel[] } {
  const ctrl = getDocTypeChannelControl(settings, docType);
  const channels: MessagingChannel[] = [];
  if (ctrl.whatsapp) channels.push('whatsapp');
  if (ctrl.email) channels.push('email');
  if (ctrl.sms) channels.push('sms');
  return {
    showButton: ctrl.showSendButton && channels.length > 0,
    channels
  };
}

export function getActiveWhatsAppProvider(settings?: WaPilotSettings): WhatsAppProviderType {
  return settings?.provider || 'wa_pilot';
}

export function getActiveInstancePhone(settings?: WaPilotSettings): string {
  if (!settings) return '';
  const provider = getActiveWhatsAppProvider(settings);
  if (provider === 'ultramsg') return settings.ultraMsg?.instancePhone || '';
  if (provider === 'meta_cloud') return settings.metaCloud?.instancePhone || '';
  if (provider === 'custom') return settings.customApi?.instancePhone || '';
  return settings.instancePhone || '';
}

export function getActiveInstanceId(settings?: WaPilotSettings): string {
  if (!settings) return '';
  const provider = getActiveWhatsAppProvider(settings);
  if (provider === 'ultramsg') {
    return settings.ultraMsg?.instanceId || settings.ultraMsg?.messageUrl || '';
  }
  if (provider === 'meta_cloud') {
    return settings.metaCloud?.phoneNumberId || settings.metaCloud?.wabaId || '';
  }
  if (provider === 'custom') {
    return settings.customApi?.providerName || settings.customApi?.instanceId || settings.customApi?.apiBaseUrl || settings.customApi?.sendTextUrl || '';
  }
  return settings.instanceId || '';
}

export function isWhatsAppProviderConfigured(settings?: WaPilotSettings): boolean {
  if (!settings || !settings.enabled) return false;
  const provider = getActiveWhatsAppProvider(settings);
  if (provider === 'ultramsg') {
    const um = settings.ultraMsg;
    return Boolean(um?.apiToken?.trim() && (um?.instanceId?.trim() || um?.messageUrl?.trim() || um?.documentUrl?.trim()));
  }
  if (provider === 'meta_cloud') {
    const mc = settings.metaCloud;
    return Boolean(mc?.apiToken?.trim() && mc?.phoneNumberId?.trim());
  }
  if (provider === 'custom') {
    const ca = settings.customApi;
    const hasBase = Boolean(ca?.apiBaseUrl?.trim());
    const hasDirectSend = Boolean(ca?.sendTextUrl?.trim() && /^https?:\/\//i.test(ca.sendTextUrl.trim()));
    return hasBase || hasDirectSend;
  }
  return Boolean(settings.instanceId?.trim() && settings.apiToken?.trim());
}

export function isEmailConfigured(settings?: WaPilotSettings): boolean {
  const em = settings?.emailConfig;
  if (!em || !em.enabled) return false;
  if (em.provider === 'smtp') {
    return Boolean(em.smtpHost?.trim() && em.smtpUser?.trim() && em.smtpPass?.trim());
  }
  if (em.provider === 'custom') {
    const hasBase = Boolean(em.customBaseUrl?.trim());
    const hasDirectUrl = Boolean(em.apiUrl?.trim() && /^https?:\/\//i.test(em.apiUrl.trim()));
    return (hasBase || hasDirectUrl) && Boolean(em.fromEmail?.trim());
  }
  return Boolean(em.apiKey?.trim() && em.fromEmail?.trim());
}

export function isSmsConfigured(settings?: WaPilotSettings): boolean {
  const sms = settings?.smsConfig;
  if (!sms || !sms.enabled) return false;
  if (sms.provider === 'twilio') {
    return Boolean(sms.accountSid?.trim() && sms.authToken?.trim() && sms.senderId?.trim());
  }
  if (sms.provider === 'unifonic') {
    return Boolean(sms.accountSid?.trim() && sms.senderId?.trim());
  }
  if (sms.provider === 'taqnyat') {
    return Boolean(sms.authToken?.trim() && sms.senderId?.trim());
  }
  const hasBase = Boolean(sms.apiBaseUrl?.trim());
  const hasDirectSend = Boolean(sms.sendUrl?.trim() && /^https?:\/\//i.test(sms.sendUrl.trim()));
  return hasBase || hasDirectSend;
}

export function isOtpChannelConfigured(
  settings: WaPilotSettings | undefined,
  channel?: MessagingChannel
): boolean {
  const ch = channel || settings?.otpConfig?.channel || 'whatsapp';
  if (ch === 'email') return isEmailConfigured(settings);
  if (ch === 'sms') return isSmsConfigured(settings);
  return isWhatsAppProviderConfigured(settings);
}

export function maskOtpTarget(target: string, channel: MessagingChannel): string {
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

export function normalizePhoneVariants(raw?: string, defaultCountryCode = '20'): string[] {
  const cc = String(defaultCountryCode || '20').replace(/\D/g, '');
  let digits = String(raw || '').trim().replace(/\D/g, '');
  if (!digits) return [];
  if (digits.startsWith('00')) digits = digits.slice(2);
  const variants = new Set<string>([digits]);
  if (cc) {
    if (digits.startsWith('0')) {
      variants.add(`${cc}${digits.replace(/^0+/, '')}`);
    } else if (digits.startsWith(cc) && digits.length > cc.length + 5) {
      const local = digits.slice(cc.length);
      variants.add(local);
      variants.add(`0${local}`);
    } else if (!digits.startsWith(cc) && digits.length >= 8 && digits.length <= 11) {
      variants.add(`${cc}${digits}`);
      variants.add(`0${digits}`);
    }
  }
  return Array.from(variants).filter(v => v.length >= 8);
}

export function phoneNumbersMatch(a?: string, b?: string, defaultCountryCode = '20'): boolean {
  const varsA = normalizePhoneVariants(a, defaultCountryCode);
  const varsB = normalizePhoneVariants(b, defaultCountryCode);
  if (varsA.length === 0 || varsB.length === 0) return false;
  return varsA.some(va => varsB.includes(va));
}

export function countSmsSegments(text: string): { length: number; segments: number; isUnicode: boolean } {
  const str = text || '';
  const isUnicode = /[^\x00-\x7F]/.test(str);
  const length = str.length;
  if (length === 0) return { length: 0, segments: 0, isUnicode };
  const singleLimit = isUnicode ? 70 : 160;
  const multiLimit = isUnicode ? 67 : 153;
  const segments = length <= singleLimit ? 1 : Math.ceil(length / multiLimit);
  return { length, segments, isUnicode };
}

export const WA_PILOT_DOC_TYPE_META: {
  key: WaPilotDocType;
  labelAr: string;
  labelEn: string;
  whereAr: string;
  whereEn: string;
  defaultAutoEvent: WaPilotNotificationEvent;
  supportsPdf: boolean;
  defaultAutoSubjectAr: string;
  defaultAutoTemplateAr: string;
  sampleVars: { token: string; labelAr: string; labelEn: string }[];
}[] = [
  {
    key: 'sales_invoice',
    labelAr: 'فاتورة مبيعات',
    labelEn: 'Sales Invoice',
    whereAr: 'نافذة الفاتورة + معاينة الطباعة',
    whereEn: 'Invoice Modal + Print Preview',
    defaultAutoEvent: 'On Submit',
    supportsPdf: true,
    defaultAutoSubjectAr: 'فاتورة مبيعات رقم {{ doc.number }} من {{ company.name }}',
    defaultAutoTemplateAr:
      'مرحباً {{ doc.clientName }}، تم إصدار فاتورة المبيعات رقم {{ doc.number }} بإجمالي {{ doc.grandTotal }} {{ currency }}. شكراً لتعاملكم مع {{ company.name }}.',
    sampleVars: [
      { token: '{{ doc.number }}', labelAr: 'رقم الفاتورة', labelEn: 'Invoice #' },
      { token: '{{ doc.clientName }}', labelAr: 'اسم العميل', labelEn: 'Client Name' },
      { token: '{{ doc.grandTotal }}', labelAr: 'الإجمالي', labelEn: 'Grand Total' },
      { token: '{{ doc.amountPaid }}', labelAr: 'المدفوع', labelEn: 'Paid Amount' },
      { token: '{{ doc.dueDate }}', labelAr: 'تاريخ الاستحقاق', labelEn: 'Due Date' },
      { token: '{{ doc.status }}', labelAr: 'الحالة', labelEn: 'Status' }
    ]
  },
  {
    key: 'pos_invoice',
    labelAr: 'فاتورة نقاط بيع (POS)',
    labelEn: 'POS Invoice',
    whereAr: 'نافذة إيصال نقطة البيع + معاينة الطباعة',
    whereEn: 'POS Receipt Modal + Print Preview',
    defaultAutoEvent: 'On Submit',
    supportsPdf: true,
    defaultAutoSubjectAr: 'إيصال نقطة البيع رقم {{ doc.posInvoiceNo }} من {{ company.name }}',
    defaultAutoTemplateAr:
      'مرحباً {{ doc.clientName }}، شكراً لتسوقكم من {{ company.name }}. تم إصدار فاتورة نقطة البيع رقم {{ doc.posInvoiceNo }} بإجمالي {{ doc.grandTotal }} {{ currency }}.',
    sampleVars: [
      { token: '{{ doc.posInvoiceNo }}', labelAr: 'رقم الفاتورة', labelEn: 'POS Invoice #' },
      { token: '{{ doc.clientName }}', labelAr: 'اسم العميل', labelEn: 'Customer Name' },
      { token: '{{ doc.grandTotal }}', labelAr: 'الإجمالي', labelEn: 'Grand Total' },
      { token: '{{ doc.postingDate }}', labelAr: 'التاريخ', labelEn: 'Date' }
    ]
  },
  {
    key: 'quotation',
    labelAr: 'عرض سعر',
    labelEn: 'Quotation',
    whereAr: 'نافذة عرض السعر + معاينة الطباعة',
    whereEn: 'Quotation Modal + Print Preview',
    defaultAutoEvent: 'On Submit',
    supportsPdf: true,
    defaultAutoSubjectAr: 'عرض سعر رقم {{ doc.number }} من {{ company.name }}',
    defaultAutoTemplateAr:
      'مرحباً {{ doc.clientName }}، نرفق لكم عرض السعر رقم {{ doc.number }} بقيمة إجمالية {{ doc.grandTotal }} {{ currency }} من {{ company.name }}.',
    sampleVars: [
      { token: '{{ doc.number }}', labelAr: 'رقم العرض', labelEn: 'Quotation #' },
      { token: '{{ doc.clientName }}', labelAr: 'اسم العميل', labelEn: 'Client Name' },
      { token: '{{ doc.grandTotal }}', labelAr: 'الإجمالي', labelEn: 'Grand Total' },
      { token: '{{ doc.dueDate }}', labelAr: 'صالح حتى', labelEn: 'Valid Till' }
    ]
  },
  {
    key: 'sales_order',
    labelAr: 'طلب مبيعات',
    labelEn: 'Sales Order',
    whereAr: 'نافذة طلب المبيعات + معاينة الطباعة',
    whereEn: 'Sales Order Modal + Print Preview',
    defaultAutoEvent: 'On Submit',
    supportsPdf: true,
    defaultAutoSubjectAr: 'طلب مبيعات رقم {{ doc.number }} من {{ company.name }}',
    defaultAutoTemplateAr:
      'مرحباً {{ doc.clientName }}، تم تأكيد طلب المبيعات رقم {{ doc.number }} بإجمالي {{ doc.grandTotal }} {{ currency }} لدى {{ company.name }}.',
    sampleVars: [
      { token: '{{ doc.number }}', labelAr: 'رقم الطلب', labelEn: 'Order #' },
      { token: '{{ doc.clientName }}', labelAr: 'اسم العميل', labelEn: 'Client Name' },
      { token: '{{ doc.grandTotal }}', labelAr: 'الإجمالي', labelEn: 'Grand Total' },
      { token: '{{ doc.dueDate }}', labelAr: 'تاريخ التسليم', labelEn: 'Delivery Date' }
    ]
  },
  {
    key: 'payment_entry',
    labelAr: 'سند قبض / صرف',
    labelEn: 'Payment Entry',
    whereAr: 'نافذة السند المالي + معاينة طباعة السند',
    whereEn: 'Payment Voucher Modal + Print Preview',
    defaultAutoEvent: 'On Submit',
    supportsPdf: true,
    defaultAutoSubjectAr: 'سند مالي رقم {{ doc.paymentNumber }} من {{ company.name }}',
    defaultAutoTemplateAr:
      'عزيزي {{ doc.partyName }}، تم تسجيل السند المالي رقم {{ doc.paymentNumber }} بمبلغ {{ doc.amount }} {{ currency }}. شكراً لتعاملكم مع {{ company.name }}.',
    sampleVars: [
      { token: '{{ doc.paymentNumber }}', labelAr: 'رقم السند', labelEn: 'Voucher #' },
      { token: '{{ doc.partyName }}', labelAr: 'اسم الطرف', labelEn: 'Party Name' },
      { token: '{{ doc.amount }}', labelAr: 'المبلغ', labelEn: 'Amount' },
      { token: '{{ doc.paymentDate }}', labelAr: 'التاريخ', labelEn: 'Date' }
    ]
  },
  {
    key: 'purchase_order',
    labelAr: 'أمر شراء',
    labelEn: 'Purchase Order',
    whereAr: 'نافذة أمر الشراء + معاينة الطباعة (قسم المشتريات)',
    whereEn: 'Purchase Order Modal + Print Preview (Buying)',
    defaultAutoEvent: 'On Submit',
    supportsPdf: true,
    defaultAutoSubjectAr: 'أمر شراء رقم {{ doc.billNumber }} من {{ company.name }}',
    defaultAutoTemplateAr:
      'السادة {{ doc.supplierName }}، نرسل لكم أمر الشراء رقم {{ doc.billNumber }} بإجمالي {{ doc.grandTotal }} {{ currency }} من {{ company.name }}.',
    sampleVars: [
      { token: '{{ doc.billNumber }}', labelAr: 'رقم أمر الشراء', labelEn: 'PO #' },
      { token: '{{ doc.supplierName }}', labelAr: 'اسم المورد', labelEn: 'Supplier Name' },
      { token: '{{ doc.grandTotal }}', labelAr: 'الإجمالي', labelEn: 'Grand Total' }
    ]
  },
  {
    key: 'purchase_invoice',
    labelAr: 'فاتورة مشتريات',
    labelEn: 'Purchase Invoice',
    whereAr: 'نافذة فاتورة المشتريات + معاينة الطباعة (قسم المشتريات)',
    whereEn: 'Purchase Invoice Modal + Print Preview (Buying)',
    defaultAutoEvent: 'On Submit',
    supportsPdf: true,
    defaultAutoSubjectAr: 'فاتورة مشتريات رقم {{ doc.billNumber }} من {{ company.name }}',
    defaultAutoTemplateAr:
      'السادة {{ doc.supplierName }}، تم تسجيل فاتورة المشتريات رقم {{ doc.billNumber }} بإجمالي {{ doc.grandTotal }} {{ currency }} لدى {{ company.name }}.',
    sampleVars: [
      { token: '{{ doc.billNumber }}', labelAr: 'رقم الفاتورة', labelEn: 'Bill #' },
      { token: '{{ doc.supplierName }}', labelAr: 'اسم المورد', labelEn: 'Supplier Name' },
      { token: '{{ doc.grandTotal }}', labelAr: 'الإجمالي', labelEn: 'Grand Total' }
    ]
  },
  {
    key: 'client',
    labelAr: 'عميل',
    labelEn: 'Client',
    whereAr: 'بطاقة ملف وكشف حساب العميل + دفتر الأستاذ',
    whereEn: 'Client Profile & GL Account Statement',
    defaultAutoEvent: 'After Insert',
    supportsPdf: true,
    defaultAutoSubjectAr: 'كشف حساب العميل {{ doc.name }} — {{ company.name }}',
    defaultAutoTemplateAr:
      'مرحباً {{ doc.name }}، مرفق لكم بيان/كشف حسابكم لدى {{ company.name }}. الرصيد الحالي: {{ doc.balanceDue }} {{ currency }}.',
    sampleVars: [
      { token: '{{ doc.name }}', labelAr: 'اسم العميل', labelEn: 'Client Name' },
      { token: '{{ doc.phone }}', labelAr: 'رقم الهاتف', labelEn: 'Phone' },
      { token: '{{ doc.balanceDue }}', labelAr: 'الرصيد المستحق', labelEn: 'Balance Due' }
    ]
  },
  {
    key: 'supplier',
    labelAr: 'مورد',
    labelEn: 'Supplier',
    whereAr: 'بيانات المورد وكشف حساب المورد (دفتر الأستاذ / المشتريات)',
    whereEn: 'Supplier Profile & GL Account Statement',
    defaultAutoEvent: 'After Insert',
    supportsPdf: true,
    defaultAutoSubjectAr: 'كشف حساب المورد {{ doc.name }} — {{ company.name }}',
    defaultAutoTemplateAr:
      'السادة {{ doc.name }}، نرفق لكم بيان/كشف حسابكم لدى {{ company.name }}.',
    sampleVars: [
      { token: '{{ doc.name }}', labelAr: 'اسم المورد', labelEn: 'Supplier Name' },
      { token: '{{ doc.phone }}', labelAr: 'رقم الهاتف', labelEn: 'Phone' }
    ]
  },
  {
    key: 'crm_lead',
    labelAr: 'عميل محتمل (CRM)',
    labelEn: 'CRM Lead',
    whereAr: 'نافذة العميل المحتمل (قسم علاقات العملاء CRM)',
    whereEn: 'Lead Modal (CRM Module)',
    defaultAutoEvent: 'After Insert',
    supportsPdf: false,
    defaultAutoSubjectAr: 'تواصل من {{ company.name }}',
    defaultAutoTemplateAr:
      'مرحباً {{ doc.leadName }}، شكراً لتواصلكم مع {{ company.name }} (مرجع: {{ doc.leadNo }}). سيتواصل معكم فريقنا قريباً.',
    sampleVars: [
      { token: '{{ doc.leadName }}', labelAr: 'اسم العميل المحتمل', labelEn: 'Lead Name' },
      { token: '{{ doc.leadNo }}', labelAr: 'رقم السجل', labelEn: 'Lead #' },
      { token: '{{ doc.phone }}', labelAr: 'رقم الهاتف', labelEn: 'Phone' }
    ]
  },
  {
    key: 'maintenance_issue',
    labelAr: 'بلاغ عطل صيانة',
    labelEn: 'Maintenance Issue',
    whereAr: 'نافذة بلاغ العطل (قسم الصيانة)',
    whereEn: 'Issue Ticket Modal (Maintenance Module)',
    defaultAutoEvent: 'After Insert',
    supportsPdf: false,
    defaultAutoSubjectAr: 'بلاغ صيانة رقم {{ doc.issueNo }} — {{ company.name }}',
    defaultAutoTemplateAr:
      'مرحباً {{ doc.customerName }}، تم استلام بلاغ الصيانة رقم {{ doc.issueNo }} بخصوص ({{ doc.subject }}) وجارٍ المتابعة.',
    sampleVars: [
      { token: '{{ doc.issueNo }}', labelAr: 'رقم البلاغ', labelEn: 'Ticket #' },
      { token: '{{ doc.subject }}', labelAr: 'الموضوع', labelEn: 'Subject' },
      { token: '{{ doc.customerName }}', labelAr: 'اسم العميل', labelEn: 'Client Name' }
    ]
  },
  {
    key: 'maintenance_visit',
    labelAr: 'زيارة صيانة',
    labelEn: 'Maintenance Visit',
    whereAr: 'نافذة زيارة الصيانة + معاينة الطباعة (قسم الصيانة)',
    whereEn: 'Maintenance Visit Modal + Print Preview',
    defaultAutoEvent: 'After Insert',
    supportsPdf: true,
    defaultAutoSubjectAr: 'تقرير زيارة الصيانة رقم {{ doc.visitNo }} — {{ company.name }}',
    defaultAutoTemplateAr:
      'مرحباً {{ doc.customerName }}، تم تسجيل زيارة الصيانة رقم {{ doc.visitNo }} بتاريخ {{ doc.visitDate }} من {{ company.name }}.',
    sampleVars: [
      { token: '{{ doc.visitNo }}', labelAr: 'رقم الزيارة', labelEn: 'Visit #' },
      { token: '{{ doc.customerName }}', labelAr: 'اسم العميل', labelEn: 'Client Name' },
      { token: '{{ doc.visitDate }}', labelAr: 'تاريخ الزيارة', labelEn: 'Visit Date' }
    ]
  },
  {
    key: 'work_order',
    labelAr: 'أمر تصنيع وتشغيل',
    labelEn: 'Work Order',
    whereAr: 'نافذة أمر التشغيل + معاينة الطباعة (قسم التصنيع)',
    whereEn: 'Work Order Modal + Print Preview (Manufacturing)',
    defaultAutoEvent: 'After Insert',
    supportsPdf: true,
    defaultAutoSubjectAr: 'أمر تشغيل رقم {{ doc.workOrderNo }} — {{ company.name }}',
    defaultAutoTemplateAr:
      'تم إصدار أمر التشغيل رقم {{ doc.workOrderNo }} للصنف ({{ doc.productionItemName }}) بكمية {{ doc.qtyToManufacture }}.',
    sampleVars: [
      { token: '{{ doc.workOrderNo }}', labelAr: 'رقم أمر التشغيل', labelEn: 'Work Order #' },
      { token: '{{ doc.productionItemName }}', labelAr: 'الصنف المصنع', labelEn: 'Item' },
      { token: '{{ doc.qtyToManufacture }}', labelAr: 'الكمية', labelEn: 'Qty' }
    ]
  },
  {
    key: 'reception_booking',
    labelAr: 'حجز واستقبال عيادات',
    labelEn: 'Clinic Booking',
    whereAr: 'نافذة حجز الاستقبال + معاينة الطباعة (الرعاية الصحية)',
    whereEn: 'Reception Booking Modal + Print Preview (Healthcare)',
    defaultAutoEvent: 'After Insert',
    supportsPdf: true,
    defaultAutoSubjectAr: 'تأكيد حجز رقم {{ doc.bookingNumber }} — {{ company.name }}',
    defaultAutoTemplateAr:
      'مرحباً {{ doc.patientName }}، تم تأكيد حجزكم رقم {{ doc.bookingNumber }} لدى د. {{ doc.practitionerName }} بتاريخ {{ doc.bookingDate }} (دور: {{ doc.queueNumber }}).',
    sampleVars: [
      { token: '{{ doc.bookingNumber }}', labelAr: 'رقم الحجز', labelEn: 'Booking #' },
      { token: '{{ doc.patientName }}', labelAr: 'اسم المريض', labelEn: 'Patient Name' },
      { token: '{{ doc.practitionerName }}', labelAr: 'الطبيب', labelEn: 'Doctor' },
      { token: '{{ doc.bookingDate }}', labelAr: 'التاريخ', labelEn: 'Date' },
      { token: '{{ doc.queueNumber }}', labelAr: 'رقم الدور', labelEn: 'Queue #' }
    ]
  },
  {
    key: 'campaign',
    labelAr: 'الحملات التسويقية والبث الجماعي',
    labelEn: 'Marketing Campaigns & Broadcasts',
    whereAr: 'الحملات التسويقية (CRM) + تبويب الحملات في التواصل والإشعارات',
    whereEn: 'CRM Campaigns + Messaging Broadcasts Tab',
    defaultAutoEvent: 'After Insert',
    supportsPdf: false,
    defaultAutoSubjectAr: 'رسالة من {{ company.name }}',
    defaultAutoTemplateAr: 'مرحباً {{ name }}، نود إعلامكم بأحدث عروض {{ company.name }}.',
    sampleVars: [
      { token: '{{ name }}', labelAr: 'اسم المستلم', labelEn: 'Recipient Name' },
      { token: '{{ type }}', labelAr: 'الفئة', labelEn: 'Audience Group' },
      { token: '{{ company.name }}', labelAr: 'اسم الشركة', labelEn: 'Company Name' }
    ]
  }
];

export function plainPhoneDigits(phone?: string): string {
  const value = String(phone || '').trim();
  if (!value) return '';
  if (value.includes('@')) {
    return value.split('@', 1)[0].replace(/\D/g, '');
  }
  return value.replace(/\D/g, '');
}

export function normalizePhonePreview(
  phone: string,
  defaultCountryCode = '20',
  appendCUs = false
): { valid: boolean; chatId: string; digits: string; error?: string } {
  const raw = String(phone || '').trim();
  if (!raw) {
    return { valid: false, chatId: '', digits: '', error: 'Phone number required' };
  }
  if (raw.endsWith('@c.us') || raw.endsWith('@g.us')) {
    return { valid: true, chatId: raw, digits: plainPhoneDigits(raw) };
  }
  const cc = String(defaultCountryCode || '').replace(/\D/g, '');
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (cc && digits.startsWith('0')) {
    digits = `${cc}${digits.replace(/^0+/, '')}`;
  }
  if (!digits || digits.length < 8 || digits.length > 15) {
    return { valid: false, chatId: '', digits, error: 'Expected 8-15 digits with country code' };
  }
  return {
    valid: true,
    chatId: appendCUs ? `${digits}@c.us` : digits,
    digits
  };
}

function getNestedPathValue(obj: Record<string, unknown>, dotPath: string): unknown {
  const parts = dotPath.split('.').map(p => p.trim()).filter(Boolean);
  let cur: unknown = obj;
  for (const part of parts) {
    if (cur === null || cur === undefined || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

/**
 * Safely renders Jinja-style {{ doc.field }} placeholders without any eval().
 * Also supports common aliases like doc.name -> number/billNumber/paymentNumber/workOrderNo.
 */
export function renderWaPilotTemplate(
  template: string,
  doc: Record<string, unknown>,
  companyName?: string,
  currencySymbol?: string
): string {
  if (!template) return '';
  const docAliasMap: Record<string, unknown> = {
    ...doc,
    name:
      doc.name ||
      doc.number ||
      doc.posInvoiceNo ||
      doc.billNumber ||
      doc.paymentNumber ||
      doc.workOrderNo ||
      doc.leadNo ||
      doc.issueNo ||
      doc.visitNo ||
      doc.bookingNumber ||
      doc.id,
    customer: doc.customerName || doc.clientName || doc.patientName || doc.partyName,
    supplier: doc.supplierName || doc.partyName,
    grand_total: doc.grandTotal ?? doc.amount ?? doc.total,
    status: doc.status
  };
  const rootContext: Record<string, unknown> = {
    doc: docAliasMap,
    company: { name: companyName || '' },
    currency: currencySymbol || ''
  };

  return template.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_full, expr: string) => {
    const val = expr.startsWith('doc.') || expr.startsWith('company.') || expr === 'currency'
      ? getNestedPathValue(rootContext, expr)
      : getNestedPathValue(docAliasMap, expr);
    if (val === undefined || val === null) return '';
    return String(val);
  });
}

/**
 * Safely evaluates simple notification conditions such as:
 *   doc.grandTotal > 1000
 *   doc.status == 'paid'
 *   doc.status != 'cancelled'
 * Supports compound expressions joined with `and` / `or` / `&&` / `||`. Zero eval().
 */
export function evaluateWaPilotCondition(
  condition: string | undefined,
  doc: Record<string, unknown>
): boolean {
  const raw = (condition || '').trim();
  if (!raw) return true;

  const orClauses = raw.split(/\s+(?:or|\|\|)\s+/i);
  return orClauses.some(orPart => {
    const andClauses = orPart.split(/\s+(?:and|&&)\s+/i);
    return andClauses.every(clause => evaluateSingleClause(clause.trim(), doc));
  });
}

function parseLiteral(token: string): string | number | boolean {
  const trimmed = token.trim();
  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    return trimmed.slice(1, -1);
  }
  if (trimmed === 'true' || trimmed === 'True') return true;
  if (trimmed === 'false' || trimmed === 'False') return false;
  const num = Number(trimmed);
  if (!Number.isNaN(num) && trimmed !== '') return num;
  return trimmed;
}

function evaluateSingleClause(clause: string, doc: Record<string, unknown>): boolean {
  if (!clause) return true;
  const match = clause.match(/^([a-zA-Z0-9_.]+)\s*(==|!=|>=|<=|>|<|contains|in)\s*(.+)$/i);
  if (!match) {
    const cleanKey = clause.replace(/^doc\./, '');
    return Boolean(getNestedPathValue(doc, cleanKey));
  }
  const [, leftRaw, opRaw, rightRaw] = match;
  const leftPath = leftRaw.startsWith('doc.') ? leftRaw.slice(4) : leftRaw;
  const leftVal = getNestedPathValue(doc, leftPath);
  const op = opRaw.toLowerCase();
  const rightVal = parseLiteral(rightRaw);

  if (op === '==') return String(leftVal ?? '').toLowerCase() === String(rightVal).toLowerCase();
  if (op === '!=') return String(leftVal ?? '').toLowerCase() !== String(rightVal).toLowerCase();
  if (op === '>') return Number(leftVal) > Number(rightVal);
  if (op === '>=') return Number(leftVal) >= Number(rightVal);
  if (op === '<') return Number(leftVal) < Number(rightVal);
  if (op === '<=') return Number(leftVal) <= Number(rightVal);
  if (op === 'contains') return String(leftVal ?? '').toLowerCase().includes(String(rightVal).toLowerCase());
  if (op === 'in') return String(rightVal).toLowerCase().includes(String(leftVal ?? '').toLowerCase());
  return false;
}

export function createStarterWaPilotRules(companyId = 'comp-1'): WaPilotNotificationRule[] {
  const now = new Date().toISOString();
  return [
    {
      id: `warule-${companyId}-1`,
      companyId,
      enabled: false,
      ruleName: 'إرسال إشعار عند اعتماد فاتورة المبيعات',
      documentType: 'sales_invoice',
      event: 'On Submit',
      condition: '',
      phoneSource: 'Auto Detect',
      messageTemplate:
        'مرحباً {{ doc.clientName }}، تم إصدار واعتماد فاتورة المبيعات رقم {{ doc.number }} بإجمالي {{ doc.grandTotal }} {{ currency }}. شكراً لتعاملكم مع {{ company.name }}.',
      attachPdf: true,
      preventDuplicate: true,
      skipIfNoPhone: true,
      createdAt: now
    },
    {
      id: `warule-${companyId}-2`,
      companyId,
      enabled: false,
      ruleName: 'إيصال سداد دفعة عميل',
      documentType: 'payment_entry',
      event: 'After Insert',
      condition: "doc.type == 'receive'",
      phoneSource: 'Auto Detect',
      messageTemplate:
        'عميلنا العزيز {{ doc.partyName }}، تم استلام سند قبض رقم {{ doc.paymentNumber }} بمبلغ {{ doc.amount }} {{ currency }}.',
      attachPdf: false,
      preventDuplicate: true,
      skipIfNoPhone: true,
      createdAt: now
    }
  ];
}

export interface AudienceRecipient {
  uid: string;
  sourceId: string;
  audienceGroup: Exclude<CampaignAudience, 'all'>;
  groupLabelAr: string;
  groupLabelEn: string;
  name: string;
  subtitle?: string;
  phone: string;
  email: string;
}

export function buildAudienceRecipients(
  audience: CampaignAudience,
  data: {
    clients: Client[];
    suppliers: Supplier[];
    employees: Employee[];
    crmLeads: CrmLead[];
    includeInactiveEmployees?: boolean;
    leadCampaignIdFilter?: string;
  }
): AudienceRecipient[] {
  const list: AudienceRecipient[] = [];

  if (audience === 'clients' || audience === 'all') {
    data.clients.forEach(c => {
      list.push({
        uid: `client:${c.id}`,
        sourceId: c.id,
        audienceGroup: 'clients',
        groupLabelAr: 'عميل',
        groupLabelEn: 'Client',
        name: c.name || c.companyName || '-',
        subtitle: c.companyName && c.companyName !== c.name ? c.companyName : c.city || undefined,
        phone: (c.phone || '').trim(),
        email: (c.email || '').trim()
      });
    });
  }

  if (audience === 'suppliers' || audience === 'all') {
    data.suppliers.forEach(s => {
      list.push({
        uid: `supplier:${s.id}`,
        sourceId: s.id,
        audienceGroup: 'suppliers',
        groupLabelAr: 'مورد',
        groupLabelEn: 'Supplier',
        name: s.name || s.companyName || '-',
        subtitle: s.category || s.companyName || undefined,
        phone: (s.phone || '').trim(),
        email: (s.email || '').trim()
      });
    });
  }

  if (audience === 'employees' || audience === 'all') {
    data.employees.forEach(emp => {
      if (!data.includeInactiveEmployees && emp.isActive === false) return;
      list.push({
        uid: `employee:${emp.id}`,
        sourceId: emp.id,
        audienceGroup: 'employees',
        groupLabelAr: 'موظف',
        groupLabelEn: 'Employee',
        name: emp.name || '-',
        subtitle: [emp.department, emp.position].filter(Boolean).join(' · ') || undefined,
        phone: (emp.phone || '').trim(),
        email: (emp.email || '').trim()
      });
    });
  }

  if (audience === 'leads' || audience === 'all') {
    data.crmLeads.forEach(l => {
      if (l.status === 'do_not_contact') return;
      if (data.leadCampaignIdFilter && l.campaignId !== data.leadCampaignIdFilter) return;
      list.push({
        uid: `lead:${l.id}`,
        sourceId: l.id,
        audienceGroup: 'leads',
        groupLabelAr: 'عميل محتمل',
        groupLabelEn: 'Lead',
        name: l.leadName || l.companyName || '-',
        subtitle: l.companyName || l.leadNo || undefined,
        phone: (l.phone || '').trim(),
        email: (l.email || '').trim()
      });
    });
  }

  return list;
}

export function renderCampaignMessage(
  template: string,
  recipient: { name: string; groupLabelAr: string; groupLabelEn: string; phone?: string; email?: string },
  companyName: string,
  isAr = true
): string {
  if (!template) return '';
  const typeLabel = isAr ? recipient.groupLabelAr : recipient.groupLabelEn;
  return template
    .replace(/\{\{\s*(?:name|recipient\.name|doc\.name|doc\.clientName|doc\.customer)\s*\}\}/gi, recipient.name || '')
    .replace(/\{\{\s*(?:type|group|audience|recipient\.type)\s*\}\}/gi, typeLabel || '')
    .replace(/\{\{\s*(?:phone|recipient\.phone)\s*\}\}/gi, recipient.phone || '')
    .replace(/\{\{\s*(?:email|recipient\.email)\s*\}\}/gi, recipient.email || '')
    .replace(/\{\{\s*(?:company\.name|company)\s*\}\}/gi, companyName || '');
}

