import React, { useEffect, useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  CampaignAudience,
  CrmCampaign,
  CustomWhatsAppProviderConfig,
  EmailGatewayConfig,
  EmailProviderType,
  MessagingChannel,
  MetaCloudProviderConfig,
  SmsGatewayConfig,
  SmsProviderType,
  UltraMsgProviderConfig,
  WaPilotDocType,
  WaPilotMessageLog,
  WaPilotNotificationEvent,
  WaPilotNotificationRule,
  WaPilotPhoneSource,
  WhatsAppProviderType
} from '../../types/erp';
import {
  CUSTOM_DEFAULT_SEND_MEDIA_URL,
  CUSTOM_DEFAULT_SEND_TEXT_URL,
  CUSTOM_DEFAULT_TEST_URL,
  EMAIL_CUSTOM_DEFAULT_TEST_URL,
  EMAIL_CUSTOM_DEFAULT_URL,
  EMAIL_RESEND_DEFAULT_URL,
  EMAIL_SENDGRID_DEFAULT_URL,
  EMAIL_SMTP_DEFAULT_HOST,
  EMAIL_SMTP_DEFAULT_PORT,
  META_CLOUD_DEFAULT_BASE_URL,
  META_CLOUD_DEFAULT_MEDIA_URL,
  META_CLOUD_DEFAULT_MESSAGES_URL,
  META_CLOUD_DEFAULT_STATUS_URL,
  SMS_CUSTOM_DEFAULT_SEND_URL,
  SMS_CUSTOM_DEFAULT_STATUS_URL,
  SMS_TAQNYAT_DEFAULT_BASE_URL,
  SMS_TAQNYAT_DEFAULT_SEND_URL,
  SMS_TAQNYAT_DEFAULT_STATUS_URL,
  SMS_TWILIO_DEFAULT_BASE_URL,
  SMS_TWILIO_DEFAULT_SEND_URL,
  SMS_TWILIO_DEFAULT_STATUS_URL,
  SMS_UNIFONIC_DEFAULT_BASE_URL,
  SMS_UNIFONIC_DEFAULT_SEND_URL,
  SMS_UNIFONIC_DEFAULT_STATUS_URL,
  ULTRAMSG_DEFAULT_BASE_URL,
  ULTRAMSG_DEFAULT_DOCUMENT_URL,
  ULTRAMSG_DEFAULT_IMAGE_URL,
  ULTRAMSG_DEFAULT_MESSAGE_URL,
  ULTRAMSG_DEFAULT_STATUS_URL,
  ULTRAMSG_DEFAULT_VIDEO_URL,
  WA_PILOT_DEFAULT_BASE_URL,
  WA_PILOT_DEFAULT_DOCUMENT_URL,
  WA_PILOT_DEFAULT_IMAGE_URL,
  WA_PILOT_DEFAULT_MESSAGE_URL,
  WA_PILOT_DEFAULT_STATUS_URL,
  WA_PILOT_DEFAULT_VIDEO_URL,
  WA_PILOT_DOC_TYPE_META,
  ALL_WAPILOT_DOC_TYPES,
  buildAudienceRecipients,
  countSmsSegments,
  createDefaultCustomApiConfig,
  createDefaultDocTypeControls,
  createDefaultEmailConfig,
  createDefaultMetaCloudConfig,
  createDefaultOtpConfig,
  createDefaultSmsConfig,
  createDefaultUltraMsgConfig,
  generateWebhookKey,
  getActiveInstanceId,
  getActiveInstancePhone,
  getActiveWhatsAppProvider,
  getDocTypeChannelControl,
  isEmailConfigured,
  isOtpChannelConfigured,
  isSmsConfigured,
  isWhatsAppProviderConfigured,
  normalizePhonePreview,
  renderWaPilotTemplate
} from '../../utils/waPilotUtils';
import {
  apiSendOtp,
  apiVerifyOtp,
  fetchWaPilotEnvStatus,
  WaPilotEnvStatus
} from '../../utils/waPilotClient';
import { fileToBase64 } from '../../utils/waPilotPdf';
import { ModuleSubTabsBar } from '../../components/Common/ModuleSubTabsBar';
import { BulkCampaignModal } from '../../components/Common/BulkCampaignModal';
import { WhatsAppIcon } from '../../components/Common/WhatsAppIcon';
import {
  Activity,
  AlertCircle,
  Bell,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Image as ImageIcon,
  Inbox,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Megaphone,
  MessageSquare,
  Paperclip,
  Phone,
  Plus,
  RefreshCw,
  Reply,
  RotateCcw,
  Save,
  ScrollText,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sliders,
  Trash2,
  Truck,
  UserCheck,
  Users,
  Video,
  X,
  Zap
} from 'lucide-react';

const STATUS_BADGE_CLASS: Record<string, string> = {
  Sent: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
  Delivered: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800',
  Read: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  Success: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  Received: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800',
  Queued: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  Failed: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
  Canceled: 'bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
  Draft: 'bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
  Unknown: 'bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
};

export const WaPilotModule: React.FC = () => {
  const {
    waPilotSubTab,
    setWaPilotSubTab,
    waPilotSettings,
    updateWaPilotSettings,
    updateDocTypeControl,
    waPilotRules,
    addWaPilotRule,
    updateWaPilotRule,
    deleteWaPilotRule,
    waPilotLogs,
    deleteWaPilotLog,
    clearWaPilotLogs,
    testWaPilotConnection,
    getWaPilotInstanceStatus,
    sendWaPilotMessage,
    refreshWaPilotLogStatus,
    syncAllWaPilotPendingStatuses,
    retryWaPilotMessage,
    syncWaPilotIncomingEvents,
    updateEmailConfig,
    updateSmsConfig,
    updateOtpConfig,
    recordOtpLog,
    testEmailConnection,
    sendEmailMessage,
    testSmsConnection,
    getSmsStatus,
    sendSmsMessage,
    users,
    clients,
    suppliers,
    employees,
    crmLeads,
    crmCampaigns,
    invoices,
    setActiveTab,
    setCrmSubTab,
    hasPermission,
    language,
    settings
  } = useErp();

  const isAr = language === 'ar';
  const canCreate = hasPermission('wa_pilot', 'create');
  const canEdit = hasPermission('wa_pilot', 'edit');
  const canDelete = hasPermission('wa_pilot', 'delete');
  const canManageSettings = hasPermission('wa_pilot', 'settings');

  // Environment defaults check
  const [envStatus, setEnvStatus] = useState<WaPilotEnvStatus>({
    hasEnvToken: false,
    hasEnvInstanceId: false,
    hasEnvWebhookKey: false,
    defaultBaseUrl: WA_PILOT_DEFAULT_BASE_URL
  });

  useEffect(() => {
    fetchWaPilotEnvStatus().then(setEnvStatus).catch(() => {});
  }, []);

  useEffect(() => {
    if ((waPilotSubTab === 'settings' || waPilotSubTab === 'doc_controls' || waPilotSubTab === 'otp') && !canManageSettings) {
      setWaPilotSubTab('inbox');
    }
  }, [waPilotSubTab, canManageSettings, setWaPilotSubTab]);

  // Quick Composer State
  const [composeChannel, setComposeChannel] = useState<MessagingChannel>('whatsapp');
  const [composePhone, setComposePhone] = useState('');
  const [composeEmail, setComposeEmail] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeName, setComposeName] = useState('');
  const [composeText, setComposeText] = useState('');
  const [composeType, setComposeType] = useState<'text' | 'image' | 'file' | 'video'>('text');
  const [composeFileName, setComposeFileName] = useState('');
  const [composeFileMime, setComposeFileMime] = useState('');
  const [composeFileBase64, setComposeFileBase64] = useState('');
  const [composeSending, setComposeSending] = useState(false);
  const [composeNotice, setComposeNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [contactSearch, setContactSearch] = useState('');
  const [syncingIncoming, setSyncingIncoming] = useState(false);

  // Logs State
  const [logChannelFilter, setLogChannelFilter] = useState<'all' | MessagingChannel>('all');
  const [logDirFilter, setLogDirFilter] = useState<'all' | 'Outgoing' | 'Incoming'>('all');
  const [logStatusFilter, setLogStatusFilter] = useState<string>('all');
  const [logSearch, setLogSearch] = useState('');
  const [inspectLog, setInspectLog] = useState<WaPilotMessageLog | null>(null);
  const [syncingStatuses, setSyncingStatuses] = useState(false);
  const [busyLogId, setBusyLogId] = useState<string | null>(null);

  // Campaigns & Broadcast State
  const [broadcastModalOpen, setBroadcastModalOpen] = useState(false);
  const [broadcastAudience, setBroadcastAudience] = useState<CampaignAudience>('clients');
  const [broadcastChannel, setBroadcastChannel] = useState<MessagingChannel>('whatsapp');
  const [broadcastCampaign, setBroadcastCampaign] = useState<CrmCampaign | null>(null);

  const openCampaignBroadcast = (opts?: {
    audience?: CampaignAudience;
    channel?: MessagingChannel;
    campaign?: CrmCampaign | null;
  }) => {
    setBroadcastAudience(opts?.campaign?.targetAudience || opts?.audience || 'clients');
    setBroadcastChannel(opts?.campaign?.messagingChannel || opts?.channel || 'whatsapp');
    setBroadcastCampaign(opts?.campaign || null);
    setBroadcastModalOpen(true);
  };

  // Notification Rule Modal State
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<WaPilotNotificationRule | null>(null);
  const [ruleChannel, setRuleChannel] = useState<MessagingChannel>('whatsapp');
  const [ruleName, setRuleName] = useState('');
  const [ruleEnabled, setRuleEnabled] = useState(true);
  const [ruleDocType, setRuleDocType] = useState<WaPilotDocType>('sales_invoice');
  const [ruleEvent, setRuleEvent] = useState<WaPilotNotificationEvent>('On Submit');
  const [ruleCondition, setRuleCondition] = useState('');
  const [rulePhoneSource, setRulePhoneSource] = useState<WaPilotPhoneSource>('Auto Detect');
  const [rulePhoneField, setRulePhoneField] = useState('');
  const [ruleFixedPhone, setRuleFixedPhone] = useState('');
  const [ruleEmailSubject, setRuleEmailSubject] = useState('');
  const [ruleTemplate, setRuleTemplate] = useState('');
  const [ruleAttachPdf, setRuleAttachPdf] = useState(false);
  const [rulePreventDup, setRulePreventDup] = useState(true);
  const [ruleSkipNoPhone, setRuleSkipNoPhone] = useState(true);
  const [ruleSaveNotice, setRuleSaveNotice] = useState<string | null>(null);
  const [confirmDeleteRule, setConfirmDeleteRule] = useState(false);

  // Settings State
  const [settingsChannelTab, setSettingsChannelTab] = useState<MessagingChannel>('whatsapp');
  const [showApiToken, setShowApiToken] = useState(false);
  const [showWebhookKey, setShowWebhookKey] = useState(false);
  const [testingConn, setTestingConn] = useState(false);
  const [fetchingStatus, setFetchingStatus] = useState(false);
  const [connBanner, setConnBanner] = useState<{ type: 'ok' | 'err'; title: string; details?: string } | null>(null);
  const [instanceStatusJson, setInstanceStatusJson] = useState<string>('');
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [showCustomAdvanced, setShowCustomAdvanced] = useState(false);

  // Email & SMS Settings UI State
  const [showSmtpPass, setShowSmtpPass] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [emailBanner, setEmailBanner] = useState<{ type: 'ok' | 'err'; title: string; details?: string } | null>(null);
  const [showSmsToken, setShowSmsToken] = useState(false);
  const [testingSms, setTestingSms] = useState(false);
  const [fetchingSmsStatus, setFetchingSmsStatus] = useState(false);
  const [smsStatusJson, setSmsStatusJson] = useState('');
  const [smsBanner, setSmsBanner] = useState<{ type: 'ok' | 'err'; title: string; details?: string } | null>(null);
  const [showCustomSmsAdvanced, setShowCustomSmsAdvanced] = useState(false);

  // DocType Visibility & Auto Controls State
  const [docControlSearch, setDocControlSearch] = useState('');

  // OTP Test / Action Panel State
  const [otpTestTarget, setOtpTestTarget] = useState('');
  const [otpTestRecipientName, setOtpTestRecipientName] = useState('');
  const [otpTestSending, setOtpTestSending] = useState(false);
  const [otpTestChallengeId, setOtpTestChallengeId] = useState('');
  const [otpTestCodeInput, setOtpTestCodeInput] = useState('');
  const [otpTestVerifying, setOtpTestVerifying] = useState(false);
  const [otpTestBanner, setOtpTestBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [otpTestCooldown, setOtpTestCooldown] = useState(0);

  useEffect(() => {
    if (otpTestCooldown <= 0) return;
    const t = window.setInterval(() => setOtpTestCooldown(p => (p <= 1 ? 0 : p - 1)), 1000);
    return () => window.clearInterval(t);
  }, [otpTestCooldown]);

  // KPI Metrics
  const outgoingLogs = useMemo(() => waPilotLogs.filter(l => l.direction === 'Outgoing'), [waPilotLogs]);
  const incomingLogs = useMemo(() => waPilotLogs.filter(l => l.direction === 'Incoming'), [waPilotLogs]);
  const deliveredCount = useMemo(
    () => outgoingLogs.filter(l => ['Sent', 'Delivered', 'Read', 'Success'].includes(l.status)).length,
    [outgoingLogs]
  );
  const failedCount = useMemo(() => outgoingLogs.filter(l => l.status === 'Failed').length, [outgoingLogs]);
  const activeRulesCount = useMemo(() => waPilotRules.filter(r => r.enabled).length, [waPilotRules]);

  const directoryContacts = useMemo(() => {
    const items: { id: string; name: string; phone: string; email?: string; kindAr: string; kindEn: string }[] = [];
    const seenIds = new Set<string>();
    const pushUnique = (rawId: string, name: string, phone: string, email: string | undefined, kindAr: string, kindEn: string) => {
      let id = rawId;
      let seq = 1;
      while (seenIds.has(id)) {
        id = `${rawId}-${seq++}`;
      }
      seenIds.add(id);
      items.push({ id, name, phone, email, kindAr, kindEn });
    };
    clients.forEach(c => {
      if (c.phone || c.email) pushUnique(`c-${c.id}`, c.name, c.phone || '', c.email, 'عميل', 'Client');
    });
    suppliers.forEach(s => {
      if (s.phone || s.email) pushUnique(`s-${s.id}`, s.name, s.phone || '', s.email, 'مورد', 'Supplier');
    });
    crmLeads.forEach(l => {
      if (l.phone || l.email) pushUnique(`l-${l.id}`, l.leadName, l.phone || '', l.email, 'عميل محتمل', 'Lead');
    });
    employees.forEach(emp => {
      if (emp.isActive !== false && (emp.phone || emp.email)) {
        pushUnique(`e-${emp.id}`, emp.name, emp.phone || '', emp.email, 'موظف', 'Employee');
      }
    });
    const channelScoped = items.filter(i => (composeChannel === 'email' ? Boolean(i.email) : Boolean(i.phone)));
    const q = contactSearch.trim().toLowerCase();
    if (!q) return channelScoped.slice(0, 12);
    return channelScoped
      .filter(
        i =>
          i.name.toLowerCase().includes(q) ||
          i.phone.toLowerCase().includes(q) ||
          (i.email || '').toLowerCase().includes(q)
      )
      .slice(0, 20);
  }, [clients, suppliers, crmLeads, employees, contactSearch, composeChannel]);

  const campaignAudienceBreakdown = useMemo(() => {
    const groups: CampaignAudience[] = ['clients', 'suppliers', 'employees', 'leads', 'all'];
    const map = {} as Record<CampaignAudience, { total: number; validPhone: number; validEmail: number }>;
    groups.forEach(g => {
      const list = buildAudienceRecipients(g, { clients, suppliers, employees, crmLeads });
      map[g] = {
        total: list.length,
        validPhone: list.filter(r => Boolean(r.phone)).length,
        validEmail: list.filter(r => Boolean(r.email && r.email.includes('@'))).length
      };
    });
    return map;
  }, [clients, suppliers, employees, crmLeads]);

  const campaignBroadcastLogs = useMemo(
    () => waPilotLogs.filter(l => l.referenceDocType === 'campaign').slice(0, 25),
    [waPilotLogs]
  );

  const phonePreview = useMemo(
    () => normalizePhonePreview(composePhone, waPilotSettings.defaultCountryCode, waPilotSettings.appendCUs),
    [composePhone, waPilotSettings.defaultCountryCode, waPilotSettings.appendCUs]
  );

  const smsComposeStats = useMemo(() => countSmsSegments(composeText), [composeText]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return waPilotLogs.filter(l => {
      const ch = l.channel || 'whatsapp';
      if (logChannelFilter !== 'all' && ch !== logChannelFilter) return false;
      if (logDirFilter !== 'all' && l.direction !== logDirFilter) return false;
      if (logStatusFilter !== 'all' && l.status !== logStatusFilter) return false;
      if (!q) return true;
      return (
        l.phoneNumber.toLowerCase().includes(q) ||
        (l.recipientEmail || '').toLowerCase().includes(q) ||
        (l.emailSubject || '').toLowerCase().includes(q) ||
        (l.recipientName || '').toLowerCase().includes(q) ||
        l.text.toLowerCase().includes(q) ||
        (l.referenceName || '').toLowerCase().includes(q) ||
        (l.messageId || '').toLowerCase().includes(q)
      );
    });
  }, [waPilotLogs, logChannelFilter, logDirFilter, logStatusFilter, logSearch]);

  const activeProvider = getActiveWhatsAppProvider(waPilotSettings);
  const ultraMsgConfig = waPilotSettings.ultraMsg || createDefaultUltraMsgConfig();
  const metaCloudConfig = waPilotSettings.metaCloud || createDefaultMetaCloudConfig();
  const customApiConfig = waPilotSettings.customApi || createDefaultCustomApiConfig();
  const emailConfig: EmailGatewayConfig = waPilotSettings.emailConfig || createDefaultEmailConfig();
  const smsConfig: SmsGatewayConfig = waPilotSettings.smsConfig || createDefaultSmsConfig();
  const otpConfig = waPilotSettings.otpConfig || createDefaultOtpConfig();
  const allowAnySource = waPilotSettings.webhookAllowAnySource !== false;
  const otpRecentLogs = useMemo(
    () => waPilotLogs.filter(l => l.referenceDocType === 'otp').slice(0, 6),
    [waPilotLogs]
  );

  const updateUltraMsg = (patch: Partial<UltraMsgProviderConfig>) => {
    updateWaPilotSettings({ ultraMsg: { ...ultraMsgConfig, ...patch } });
  };

  const updateMetaCloud = (patch: Partial<MetaCloudProviderConfig>) => {
    updateWaPilotSettings({ metaCloud: { ...metaCloudConfig, ...patch } });
  };

  const updateCustomApi = (patch: Partial<CustomWhatsAppProviderConfig>) => {
    updateWaPilotSettings({ customApi: { ...customApiConfig, ...patch } });
  };

  const webhookUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const key = waPilotSettings.webhookKey || '';
    if (allowAnySource) {
      return `${origin}/api/whatsapp/webhook`;
    }
    return `${origin}/api/wa-pilot/webhook?key=${encodeURIComponent(key)}`;
  }, [waPilotSettings.webhookKey, allowAnySource]);

  // Handlers
  const handleComposeFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const b64 = await fileToBase64(file);
    setComposeFileName(file.name);
    setComposeFileMime(file.type || 'application/octet-stream');
    setComposeFileBase64(b64);
  };

  const handleQuickSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setComposeNotice(null);

    if (composeChannel === 'email') {
      if (!composeEmail.trim()) {
        setComposeNotice({ type: 'err', text: isAr ? 'يرجى إدخال البريد الإلكتروني للمستلم.' : 'Recipient email is required.' });
        return;
      }
      if (!composeSubject.trim()) {
        setComposeNotice({ type: 'err', text: isAr ? 'يرجى إدخال عنوان الرسالة (Subject).' : 'Email subject is required.' });
        return;
      }
      if (!composeText.trim() && !composeFileBase64) {
        setComposeNotice({ type: 'err', text: isAr ? 'يرجى كتابة نص الرسالة أو إرفاق ملف.' : 'Message body or attachment is required.' });
        return;
      }
      setComposeSending(true);
      try {
        const res = await sendEmailMessage({
          to: composeEmail.trim(),
          recipientName: composeName.trim() || undefined,
          subject: composeSubject.trim(),
          text: composeText.trim(),
          fileBase64: composeType === 'file' ? composeFileBase64 : undefined,
          fileName: composeType === 'file' ? composeFileName : undefined,
          mimeType: composeType === 'file' ? composeFileMime : undefined
        });
        if (res.ok) {
          setComposeNotice({
            type: 'ok',
            text: isAr
              ? `تم إرسال البريد الإلكتروني بنجاح${res.log.messageId ? ` — ${res.log.messageId}` : ''}`
              : `Email sent successfully${res.log.messageId ? ` — ${res.log.messageId}` : ''}`
          });
          setComposeText('');
          setComposeSubject('');
          setComposeFileBase64('');
          setComposeFileName('');
        } else {
          setComposeNotice({
            type: 'err',
            text: res.error || (isAr ? 'فشل إرسال البريد — راجع سجل الرسائل.' : 'Email send failed.')
          });
        }
      } finally {
        setComposeSending(false);
      }
      return;
    }

    if (composeChannel === 'sms') {
      if (!phonePreview.valid) {
        setComposeNotice({
          type: 'err',
          text: isAr ? 'رقم الجوال غير صالح. أدخل 8-15 رقماً مع رمز الدولة.' : phonePreview.error || 'Invalid phone number'
        });
        return;
      }
      if (!composeText.trim()) {
        setComposeNotice({ type: 'err', text: isAr ? 'يرجى كتابة نص رسالة SMS.' : 'SMS text is required.' });
        return;
      }
      setComposeSending(true);
      try {
        const res = await sendSmsMessage({
          phone: composePhone.trim(),
          recipientName: composeName.trim() || undefined,
          message: composeText.trim()
        });
        if (res.ok) {
          setComposeNotice({
            type: 'ok',
            text: isAr
              ? `تم إرسال رسالة SMS بنجاح (${res.log.status})${res.log.messageId ? ` — ${res.log.messageId}` : ''}`
              : `SMS sent (${res.log.status})${res.log.messageId ? ` — ${res.log.messageId}` : ''}`
          });
          setComposeText('');
        } else {
          setComposeNotice({
            type: 'err',
            text: res.error || (isAr ? 'فشل إرسال SMS — راجع سجل الرسائل.' : 'SMS send failed.')
          });
        }
      } finally {
        setComposeSending(false);
      }
      return;
    }

    if (!phonePreview.valid) {
      setComposeNotice({
        type: 'err',
        text: isAr ? 'رقم الهاتف غير صالح. أدخل 8-15 رقماً مع رمز الدولة.' : phonePreview.error || 'Invalid phone number'
      });
      return;
    }
    if (composeType === 'text' && !composeText.trim()) {
      setComposeNotice({ type: 'err', text: isAr ? 'يرجى كتابة نص الرسالة.' : 'Message text is required.' });
      return;
    }
    if (composeType !== 'text' && !composeFileBase64) {
      setComposeNotice({ type: 'err', text: isAr ? 'يرجى إرفاق الملف أولاً.' : 'Please attach a file.' });
      return;
    }
    setComposeSending(true);
    try {
      const res = await sendWaPilotMessage({
        phone: composePhone.trim(),
        recipientName: composeName.trim() || undefined,
        message: composeText.trim(),
        mediaType: composeType,
        fileBase64: composeType === 'text' ? undefined : composeFileBase64,
        fileName: composeType === 'text' ? undefined : composeFileName,
        mimeType: composeType === 'text' ? undefined : composeFileMime
      });
      if (res.ok) {
        setComposeNotice({
          type: 'ok',
          text: isAr
            ? `تم الإرسال بنجاح (${res.log.status})${res.log.messageId ? ` — ${res.log.messageId}` : ''}`
            : `Sent (${res.log.status})${res.log.messageId ? ` — ${res.log.messageId}` : ''}`
        });
        setComposeText('');
        setComposeFileBase64('');
        setComposeFileName('');
      } else {
        setComposeNotice({
          type: 'err',
          text: res.error || (isAr ? 'فشل الإرسال — راجع سجل الرسائل للتفاصيل.' : 'Send failed — inspect logs.')
        });
      }
    } finally {
      setComposeSending(false);
    }
  };

  const handleSyncIncoming = async () => {
    setSyncingIncoming(true);
    try {
      const count = await syncWaPilotIncomingEvents();
      setComposeNotice({
        type: 'ok',
        text:
          count > 0
            ? isAr
              ? `تم جلب ${count} رسالة واردة جديدة.`
              : `Fetched ${count} new incoming message(s).`
            : isAr
            ? 'لا توجد رسائل واردة جديدة حالياً.'
            : 'No new incoming messages.'
      });
    } finally {
      setSyncingIncoming(false);
    }
  };

  const handleSyncAllStatuses = async () => {
    setSyncingStatuses(true);
    try {
      await syncAllWaPilotPendingStatuses();
    } finally {
      setSyncingStatuses(false);
    }
  };

  const handleRefreshOne = async (logId: string) => {
    setBusyLogId(logId);
    try {
      await refreshWaPilotLogStatus(logId);
    } finally {
      setBusyLogId(null);
    }
  };

  const handleRetryOne = async (logId: string) => {
    setBusyLogId(logId);
    try {
      await retryWaPilotMessage(logId);
    } finally {
      setBusyLogId(null);
    }
  };

  const openAddRuleModal = () => {
    setEditingRule(null);
    setRuleSaveNotice(null);
    setConfirmDeleteRule(false);
    setRuleChannel('whatsapp');
    setRuleName('');
    setRuleEnabled(true);
    setRuleDocType('sales_invoice');
    setRuleEvent('On Submit');
    setRuleCondition('');
    setRulePhoneSource('Auto Detect');
    setRulePhoneField('');
    setRuleFixedPhone('');
    setRuleEmailSubject('{{ doc.number }} — إشعار من {{ company }}');
    setRuleTemplate(
      'مرحباً {{ doc.clientName }}، تم إصدار المستند رقم {{ doc.number }} بمبلغ {{ doc.grandTotal }} {{ currency }}.'
    );
    setRuleAttachPdf(false);
    setRulePreventDup(true);
    setRuleSkipNoPhone(true);
    setRuleModalOpen(true);
  };

  const openEditRuleModal = (rule: WaPilotNotificationRule) => {
    setEditingRule(rule);
    setRuleSaveNotice(null);
    setConfirmDeleteRule(false);
    setRuleChannel(rule.channel || 'whatsapp');
    setRuleName(rule.ruleName);
    setRuleEnabled(rule.enabled);
    setRuleDocType(rule.documentType);
    setRuleEvent(rule.event);
    setRuleCondition(rule.condition || '');
    setRulePhoneSource(rule.phoneSource);
    setRulePhoneField(rule.phoneFieldname || '');
    setRuleFixedPhone(rule.fixedPhone || '');
    setRuleEmailSubject(rule.emailSubject || '{{ doc.number }} — إشعار من {{ company }}');
    setRuleTemplate(rule.messageTemplate);
    setRuleAttachPdf(rule.attachPdf);
    setRulePreventDup(rule.preventDuplicate);
    setRuleSkipNoPhone(rule.skipIfNoPhone);
    setRuleModalOpen(true);
  };

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim() || !ruleTemplate.trim()) return;
    const payload = {
      enabled: ruleEnabled,
      channel: ruleChannel,
      ruleName: ruleName.trim(),
      documentType: ruleDocType,
      event: ruleEvent,
      condition: ruleCondition.trim() || undefined,
      phoneSource: rulePhoneSource,
      phoneFieldname: rulePhoneSource === 'Document Field' ? rulePhoneField.trim() : undefined,
      fixedPhone: rulePhoneSource === 'Fixed Number' ? ruleFixedPhone.trim() : undefined,
      emailSubject: ruleChannel === 'email' ? ruleEmailSubject.trim() || undefined : undefined,
      messageTemplate: ruleTemplate,
      attachPdf: ruleChannel === 'sms' ? false : ruleAttachPdf,
      preventDuplicate: rulePreventDup,
      skipIfNoPhone: ruleSkipNoPhone
    };
    if (editingRule) {
      updateWaPilotRule(editingRule.id, payload);
      setEditingRule({ ...editingRule, ...payload });
      setRuleSaveNotice(isAr ? 'تم حفظ تعديلات القاعدة بنجاح' : 'Notification rule saved successfully');
    } else {
      const created = addWaPilotRule(payload);
      setEditingRule(created);
      setRuleSaveNotice(isAr ? 'تم إنشاء وحفظ القاعدة بنجاح' : 'Notification rule created successfully');
    }
  };

  const selectedDocTypeMeta = useMemo(
    () => WA_PILOT_DOC_TYPE_META.find(d => d.key === ruleDocType) || WA_PILOT_DOC_TYPE_META[0],
    [ruleDocType]
  );

  const rulePreviewOutput = useMemo(() => {
    const sampleInv = invoices[0];
    const sampleDoc: Record<string, unknown> = sampleInv
      ? (sampleInv as unknown as Record<string, unknown>)
      : {
          number: 'INV-001',
          clientName: 'عميل تجريبي',
          grandTotal: 1500,
          amountPaid: 500,
          dueDate: new Date().toISOString().split('T')[0],
          status: 'sent',
          paymentNumber: 'PAY-001',
          partyName: 'عميل تجريبي',
          amount: 500,
          billNumber: 'PINV-001',
          supplierName: 'مورد تجريبي'
        };
    return renderWaPilotTemplate(
      ruleTemplate,
      sampleDoc,
      settings.name,
      settings.currencySymbol || settings.currency
    );
  }, [ruleTemplate, invoices, settings.name, settings.currencySymbol, settings.currency]);

  const handleTestConnection = async () => {
    setTestingConn(true);
    setConnBanner(null);
    try {
      const res = await testWaPilotConnection();
      if (res.success) {
        setConnBanner({
          type: 'ok',
          title: isAr
            ? `تم الاتصال ببوابة ${
                activeProvider === 'meta_cloud'
                  ? 'Meta WhatsApp'
                  : activeProvider === 'ultramsg'
                  ? 'Ultra Message'
                  : activeProvider === 'custom'
                  ? customApiConfig.providerName || 'بوابة API مخصصة'
                  : 'WA Pilot'
              } بنجاح`
            : 'Connected to WhatsApp gateway successfully',
          details: res.instancePhone
            ? `${isAr ? 'رقم الجهاز المتصل:' : 'Connected Phone:'} ${res.instancePhone}`
            : undefined
        });
      } else {
        setConnBanner({
          type: 'err',
          title: isAr ? 'تعذر الاتصال ببوابة واتساب' : 'WhatsApp Gateway Connection Failed',
          details: res.error
        });
      }
    } finally {
      setTestingConn(false);
    }
  };

  const handleGetInstanceStatus = async () => {
    setFetchingStatus(true);
    setConnBanner(null);
    try {
      const res = await getWaPilotInstanceStatus();
      if (res.success) {
        setInstanceStatusJson(JSON.stringify(res.statusPayload, null, 2));
      } else {
        setConnBanner({
          type: 'err',
          title: isAr ? 'تعذر جلب حالة الجهاز' : 'Failed to fetch instance status',
          details: res.error
        });
      }
    } finally {
      setFetchingStatus(false);
    }
  };

  const handleSaveSettings = () => {
    updateWaPilotSettings({
      provider: activeProvider,
      apiBaseUrl: waPilotSettings.apiBaseUrl.trim() || envStatus.defaultBaseUrl || WA_PILOT_DEFAULT_BASE_URL,
      instanceId: waPilotSettings.instanceId.trim(),
      apiToken: waPilotSettings.apiToken.trim(),
      instancePhone: waPilotSettings.instancePhone.trim(),
      messageUrl: (waPilotSettings.messageUrl || '').trim() || WA_PILOT_DEFAULT_MESSAGE_URL,
      documentUrl: (waPilotSettings.documentUrl || '').trim() || WA_PILOT_DEFAULT_DOCUMENT_URL,
      imageUrl: (waPilotSettings.imageUrl || '').trim() || WA_PILOT_DEFAULT_IMAGE_URL,
      videoUrl: (waPilotSettings.videoUrl || '').trim() || WA_PILOT_DEFAULT_VIDEO_URL,
      statusUrl: (waPilotSettings.statusUrl || '').trim() || WA_PILOT_DEFAULT_STATUS_URL,
      ultraMsg: {
        ...ultraMsgConfig,
        apiBaseUrl: ultraMsgConfig.apiBaseUrl.trim() || ULTRAMSG_DEFAULT_BASE_URL,
        instanceId: ultraMsgConfig.instanceId.trim(),
        apiToken: ultraMsgConfig.apiToken.trim(),
        instancePhone: ultraMsgConfig.instancePhone.trim(),
        messageUrl: (ultraMsgConfig.messageUrl || '').trim() || ULTRAMSG_DEFAULT_MESSAGE_URL,
        documentUrl: (ultraMsgConfig.documentUrl || '').trim() || ULTRAMSG_DEFAULT_DOCUMENT_URL,
        imageUrl: (ultraMsgConfig.imageUrl || '').trim() || ULTRAMSG_DEFAULT_IMAGE_URL,
        videoUrl: (ultraMsgConfig.videoUrl || '').trim() || ULTRAMSG_DEFAULT_VIDEO_URL,
        statusUrl: (ultraMsgConfig.statusUrl || '').trim() || ULTRAMSG_DEFAULT_STATUS_URL
      },
      metaCloud: {
        ...metaCloudConfig,
        apiBaseUrl: metaCloudConfig.apiBaseUrl.trim() || META_CLOUD_DEFAULT_BASE_URL,
        phoneNumberId: metaCloudConfig.phoneNumberId.trim(),
        wabaId: (metaCloudConfig.wabaId || '').trim(),
        apiToken: metaCloudConfig.apiToken.trim(),
        instancePhone: metaCloudConfig.instancePhone.trim(),
        verifyToken: (metaCloudConfig.verifyToken || '').trim(),
        messagesUrl: (metaCloudConfig.messagesUrl || '').trim() || META_CLOUD_DEFAULT_MESSAGES_URL,
        mediaUrl: (metaCloudConfig.mediaUrl || '').trim() || META_CLOUD_DEFAULT_MEDIA_URL,
        statusUrl: (metaCloudConfig.statusUrl || '').trim() || META_CLOUD_DEFAULT_STATUS_URL
      },
      customApi: {
        ...customApiConfig,
        providerName: customApiConfig.providerName.trim(),
        apiBaseUrl: (customApiConfig.apiBaseUrl || '').trim(),
        sendTextUrl: customApiConfig.sendTextUrl.trim() || CUSTOM_DEFAULT_SEND_TEXT_URL,
        sendMediaUrl: (customApiConfig.sendMediaUrl || '').trim() || CUSTOM_DEFAULT_SEND_MEDIA_URL,
        testUrl: (customApiConfig.testUrl || '').trim() || CUSTOM_DEFAULT_TEST_URL,
        apiToken: customApiConfig.apiToken.trim(),
        instanceId: customApiConfig.instanceId.trim(),
        instancePhone: customApiConfig.instancePhone.trim()
      },
      defaultCountryCode: waPilotSettings.defaultCountryCode.replace(/\D/g, ''),
      requestTimeout: Math.max(5, Number(waPilotSettings.requestTimeout) || 30),
      webhookKey: waPilotSettings.webhookKey.trim(),
      webhookAllowAnySource: allowAnySource
    });
    setConnBanner({
      type: 'ok',
      title: isAr
        ? 'تم حفظ إعدادات بوابة الواتساب بنجاح، ويمكنك تعديلها أو التبديل بين البوابات في أي وقت.'
        : 'WhatsApp gateway settings saved successfully and can be updated or switched anytime.'
    });
  };

  const handleCopyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopiedWebhook(true);
      setTimeout(() => setCopiedWebhook(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const isConnected = waPilotSettings.lastConnectionStatus === 'connected';
  const activeGatewayLabel =
    activeProvider === 'meta_cloud'
      ? 'Meta WhatsApp'
      : activeProvider === 'ultramsg'
      ? 'Ultra Message'
      : activeProvider === 'custom'
      ? customApiConfig.providerName || (isAr ? 'بوابة API مخصصة' : 'Custom API Gateway')
      : 'WA Pilot';
  const activeIdentifier = getActiveInstancePhone(waPilotSettings) || getActiveInstanceId(waPilotSettings);

  return (
    <div className="space-y-6">
      {/* Header & KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">
              {isAr ? `حالة الربط (${activeGatewayLabel})` : `Status (${activeGatewayLabel})`}
            </span>
            <WhatsAppIcon className={`w-4 h-4 ${waPilotSettings.enabled ? 'text-emerald-500' : 'text-slate-400'}`} />
          </div>
          <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                !waPilotSettings.enabled
                  ? 'bg-slate-400'
                  : isConnected
                  ? 'bg-emerald-500'
                  : 'bg-amber-500'
              }`}
            />
            <span>
              {!waPilotSettings.enabled
                ? isAr
                  ? 'غير مفعّل'
                  : 'Disabled'
                : isConnected
                ? isAr
                  ? 'متصل ونشط'
                  : 'Connected'
                : isAr
                ? 'بانتظار فحص الاتصال'
                : 'Configured'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[10px]">
            <span
              className={`px-1.5 py-0.5 rounded font-semibold ${
                isEmailConfigured(waPilotSettings)
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {isAr ? 'إيميل:' : 'Email:'} {emailConfig.enabled ? emailConfig.provider.toUpperCase() : isAr ? 'معطل' : 'Off'}
            </span>
            <span
              className={`px-1.5 py-0.5 rounded font-semibold ${
                isSmsConfigured(waPilotSettings)
                  ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              SMS: {smsConfig.enabled ? smsConfig.provider.toUpperCase() : isAr ? 'معطل' : 'Off'}
            </span>
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'الرسائل الصادرة الناجحة' : 'Sent & Delivered'}</span>
            <Send className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
            {deliveredCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {failedCount > 0
              ? isAr
                ? `${failedCount} رسالة متعثرة`
                : `${failedCount} failed`
              : isAr
              ? `إجمالي الصادر: ${outgoingLogs.length}`
              : `Total outgoing: ${outgoingLogs.length}`}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'الرسائل الواردة (Webhook)' : 'Incoming Messages'}</span>
            <Inbox className="w-4 h-4 text-teal-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {incomingLogs.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {waPilotSettings.incomingMessagesEnabled
              ? isAr
                ? 'استقبال Webhook مفعّل'
                : 'Webhook receiver enabled'
              : isAr
              ? 'استقبال Webhook متوقف'
              : 'Webhook paused'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'قواعد الإشعارات التلقائية' : 'Notification Rules'}</span>
            <Bell className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {activeRulesCount}
            <span className="text-sm text-slate-400 font-normal"> / {waPilotRules.length}</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {isAr ? 'قاعدة أتمتة نشطة' : 'active automation rules'}
          </div>
        </div>
      </div>

      {/* Sub-Tabs Navigation */}
      <ModuleSubTabsBar
        activeId={waPilotSubTab}
        onSelect={setWaPilotSubTab}
        items={[
          { id: 'inbox' as const, label: isAr ? 'الإرسال السريع والوارد' : 'Quick Send & Inbox', icon: Send },
          { id: 'campaigns' as const, label: isAr ? 'الحملات والبث الجماعي (CRM)' : 'Campaigns & Broadcast', icon: Megaphone, count: crmCampaigns.length },
          { id: 'logs' as const, label: isAr ? 'سجل الرسائل' : 'Message Logs', icon: ScrollText, count: waPilotLogs.length },
          { id: 'notifications' as const, label: isAr ? 'الإشعارات التلقائية' : 'Notification Rules', icon: Bell, count: waPilotRules.length },
          ...(canManageSettings
            ? [
                { id: 'otp' as const, label: isAr ? 'التحقق و الـ OTP' : 'OTP Configuration', icon: KeyRound },
                { id: 'doc_controls' as const, label: isAr ? 'الظهور والأتمتة (DocTypes)' : 'Visibility & Auto', icon: Sliders },
                { id: 'settings' as const, label: isAr ? 'الإعدادات والربط' : 'Settings & Webhook', icon: Settings }
              ]
            : [])
        ]}
        actions={
          <button
            type="button"
            disabled={!canCreate}
            onClick={() => openCampaignBroadcast({ audience: 'clients', channel: composeChannel })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>{isAr ? 'حملة رسائل جماعية' : 'New Broadcast Campaign'}</span>
          </button>
        }
      />

      {/* TAB 1: QUICK SEND & INBOX */}
      {waPilotSubTab === 'inbox' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Quick Composer */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                {composeChannel === 'email' ? (
                  <Mail className="w-4 h-4 text-indigo-600" />
                ) : composeChannel === 'sms' ? (
                  <MessageSquare className="w-4 h-4 text-sky-600" />
                ) : (
                  <Send className="w-4 h-4 text-emerald-600" />
                )}
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {composeChannel === 'email'
                    ? isAr
                      ? 'إرسال رسالة بريد إلكتروني مباشرة'
                      : 'Direct Email Message'
                    : composeChannel === 'sms'
                    ? isAr
                      ? 'إرسال رسالة SMS مباشرة'
                      : 'Direct SMS Message'
                    : isAr
                    ? 'إرسال رسالة واتساب مباشرة'
                    : 'Direct WhatsApp Message'}
                </h3>
              </div>
              {((composeChannel === 'whatsapp' && !waPilotSettings.enabled) ||
                (composeChannel === 'email' && !emailConfig.enabled) ||
                (composeChannel === 'sms' && !smsConfig.enabled)) && (
                <button
                  type="button"
                  onClick={() => {
                    setSettingsChannelTab(composeChannel);
                    setWaPilotSubTab('settings');
                  }}
                  className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 hover:underline"
                >
                  {isAr ? 'تفعيل الربط من الإعدادات →' : 'Configure Settings →'}
                </button>
              )}
            </div>

            {/* Channel Switcher */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/70">
              {[
                { id: 'whatsapp' as MessagingChannel, labelAr: 'واتساب', labelEn: 'WhatsApp', icon: WhatsAppIcon, activeCls: 'bg-emerald-600 text-white shadow-xs' },
                { id: 'email' as MessagingChannel, labelAr: 'بريد إلكتروني', labelEn: 'Email', icon: Mail, activeCls: 'bg-indigo-600 text-white shadow-xs' },
                { id: 'sms' as MessagingChannel, labelAr: 'رسالة SMS', labelEn: 'SMS', icon: MessageSquare, activeCls: 'bg-sky-600 text-white shadow-xs' }
              ].map(ch => {
                const Icon = ch.icon;
                const active = composeChannel === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setComposeChannel(ch.id);
                      setComposeNotice(null);
                      if (ch.id === 'sms') setComposeType('text');
                      else if (ch.id === 'email' && (composeType === 'image' || composeType === 'video')) setComposeType('text');
                    }}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                      active ? ch.activeCls : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{isAr ? ch.labelAr : ch.labelEn}</span>
                  </button>
                );
              })}
            </div>

            {composeNotice && (
              <div
                className={`p-3 rounded-xl border flex items-start gap-2 text-xs ${
                  composeNotice.type === 'ok'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                }`}
              >
                {composeNotice.type === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{composeNotice.text}</span>
              </div>
            )}

            <form onSubmit={handleQuickSend} className="space-y-4">
              {composeChannel === 'email' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'البريد الإلكتروني المستلم *' : 'Recipient Email *'}
                      </label>
                      <input
                        type="email"
                        dir="ltr"
                        value={composeEmail}
                        onChange={e => setComposeEmail(e.target.value)}
                        placeholder="client@company.com"
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'اسم المستلم' : 'Recipient Name'}
                      </label>
                      <input
                        type="text"
                        value={composeName}
                        onChange={e => setComposeName(e.target.value)}
                        placeholder={isAr ? 'اسم العميل أو جهة الاتصال...' : 'Client or contact name...'}
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'عنوان الرسالة (Subject) *' : 'Email Subject *'}
                    </label>
                    <input
                      type="text"
                      value={composeSubject}
                      onChange={e => setComposeSubject(e.target.value)}
                      placeholder={isAr ? 'موضوع الرسالة...' : 'Message subject...'}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {composeChannel === 'sms'
                        ? isAr
                          ? 'رقم الجوال المستلم (SMS) *'
                          : 'Mobile Number (SMS) *'
                        : isAr
                        ? 'رقم الهاتف / الواتساب *'
                        : 'Phone Number *'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={composePhone}
                      onChange={e => setComposePhone(e.target.value)}
                      placeholder="01012345678 / 2010..."
                      className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                    {composePhone.trim() && (
                      <span
                        className={`block text-[11px] mt-1 font-mono ${
                          phonePreview.valid ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'
                        }`}
                      >
                        {phonePreview.valid
                          ? composeChannel === 'sms'
                            ? `+${phonePreview.digits}`
                            : `Chat ID: ${phonePreview.chatId}`
                          : phonePreview.error}
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'اسم المستلم' : 'Recipient Name'}
                    </label>
                    <input
                      type="text"
                      value={composeName}
                      onChange={e => setComposeName(e.target.value)}
                      placeholder={isAr ? 'اسم العميل أو جهة الاتصال...' : 'Client or contact name...'}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              )}

              {/* Quick Pick from ERP Directory */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    {isAr ? 'اختيار سريع من العملاء والموردين:' : 'Quick pick from Clients / Suppliers / Leads:'}
                  </span>
                  <input
                    type="text"
                    value={contactSearch}
                    onChange={e => setContactSearch(e.target.value)}
                    placeholder={isAr ? 'بحث بالاسم أو جهة الاتصال...' : 'Filter contacts...'}
                    className="px-2.5 py-1 text-[11px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg w-44"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {directoryContacts.length === 0 ? (
                    <span className="text-[11px] text-slate-400">
                      {composeChannel === 'email'
                        ? isAr
                          ? 'لا توجد عناوين بريد إلكتروني مسجلة.'
                          : 'No contacts with email addresses.'
                        : isAr
                        ? 'لا توجد أرقام هواتف مسجلة في جهات الاتصال.'
                        : 'No contacts with phone numbers.'}
                    </span>
                  ) : (
                    directoryContacts.map(c => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          if (composeChannel === 'email') {
                            if (c.email) setComposeEmail(c.email);
                          } else {
                            setComposePhone(c.phone);
                          }
                          setComposeName(c.name);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-[11px] text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        <span className="font-medium truncate max-w-[120px]">{c.name}</span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {composeChannel === 'email' ? c.email : c.phone}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Message Type (WhatsApp or Email) */}
              {composeChannel !== 'sms' && (
                <>
                  <div className={`grid gap-2 ${composeChannel === 'email' ? 'grid-cols-2' : 'grid-cols-4'}`}>
                    {(composeChannel === 'email'
                      ? [
                          { id: 'text', labelAr: 'نص فقط', labelEn: 'Text Only', icon: Mail },
                          { id: 'file', labelAr: 'إرفاق ملف / PDF', labelEn: 'Attach File / PDF', icon: Paperclip }
                        ]
                      : [
                          { id: 'text', labelAr: 'رسالة نصية', labelEn: 'Text', icon: WhatsAppIcon },
                          { id: 'image', labelAr: 'صورة', labelEn: 'Image', icon: ImageIcon },
                          { id: 'file', labelAr: 'ملف / PDF', labelEn: 'File / PDF', icon: Paperclip },
                          { id: 'video', labelAr: 'فيديو', labelEn: 'Video', icon: Video }
                        ]
                    ).map(t => {
                      const Icon = t.icon;
                      const active = composeType === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setComposeType(t.id as typeof composeType)}
                          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold border transition-colors ${
                            active
                              ? composeChannel === 'email'
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{isAr ? t.labelAr : t.labelEn}</span>
                        </button>
                      );
                    })}
                  </div>

                  {composeType !== 'text' && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-300 dark:border-slate-700">
                      <label className="flex items-center justify-between gap-2 cursor-pointer text-xs">
                        <span className="text-slate-700 dark:text-slate-300 truncate">
                          {composeFileName || (isAr ? 'اختر الملف المطلوب إرفاقه...' : 'Select file to attach...')}
                        </span>
                        <span className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold shrink-0">
                          {isAr ? 'رفع ملف' : 'Upload'}
                        </span>
                        <input
                          type="file"
                          accept={
                            composeType === 'image'
                              ? 'image/*'
                              : composeType === 'video'
                              ? 'video/*'
                              : '*/*'
                          }
                          onChange={handleComposeFile}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}
                </>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {composeChannel === 'sms'
                      ? isAr
                        ? 'نص رسالة SMS *'
                        : 'SMS Text *'
                      : composeType === 'text'
                      ? isAr
                        ? 'نص الرسالة *'
                        : 'Message *'
                      : isAr
                      ? 'المحتوى / التعليق (Caption)'
                      : 'Body / Caption'}
                  </label>
                  {composeChannel === 'sms' && (
                    <span className="text-[11px] font-mono text-sky-600 dark:text-sky-400">
                      {smsComposeStats.length} {isAr ? 'حرف' : 'chars'} · {smsComposeStats.segments} SMS ({smsComposeStats.isUnicode ? 'Unicode' : 'GSM-7'})
                    </span>
                  )}
                </div>
                <textarea
                  rows={composeChannel === 'sms' ? 3 : 4}
                  value={composeText}
                  onChange={e => setComposeText(e.target.value)}
                  placeholder={
                    composeChannel === 'email'
                      ? isAr
                        ? 'اكتب محتوى البريد الإلكتروني هنا...'
                        : 'Write your email body...'
                      : composeChannel === 'sms'
                      ? isAr
                        ? 'اكتب نص رسالة الجوال القصيرة هنا...'
                        : 'Write your SMS message...'
                      : isAr
                      ? 'اكتب رسالتك هنا...'
                      : 'Write your WhatsApp message...'
                  }
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!canCreate || composeSending}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 disabled:opacity-60 text-white text-xs font-semibold rounded-xl transition-colors ${
                    composeChannel === 'email'
                      ? 'bg-indigo-600 hover:bg-indigo-700'
                      : composeChannel === 'sms'
                      ? 'bg-sky-600 hover:bg-sky-700'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {composeSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>
                    {composeSending
                      ? isAr
                        ? 'جارٍ الإرسال...'
                        : 'Sending...'
                      : composeChannel === 'email'
                      ? isAr
                        ? 'إرسال الإيميل الآن'
                        : 'Send Email Now'
                      : composeChannel === 'sms'
                      ? isAr
                        ? 'إرسال SMS الآن'
                        : 'Send SMS Now'
                      : isAr
                      ? 'إرسال الآن'
                      : 'Send Now'}
                  </span>
                </button>
              </div>
            </form>
          </div>

          {/* Incoming Webhook Feed */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Inbox className="w-4 h-4 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? 'الرسائل الواردة (Webhook)' : 'Incoming Messages'}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleSyncIncoming}
                disabled={syncingIncoming}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-[11px] font-semibold hover:bg-teal-100 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingIncoming ? 'animate-spin' : ''}`} />
                <span>{isAr ? 'مزامنة الوارد' : 'Sync Inbox'}</span>
              </button>
            </div>

            <div className="flex-1 space-y-2.5 max-h-[430px] overflow-y-auto">
              {incomingLogs.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <Inbox className="w-8 h-8 mx-auto opacity-40" />
                  <p className="text-xs">
                    {isAr
                      ? 'لا توجد رسائل واردة مسجلة بعد. فعّل رابط Webhook من تبويب الإعدادات لاستقبال رسائل العملاء.'
                      : 'No incoming messages yet. Configure the Webhook URL in Settings to receive replies.'}
                  </p>
                </div>
              ) : (
                incomingLogs.map(msg => (
                  <div
                    key={msg.id}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                          {msg.recipientName || msg.phoneNumber}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">{msg.phoneNumber}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setComposePhone(msg.phoneNumber);
                          if (msg.recipientName) setComposeName(msg.recipientName);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:border-emerald-500"
                      >
                        <Reply className="w-3 h-3" />
                        <span>{isAr ? 'رد' : 'Reply'}</span>
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{msg.text}</p>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                      <span>{msg.messageType}</span>
                      <span>{new Date(msg.createdAt).toLocaleString(isAr ? 'ar-EG' : 'en-US')}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: CAMPAIGNS & BULK BROADCAST */}
      {waPilotSubTab === 'campaigns' && (
        <div className="space-y-5">
          {/* Header Banner */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr
                    ? 'إرسال حملات الرسائل الجماعية المرتبطة بإدارة علاقات العملاء (CRM)'
                    : 'CRM Campaigns & Multi-Audience Bulk Messaging'}
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'اختر الجمهور المستهدف (العملاء فقط، الموردين فقط، الموظفين فقط، العملاء المحتملين، أو إجمالي الجميع) لإرسال رسائل واتساب أو إيميل أو SMS دفعة واحدة ومزامنة النتائج تلقائياً مع حملات CRM.'
                  : 'Select an audience (Clients, Suppliers, Employees, Leads, or All Contacts) to send WhatsApp, Email, or SMS broadcasts and sync results with CRM Campaigns.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCrmSubTab('campaigns');
                  setActiveTab('crm');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{isAr ? 'فتح حملات CRM' : 'Open CRM Campaigns'}</span>
              </button>
              <button
                type="button"
                disabled={!canCreate}
                onClick={() => openCampaignBroadcast({ audience: 'all', channel: 'whatsapp' })}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isAr ? 'إنشاء وإرسال حملة الآن' : 'Create & Launch Broadcast'}</span>
              </button>
            </div>
          </div>

          {/* Audience Quick-Launch Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {[
              {
                id: 'clients' as CampaignAudience,
                titleAr: 'العملاء فقط',
                titleEn: 'Clients Only',
                descAr: 'مراسلة جميع العملاء المسجلين',
                descEn: 'Message all registered clients',
                icon: Users,
                badgeCls: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
              },
              {
                id: 'suppliers' as CampaignAudience,
                titleAr: 'الموردون فقط',
                titleEn: 'Suppliers Only',
                descAr: 'مراسلة جميع الموردين المسجلين',
                descEn: 'Message all suppliers',
                icon: Truck,
                badgeCls: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
              },
              {
                id: 'employees' as CampaignAudience,
                titleAr: 'الموظفون فقط',
                titleEn: 'Employees Only',
                descAr: 'مراسلة جميع موظفي الشركة',
                descEn: 'Message all active employees',
                icon: Briefcase,
                badgeCls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
              },
              {
                id: 'leads' as CampaignAudience,
                titleAr: 'العملاء المحتملون (CRM)',
                titleEn: 'CRM Leads Only',
                descAr: 'مراسلة العملاء المحتملين في CRM',
                descEn: 'Message CRM leads',
                icon: UserCheck,
                badgeCls: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
              },
              {
                id: 'all' as CampaignAudience,
                titleAr: 'الجميع (إجمالي الكل)',
                titleEn: 'All Contacts',
                descAr: 'عملاء + موردون + موظفون + محتملون',
                descEn: 'Every contact across the system',
                icon: Globe,
                badgeCls: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
              }
            ].map(card => {
              const Icon = card.icon;
              const stats = campaignAudienceBreakdown[card.id];
              return (
                <div
                  key={card.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`w-8 h-8 rounded-xl flex items-center justify-center ${card.badgeCls}`}>
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="font-mono text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
                        {stats.total}
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                        {isAr ? card.titleAr : card.titleEn}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {isAr ? card.descAr : card.descEn}
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-1 border-t border-slate-100 dark:border-slate-800">
                      <span>{isAr ? `هاتف: ${stats.validPhone}` : `Phone: ${stats.validPhone}`}</span>
                      <span>{isAr ? `إيميل: ${stats.validEmail}` : `Email: ${stats.validEmail}`}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      disabled={!canCreate}
                      onClick={() => openCampaignBroadcast({ audience: card.id, channel: 'whatsapp' })}
                      className="py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold transition-colors"
                    >
                      {isAr ? 'واتساب' : 'WA'}
                    </button>
                    <button
                      type="button"
                      disabled={!canCreate}
                      onClick={() => openCampaignBroadcast({ audience: card.id, channel: 'email' })}
                      className="py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold transition-colors"
                    >
                      {isAr ? 'إيميل' : 'Email'}
                    </button>
                    <button
                      type="button"
                      disabled={!canCreate}
                      onClick={() => openCampaignBroadcast({ audience: card.id, channel: 'sms' })}
                      className="py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/40 dark:hover:bg-sky-950/70 text-sky-700 dark:text-sky-300 text-[10px] font-bold transition-colors"
                    >
                      SMS
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Linked CRM Campaigns List */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-indigo-600" />
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  {isAr ? 'الحملات التسويقية المسجلة في CRM' : 'Registered CRM Campaigns'}
                </h4>
              </div>
              <span className="text-[11px] font-mono text-slate-400">{crmCampaigns.length}</span>
            </div>

            {crmCampaigns.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                {isAr
                  ? 'لا توجد حملات مسجلة بعد. اضغط على «إنشاء وإرسال حملة الآن» لإنشاء أول حملة ومراسلة الجمهور المستهدف.'
                  : 'No campaigns yet. Click Create & Launch Broadcast to start.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'الحملة' : 'Campaign'}</th>
                      <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'الجمهور المستهدف' : 'Audience'}</th>
                      <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'القناة' : 'Channel'}</th>
                      <th className="py-2.5 px-4 text-center font-semibold">{isAr ? 'إجمالي المرسل' : 'Sent Count'}</th>
                      <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'آخر إرسال' : 'Last Sent'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {crmCampaigns.map(camp => (
                      <tr
                        key={camp.id}
                        onClick={() => canCreate && openCampaignBroadcast({ campaign: camp })}
                        className={`transition-colors ${
                          canCreate
                            ? 'cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                            : 'hover:bg-slate-50/40 dark:hover:bg-slate-800/20'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 dark:text-white">{camp.name}</div>
                          <div className="text-[10px] font-mono text-slate-400">{camp.code} · {camp.startDate}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold">
                            {camp.targetAudience === 'suppliers'
                              ? isAr ? 'الموردون فقط' : 'Suppliers'
                              : camp.targetAudience === 'employees'
                              ? isAr ? 'الموظفون فقط' : 'Employees'
                              : camp.targetAudience === 'leads'
                              ? isAr ? 'العملاء المحتملون' : 'CRM Leads'
                              : camp.targetAudience === 'all'
                              ? isAr ? 'الجميع' : 'All Contacts'
                              : isAr ? 'العملاء فقط' : 'Clients'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">
                          {camp.messagingChannel === 'email'
                            ? isAr ? 'بريد إلكتروني' : 'Email'
                            : camp.messagingChannel === 'sms'
                            ? 'SMS'
                            : isAr ? 'واتساب' : 'WhatsApp'}
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {camp.totalSentCount || 0}
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                          {camp.lastSentAt
                            ? new Date(camp.lastSentAt).toLocaleString(isAr ? 'ar-EG' : 'en-US')
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recent Campaign Dispatch Logs */}
          {campaignBroadcastLogs.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {isAr ? 'آخر رسائل الحملات المرسلة' : 'Recent Campaign Dispatch Logs'}
                </span>
                <button
                  type="button"
                  onClick={() => setWaPilotSubTab('logs')}
                  className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  {isAr ? 'عرض السجل الكامل ←' : 'View Full Logs →'}
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto text-xs">
                {campaignBroadcastLogs.map(l => (
                  <div key={l.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white truncate">
                          {l.recipientName || l.phoneNumber || l.recipientEmail}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                          {(l.channel || 'whatsapp').toUpperCase()}
                        </span>
                        {l.referenceName && (
                          <span className="text-[10px] text-indigo-600 dark:text-indigo-400 truncate">
                            {l.referenceName}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">{l.text}</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-semibold shrink-0 ${
                        STATUS_BADGE_CLASS[l.status] || STATUS_BADGE_CLASS.Unknown
                      }`}
                    >
                      {l.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: OTP CONFIGURATION & TEST ACTION */}
      {waPilotSubTab === 'otp' && canManageSettings && (() => {
        const otpCh = otpConfig.channel;
        const otpGatewayReady = isOtpChannelConfigured(waPilotSettings, otpCh);
        const otpChLabelAr = otpCh === 'email' ? 'البريد الإلكتروني (Email)' : otpCh === 'sms' ? 'رسائل الجوال (SMS)' : 'واتساب (WhatsApp)';
        const otpChLabelEn = otpCh === 'email' ? 'Email' : otpCh === 'sms' ? 'SMS' : 'WhatsApp';

        const handleSendTestOtp = async (e: React.FormEvent) => {
          e.preventDefault();
          const target = otpTestTarget.trim();
          if (!target) {
            setOtpTestBanner({
              type: 'err',
              text:
                otpCh === 'email'
                  ? isAr ? 'يرجى إدخال البريد الإلكتروني لإرسال رمز الاختبار.' : 'Enter an email address to send test OTP.'
                  : isAr ? 'يرجى إدخال رقم الهاتف لإرسال رمز الاختبار.' : 'Enter a phone number to send test OTP.'
            });
            return;
          }
          setOtpTestSending(true);
          setOtpTestBanner(null);
          try {
            const companyName = isAr ? settings.name || settings.nameEn || 'ERP Click' : settings.nameEn || settings.name || 'ERP Click';
            const res = await apiSendOtp(waPilotSettings, {
              channel: otpCh,
              target,
              recipientName: otpTestRecipientName.trim() || undefined,
              companyName,
              codeLength: otpConfig.codeLength,
              expiryMinutes: otpConfig.expiryMinutes,
              maxAttempts: otpConfig.maxAttempts,
              resendCooldownSeconds: otpConfig.resendCooldownSeconds,
              emailSubject: otpConfig.emailSubject,
              messageTemplate: otpConfig.messageTemplate
            });
            recordOtpLog({
              channel: otpCh,
              target,
              recipientName: otpTestRecipientName.trim() || target,
              ok: Boolean(res?.ok),
              messageId: res?.messageId,
              httpStatus: res?.httpStatus,
              requestUrl: res?.requestUrl,
              errorMessage: res?.error,
              purpose: 'test'
            });
            if (res?.ok && res?.challengeId) {
              setOtpTestChallengeId(res.challengeId);
              setOtpTestCodeInput('');
              setOtpTestCooldown(res.resendCooldownSeconds || otpConfig.resendCooldownSeconds || 30);
              setOtpTestBanner({
                type: 'ok',
                text: isAr
                  ? `تم إرسال رمز التحقق (OTP) بنجاح عبر ${otpChLabelAr} إلى ${res.maskedTarget || target}. أدخل الرمز أدناه لإتمام التحقق.`
                  : `OTP sent successfully via ${otpChLabelEn} to ${res.maskedTarget || target}. Enter the code below to verify.`
              });
            } else {
              if (res?.retryAfterSeconds) setOtpTestCooldown(res.retryAfterSeconds);
              setOtpTestBanner({
                type: 'err',
                text: res?.error || (isAr ? 'فشل إرسال رمز التحقق عبر البوابة.' : 'Failed to send OTP via gateway.')
              });
            }
          } catch {
            setOtpTestBanner({
              type: 'err',
              text: isAr ? 'تعذر الاتصال بالخادم لإرسال رمز التحقق.' : 'Server error while sending OTP.'
            });
          } finally {
            setOtpTestSending(false);
          }
        };

        const handleVerifyTestOtp = async (e: React.FormEvent) => {
          e.preventDefault();
          if (!otpTestChallengeId || !otpTestCodeInput.trim()) return;
          setOtpTestVerifying(true);
          try {
            const res = await apiVerifyOtp(otpTestChallengeId, otpTestCodeInput.trim());
            if (res?.ok && res?.verified) {
              setOtpTestChallengeId('');
              setOtpTestCodeInput('');
              setOtpTestBanner({
                type: 'ok',
                text: isAr
                  ? `تم التحقق من رمز الـ OTP بنجاح عبر ${otpChLabelAr}! الإعدادات جاهزة لتأمين تسجيل الدخول.`
                  : `OTP verified successfully via ${otpChLabelEn}! Configuration is ready for login.`
              });
            } else {
              if (res?.expired || res?.exhausted) setOtpTestChallengeId('');
              setOtpTestBanner({
                type: 'err',
                text: res?.error || (isAr ? 'رمز التحقق غير صحيح أو منتهي الصلاحية.' : 'Invalid or expired OTP code.')
              });
            }
          } catch {
            setOtpTestBanner({
              type: 'err',
              text: isAr ? 'تعذر التحقق من الرمز.' : 'Failed to verify OTP.'
            });
          } finally {
            setOtpTestVerifying(false);
          }
        };

        return (
          <div className="space-y-5">
            {/* Overview Header Banner */}
            <div className="p-4 sm:p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {isAr ? 'إعدادات التحقق الثنائي وتسجيل الدخول عبر OTP' : 'Login OTP Verification & Configuration'}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                        otpConfig.enabled
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                          : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                      }`}
                    >
                      {otpConfig.enabled
                        ? isAr ? `مفعّل · ${otpChLabelAr}` : `Active · ${otpChLabelEn}`
                        : isAr ? 'غير مفعّل' : 'Disabled'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {isAr
                      ? 'عند تفعيل هذا الوضع، لن يتمكن أي مستخدم من الدخول للنظام بدون إدخال رمز OTP المرسل عبر قناة واحدة مختارة (باستثناء الـ Administrator يدخل مباشرة).'
                      : 'When enabled, all users must verify a one-time code via the single active channel before signing in (Administrator bypasses OTP).'}
                  </p>
                </div>
              </div>

              <label className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={otpConfig.enabled}
                  onChange={e => updateOtpConfig({ enabled: e.target.checked })}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs font-bold text-slate-800 dark:text-white">
                  {isAr ? 'إلزام الدخول عبر OTP' : 'Require OTP on Login'}
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* LEFT: OTP Configuration (7 cols) */}
              <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
                {/* Exclusive 1-of-3 Channel Selection */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {isAr ? 'قناة إرسال الـ OTP المفعّلة (خيار واحد فقط من الثلاثة)' : 'Active OTP Delivery Channel (Select Exactly One)'}
                    </label>
                    <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                      {isAr ? `القناة النشطة: ${otpChLabelAr}` : `Active: ${otpChLabelEn}`}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      {
                        id: 'whatsapp' as MessagingChannel,
                        titleAr: 'واتساب (WhatsApp)',
                        titleEn: 'WhatsApp',
                        descAr: 'إرسال الرمز لرقم واتساب المستخدم',
                        descEn: 'Send code to user WhatsApp',
                        ready: isWhatsAppProviderConfigured(waPilotSettings),
                        activeCls: 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 ring-2 ring-emerald-500/20',
                        icon: WhatsAppIcon,
                        iconCls: 'text-emerald-600'
                      },
                      {
                        id: 'sms' as MessagingChannel,
                        titleAr: 'رسائل الجوال (SMS)',
                        titleEn: 'SMS',
                        descAr: 'إرسال رسالة نصية لرقم جوال المستخدم',
                        descEn: 'Send text SMS to user mobile',
                        ready: isSmsConfigured(waPilotSettings),
                        activeCls: 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/30 ring-2 ring-sky-500/20',
                        icon: MessageSquare,
                        iconCls: 'text-sky-600'
                      },
                      {
                        id: 'email' as MessagingChannel,
                        titleAr: 'البريد الإلكتروني (Email)',
                        titleEn: 'Email',
                        descAr: 'إرسال الرمز لبريد المستخدم المسجل',
                        descEn: 'Send code to user email',
                        ready: isEmailConfigured(waPilotSettings),
                        activeCls: 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30 ring-2 ring-indigo-500/20',
                        icon: Mail,
                        iconCls: 'text-indigo-600'
                      }
                    ].map(opt => {
                      const Icon = opt.icon;
                      const isSelected = otpCh === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateOtpConfig({ channel: opt.id })}
                          className={`p-3.5 rounded-xl border text-start transition-all flex flex-col justify-between gap-2.5 ${
                            isSelected
                              ? opt.activeCls
                              : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Icon className={`w-4 h-4 ${opt.iconCls}`} />
                              <span className="text-xs font-bold text-slate-900 dark:text-white">
                                {isAr ? opt.titleAr : opt.titleEn}
                              </span>
                            </div>
                            <span
                              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                isSelected
                                  ? 'border-indigo-600 bg-indigo-600'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {isAr ? opt.descAr : opt.descEn}
                          </p>
                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-700/70">
                            <span
                              className={`text-[10px] font-bold ${
                                opt.ready ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              {opt.ready
                                ? isAr ? '● البوابة جاهزة' : '● Gateway Ready'
                                : isAr ? '○ تحتاج تهيئة' : '○ Setup Needed'}
                            </span>
                            {!opt.ready && (
                              <span
                                onClick={ev => {
                                  ev.stopPropagation();
                                  setSettingsChannelTab(opt.id);
                                  setWaPilotSubTab('settings');
                                }}
                                className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                              >
                                {isAr ? 'إعدادات ←' : 'Setup →'}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {!otpGatewayReady && (
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>
                          {isAr
                            ? `تنبيه: بوابة (${otpChLabelAr}) المختارة للـ OTP غير مفعلة أو غير مكتملة البيانات في الإعدادات.`
                            : `Warning: Selected OTP channel (${otpChLabelEn}) is not yet configured in Settings.`}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSettingsChannelTab(otpCh);
                          setWaPilotSubTab('settings');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold whitespace-nowrap"
                      >
                        {isAr ? 'تهيئة البوابة الآن' : 'Configure Gateway'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Sign-In & Administrator Rule */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={otpConfig.allowPhoneLogin}
                      onChange={e => updateOtpConfig({ allowPhoneLogin: e.target.checked })}
                      className="w-4 h-4 mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
                    />
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{isAr ? 'إتاحة تسجيل الدخول برقم التليفون' : 'Allow Phone Number Login'}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {isAr
                          ? 'يُظهر خيار الدخول برقم الهاتف في شاشة تسجيل الدخول بجانب اسم المستخدم.'
                          : 'Adds a Phone Number sign-in option alongside Email / Username.'}
                      </p>
                    </div>
                  </label>

                  <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/70 flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                        {isAr ? 'استثناء مدير النظام (Administrator)' : 'Administrator Direct Login'}
                      </div>
                      <p className="text-[11px] text-indigo-700 dark:text-indigo-300 mt-0.5">
                        {isAr
                          ? 'حساب Administrator يدخل دائماً بكلمة المرور مباشرة دون الحاجة لرمز OTP.'
                          : 'The Administrator account always signs in directly with password without OTP.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* OTP Security Parameters */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {isAr ? 'طول الرمز' : 'Code Length'}
                    </label>
                    <select
                      value={otpConfig.codeLength}
                      onChange={e => updateOtpConfig({ codeLength: Number(e.target.value) === 4 ? 4 : 6 })}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl"
                    >
                      <option value={6}>{isAr ? '6 أرقام' : '6 Digits'}</option>
                      <option value={4}>{isAr ? '4 أرقام' : '4 Digits'}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {isAr ? 'الصلاحية (دقائق)' : 'Expiry (min)'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={otpConfig.expiryMinutes}
                      onChange={e =>
                        updateOtpConfig({ expiryMinutes: Math.min(30, Math.max(1, Number(e.target.value) || 5)) })
                      }
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {isAr ? 'محاولات التحقق' : 'Max Attempts'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={otpConfig.maxAttempts}
                      onChange={e =>
                        updateOtpConfig({ maxAttempts: Math.min(10, Math.max(1, Number(e.target.value) || 5)) })
                      }
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {isAr ? 'إعادة الإرسال (ث)' : 'Cooldown (sec)'}
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={120}
                      value={otpConfig.resendCooldownSeconds}
                      onChange={e =>
                        updateOtpConfig({
                          resendCooldownSeconds: Math.min(120, Math.max(10, Number(e.target.value) || 30))
                        })
                      }
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                    />
                  </div>
                </div>

                {/* OTP Message & Subject Templates */}
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {otpCh === 'email' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'عنوان رسالة البريد الإلكتروني (Subject)' : 'OTP Email Subject'}
                      </label>
                      <input
                        type="text"
                        value={otpConfig.emailSubject || ''}
                        onChange={e => updateOtpConfig({ emailSubject: e.target.value })}
                        className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl"
                      />
                    </div>
                  )}

                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {isAr ? 'نص رسالة رمز التحقق (OTP Template)' : 'OTP Message Template'}
                      </label>
                      <div className="flex flex-wrap items-center gap-1">
                        {['{{ otp }}', '{{ name }}', '{{ company.name }}', '{{ expiry }}'].map(tok => (
                          <button
                            key={tok}
                            type="button"
                            onClick={() =>
                              updateOtpConfig({
                                messageTemplate: `${otpConfig.messageTemplate}${otpConfig.messageTemplate ? ' ' : ''}${tok}`
                              })
                            }
                            className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-[10px] font-mono text-indigo-700 dark:text-indigo-300 border border-slate-200 dark:border-slate-700"
                          >
                            {tok}
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea
                      rows={3}
                      value={otpConfig.messageTemplate}
                      onChange={e => updateOtpConfig({ messageTemplate: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl"
                    />
                  </div>
                </div>
              </div>

              {/* RIGHT: OTP Action & Live Test Panel (5 cols) */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4 text-indigo-600" />
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                        {isAr ? 'إجراء واختبار إرسال OTP' : 'OTP Action & Live Test'}
                      </h4>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                      {otpCh.toUpperCase()}
                    </span>
                  </div>

                  {otpTestBanner && (
                    <div
                      className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                        otpTestBanner.type === 'ok'
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                          : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                      }`}
                    >
                      {otpTestBanner.type === 'ok' ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      )}
                      <span>{otpTestBanner.text}</span>
                    </div>
                  )}

                  {/* Quick Pick Existing User */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {isAr ? 'اختيار سريع من مستخدمي النظام (اختياري)' : 'Quick-pick System User (optional)'}
                    </label>
                    <select
                      defaultValue=""
                      onChange={e => {
                        const chosen = users.find(u => u.id === e.target.value);
                        if (!chosen) return;
                        setOtpTestRecipientName(chosen.name);
                        setOtpTestTarget(otpCh === 'email' ? chosen.email || '' : chosen.phone || '');
                        setOtpTestBanner(null);
                      }}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl"
                    >
                      <option value="">{isAr ? '-- اختر مستخدماً لتعبئة بياناته --' : '-- Select user to auto-fill --'}</option>
                      {users.map(u => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({otpCh === 'email' ? u.email || 'بدون إيميل' : u.phone || 'بدون هاتف'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <form onSubmit={handleSendTestOtp} className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {otpCh === 'email'
                          ? isAr ? 'البريد الإلكتروني المستلم' : 'Recipient Email'
                          : isAr ? 'رقم الجوال المستلم' : 'Recipient Phone Number'}
                      </label>
                      <input
                        type={otpCh === 'email' ? 'email' : 'text'}
                        value={otpTestTarget}
                        onChange={e => setOtpTestTarget(e.target.value)}
                        placeholder={otpCh === 'email' ? 'user@company.com' : '+20 10 1234 5678'}
                        className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={otpTestSending || otpTestCooldown > 0}
                      className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {otpTestSending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span>
                        {otpTestCooldown > 0
                          ? isAr
                            ? `انتظر ${otpTestCooldown} ثانية لإعادة الإرسال`
                            : `Wait ${otpTestCooldown}s to resend`
                          : isAr
                          ? `إرسال رمز OTP الآن (${otpChLabelAr})`
                          : `Send OTP Now (${otpChLabelEn})`}
                      </span>
                    </button>
                  </form>

                  {/* Verify Code Box */}
                  {otpTestChallengeId && (
                    <form
                      onSubmit={handleVerifyTestOtp}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-indigo-200 dark:border-indigo-800 space-y-2.5"
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                        <span>{isAr ? 'أدخل الرمز المستلم للتحقق' : 'Enter received OTP code'}</span>
                        <Clock className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={otpConfig.codeLength}
                          value={otpTestCodeInput}
                          onChange={e => setOtpTestCodeInput(e.target.value.replace(/\D/g, ''))}
                          placeholder={otpConfig.codeLength === 4 ? '0000' : '000000'}
                          className="flex-1 px-3 py-2 text-sm text-center tracking-[0.35em] font-mono font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl"
                        />
                        <button
                          type="submit"
                          disabled={otpTestVerifying || !otpTestCodeInput.trim()}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
                        >
                          {otpTestVerifying
                            ? isAr ? 'جاري التحقق...' : 'Verifying...'
                            : isAr ? 'تحقق من الرمز' : 'Verify Code'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* Recent OTP Logs */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {isAr ? 'أحدث عمليات الـ OTP' : 'Recent OTP Activity'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setWaPilotSubTab('logs')}
                      className="text-[11px] font-semibold text-indigo-600 hover:underline"
                    >
                      {isAr ? 'السجل الكامل ←' : 'All Logs →'}
                    </button>
                  </div>
                  {otpRecentLogs.length === 0 ? (
                    <div className="p-5 text-center text-[11px] text-slate-400">
                      {isAr ? 'لم يتم إرسال أي رموز OTP بعد.' : 'No OTP requests logged yet.'}
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {otpRecentLogs.map(log => (
                        <div key={log.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                              {log.recipientName || log.recipientEmail || log.phoneNumber}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 truncate">
                              {(log.channel || 'whatsapp').toUpperCase()} · {log.recipientEmail || log.phoneNumber}
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-bold shrink-0 ${
                              STATUS_BADGE_CLASS[log.status] || STATUS_BADGE_CLASS.Unknown
                            }`}
                          >
                            {log.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* TAB 2: MESSAGE LOGS */}
      {waPilotSubTab === 'logs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={e => setLogSearch(e.target.value)}
                  placeholder={isAr ? 'بحث بالرقم، المستند، أو النص...' : 'Search phone, ref, message...'}
                  className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <select
                value={logChannelFilter}
                onChange={e => setLogChannelFilter(e.target.value as typeof logChannelFilter)}
                className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl"
              >
                <option value="all">{isAr ? 'كل القنوات' : 'All Channels'}</option>
                <option value="whatsapp">{isAr ? 'واتساب' : 'WhatsApp'}</option>
                <option value="email">{isAr ? 'بريد إلكتروني' : 'Email'}</option>
                <option value="sms">SMS</option>
              </select>

              <select
                value={logDirFilter}
                onChange={e => setLogDirFilter(e.target.value as typeof logDirFilter)}
                className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl"
              >
                <option value="all">{isAr ? 'كل الاتجاهات' : 'All Directions'}</option>
                <option value="Outgoing">{isAr ? 'صادر (Outgoing)' : 'Outgoing'}</option>
                <option value="Incoming">{isAr ? 'وارد (Incoming)' : 'Incoming'}</option>
              </select>

              <select
                value={logStatusFilter}
                onChange={e => setLogStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl"
              >
                <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
                {['Sent', 'Delivered', 'Read', 'Queued', 'Pending', 'Failed', 'Received'].map(st => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSyncAllStatuses}
                disabled={syncingStatuses}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-xl text-xs font-semibold hover:bg-indigo-100"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingStatuses ? 'animate-spin' : ''}`} />
                <span>{isAr ? 'مزامنة الحالات المعلقة' : 'Sync Pending Statuses'}</span>
              </button>

              {canDelete && waPilotLogs.length > 0 && (
                <button
                  type="button"
                  onClick={clearWaPilotLogs}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-xl text-xs font-semibold hover:bg-rose-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'مسح السجل' : 'Clear Logs'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 text-slate-500">
                    <th className="py-3 px-4 text-start font-semibold">{isAr ? 'القناة / الاتجاه' : 'Channel & Dir'}</th>
                    <th className="py-3 px-4 text-start font-semibold">{isAr ? 'المستلم / جهة الاتصال' : 'Recipient'}</th>
                    <th className="py-3 px-4 text-start font-semibold">{isAr ? 'الرسالة / المستند' : 'Message & Ref'}</th>
                    <th className="py-3 px-4 text-center font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                    <th className="py-3 px-4 text-start font-semibold">{isAr ? 'التاريخ' : 'Timestamp'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400">
                        <ScrollText className="w-8 h-8 mx-auto mb-2 opacity-40" />
                        <p>{isAr ? 'لا توجد رسائل مسجلة مطابقة للبحث.' : 'No message logs found.'}</p>
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map(log => {
                      const badge = STATUS_BADGE_CLASS[log.status] || STATUS_BADGE_CLASS.Unknown;
                      const logChannel = log.channel || 'whatsapp';
                      return (
                        <tr
                          key={log.id}
                          onClick={() => setInspectLog(log)}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/30 cursor-pointer transition-colors"
                        >
                          <td className="py-3 px-4">
                            <div className="flex flex-wrap items-center gap-1">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                  logChannel === 'email'
                                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800'
                                    : logChannel === 'sms'
                                    ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                }`}
                              >
                                {logChannel === 'email'
                                  ? isAr
                                    ? 'إيميل'
                                    : 'Email'
                                  : logChannel === 'sms'
                                  ? 'SMS'
                                  : isAr
                                  ? 'واتساب'
                                  : 'WA'}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                  log.direction === 'Incoming'
                                    ? 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                                }`}
                              >
                                {log.direction === 'Incoming' ? (isAr ? 'وارد' : 'In') : isAr ? 'صادر' : 'Out'} · {log.messageType}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {log.recipientName || log.recipientEmail || log.phoneNumber}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400">
                              {log.recipientEmail || log.phoneNumber}
                            </div>
                          </td>
                          <td className="py-3 px-4 max-w-xs">
                            {log.emailSubject && (
                              <div className="text-[11px] font-bold text-indigo-700 dark:text-indigo-400 truncate">
                                {log.emailSubject}
                              </div>
                            )}
                            <div className="text-slate-700 dark:text-slate-300 truncate">{log.text}</div>
                            <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                              {log.referenceName && (
                                <span className="font-mono text-indigo-600 dark:text-indigo-400">
                                  {log.referenceName}
                                </span>
                              )}
                              {log.notificationRuleName && <span>· {log.notificationRuleName}</span>}
                              {log.errorMessage && <span className="text-rose-500 truncate max-w-[180px]">· {log.errorMessage}</span>}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold border ${badge}`}>
                              {log.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-[11px] font-mono text-slate-500 tabular-nums">
                            {new Date(log.createdAt).toLocaleString(isAr ? 'ar-EG' : 'en-US')}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: NOTIFICATION RULES */}
      {waPilotSubTab === 'notifications' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'قواعد الإشعارات التلقائية (واتساب / إيميل / SMS)' : 'Automatic Multi-Channel Notification Rules'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'إرسال رسائل ومرفقات PDF تلقائياً عند إنشاء أو اعتماد أو إلغاء المستندات عبر القناة المختارة.'
                  : 'Automatically notify customers or teams on document events via WhatsApp, Email, or SMS.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canManageSettings && (
                <button
                  type="button"
                  onClick={() => setWaPilotSubTab('doc_controls')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-colors"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>{isAr ? 'مصفوفة الظهور والأوتو (DocTypes)' : 'DocType Visibility & Auto'}</span>
                </button>
              )}
              {canCreate && (
                <button
                  type="button"
                  onClick={openAddRuleModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAr ? 'إضافة قاعدة إشعار' : 'New Notification Rule'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {waPilotRules.map(rule => {
              const docMeta = WA_PILOT_DOC_TYPE_META.find(d => d.key === rule.documentType);
              const rCh: MessagingChannel = rule.channel || 'whatsapp';
              return (
                <div
                  key={rule.id}
                  onClick={() => canEdit && openEditRuleModal(rule)}
                  className={`p-4 bg-white dark:bg-slate-900 border rounded-xl space-y-3 transition-colors ${
                    canEdit ? 'cursor-pointer hover:border-indigo-400 dark:hover:border-indigo-500' : ''
                  } ${
                    rule.enabled
                      ? 'border-emerald-200 dark:border-emerald-900/60'
                      : 'border-slate-200 dark:border-slate-800 opacity-80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">{rule.ruleName}</h4>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            rCh === 'email'
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800'
                              : rCh === 'sms'
                              ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                          }`}
                        >
                          {rCh === 'email' ? (isAr ? 'إيميل' : 'Email') : rCh === 'sms' ? 'SMS' : isAr ? 'واتساب' : 'WhatsApp'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            rule.enabled
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-slate-100 text-slate-500 border-slate-300 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {rule.enabled ? (isAr ? 'مفعّلة' : 'Active') : isAr ? 'معطلة' : 'Disabled'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        {isAr ? docMeta?.labelAr || rule.documentType : docMeta?.labelEn || rule.documentType} ·{' '}
                        <span className="font-mono text-indigo-600 dark:text-indigo-400">{rule.event}</span>
                        {rule.attachPdf && rCh !== 'sms' && (
                          <span className="ms-2 inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                            · <FileText className="w-3 h-3" /> PDF
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {rCh === 'email' && rule.emailSubject && (
                    <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-400">
                      {isAr ? 'العنوان:' : 'Subject:'} {rule.emailSubject}
                    </div>
                  )}

                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                    {rule.messageTemplate}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-500">
                    <span>
                      {rCh === 'email'
                        ? isAr
                          ? 'كشف البريد تلقائياً من المستند/العميل'
                          : 'Auto-detect recipient email'
                        : `${isAr ? 'مصدر الرقم:' : 'Phone Source:'} ${rule.phoneSource}`}
                    </span>
                    {rule.condition && <span className="font-mono">Condition: {rule.condition}</span>}
                    {rule.preventDuplicate && <span>· {isAr ? 'منع التكرار' : 'No duplicates'}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3B: DOCTYPE VISIBILITY & AUTO-SEND CONTROLS */}
      {waPilotSubTab === 'doc_controls' && canManageSettings && (() => {
        const q = docControlSearch.trim().toLowerCase();
        const filteredDocTypes = WA_PILOT_DOC_TYPE_META.filter(d =>
          !q ||
          d.labelAr.toLowerCase().includes(q) ||
          d.labelEn.toLowerCase().includes(q) ||
          d.whereAr.toLowerCase().includes(q) ||
          d.whereEn.toLowerCase().includes(q) ||
          d.key.toLowerCase().includes(q)
        );

        const handleBulkVisibility = (showSendButton: boolean) => {
          const next = createDefaultDocTypeControls();
          ALL_WAPILOT_DOC_TYPES.forEach(dt => {
            const current = getDocTypeChannelControl(waPilotSettings, dt);
            next[dt] = {
              ...current,
              showSendButton,
              ...(showSendButton && !current.whatsapp && !current.email && !current.sms
                ? { whatsapp: true, email: true, sms: true }
                : {})
            };
          });
          updateWaPilotSettings({ docTypeControls: next });
        };

        const handleResetControls = () => {
          updateWaPilotSettings({ docTypeControls: createDefaultDocTypeControls() });
        };

        const handleToggleAutoChannel = (
          docMeta: (typeof WA_PILOT_DOC_TYPE_META)[number],
          ch: MessagingChannel
        ) => {
          const matching = waPilotRules.filter(
            r => r.documentType === docMeta.key && (r.channel || 'whatsapp') === ch
          );
          if (matching.length > 0) {
            const anyEnabled = matching.some(r => r.enabled);
            if (anyEnabled) {
              matching.forEach(r => {
                if (r.enabled) updateWaPilotRule(r.id, { enabled: false });
              });
            } else {
              updateWaPilotRule(matching[0].id, { enabled: true });
            }
            return;
          }
          const chName = ch === 'whatsapp' ? (isAr ? 'واتساب' : 'WhatsApp') : ch === 'email' ? (isAr ? 'إيميل' : 'Email') : 'SMS';
          addWaPilotRule({
            enabled: true,
            channel: ch,
            ruleName: `${isAr ? 'إرسال تلقائي' : 'Auto Send'} — ${isAr ? docMeta.labelAr : docMeta.labelEn} (${chName})`,
            documentType: docMeta.key,
            event: docMeta.defaultAutoEvent,
            phoneSource: 'Auto Detect',
            emailSubject: ch === 'email' ? docMeta.defaultAutoSubjectAr : undefined,
            messageTemplate: docMeta.defaultAutoTemplateAr,
            attachPdf: ch === 'sms' ? false : docMeta.supportsPdf,
            preventDuplicate: true,
            skipIfNoPhone: true
          });
        };

        const visibleButtonCount = WA_PILOT_DOC_TYPE_META.filter(d => {
          const c = getDocTypeChannelControl(waPilotSettings, d.key);
          return c.showSendButton && (c.whatsapp || c.email || c.sms);
        }).length;

        const autoDocTypesCount = WA_PILOT_DOC_TYPE_META.filter(d =>
          waPilotRules.some(r => r.documentType === d.key && r.enabled)
        ).length;

        return (
          <div className="space-y-4">
            {/* Header + Guide Banner */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 max-w-3xl">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {isAr
                        ? 'لوحة التحكم في ظهور زر «إرسال» والإرسال التلقائي (أوتو) لكل نوع مستند'
                        : 'DocType Visibility & Auto-Send Control Matrix'}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {isAr
                      ? 'تم دمج أزرار واتساب والإيميل وSMS داخل زر موحد باسم «إرسال» يظهر داخل نوافذ المستندات ومعاينات الطباعة. من هنا تتحكم لكل DocType: (1) هل يظهر زر «إرسال» وأي قنوات تظهر داخله عند الضغط، و(2) هل يُرسل المستند تلقائياً (أوتو) أم يكتفي بالزر اليدوي.'
                      : 'All WhatsApp, Email, and SMS actions are unified inside one Send dropdown button. Configure per DocType whether the manual Send button and each channel are visible, and toggle automatic sending (Auto-Send) on each channel.'}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-semibold">
                    {isAr ? `الزر ظاهر في ${visibleButtonCount} / ${WA_PILOT_DOC_TYPE_META.length}` : `Visible: ${visibleButtonCount}/${WA_PILOT_DOC_TYPE_META.length}`}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-semibold">
                    {isAr ? `أوتو نشط في ${autoDocTypesCount}` : `Auto active: ${autoDocTypesCount}`}
                  </span>
                </div>
              </div>

              {/* Search + Bulk Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    type="text"
                    value={docControlSearch}
                    onChange={e => setDocControlSearch(e.target.value)}
                    placeholder={isAr ? 'ابحث باسم المستند أو مكان ظهوره...' : 'Search DocType or location...'}
                    className="w-full ps-9 pe-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleBulkVisibility(true)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
                  >
                    {isAr ? 'إظهار الزر للجميع' : 'Show Button on All'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBulkVisibility(false)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    {isAr ? 'إخفاء الزر للجميع' : 'Hide Button on All'}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetControls}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isAr ? 'استعادة الافتراضي' : 'Reset Defaults'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* DocTypes Control Grid */}
            <div className="space-y-3">
              {filteredDocTypes.map(docMeta => {
                const ctrl = getDocTypeChannelControl(waPilotSettings, docMeta.key);
                const activeManualCount = (ctrl.whatsapp ? 1 : 0) + (ctrl.email ? 1 : 0) + (ctrl.sms ? 1 : 0);
                const effectiveButtonVisible = ctrl.showSendButton && activeManualCount > 0;

                const channelDefs: {
                  ch: MessagingChannel;
                  labelAr: string;
                  labelEn: string;
                  icon: React.ComponentType<{ className?: string }>;
                  activeBtnCls: string;
                  autoActiveCls: string;
                }[] = [
                  {
                    ch: 'whatsapp',
                    labelAr: 'واتساب',
                    labelEn: 'WhatsApp',
                    icon: WhatsAppIcon,
                    activeBtnCls:
                      'bg-emerald-600 text-white border-emerald-600 shadow-xs',
                    autoActiveCls:
                      'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700'
                  },
                  {
                    ch: 'email',
                    labelAr: 'إيميل',
                    labelEn: 'Email',
                    icon: Mail,
                    activeBtnCls:
                      'bg-indigo-600 text-white border-indigo-600 shadow-xs',
                    autoActiveCls:
                      'bg-indigo-50 text-indigo-700 border-indigo-300 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-700'
                  },
                  {
                    ch: 'sms',
                    labelAr: 'SMS',
                    labelEn: 'SMS',
                    icon: MessageSquare,
                    activeBtnCls:
                      'bg-sky-600 text-white border-sky-600 shadow-xs',
                    autoActiveCls:
                      'bg-sky-50 text-sky-700 border-sky-300 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-700'
                  }
                ];

                return (
                  <div
                    key={docMeta.key}
                    className={`bg-white dark:bg-slate-900 border rounded-2xl p-4 transition-colors ${
                      effectiveButtonVisible
                        ? 'border-slate-200 dark:border-slate-800'
                        : 'border-slate-200/70 dark:border-slate-800/70 bg-slate-50/50 dark:bg-slate-900/60'
                    }`}
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                      {/* Col 1: DocType Info + Where it appears */}
                      <div className="lg:col-span-5 space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {isAr ? docMeta.labelAr : docMeta.labelEn}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono text-slate-500">
                            {docMeta.key}
                          </span>
                          {docMeta.supportsPdf && (
                            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                              PDF
                            </span>
                          )}
                        </div>
                        <div className="flex items-start gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{isAr ? docMeta.whereAr : docMeta.whereEn}</span>
                        </div>
                      </div>

                      {/* Col 2: Manual "إرسال" Button Visibility & Channels */}
                      <div className="lg:col-span-4 space-y-2 border-t lg:border-t-0 lg:border-s border-slate-100 dark:border-slate-800 pt-3 lg:pt-0 lg:ps-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                            {isAr ? 'زر «إرسال» اليدوي داخل المستند' : 'Manual "Send" Button'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateDocTypeControl(docMeta.key, { showSendButton: !ctrl.showSendButton })
                            }
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                              ctrl.showSendButton
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                            }`}
                          >
                            {ctrl.showSendButton ? (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                <span>{isAr ? 'ظاهر' : 'Visible'}</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                <span>{isAr ? 'مخفي' : 'Hidden'}</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {channelDefs.map(cd => {
                            const Icon = cd.icon;
                            const isOn = ctrl[cd.ch];
                            return (
                              <button
                                key={cd.ch}
                                type="button"
                                onClick={() =>
                                  updateDocTypeControl(docMeta.key, {
                                    [cd.ch]: !isOn,
                                    ...(!isOn && !ctrl.showSendButton ? { showSendButton: true } : {})
                                  })
                                }
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                                  !ctrl.showSendButton
                                    ? 'opacity-45 bg-slate-50 dark:bg-slate-800/40 text-slate-400 border-slate-200 dark:border-slate-700'
                                    : isOn
                                    ? cd.activeBtnCls
                                    : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                                }`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                                <span>{isAr ? cd.labelAr : cd.labelEn}</span>
                              </button>
                            );
                          })}
                        </div>

                        {ctrl.showSendButton && activeManualCount === 0 && (
                          <div className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
                            {isAr ? 'فعّل قناة واحدة على الأقل ليظهر الزر.' : 'Enable at least one channel to show the button.'}
                          </div>
                        )}
                      </div>

                      {/* Col 3: Auto-Send (أوتو) per Channel */}
                      <div className="lg:col-span-3 space-y-2 border-t lg:border-t-0 lg:border-s border-slate-100 dark:border-slate-800 pt-3 lg:pt-0 lg:ps-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                            <Zap className="w-3.5 h-3.5 text-amber-500" />
                            <span>{isAr ? 'الإرسال التلقائي (أوتو)' : 'Auto-Send Rules'}</span>
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {docMeta.defaultAutoEvent}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {channelDefs.map(cd => {
                            const Icon = cd.icon;
                            const matching = waPilotRules.filter(
                              r => r.documentType === docMeta.key && (r.channel || 'whatsapp') === cd.ch
                            );
                            const enabledRule = matching.find(r => r.enabled);
                            const firstRule = enabledRule || matching[0];

                            return (
                              <div key={cd.ch} className="inline-flex items-center">
                                <button
                                  type="button"
                                  onClick={() => handleToggleAutoChannel(docMeta, cd.ch)}
                                  title={
                                    enabledRule
                                      ? isAr
                                        ? `إيقاف الإرسال التلقائي (${cd.labelAr})`
                                        : `Disable auto ${cd.labelEn}`
                                      : isAr
                                      ? `تفعيل الإرسال التلقائي (${cd.labelAr}) عند ${docMeta.defaultAutoEvent}`
                                      : `Enable auto ${cd.labelEn} (${docMeta.defaultAutoEvent})`
                                  }
                                  className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold border transition-colors ${
                                    firstRule ? 'rounded-s-lg' : 'rounded-lg'
                                  } ${
                                    enabledRule
                                      ? cd.autoActiveCls
                                      : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                                  }`}
                                >
                                  <Icon className="w-3 h-3" />
                                  <span>{isAr ? cd.labelAr : cd.labelEn}</span>
                                  {enabledRule && <Check className="w-3 h-3" />}
                                </button>
                                {firstRule && (
                                  <button
                                    type="button"
                                    onClick={() => openEditRuleModal(firstRule)}
                                    title={isAr ? 'تعديل نص وشرط القاعدة التلقائية' : 'Edit auto rule template & condition'}
                                    className={`px-1.5 py-1 border border-s-0 rounded-e-lg transition-colors ${
                                      enabledRule
                                        ? cd.autoActiveCls
                                        : 'bg-slate-50 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700 hover:text-slate-700 dark:hover:text-slate-200'
                                    }`}
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredDocTypes.length === 0 && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-400">
                  {isAr ? 'لا توجد مستندات مطابقة للبحث.' : 'No matching DocTypes found.'}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* TAB 4: SETTINGS & WEBHOOK */}
      {waPilotSubTab === 'settings' && canManageSettings && (
        <div className="space-y-5">
          {/* 3-Channel Sub-Tab Switcher inside Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              {
                id: 'whatsapp' as MessagingChannel,
                titleAr: 'بوابات واتساب (WhatsApp)',
                titleEn: 'WhatsApp Gateways',
                subAr: 'WA Pilot · Meta · UltraMsg · مخصص',
                subEn: 'WA Pilot · Meta · UltraMsg · Custom',
                icon: WhatsAppIcon,
                enabled: waPilotSettings.enabled,
                activeCls: 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 ring-1 ring-emerald-500/40',
                iconCls: 'text-emerald-600'
              },
              {
                id: 'email' as MessagingChannel,
                titleAr: 'البريد الإلكتروني (Email)',
                titleEn: 'Email Gateways',
                subAr: 'SMTP (Gmail / Outlook) · Resend · SendGrid',
                subEn: 'SMTP · Resend · SendGrid · Custom',
                icon: Mail,
                enabled: emailConfig.enabled,
                activeCls: 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30 ring-1 ring-indigo-500/40',
                iconCls: 'text-indigo-600'
              },
              {
                id: 'sms' as MessagingChannel,
                titleAr: 'رسائل الجوال (SMS)',
                titleEn: 'SMS Gateways',
                subAr: 'Twilio · Unifonic · Taqnyat · مخصص',
                subEn: 'Twilio · Unifonic · Taqnyat · Custom',
                icon: MessageSquare,
                enabled: smsConfig.enabled,
                activeCls: 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/30 ring-1 ring-sky-500/40',
                iconCls: 'text-sky-600'
              }
            ].map(chTab => {
              const Icon = chTab.icon;
              const selected = settingsChannelTab === chTab.id;
              return (
                <button
                  key={chTab.id}
                  type="button"
                  onClick={() => setSettingsChannelTab(chTab.id)}
                  className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border text-start transition-all ${
                    selected
                      ? chTab.activeCls
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-5 h-5 shrink-0 ${chTab.iconCls}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {isAr ? chTab.titleAr : chTab.titleEn}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {isAr ? chTab.subAr : chTab.subEn}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                      chTab.enabled
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {chTab.enabled ? (isAr ? 'مفعّل' : 'Active') : isAr ? 'معطّل' : 'Off'}
                  </span>
                </button>
              );
            })}
          </div>

          {settingsChannelTab === 'whatsapp' && (
          <>
          {connBanner && (
            <div
              className={`p-4 rounded-xl border flex items-start gap-3 text-xs ${
                connBanner.type === 'ok'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              }`}
            >
              {connBanner.type === 'ok' ? (
                <CheckCircle2 className="w-5 h-5 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 shrink-0" />
              )}
              <div>
                <div className="font-bold">{connBanner.title}</div>
                {connBanner.details && <div className="mt-0.5 font-mono">{connBanner.details}</div>}
              </div>
            </div>
          )}

          {/* API Configuration */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {isAr ? `إعدادات بوابة واتساب (${activeGatewayLabel})` : `WhatsApp Gateway (${activeGatewayLabel})`}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {isAr
                      ? 'يمكنك اختيار البوابة المناسبة أو تهيئة أكثر من بوابة والاحتفاظ ببيانات كل بوابة بشكل مستقل.'
                      : 'Select your active gateway; each provider keeps its own saved configuration independently.'}
                  </p>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800">
                <input
                  type="checkbox"
                  checked={waPilotSettings.enabled}
                  onChange={e => updateWaPilotSettings({ enabled: e.target.checked })}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {isAr ? 'تفعيل تكامل واتساب' : 'Enabled'}
                </span>
              </label>
            </div>

            {/* Active Gateway Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                {isAr ? 'اختر البوابة / مزود الخدمة' : 'Select Active WhatsApp Gateway'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {(
                  [
                    {
                      id: 'wa_pilot' as WhatsAppProviderType,
                      titleAr: 'WA Pilot',
                      titleEn: 'WA Pilot',
                      subAr: 'بوابة api.wapilot.net',
                      subEn: 'api.wapilot.net gateway',
                      configured: Boolean(waPilotSettings.instanceId.trim() && waPilotSettings.apiToken.trim())
                    },
                    {
                      id: 'meta_cloud' as WhatsAppProviderType,
                      titleAr: 'Meta WhatsApp',
                      titleEn: 'Meta WhatsApp',
                      subAr: 'API الرسمي من Meta',
                      subEn: 'Official Graph API',
                      configured: Boolean(metaCloudConfig.phoneNumberId.trim() && metaCloudConfig.apiToken.trim())
                    },
                    {
                      id: 'ultramsg' as WhatsAppProviderType,
                      titleAr: 'Ultra Message',
                      titleEn: 'Ultra Message',
                      subAr: 'متوافق مع api.ultramsg.com',
                      subEn: 'api.ultramsg.com API',
                      configured: Boolean(
                        ultraMsgConfig.apiToken.trim() &&
                          (ultraMsgConfig.instanceId.trim() || ultraMsgConfig.messageUrl?.trim())
                      )
                    },
                    {
                      id: 'custom' as WhatsAppProviderType,
                      titleAr: 'بوابة API مخصصة',
                      titleEn: 'Custom API Gateway',
                      subAr: 'أي رابط API أو خدمة خارجية',
                      subEn: 'Any external REST endpoint',
                      configured: Boolean(
                        (customApiConfig.apiBaseUrl || '').trim() ||
                          (customApiConfig.sendTextUrl.trim() && /^https?:\/\//i.test(customApiConfig.sendTextUrl.trim()))
                      )
                    }
                  ]
                ).map(gw => {
                  const selected = activeProvider === gw.id;
                  return (
                    <button
                      key={gw.id}
                      type="button"
                      onClick={() => {
                        setInstanceStatusJson('');
                        setConnBanner(null);
                        updateWaPilotSettings({ provider: gw.id });
                      }}
                      className={`text-start p-3 rounded-xl border transition-all ${
                        selected
                          ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-500 ring-1 ring-emerald-500/40'
                          : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {isAr ? gw.titleAr : gw.titleEn}
                        </span>
                        {gw.configured && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold">
                            {isAr ? 'مُهيأة' : 'Ready'}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                        {isAr ? gw.subAr : gw.subEn}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Provider-Specific Fields (Unified 2-Tier Architecture across all 4 gateways) */}
            {activeProvider === 'wa_pilot' && (
              <div className="space-y-4">
                {/* Primary Account Credentials */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/60">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {isAr ? 'معرّف الجهاز (Instance ID / Unique Name) *' : 'Instance ID / Unique Name *'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={waPilotSettings.instanceId}
                      onChange={e => updateWaPilotSettings({ instanceId: e.target.value })}
                      placeholder={envStatus.hasEnvInstanceId ? 'Using server WA_PILOT_INSTANCE_ID if empty' : 'instance_xxxx'}
                      className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-emerald-300 dark:border-emerald-800 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {isAr ? 'رمز الوصول (API Token) *' : 'API Token *'}
                    </label>
                    <div className="relative">
                      <input
                        type={showApiToken ? 'text' : 'password'}
                        dir="ltr"
                        value={waPilotSettings.apiToken}
                        onChange={e => updateWaPilotSettings({ apiToken: e.target.value })}
                        placeholder={envStatus.hasEnvToken ? 'Server WA_PILOT_API_TOKEN configured' : '••••••••••••'}
                        className="w-full ps-3 pe-9 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-emerald-300 dark:border-emerald-800 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiToken(p => !p)}
                        className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showApiToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'رقم واتساب الجهاز المتصل (تلقائي أو يدوي)' : 'Instance WhatsApp Number'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={waPilotSettings.instancePhone}
                      onChange={e => updateWaPilotSettings({ instancePhone: e.target.value })}
                      placeholder={isAr ? '2010xxxxxxxx أو يُملأ عند الفحص' : '2010xxxxxxxx or auto-filled'}
                      className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                    />
                  </div>
                </div>

                {/* Pre-filled & Editable Default WA Pilot Endpoints */}
                <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      {isAr
                        ? 'روابط WA Pilot مملوءة بالقيم الافتراضية وتستبدل {INSTANCE_ID} تلقائياً، ويمكنك تعديل أي رابط منها عند الحاجة:'
                        : 'WA Pilot API endpoints are pre-filled with defaults (auto-interpolating {INSTANCE_ID}) and remain editable:'}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        updateWaPilotSettings({
                          apiBaseUrl: WA_PILOT_DEFAULT_BASE_URL,
                          messageUrl: WA_PILOT_DEFAULT_MESSAGE_URL,
                          documentUrl: WA_PILOT_DEFAULT_DOCUMENT_URL,
                          imageUrl: WA_PILOT_DEFAULT_IMAGE_URL,
                          videoUrl: WA_PILOT_DEFAULT_VIDEO_URL,
                          statusUrl: WA_PILOT_DEFAULT_STATUS_URL
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{isAr ? 'استعادة الروابط الافتراضية' : 'Reset Default URLs'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط WA Pilot API الأساسي (API Base URL)' : 'WA Pilot API Base URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={waPilotSettings.apiBaseUrl ?? WA_PILOT_DEFAULT_BASE_URL}
                        onChange={e => updateWaPilotSettings({ apiBaseUrl: e.target.value })}
                        placeholder={envStatus.defaultBaseUrl || WA_PILOT_DEFAULT_BASE_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط إرسال الرسائل (Message URL)' : 'Message URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={waPilotSettings.messageUrl ?? WA_PILOT_DEFAULT_MESSAGE_URL}
                        onChange={e => updateWaPilotSettings({ messageUrl: e.target.value })}
                        placeholder={WA_PILOT_DEFAULT_MESSAGE_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط إرسال المستندات PDF والملفات (Document URL)' : 'Document / File URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={waPilotSettings.documentUrl ?? WA_PILOT_DEFAULT_DOCUMENT_URL}
                        onChange={e => updateWaPilotSettings({ documentUrl: e.target.value })}
                        placeholder={WA_PILOT_DEFAULT_DOCUMENT_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط إرسال الصور (Image URL)' : 'Image URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={waPilotSettings.imageUrl ?? WA_PILOT_DEFAULT_IMAGE_URL}
                        onChange={e => updateWaPilotSettings({ imageUrl: e.target.value })}
                        placeholder={WA_PILOT_DEFAULT_IMAGE_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط إرسال الفيديو (Video URL)' : 'Video URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={waPilotSettings.videoUrl ?? WA_PILOT_DEFAULT_VIDEO_URL}
                        onChange={e => updateWaPilotSettings({ videoUrl: e.target.value })}
                        placeholder={WA_PILOT_DEFAULT_VIDEO_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط فحص حالة الجهاز (Instance Status URL)' : 'Instance Status URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={waPilotSettings.statusUrl ?? WA_PILOT_DEFAULT_STATUS_URL}
                        onChange={e => updateWaPilotSettings({ statusUrl: e.target.value })}
                        placeholder={WA_PILOT_DEFAULT_STATUS_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeProvider === 'meta_cloud' && (
              <div className="space-y-4">
                {/* Primary Account Credentials */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/60">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {isAr ? 'معرّف رقم الهاتف في ميتا (Phone Number ID) *' : 'Meta Phone Number ID *'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={metaCloudConfig.phoneNumberId}
                      onChange={e => updateMetaCloud({ phoneNumberId: e.target.value })}
                      placeholder="123456789012345"
                      className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-emerald-300 dark:border-emerald-800 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {isAr ? 'توكن ميتا الدائم (Meta Access Token) *' : 'Meta Permanent Access Token *'}
                    </label>
                    <div className="relative">
                      <input
                        type={showApiToken ? 'text' : 'password'}
                        dir="ltr"
                        value={metaCloudConfig.apiToken}
                        onChange={e => updateMetaCloud({ apiToken: e.target.value })}
                        placeholder="EAAG..."
                        className="w-full ps-3 pe-9 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-emerald-300 dark:border-emerald-800 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiToken(p => !p)}
                        className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showApiToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'رقم واتساب بيزنس المتصل (تلقائي أو يدوي)' : 'Business WhatsApp Number'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={metaCloudConfig.instancePhone}
                      onChange={e => updateMetaCloud({ instancePhone: e.target.value })}
                      placeholder="2010xxxxxxxx"
                      className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                    />
                  </div>
                </div>

                {/* Pre-filled & Editable Default Meta Cloud API Endpoints & Identifiers */}
                <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      {isAr
                        ? 'روابط Meta Graph API مملوءة بالقيم الافتراضية وتستبدل {PHONE_NUMBER_ID} تلقائياً، ويمكنك تعديلها عند الحاجة:'
                        : 'Meta Graph API endpoints are pre-filled with defaults (auto-interpolating {PHONE_NUMBER_ID}) and remain editable:'}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        updateMetaCloud({
                          apiBaseUrl: META_CLOUD_DEFAULT_BASE_URL,
                          messagesUrl: META_CLOUD_DEFAULT_MESSAGES_URL,
                          mediaUrl: META_CLOUD_DEFAULT_MEDIA_URL,
                          statusUrl: META_CLOUD_DEFAULT_STATUS_URL
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{isAr ? 'استعادة الروابط الافتراضية' : 'Reset Default URLs'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط Meta Graph API الأساسي (API Base URL)' : 'Meta Graph API Base URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={metaCloudConfig.apiBaseUrl ?? META_CLOUD_DEFAULT_BASE_URL}
                        onChange={e => updateMetaCloud({ apiBaseUrl: e.target.value })}
                        placeholder={META_CLOUD_DEFAULT_BASE_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط إرسال الرسائل والمستندات (Messages URL)' : 'Messages URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={metaCloudConfig.messagesUrl ?? META_CLOUD_DEFAULT_MESSAGES_URL}
                        onChange={e => updateMetaCloud({ messagesUrl: e.target.value })}
                        placeholder={META_CLOUD_DEFAULT_MESSAGES_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط رفع الملفات والوسائط (Media Upload URL)' : 'Media Upload URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={metaCloudConfig.mediaUrl ?? META_CLOUD_DEFAULT_MEDIA_URL}
                        onChange={e => updateMetaCloud({ mediaUrl: e.target.value })}
                        placeholder={META_CLOUD_DEFAULT_MEDIA_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط فحص الحالة ومعلومات الرقم (Status URL)' : 'Phone Status URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={metaCloudConfig.statusUrl ?? META_CLOUD_DEFAULT_STATUS_URL}
                        onChange={e => updateMetaCloud({ statusUrl: e.target.value })}
                        placeholder={META_CLOUD_DEFAULT_STATUS_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'معرّف حساب واتساب للأعمال (WABA ID - اختياري)' : 'WhatsApp Business Account ID (Optional)'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={metaCloudConfig.wabaId || ''}
                        onChange={e => updateMetaCloud({ wabaId: e.target.value })}
                        placeholder="987654321098765"
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رمز تحقق Webhook لميتا (Verify Token - اختياري)' : 'Meta Webhook Verify Token (Optional)'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={metaCloudConfig.verifyToken || ''}
                        onChange={e => updateMetaCloud({ verifyToken: e.target.value })}
                        placeholder="my_meta_verify_token"
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeProvider === 'ultramsg' && (
              <div className="space-y-4">
                {/* Primary Credentials (only fields that typically change per account) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/60">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {isAr ? 'معرّف الـ Instance (UltraMsg Instance ID) *' : 'UltraMsg Instance ID *'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={ultraMsgConfig.instanceId}
                      onChange={e => updateUltraMsg({ instanceId: e.target.value })}
                      placeholder="instance12345"
                      className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-emerald-300 dark:border-emerald-800 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {isAr ? 'رمز UltraMsg (API Token) *' : 'UltraMsg API Token *'}
                    </label>
                    <div className="relative">
                      <input
                        type={showApiToken ? 'text' : 'password'}
                        dir="ltr"
                        value={ultraMsgConfig.apiToken}
                        onChange={e => updateUltraMsg({ apiToken: e.target.value })}
                        placeholder="••••••••••••"
                        className="w-full ps-3 pe-9 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-emerald-300 dark:border-emerald-800 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiToken(p => !p)}
                        className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showApiToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'رقم واتساب الجهاز المتصل (تلقائي أو يدوي)' : 'Instance WhatsApp Number'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={ultraMsgConfig.instancePhone}
                      onChange={e => updateUltraMsg({ instancePhone: e.target.value })}
                      placeholder="2010xxxxxxxx"
                      className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                    />
                  </div>
                </div>

                {/* Pre-filled & Editable Default UltraMsg API Endpoints */}
                <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      {isAr
                        ? 'روابط UltraMsg مملوءة بالقيم الافتراضية وتستبدل {INSTANCE_ID} تلقائياً، ويمكنك تعديل أي رابط منها عند الحاجة:'
                        : 'UltraMsg API endpoints are pre-filled with defaults (auto-interpolating {INSTANCE_ID}) and remain editable:'}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        updateUltraMsg({
                          apiBaseUrl: ULTRAMSG_DEFAULT_BASE_URL,
                          messageUrl: ULTRAMSG_DEFAULT_MESSAGE_URL,
                          documentUrl: ULTRAMSG_DEFAULT_DOCUMENT_URL,
                          imageUrl: ULTRAMSG_DEFAULT_IMAGE_URL,
                          videoUrl: ULTRAMSG_DEFAULT_VIDEO_URL,
                          statusUrl: ULTRAMSG_DEFAULT_STATUS_URL
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{isAr ? 'استعادة الروابط الافتراضية' : 'Reset Default URLs'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط UltraMsg API الأساسي (API Base URL)' : 'UltraMsg API Base URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={ultraMsgConfig.apiBaseUrl ?? ULTRAMSG_DEFAULT_BASE_URL}
                        onChange={e => updateUltraMsg({ apiBaseUrl: e.target.value })}
                        placeholder={ULTRAMSG_DEFAULT_BASE_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط إرسال الرسائل (Message URL)' : 'Message URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={ultraMsgConfig.messageUrl ?? ULTRAMSG_DEFAULT_MESSAGE_URL}
                        onChange={e => updateUltraMsg({ messageUrl: e.target.value })}
                        placeholder={ULTRAMSG_DEFAULT_MESSAGE_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط إرسال المستندات PDF (Document URL)' : 'Document URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={ultraMsgConfig.documentUrl ?? ULTRAMSG_DEFAULT_DOCUMENT_URL}
                        onChange={e => updateUltraMsg({ documentUrl: e.target.value })}
                        placeholder={ULTRAMSG_DEFAULT_DOCUMENT_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط إرسال الصور (Image URL)' : 'Image URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={ultraMsgConfig.imageUrl ?? ULTRAMSG_DEFAULT_IMAGE_URL}
                        onChange={e => updateUltraMsg({ imageUrl: e.target.value })}
                        placeholder={ULTRAMSG_DEFAULT_IMAGE_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط إرسال الفيديو (Video URL)' : 'Video URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={ultraMsgConfig.videoUrl ?? ULTRAMSG_DEFAULT_VIDEO_URL}
                        onChange={e => updateUltraMsg({ videoUrl: e.target.value })}
                        placeholder={ULTRAMSG_DEFAULT_VIDEO_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط فحص حالة الجهاز (Instance Status URL)' : 'Instance Status URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={ultraMsgConfig.statusUrl ?? ULTRAMSG_DEFAULT_STATUS_URL}
                        onChange={e => updateUltraMsg({ statusUrl: e.target.value })}
                        placeholder={ULTRAMSG_DEFAULT_STATUS_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeProvider === 'custom' && (
              <div className="space-y-4">
                {/* Primary Account Credentials */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/60">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {isAr ? 'اسم البوابة / التطبيق' : 'Gateway / App Name'}
                    </label>
                    <input
                      type="text"
                      value={customApiConfig.providerName}
                      onChange={e => updateCustomApi({ providerName: e.target.value })}
                      placeholder={isAr ? 'مثال: بوابة شركتي' : 'My Gateway'}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-emerald-300 dark:border-emerald-800 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {isAr ? 'معرّف الجهاز (Instance ID)' : 'Instance ID'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={customApiConfig.instanceId}
                      onChange={e => updateCustomApi({ instanceId: e.target.value })}
                      placeholder="instance_01"
                      className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-emerald-300 dark:border-emerald-800 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {isAr ? 'رمز الوصول (API Token) *' : 'API Token *'}
                    </label>
                    <div className="relative">
                      <input
                        type={showApiToken ? 'text' : 'password'}
                        dir="ltr"
                        value={customApiConfig.apiToken}
                        onChange={e => updateCustomApi({ apiToken: e.target.value })}
                        placeholder="••••••••••••"
                        className="w-full ps-3 pe-9 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-emerald-300 dark:border-emerald-800 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiToken(p => !p)}
                        className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showApiToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'رقم واتساب الجهاز المتصل (تلقائي أو يدوي)' : 'Instance WhatsApp Number'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={customApiConfig.instancePhone}
                      onChange={e => updateCustomApi({ instancePhone: e.target.value })}
                      placeholder="2010xxxxxxxx"
                      className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                    />
                  </div>
                </div>

                {/* Pre-filled & Editable Custom API Base URL & Default Routes */}
                <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      {isAr
                        ? 'أدخل رابط الـ API الأساسي فقط وتُستبدل {API_BASE_URL} و {INSTANCE_ID} تلقائياً في المسارات الافتراضية أدناه، مع إمكانية تعديل أي مسار:'
                        : 'Enter your API Base URL and the default endpoint templates ({API_BASE_URL} & {INSTANCE_ID}) stay pre-filled and editable:'}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        updateCustomApi({
                          sendTextUrl: CUSTOM_DEFAULT_SEND_TEXT_URL,
                          sendMediaUrl: CUSTOM_DEFAULT_SEND_MEDIA_URL,
                          testUrl: CUSTOM_DEFAULT_TEST_URL
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{isAr ? 'استعادة المسارات الافتراضية' : 'Reset Default URLs'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط الـ API الأساسي (API Base URL) *' : 'API Base URL *'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={customApiConfig.apiBaseUrl ?? ''}
                        onChange={e => updateCustomApi({ apiBaseUrl: e.target.value })}
                        placeholder="https://api.example.com/v1"
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط إرسال الرسائل (Send Text URL)' : 'Send Text URL'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={customApiConfig.sendTextUrl ?? CUSTOM_DEFAULT_SEND_TEXT_URL}
                        onChange={e => updateCustomApi({ sendTextUrl: e.target.value })}
                        placeholder={CUSTOM_DEFAULT_SEND_TEXT_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط إرسال المستندات والوسائط (Send Media URL)' : 'Send Media URL'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={customApiConfig.sendMediaUrl ?? CUSTOM_DEFAULT_SEND_MEDIA_URL}
                        onChange={e => updateCustomApi({ sendMediaUrl: e.target.value })}
                        placeholder={CUSTOM_DEFAULT_SEND_MEDIA_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط فحص الحالة (Status / Test URL)' : 'Instance Status / Test URL'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={customApiConfig.testUrl ?? CUSTOM_DEFAULT_TEST_URL}
                        onChange={e => updateCustomApi({ testUrl: e.target.value })}
                        placeholder={CUSTOM_DEFAULT_TEST_URL}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowCustomAdvanced(prev => !prev)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>
                        {showCustomAdvanced
                          ? isAr
                            ? 'إخفاء إعدادات المصادقة والحقول المتقدمة'
                            : 'Hide Auth & Payload Options'
                          : isAr
                          ? 'إعدادات المصادقة وحقول الـ API المتقدمة (اختياري)'
                          : 'Advanced Auth & Payload Mapping (Optional)'}
                      </span>
                    </button>
                  </div>

                  {showCustomAdvanced && (
                    <div className="pt-3 border-t border-slate-200 dark:border-slate-700/70 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {isAr ? 'طريقة المصادقة (Auth Placement)' : 'Auth Method'}
                          </label>
                          <select
                            value={customApiConfig.authType}
                            onChange={e =>
                              updateCustomApi({
                                authType: e.target.value as CustomWhatsAppProviderConfig['authType']
                              })
                            }
                            className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                          >
                            <option value="bearer">Authorization: Bearer Token</option>
                            <option value="token_header">Header: token</option>
                            <option value="x_api_key">Header: X-API-Key</option>
                            <option value="body_token">Request Body: token</option>
                            <option value="query_token">Query Param: ?token=</option>
                            <option value="none">{isAr ? 'بدون توكن' : 'None'}</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {isAr ? 'تنسيق البيانات المرسلة (Payload Format)' : 'Payload Format'}
                          </label>
                          <select
                            value={customApiConfig.contentType}
                            onChange={e => updateCustomApi({ contentType: e.target.value as 'json' | 'form' })}
                            className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                          >
                            <option value="json">application/json</option>
                            <option value="form">application/x-www-form-urlencoded</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Phone Field</label>
                          <input
                            type="text"
                            dir="ltr"
                            value={customApiConfig.phoneField}
                            onChange={e => updateCustomApi({ phoneField: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Text Field</label>
                          <input
                            type="text"
                            dir="ltr"
                            value={customApiConfig.textField}
                            onChange={e => updateCustomApi({ textField: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Media Field</label>
                          <input
                            type="text"
                            dir="ltr"
                            value={customApiConfig.mediaField}
                            onChange={e => updateCustomApi({ mediaField: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Filename Field</label>
                          <input
                            type="text"
                            dir="ltr"
                            value={customApiConfig.filenameField}
                            onChange={e => updateCustomApi({ filenameField: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Caption Field</label>
                          <input
                            type="text"
                            dir="ltr"
                            value={customApiConfig.captionField}
                            onChange={e => updateCustomApi({ captionField: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Common Number Formatting & Timeout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'رمز الدولة الافتراضي (أرقام فقط، مثل 20 لمصر أو 966 للسعودية)' : 'Default Country Code'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={waPilotSettings.defaultCountryCode}
                  onChange={e => updateWaPilotSettings({ defaultCountryCode: e.target.value.replace(/\D/g, '') })}
                  placeholder="20"
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'مهلة الاتصال (بالثواني)' : 'Request Timeout (seconds)'}
                </label>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={waPilotSettings.requestTimeout}
                  onChange={e => updateWaPilotSettings({ requestTimeout: Math.max(5, Number(e.target.value) || 30) })}
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={waPilotSettings.appendCUs}
                  onChange={e => updateWaPilotSettings({ appendCUs: e.target.checked })}
                  className="w-4 h-4 rounded text-emerald-600"
                />
                <span>{isAr ? 'إضافة @c.us تلقائياً لمعرّف المحادثة' : 'Append @c.us to Direct Chat IDs'}</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={waPilotSettings.pollMessageStatus}
                  onChange={e => updateWaPilotSettings({ pollMessageStatus: e.target.checked })}
                  className="w-4 h-4 rounded text-emerald-600"
                />
                <span>{isAr ? 'تمكين مزامنة حالات الرسائل المعلقة' : 'Enable Status Polling'}</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={handleSaveSettings}
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{isAr ? 'حفظ الإعدادات' : 'Save Settings'}</span>
              </button>

              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testingConn}
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl transition-colors"
              >
                {testingConn ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
                <span>{isAr ? 'اختبار الاتصال (Test Connection)' : 'Test Connection'}</span>
              </button>

              <button
                type="button"
                onClick={handleGetInstanceStatus}
                disabled={fetchingStatus}
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl transition-colors"
              >
                {fetchingStatus ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                <span>{isAr ? 'جلب حالة الجهاز (Instance Status)' : 'Get Instance Status'}</span>
              </button>
            </div>

            {instanceStatusJson && (
              <pre
                dir="ltr"
                className="p-3 rounded-xl bg-slate-950 text-emerald-300 text-[11px] font-mono overflow-x-auto max-h-56"
              >
                {instanceStatusJson}
              </pre>
            )}
          </div>

          {/* Incoming Webhook Settings */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? 'إعدادات استقبال الرسائل (Incoming Webhook)' : 'Incoming Webhook Configuration'}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowAnySource}
                    onChange={e => updateWaPilotSettings({ webhookAllowAnySource: e.target.checked })}
                    className="w-4 h-4 rounded text-emerald-600"
                  />
                  <Globe className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    {isAr
                      ? 'قبول النداءات الواردة من أي مصدر أو تطبيق خارجي'
                      : 'Accept webhooks from any source'}
                  </span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={waPilotSettings.incomingMessagesEnabled}
                    onChange={e => updateWaPilotSettings({ incomingMessagesEnabled: e.target.checked })}
                    className="w-4 h-4 rounded text-teal-600"
                  />
                  <span>{isAr ? 'حفظ الرسائل الواردة' : 'Store Incoming Messages'}</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'مفتاح الـ Webhook السري (اختياري عند فتح المصدر)' : 'Webhook Key'}
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type={showWebhookKey ? 'text' : 'password'}
                      dir="ltr"
                      value={waPilotSettings.webhookKey}
                      onChange={e => updateWaPilotSettings({ webhookKey: e.target.value })}
                      className="w-full ps-3 pe-9 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() => setShowWebhookKey(p => !p)}
                      className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showWebhookKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateWaPilotSettings({ webhookKey: generateWebhookKey() })}
                    title={isAr ? 'توليد مفتاح جديد' : 'Generate Key'}
                    className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-semibold flex items-center gap-1"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{isAr ? 'توليد' : 'Regen'}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr
                    ? 'رابط الـ Webhook الجاهز (يعمل مع Meta WhatsApp وUltra Message وWA Pilot وأي تطبيق)'
                    : 'Universal Webhook Endpoint URL'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    readOnly
                    value={webhookUrl}
                    className="flex-1 px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300"
                  />
                  <button
                    type="button"
                    onClick={handleCopyWebhook}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shrink-0"
                  >
                    {copiedWebhook ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedWebhook ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
          </>
          )}

          {/* EMAIL SETTINGS PANEL (2-Tier Architecture) */}
          {settingsChannelTab === 'email' && (
            <div className="space-y-5">
              {emailBanner && (
                <div
                  className={`p-4 rounded-xl border flex items-start gap-3 text-xs ${
                    emailBanner.type === 'ok'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                      : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                  }`}
                >
                  {emailBanner.type === 'ok' ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                  ) : (
                    <AlertCircle className="w-5 h-5 shrink-0" />
                  )}
                  <div>
                    <div className="font-bold">{emailBanner.title}</div>
                    {emailBanner.details && <div className="mt-0.5 font-mono">{emailBanner.details}</div>}
                  </div>
                </div>
              )}

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-5 h-5 text-indigo-600" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {isAr ? 'إعدادات البريد الإلكتروني (Email Gateway)' : 'Email Gateway Settings'}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        {isAr
                          ? 'اختر طريقة الإرسال المناسبة (SMTP مباشر مثل Gmail/Outlook، أو خدمات API مثل Resend و SendGrid).'
                          : 'Choose direct SMTP (Gmail, Outlook, custom server) or transactional APIs (Resend, SendGrid, Custom).'}
                      </p>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 cursor-pointer px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800">
                    <input
                      type="checkbox"
                      checked={emailConfig.enabled}
                      onChange={e => updateEmailConfig({ enabled: e.target.checked })}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      {isAr ? 'تفعيل الإرسال عبر الإيميل' : 'Email Enabled'}
                    </span>
                  </label>
                </div>

                {/* 4 Email Provider Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {(
                    [
                      {
                        id: 'smtp' as EmailProviderType,
                        titleAr: 'بريد SMTP مباشر',
                        titleEn: 'SMTP Server',
                        subAr: 'Gmail · Outlook · استضافتك',
                        subEn: 'Gmail · Outlook · Hosting',
                        configured: Boolean(emailConfig.smtpHost.trim() && emailConfig.smtpUser.trim() && emailConfig.smtpPass.trim())
                      },
                      {
                        id: 'resend' as EmailProviderType,
                        titleAr: 'Resend API',
                        titleEn: 'Resend API',
                        subAr: 'api.resend.com',
                        subEn: 'api.resend.com/emails',
                        configured: Boolean(emailConfig.apiKey.trim() && emailConfig.fromEmail.trim())
                      },
                      {
                        id: 'sendgrid' as EmailProviderType,
                        titleAr: 'SendGrid API',
                        titleEn: 'SendGrid API',
                        subAr: 'api.sendgrid.com/v3',
                        subEn: 'api.sendgrid.com/v3/mail/send',
                        configured: Boolean(emailConfig.apiKey.trim() && emailConfig.fromEmail.trim())
                      },
                      {
                        id: 'custom' as EmailProviderType,
                        titleAr: 'بوابة إيميل مخصصة',
                        titleEn: 'Custom Email API',
                        subAr: 'أي رابط REST لإرسال الإيميل',
                        subEn: 'Any external email endpoint',
                        configured: Boolean((emailConfig.customBaseUrl || '').trim() || emailConfig.apiUrl.trim())
                      }
                    ]
                  ).map(ep => {
                    const selected = emailConfig.provider === ep.id;
                    return (
                      <button
                        key={ep.id}
                        type="button"
                        onClick={() => {
                          setEmailBanner(null);
                          const nextUrl =
                            ep.id === 'sendgrid'
                              ? EMAIL_SENDGRID_DEFAULT_URL
                              : ep.id === 'resend'
                              ? EMAIL_RESEND_DEFAULT_URL
                              : ep.id === 'custom'
                              ? EMAIL_CUSTOM_DEFAULT_URL
                              : emailConfig.apiUrl;
                          updateEmailConfig({ provider: ep.id, apiUrl: nextUrl });
                        }}
                        className={`text-start p-3 rounded-xl border transition-all ${
                          selected
                            ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 ring-1 ring-indigo-500/40'
                            : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {isAr ? ep.titleAr : ep.titleEn}
                          </span>
                          {ep.configured && (
                            <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-semibold">
                              {isAr ? 'مُهيأة' : 'Ready'}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                          {isAr ? ep.subAr : ep.subEn}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Tier 1: Account Credentials */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-900/60">
                  {emailConfig.provider === 'smtp' ? (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                          {isAr ? 'اسم مستخدم SMTP / الإيميل *' : 'SMTP Username / Email *'}
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={emailConfig.smtpUser}
                          onChange={e => updateEmailConfig({ smtpUser: e.target.value })}
                          placeholder="sales@company.com"
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-indigo-300 dark:border-indigo-800 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                          {isAr ? 'كلمة مرور SMTP / App Password *' : 'SMTP Password / App Password *'}
                        </label>
                        <div className="relative">
                          <input
                            type={showSmtpPass ? 'text' : 'password'}
                            dir="ltr"
                            value={emailConfig.smtpPass}
                            onChange={e => updateEmailConfig({ smtpPass: e.target.value })}
                            placeholder="••••••••••••"
                            className="w-full ps-3 pe-9 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-indigo-300 dark:border-indigo-800 rounded-xl"
                          />
                          <button
                            type="button"
                            onClick={() => setShowSmtpPass(p => !p)}
                            className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                          >
                            {showSmtpPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div>
                      <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                        {isAr ? 'مفتاح الـ API (API Key) *' : 'API Key *'}
                      </label>
                      <div className="relative">
                        <input
                          type={showSmtpPass ? 'text' : 'password'}
                          dir="ltr"
                          value={emailConfig.apiKey}
                          onChange={e => updateEmailConfig({ apiKey: e.target.value })}
                          placeholder={emailConfig.provider === 'resend' ? 're_...' : 'SG...'}
                          className="w-full ps-3 pe-9 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-indigo-300 dark:border-indigo-800 rounded-xl"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSmtpPass(p => !p)}
                          className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          {showSmtpPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {isAr ? 'البريد المرسِل (From Email) *' : 'From Email Address *'}
                    </label>
                    <input
                      type="email"
                      dir="ltr"
                      value={emailConfig.fromEmail}
                      onChange={e => updateEmailConfig({ fromEmail: e.target.value })}
                      placeholder={emailConfig.smtpUser || 'no-reply@company.com'}
                      className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-indigo-300 dark:border-indigo-800 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'اسم المرسِل الظاهر للعميل (From Name)' : 'Sender Display Name'}
                    </label>
                    <input
                      type="text"
                      value={emailConfig.fromName}
                      onChange={e => updateEmailConfig({ fromName: e.target.value })}
                      placeholder={settings.name || 'Click ERP'}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'بريد الرد (Reply-To - اختياري)' : 'Reply-To Email (Optional)'}
                    </label>
                    <input
                      type="email"
                      dir="ltr"
                      value={emailConfig.replyTo || ''}
                      onChange={e => updateEmailConfig({ replyTo: e.target.value })}
                      placeholder="support@company.com"
                      className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                    />
                  </div>
                </div>

                {/* Tier 2: Pre-filled & Editable Server/Endpoint Defaults */}
                <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      {emailConfig.provider === 'smtp'
                        ? isAr
                          ? 'إعدادات خادم SMTP مملوءة بقيم افتراضية ويمكنك اختيار مزود جاهز أو تعديلها بحرية:'
                          : 'SMTP host and port come pre-filled with editable defaults or quick presets:'
                        : isAr
                        ? 'روابط الـ API الافتراضية مملوءة مسبقاً ويمكن تعديلها عند الحاجة:'
                        : 'Email API endpoints come pre-filled and remain editable:'}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {emailConfig.provider === 'smtp' && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateEmailConfig({ smtpHost: 'smtp.gmail.com', smtpPort: 465, smtpSecure: true })}
                            className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold hover:border-indigo-400"
                          >
                            Gmail (465)
                          </button>
                          <button
                            type="button"
                            onClick={() => updateEmailConfig({ smtpHost: 'smtp.office365.com', smtpPort: 587, smtpSecure: false })}
                            className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold hover:border-indigo-400"
                          >
                            Outlook / 365 (587)
                          </button>
                          <button
                            type="button"
                            onClick={() => updateEmailConfig({ smtpHost: 'smtp.zoho.com', smtpPort: 465, smtpSecure: true })}
                            className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold hover:border-indigo-400"
                          >
                            Zoho (465)
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (emailConfig.provider === 'smtp') {
                            updateEmailConfig({
                              smtpHost: EMAIL_SMTP_DEFAULT_HOST,
                              smtpPort: EMAIL_SMTP_DEFAULT_PORT,
                              smtpSecure: true
                            });
                          } else {
                            updateEmailConfig({
                              apiUrl:
                                emailConfig.provider === 'sendgrid'
                                  ? EMAIL_SENDGRID_DEFAULT_URL
                                  : emailConfig.provider === 'custom'
                                  ? EMAIL_CUSTOM_DEFAULT_URL
                                  : EMAIL_RESEND_DEFAULT_URL,
                              customTestUrl: EMAIL_CUSTOM_DEFAULT_TEST_URL
                            });
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{isAr ? 'استعادة الافتراضي' : 'Reset Defaults'}</span>
                      </button>
                    </div>
                  </div>

                  {emailConfig.provider === 'smtp' ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'خادم SMTP (SMTP Host)' : 'SMTP Host'}
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={emailConfig.smtpHost ?? EMAIL_SMTP_DEFAULT_HOST}
                          onChange={e => updateEmailConfig({ smtpHost: e.target.value })}
                          placeholder={EMAIL_SMTP_DEFAULT_HOST}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'المنفذ (Port)' : 'SMTP Port'}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={65535}
                          value={emailConfig.smtpPort}
                          onChange={e => {
                            const port = Math.max(1, Number(e.target.value) || 465);
                            updateEmailConfig({ smtpPort: port, smtpSecure: port === 465 });
                          }}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                        />
                      </div>
                      <div className="flex items-end pb-2">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={emailConfig.smtpSecure}
                            onChange={e => updateEmailConfig({ smtpSecure: e.target.checked })}
                            className="w-4 h-4 rounded text-indigo-600"
                          />
                          <span>{isAr ? 'تشفير SSL/TLS المباشر (Secure 465)' : 'Use Direct SSL/TLS (465)'}</span>
                        </label>
                      </div>
                    </div>
                  ) : emailConfig.provider === 'custom' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'رابط الـ API الأساسي (API Base URL)' : 'API Base URL'}
                        </label>
                        <input
                          type="url"
                          dir="ltr"
                          value={emailConfig.customBaseUrl ?? ''}
                          onChange={e => updateEmailConfig({ customBaseUrl: e.target.value })}
                          placeholder="https://api.example.com/v1"
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'رابط إرسال الإيميل (Send Email URL)' : 'Send Email URL'}
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={emailConfig.apiUrl ?? EMAIL_CUSTOM_DEFAULT_URL}
                          onChange={e => updateEmailConfig({ apiUrl: e.target.value })}
                          placeholder={EMAIL_CUSTOM_DEFAULT_URL}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'رابط فحص الحالة (Test / Status URL)' : 'Test / Status URL'}
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={emailConfig.customTestUrl ?? EMAIL_CUSTOM_DEFAULT_TEST_URL}
                          onChange={e => updateEmailConfig({ customTestUrl: e.target.value })}
                          placeholder={EMAIL_CUSTOM_DEFAULT_TEST_URL}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {isAr ? 'طريقة المصادقة (Auth Header)' : 'Auth Placement'}
                        </label>
                        <select
                          value={emailConfig.customAuthType || 'bearer'}
                          onChange={e =>
                            updateEmailConfig({ customAuthType: e.target.value as EmailGatewayConfig['customAuthType'] })
                          }
                          className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                        >
                          <option value="bearer">Authorization: Bearer Token</option>
                          <option value="x_api_key">Header: X-API-Key</option>
                          <option value="header_token">Header: token</option>
                          <option value="none">{isAr ? 'بدون مصادقة' : 'None'}</option>
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط إرسال الإيميل (Endpoint URL)' : 'Email Send Endpoint URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={
                          emailConfig.apiUrl ??
                          (emailConfig.provider === 'sendgrid' ? EMAIL_SENDGRID_DEFAULT_URL : EMAIL_RESEND_DEFAULT_URL)
                        }
                        onChange={e => updateEmailConfig({ apiUrl: e.target.value })}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      updateEmailConfig({
                        fromEmail: emailConfig.fromEmail.trim(),
                        fromName: emailConfig.fromName.trim(),
                        smtpHost: emailConfig.smtpHost.trim() || EMAIL_SMTP_DEFAULT_HOST,
                        smtpUser: emailConfig.smtpUser.trim()
                      });
                      setEmailBanner({
                        type: 'ok',
                        title: isAr ? 'تم حفظ إعدادات البريد الإلكتروني بنجاح.' : 'Email gateway settings saved.'
                      });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isAr ? 'حفظ الإعدادات' : 'Save Settings'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={testingEmail}
                    onClick={async () => {
                      setTestingEmail(true);
                      setEmailBanner(null);
                      try {
                        const r = await testEmailConnection();
                        if (r.success) {
                          setEmailBanner({
                            type: 'ok',
                            title: isAr ? 'تم التحقق من اتصال البريد الإلكتروني بنجاح' : 'Email connection verified successfully',
                            details: typeof r.info === 'string' ? r.info : undefined
                          });
                        } else {
                          setEmailBanner({
                            type: 'err',
                            title: isAr ? 'فشل التحقق من اتصال البريد الإلكتروني' : 'Email connection test failed',
                            details: r.error
                          });
                        }
                      } finally {
                        setTestingEmail(false);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl"
                  >
                    {testingEmail ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
                    <span>{isAr ? 'اختبار الاتصال (Test Connection)' : 'Test Connection'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SMS SETTINGS PANEL (2-Tier Architecture) */}
          {settingsChannelTab === 'sms' && (
            <div className="space-y-5">
              {smsBanner && (
                <div
                  className={`p-4 rounded-xl border flex items-start gap-3 text-xs ${
                    smsBanner.type === 'ok'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                      : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                  }`}
                >
                  {smsBanner.type === 'ok' ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                  ) : (
                    <AlertCircle className="w-5 h-5 shrink-0" />
                  )}
                  <div>
                    <div className="font-bold">{smsBanner.title}</div>
                    {smsBanner.details && <div className="mt-0.5 font-mono">{smsBanner.details}</div>}
                  </div>
                </div>
              )}

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <MessageSquare className="w-5 h-5 text-sky-600" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {isAr ? 'إعدادات بوابة رسائل الجوال (SMS Gateway)' : 'SMS Gateway Settings'}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        {isAr
                          ? 'اربط نظامك مع Twilio أو Unifonic أو تقنيات (Taqnyat) أو أي بوابة SMS مخصصة.'
                          : 'Connect Twilio, Unifonic, Taqnyat, or any custom REST SMS gateway.'}
                      </p>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 cursor-pointer px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800">
                    <input
                      type="checkbox"
                      checked={smsConfig.enabled}
                      onChange={e => updateSmsConfig({ enabled: e.target.checked })}
                      className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500"
                    />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      {isAr ? 'تفعيل رسائل SMS' : 'SMS Enabled'}
                    </span>
                  </label>
                </div>

                {/* 4 SMS Provider Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {(
                    [
                      {
                        id: 'twilio' as SmsProviderType,
                        titleAr: 'Twilio SMS',
                        titleEn: 'Twilio SMS',
                        subAr: 'api.twilio.com',
                        subEn: 'Twilio Programmable SMS',
                        configured: Boolean(smsConfig.accountSid.trim() && smsConfig.authToken.trim() && smsConfig.senderId.trim())
                      },
                      {
                        id: 'unifonic' as SmsProviderType,
                        titleAr: 'Unifonic (يونيفونيك)',
                        titleEn: 'Unifonic',
                        subAr: 'el.cloud.unifonic.com',
                        subEn: 'Unifonic REST API',
                        configured: Boolean(smsConfig.accountSid.trim() && smsConfig.senderId.trim())
                      },
                      {
                        id: 'taqnyat' as SmsProviderType,
                        titleAr: 'Taqnyat (تقنيات)',
                        titleEn: 'Taqnyat',
                        subAr: 'api.taqnyat.sa',
                        subEn: 'Taqnyat SMS v1',
                        configured: Boolean(smsConfig.authToken.trim() && smsConfig.senderId.trim())
                      },
                      {
                        id: 'custom' as SmsProviderType,
                        titleAr: 'بوابة SMS مخصصة',
                        titleEn: 'Custom SMS API',
                        subAr: 'أي رابط REST لإرسال SMS',
                        subEn: 'Any external SMS gateway',
                        configured: Boolean(smsConfig.apiBaseUrl.trim() || smsConfig.sendUrl.trim())
                      }
                    ]
                  ).map(sp => {
                    const selected = smsConfig.provider === sp.id;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => {
                          setSmsBanner(null);
                          setSmsStatusJson('');
                          const defaultsMap: Record<SmsProviderType, { base: string; send: string; status: string }> = {
                            twilio: { base: SMS_TWILIO_DEFAULT_BASE_URL, send: SMS_TWILIO_DEFAULT_SEND_URL, status: SMS_TWILIO_DEFAULT_STATUS_URL },
                            unifonic: { base: SMS_UNIFONIC_DEFAULT_BASE_URL, send: SMS_UNIFONIC_DEFAULT_SEND_URL, status: SMS_UNIFONIC_DEFAULT_STATUS_URL },
                            taqnyat: { base: SMS_TAQNYAT_DEFAULT_BASE_URL, send: SMS_TAQNYAT_DEFAULT_SEND_URL, status: SMS_TAQNYAT_DEFAULT_STATUS_URL },
                            custom: { base: '', send: SMS_CUSTOM_DEFAULT_SEND_URL, status: SMS_CUSTOM_DEFAULT_STATUS_URL }
                          };
                          const d = defaultsMap[sp.id];
                          updateSmsConfig({
                            provider: sp.id,
                            apiBaseUrl: d.base,
                            sendUrl: d.send,
                            statusUrl: d.status
                          });
                        }}
                        className={`text-start p-3 rounded-xl border transition-all ${
                          selected
                            ? 'bg-sky-50/80 dark:bg-sky-950/40 border-sky-500 ring-1 ring-sky-500/40'
                            : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {isAr ? sp.titleAr : sp.titleEn}
                          </span>
                          {sp.configured && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300 text-[10px] font-semibold">
                              {isAr ? 'مُهيأة' : 'Ready'}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                          {isAr ? sp.subAr : sp.subEn}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Tier 1: SMS Account Credentials */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-sky-50/50 dark:bg-sky-950/20 border border-sky-200/80 dark:border-sky-900/60">
                  {smsConfig.provider !== 'taqnyat' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                        {smsConfig.provider === 'unifonic'
                          ? 'Unifonic AppSid *'
                          : smsConfig.provider === 'twilio'
                          ? 'Twilio Account SID *'
                          : isAr
                          ? 'معرّف الحساب / App SID'
                          : 'Account SID (Optional)'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={smsConfig.accountSid}
                        onChange={e => updateSmsConfig({ accountSid: e.target.value })}
                        placeholder={smsConfig.provider === 'twilio' ? 'ACxxxxxxxx' : 'AppSid'}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-sky-300 dark:border-sky-800 rounded-xl"
                      />
                    </div>
                  )}

                  {smsConfig.provider !== 'unifonic' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                        {smsConfig.provider === 'taqnyat'
                          ? 'Taqnyat Bearer Token *'
                          : isAr
                          ? 'رمز المصادقة (Auth Token / API Key) *'
                          : 'Auth Token / API Key *'}
                      </label>
                      <div className="relative">
                        <input
                          type={showSmsToken ? 'text' : 'password'}
                          dir="ltr"
                          value={smsConfig.authToken}
                          onChange={e => updateSmsConfig({ authToken: e.target.value })}
                          placeholder="••••••••••••"
                          className="w-full ps-3 pe-9 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-sky-300 dark:border-sky-800 rounded-xl"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSmsToken(p => !p)}
                          className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          {showSmsToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {smsConfig.provider === 'twilio'
                        ? isAr
                          ? 'رقم أو اسم المرسِل (From / Sender ID) *'
                          : 'Twilio From Number / Sender *'
                        : isAr
                        ? 'اسم المرسِل (Sender ID) *'
                        : 'Sender ID *'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={smsConfig.senderId}
                      onChange={e => updateSmsConfig({ senderId: e.target.value })}
                      placeholder={smsConfig.provider === 'twilio' ? '+1234567890' : 'ClickERP'}
                      className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-sky-300 dark:border-sky-800 rounded-xl"
                    />
                  </div>
                </div>

                {/* Tier 2: Pre-filled & Editable SMS Endpoints */}
                <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      {isAr
                        ? 'روابط الـ API الافتراضية لبوابة SMS مملوءة مسبقاً (مع استبدال {ACCOUNT_SID} و {API_BASE_URL} تلقائياً) وقابلة للتعديل:'
                        : 'SMS API endpoints come pre-filled with defaults (interpolating {ACCOUNT_SID} & {API_BASE_URL}) and remain editable:'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const map: Record<SmsProviderType, { base: string; send: string; status: string }> = {
                          twilio: { base: SMS_TWILIO_DEFAULT_BASE_URL, send: SMS_TWILIO_DEFAULT_SEND_URL, status: SMS_TWILIO_DEFAULT_STATUS_URL },
                          unifonic: { base: SMS_UNIFONIC_DEFAULT_BASE_URL, send: SMS_UNIFONIC_DEFAULT_SEND_URL, status: SMS_UNIFONIC_DEFAULT_STATUS_URL },
                          taqnyat: { base: SMS_TAQNYAT_DEFAULT_BASE_URL, send: SMS_TAQNYAT_DEFAULT_SEND_URL, status: SMS_TAQNYAT_DEFAULT_STATUS_URL },
                          custom: { base: smsConfig.apiBaseUrl, send: SMS_CUSTOM_DEFAULT_SEND_URL, status: SMS_CUSTOM_DEFAULT_STATUS_URL }
                        };
                        const d = map[smsConfig.provider];
                        updateSmsConfig({ apiBaseUrl: d.base, sendUrl: d.send, statusUrl: d.status });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{isAr ? 'استعادة الروابط الافتراضية' : 'Reset Default URLs'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط الـ API الأساسي (API Base URL)' : 'API Base URL'}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={smsConfig.apiBaseUrl ?? ''}
                        onChange={e => updateSmsConfig({ apiBaseUrl: e.target.value })}
                        placeholder="https://api.example.com"
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط إرسال SMS (Send URL)' : 'Send SMS URL'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={smsConfig.sendUrl ?? ''}
                        onChange={e => updateSmsConfig({ sendUrl: e.target.value })}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isAr ? 'رابط الرصيد والحالة (Status URL)' : 'Status / Balance URL'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={smsConfig.statusUrl ?? ''}
                        onChange={e => updateSmsConfig({ statusUrl: e.target.value })}
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>
                  </div>

                  {smsConfig.provider === 'custom' && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => setShowCustomSmsAdvanced(p => !p)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                      >
                        <Settings className="w-3.5 h-3.5" />
                        <span>
                          {showCustomSmsAdvanced
                            ? isAr
                              ? 'إخفاء خيارات المصادقة والحقول المتقدمة'
                              : 'Hide Auth & Field Options'
                            : isAr
                            ? 'خيارات المصادقة وأسماء الحقول المخصصة (اختياري)'
                            : 'Auth Method & Field Mapping (Optional)'}
                        </span>
                      </button>

                      {showCustomSmsAdvanced && (
                        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700/70 grid grid-cols-1 md:grid-cols-5 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Auth Method</label>
                            <select
                              value={smsConfig.customAuthType || 'bearer'}
                              onChange={e =>
                                updateSmsConfig({ customAuthType: e.target.value as SmsGatewayConfig['customAuthType'] })
                              }
                              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                            >
                              <option value="bearer">Bearer Token</option>
                              <option value="token_header">Header: token</option>
                              <option value="x_api_key">Header: X-API-Key</option>
                              <option value="body_token">Body: token</option>
                              <option value="query_token">Query: ?token=</option>
                              <option value="none">None</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Payload Format</label>
                            <select
                              value={smsConfig.customContentType || 'json'}
                              onChange={e =>
                                updateSmsConfig({ customContentType: e.target.value as 'json' | 'form' })
                              }
                              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                            >
                              <option value="json">JSON</option>
                              <option value="form">Form URL Encoded</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Phone Field</label>
                            <input
                              type="text"
                              dir="ltr"
                              value={smsConfig.customPhoneField || 'to'}
                              onChange={e => updateSmsConfig({ customPhoneField: e.target.value })}
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Message Field</label>
                            <input
                              type="text"
                              dir="ltr"
                              value={smsConfig.customMessageField || 'message'}
                              onChange={e => updateSmsConfig({ customMessageField: e.target.value })}
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Sender Field</label>
                            <input
                              type="text"
                              dir="ltr"
                              value={smsConfig.customSenderField || 'sender'}
                              onChange={e => updateSmsConfig({ customSenderField: e.target.value })}
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      updateSmsConfig({
                        accountSid: smsConfig.accountSid.trim(),
                        authToken: smsConfig.authToken.trim(),
                        senderId: smsConfig.senderId.trim()
                      });
                      setSmsBanner({
                        type: 'ok',
                        title: isAr ? 'تم حفظ إعدادات بوابة SMS بنجاح.' : 'SMS gateway settings saved.'
                      });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isAr ? 'حفظ الإعدادات' : 'Save Settings'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={testingSms}
                    onClick={async () => {
                      setTestingSms(true);
                      setSmsBanner(null);
                      try {
                        const r = await testSmsConnection();
                        if (r.success) {
                          setSmsBanner({
                            type: 'ok',
                            title: isAr ? 'تم الاتصال ببوابة SMS بنجاح' : 'SMS gateway connected successfully'
                          });
                        } else {
                          setSmsBanner({
                            type: 'err',
                            title: isAr ? 'تعذر الاتصال ببوابة SMS' : 'SMS gateway connection failed',
                            details: r.error
                          });
                        }
                      } finally {
                        setTestingSms(false);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl"
                  >
                    {testingSms ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
                    <span>{isAr ? 'اختبار الاتصال (Test Connection)' : 'Test Connection'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={fetchingSmsStatus}
                    onClick={async () => {
                      setFetchingSmsStatus(true);
                      setSmsBanner(null);
                      try {
                        const r = await getSmsStatus();
                        if (r.success) {
                          setSmsStatusJson(JSON.stringify(r.statusPayload, null, 2));
                        } else {
                          setSmsBanner({
                            type: 'err',
                            title: isAr ? 'تعذر جلب حالة/رصيد بوابة SMS' : 'Failed to fetch SMS status/balance',
                            details: r.error
                          });
                        }
                      } finally {
                        setFetchingSmsStatus(false);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl"
                  >
                    {fetchingSmsStatus ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    <span>{isAr ? 'جلب حالة / رصيد الحساب (Status)' : 'Get Account Status / Balance'}</span>
                  </button>
                </div>

                {smsStatusJson && (
                  <pre
                    dir="ltr"
                    className="p-3 rounded-xl bg-slate-950 text-sky-300 text-[11px] font-mono overflow-x-auto max-h-56"
                  >
                    {smsStatusJson}
                  </pre>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* LOG INSPECTOR MODAL */}
      {inspectLog && (() => {
        const currentLog = waPilotLogs.find(l => l.id === inspectLog.id) || inspectLog;
        const isBusy = busyLogId === currentLog.id;
        const logChannel = currentLog.channel || 'whatsapp';
        return (
        <div className="fixed inset-0 z-[105] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <ScrollText className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {isAr ? 'تفاصيل سجل الرسالة' : 'Message Log Details'} · {currentLog.recipientEmail || currentLog.phoneNumber}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {logChannel === 'whatsapp' && currentLog.direction === 'Outgoing' && currentLog.messageId && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleRefreshOne(currentLog.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                    <span>{isAr ? 'تحديث الحالة' : 'Refresh'}</span>
                  </button>
                )}
                {logChannel === 'whatsapp' && currentLog.direction === 'Outgoing' && currentLog.status === 'Failed' && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleRetryOne(currentLog.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إعادة المحاولة' : 'Retry'}</span>
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => {
                      deleteWaPilotLog(currentLog.id);
                      setInspectLog(null);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'حذف' : 'Delete'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setInspectLog(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <span className="text-slate-400 block text-[10px]">{isAr ? 'الحالة' : 'Status'}</span>
                  <span className="font-bold">{currentLog.status}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Message ID</span>
                  <span className="font-mono break-all">{currentLog.messageId || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">HTTP Status</span>
                  <span className="font-mono">{currentLog.httpStatusCode ?? '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">
                    {currentLog.channel === 'email' ? (isAr ? 'البريد الإلكتروني' : 'Email') : 'Chat ID / Phone'}
                  </span>
                  <span className="font-mono">{currentLog.recipientEmail || currentLog.chatId || currentLog.phoneNumber || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">
                    {currentLog.channel === 'email' ? (isAr ? 'عنوان الإيميل' : 'Subject') : 'Idempotency Key'}
                  </span>
                  <span className="font-mono break-all">
                    {currentLog.channel === 'email' ? currentLog.emailSubject || '—' : currentLog.idempotencyKey || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">{isAr ? 'المستند المرجعي' : 'Reference'}</span>
                  <span className="font-mono">{currentLog.referenceName || '—'}</span>
                </div>
              </div>

              {currentLog.errorMessage && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300">
                  <strong>{isAr ? 'رسالة الخطأ:' : 'Error:'}</strong> {currentLog.errorMessage}
                </div>
              )}

              <div>
                <span className="font-semibold block mb-1">{isAr ? 'نص الرسالة' : 'Message Text'}</span>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 whitespace-pre-wrap">
                  {currentLog.text}
                </div>
              </div>

              {currentLog.requestUrl && (
                <div>
                  <span className="font-semibold block mb-1">Request URL</span>
                  <div dir="ltr" className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono text-[11px] break-all">
                    {currentLog.requestUrl}
                  </div>
                </div>
              )}

              {currentLog.requestJson && (
                <div>
                  <span className="font-semibold block mb-1">Request Payload</span>
                  <pre dir="ltr" className="p-3 rounded-xl bg-slate-950 text-sky-300 font-mono text-[11px] overflow-x-auto max-h-40">
                    {currentLog.requestJson}
                  </pre>
                </div>
              )}

              {currentLog.responseJson && (
                <div>
                  <span className="font-semibold block mb-1">Response JSON</span>
                  <pre dir="ltr" className="p-3 rounded-xl bg-slate-950 text-emerald-300 font-mono text-[11px] overflow-x-auto max-h-48">
                    {currentLog.responseJson}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
        );
      })()}

      {/* RULE BUILDER MODAL */}
      {ruleModalOpen && (
        <div className="fixed inset-0 z-[105] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Bell className="w-4 h-4 text-emerald-600 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {editingRule
                    ? isAr
                      ? 'تعديل قاعدة إشعار واتساب'
                      : 'Edit WhatsApp Notification Rule'
                    : isAr
                    ? 'إنشاء قاعدة إشعار تلقائي'
                    : 'Create WhatsApp Notification Rule'}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingRule && canDelete && (
                  confirmDeleteRule ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteWaPilotRule(editingRule.id);
                          setConfirmDeleteRule(false);
                          setRuleModalOpen(false);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteRule(false)}
                        className="px-2 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteRule(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button type="button" onClick={() => setRuleModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveRule} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/70">
                {[
                  { id: 'whatsapp' as MessagingChannel, labelAr: 'واتساب', labelEn: 'WhatsApp', icon: WhatsAppIcon, activeCls: 'bg-emerald-600 text-white shadow-xs' },
                  { id: 'email' as MessagingChannel, labelAr: 'بريد إلكتروني', labelEn: 'Email', icon: Mail, activeCls: 'bg-indigo-600 text-white shadow-xs' },
                  { id: 'sms' as MessagingChannel, labelAr: 'رسالة SMS', labelEn: 'SMS', icon: MessageSquare, activeCls: 'bg-sky-600 text-white shadow-xs' }
                ].map(ch => {
                  const Icon = ch.icon;
                  const active = ruleChannel === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setRuleChannel(ch.id)}
                      className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                        active ? ch.activeCls : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{isAr ? ch.labelAr : ch.labelEn}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">{isAr ? 'اسم القاعدة *' : 'Rule Name *'}</label>
                  <input
                    type="text"
                    required
                    value={ruleName}
                    onChange={e => setRuleName(e.target.value)}
                    placeholder={isAr ? 'مثال: إرسال الفاتورة للعميل عند الاعتماد' : 'Send invoice alert on submit'}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                  />
                </div>
                <div className="flex items-end pb-1.5">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ruleEnabled}
                      onChange={e => setRuleEnabled(e.target.checked)}
                      className="w-4 h-4 rounded text-emerald-600"
                    />
                    <span>{isAr ? 'القاعدة مفعّلة' : 'Enabled'}</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">{isAr ? 'نوع المستند' : 'Document Type'}</label>
                  <select
                    value={ruleDocType}
                    onChange={e => setRuleDocType(e.target.value as WaPilotDocType)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                  >
                    {WA_PILOT_DOC_TYPE_META.map(d => (
                      <option key={d.key} value={d.key}>
                        {isAr ? d.labelAr : d.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">{isAr ? 'الحدث المشغّل (Event)' : 'Trigger Event'}</label>
                  <select
                    value={ruleEvent}
                    onChange={e => setRuleEvent(e.target.value as WaPilotNotificationEvent)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                  >
                    <option value="After Insert">{isAr ? 'عند الإنشاء (After Insert)' : 'After Insert'}</option>
                    <option value="On Submit">{isAr ? 'عند الاعتماد / التأكيد (On Submit)' : 'On Submit'}</option>
                    <option value="On Update">{isAr ? 'عند التعديل (On Update)' : 'On Update'}</option>
                    <option value="On Cancel">{isAr ? 'عند الإلغاء (On Cancel)' : 'On Cancel'}</option>
                  </select>
                </div>
              </div>

              {ruleChannel === 'email' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">{isAr ? 'عنوان البريد الإلكتروني (Subject)' : 'Email Subject Template'}</label>
                    <input
                      type="text"
                      value={ruleEmailSubject}
                      onChange={e => setRuleEmailSubject(e.target.value)}
                      placeholder="{{ doc.number }} — {{ company }}"
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{isAr ? 'شرط التشغيل (اختياري)' : 'Condition (Optional)'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={ruleCondition}
                      onChange={e => setRuleCondition(e.target.value)}
                      placeholder="doc.grandTotal > 1000"
                      className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">{isAr ? 'مصدر رقم المستلم' : 'Phone Source'}</label>
                    <select
                      value={rulePhoneSource}
                      onChange={e => setRulePhoneSource(e.target.value as WaPilotPhoneSource)}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                    >
                      <option value="Auto Detect">{isAr ? 'كشف تلقائي من المستند / العميل' : 'Auto Detect'}</option>
                      <option value="Document Field">{isAr ? 'حقل محدد في المستند' : 'Document Field'}</option>
                      <option value="Fixed Number">{isAr ? 'رقم هاتف ثابت' : 'Fixed Number'}</option>
                    </select>
                  </div>

                  {rulePhoneSource === 'Document Field' && (
                    <div>
                      <label className="block text-xs font-semibold mb-1">{isAr ? 'اسم الحقل' : 'Fieldname'}</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={rulePhoneField}
                        onChange={e => setRulePhoneField(e.target.value)}
                        placeholder="clientPhone / mobile"
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>
                  )}

                  {rulePhoneSource === 'Fixed Number' && (
                    <div>
                      <label className="block text-xs font-semibold mb-1">{isAr ? 'الرقم الثابت' : 'Fixed Phone'}</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={ruleFixedPhone}
                        onChange={e => setRuleFixedPhone(e.target.value)}
                        placeholder="201012345678"
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>
                  )}

                  {rulePhoneSource === 'Auto Detect' && (
                    <div>
                      <label className="block text-xs font-semibold mb-1">{isAr ? 'شرط التشغيل (اختياري)' : 'Condition (Optional)'}</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={ruleCondition}
                        onChange={e => setRuleCondition(e.target.value)}
                        placeholder="doc.grandTotal > 1000"
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                      />
                    </div>
                  )}
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-semibold">{isAr ? 'قالب الرسالة *' : 'Message Template *'}</label>
                  <div className="flex flex-wrap gap-1">
                    {selectedDocTypeMeta.sampleVars.map(v => (
                      <button
                        key={v.token}
                        type="button"
                        onClick={() => setRuleTemplate(prev => `${prev}${prev ? ' ' : ''}${v.token}`)}
                        className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-mono hover:bg-indigo-100"
                      >
                        {isAr ? v.labelAr : v.labelEn}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={4}
                  required
                  value={ruleTemplate}
                  onChange={e => setRuleTemplate(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                />
                {rulePreviewOutput && (
                  <div className="mt-2 p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-[11px] text-slate-700 dark:text-slate-300">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 block mb-0.5">
                      {isAr ? 'معاينة النتيجة:' : 'Live Preview:'}
                    </span>
                    {rulePreviewOutput}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                {ruleChannel !== 'sms' && (
                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ruleAttachPdf}
                      onChange={e => setRuleAttachPdf(e.target.checked)}
                      className="w-4 h-4 rounded text-emerald-600"
                    />
                    <span>{isAr ? 'إرفاق المستند PDF تلقائياً' : 'Attach Document PDF'}</span>
                  </label>
                )}

                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rulePreventDup}
                    onChange={e => setRulePreventDup(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600"
                  />
                  <span>{isAr ? 'منع الإرسال المكرر لنفس المستند' : 'Prevent Duplicate Sending'}</span>
                </label>

                {ruleChannel !== 'email' && (
                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ruleSkipNoPhone}
                      onChange={e => setRuleSkipNoPhone(e.target.checked)}
                      className="w-4 h-4 rounded text-emerald-600"
                    />
                    <span>{isAr ? 'تجاهل إذا لم يتوفر رقم' : 'Skip if No Phone'}</span>
                  </label>
                )}
              </div>

              {ruleSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{ruleSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setRuleModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl"
                >
                  {editingRule ? (isAr ? 'حفظ التعديلات' : 'Save Rule') : isAr ? 'إنشاء القاعدة' : 'Create Rule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <BulkCampaignModal
        isOpen={broadcastModalOpen}
        onClose={() => setBroadcastModalOpen(false)}
        initialAudience={broadcastAudience}
        initialChannel={broadcastChannel}
        initialCampaign={broadcastCampaign}
      />
    </div>
  );
};
