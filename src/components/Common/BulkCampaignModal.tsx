import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useErp } from '../../context/ErpContext';
import {
  CampaignAudience,
  CrmCampaign,
  MessagingChannel
} from '../../types/erp';
import {
  AudienceRecipient,
  buildAudienceRecipients,
  countSmsSegments,
  isEmailConfigured,
  isSmsConfigured,
  renderCampaignMessage
} from '../../utils/waPilotUtils';
import { fileToBase64 } from '../../utils/waPilotPdf';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  AlertCircle,
  Briefcase,
  Building2,
  CheckCircle2,
  FileText,
  Globe,
  Loader2,
  Mail,
  Megaphone,
  MessageSquare,
  Paperclip,
  Search,
  Send,
  Settings,
  StopCircle,
  Truck,
  UserCheck,
  Users,
  X
} from 'lucide-react';

export interface BulkCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialAudience?: CampaignAudience;
  initialChannel?: MessagingChannel;
  initialCampaign?: CrmCampaign | null;
  initialPreselectedUids?: string[];
  onCampaignCompleted?: (summary: {
    campaign?: CrmCampaign;
    audience: CampaignAudience;
    channel: MessagingChannel;
    sentCount: number;
    failedCount: number;
  }) => void;
}

interface DispatchResultItem {
  uid: string;
  name: string;
  groupLabel: string;
  target: string;
  ok: boolean;
  error?: string;
}

export const BulkCampaignModal: React.FC<BulkCampaignModalProps> = ({
  isOpen,
  onClose,
  initialAudience = 'clients',
  initialChannel = 'whatsapp',
  initialCampaign = null,
  initialPreselectedUids,
  onCampaignCompleted
}) => {
  const {
    clients,
    suppliers,
    employees,
    crmLeads,
    crmCampaigns,
    addCrmCampaign,
    updateCrmCampaign,
    waPilotSettings,
    sendWaPilotMessage,
    sendEmailMessage,
    sendSmsMessage,
    setActiveTab,
    setWaPilotSubTab,
    settings,
    language
  } = useErp();

  const isAr = language === 'ar';

  const [audience, setAudience] = useState<CampaignAudience>(initialAudience);
  const [channel, setChannel] = useState<MessagingChannel>(initialChannel);
  const [linkedCampaignId, setLinkedCampaignId] = useState<string>(initialCampaign?.id || '');
  const [newCampaignTitle, setNewCampaignTitle] = useState<string>('');
  const [saveAsCampaignRecord, setSaveAsCampaignRecord] = useState<boolean>(true);
  const [includeInactiveEmployees, setIncludeInactiveEmployees] = useState<boolean>(false);
  const [deduplicateContacts, setDeduplicateContacts] = useState<boolean>(true);
  const [recipientSearch, setRecipientSearch] = useState<string>('');
  const [selectedUids, setSelectedUids] = useState<Set<string>>(new Set());

  const [emailSubject, setEmailSubject] = useState<string>('');
  const [messageText, setMessageText] = useState<string>('');
  const [attachmentFile, setAttachmentFile] = useState<{
    name: string;
    mimeType: string;
    base64: string;
    kind: 'image' | 'file';
  } | null>(null);

  const [isSending, setIsSending] = useState<boolean>(false);
  const [progressIndex, setProgressIndex] = useState<number>(0);
  const [progressTotal, setProgressTotal] = useState<number>(0);
  const [results, setResults] = useState<DispatchResultItem[]>([]);
  const [formError, setFormError] = useState<string>('');
  const cancelFlagRef = useRef<boolean>(false);

  const hasValidTarget = (r: AudienceRecipient, ch: MessagingChannel) =>
    ch === 'email' ? Boolean(r.email && r.email.includes('@')) : Boolean(r.phone);

  // Audience stats for selector cards
  const audienceStats = useMemo(() => {
    const groups: CampaignAudience[] = ['clients', 'suppliers', 'employees', 'leads', 'all'];
    const map = {} as Record<CampaignAudience, { total: number; validPhone: number; validEmail: number }>;
    groups.forEach(g => {
      const list = buildAudienceRecipients(g, {
        clients,
        suppliers,
        employees,
        crmLeads,
        includeInactiveEmployees
      });
      map[g] = {
        total: list.length,
        validPhone: list.filter(r => Boolean(r.phone)).length,
        validEmail: list.filter(r => Boolean(r.email && r.email.includes('@'))).length
      };
    });
    return map;
  }, [clients, suppliers, employees, crmLeads, includeInactiveEmployees]);

  // Build recipients for selected audience
  const rawRecipients = useMemo(
    () =>
      buildAudienceRecipients(audience, {
        clients,
        suppliers,
        employees,
        crmLeads,
        includeInactiveEmployees
      }),
    [audience, clients, suppliers, employees, crmLeads, includeInactiveEmployees]
  );

  // Optional deduplication when sending across combined lists ('all')
  const recipients = useMemo(() => {
    if (!deduplicateContacts || audience !== 'all') return rawRecipients;
    const seen = new Set<string>();
    return rawRecipients.filter(r => {
      const key =
        channel === 'email'
          ? r.email.trim().toLowerCase()
          : r.phone.replace(/\D/g, '').slice(-9);
      if (!key) return true;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [rawRecipients, deduplicateContacts, audience, channel]);

  const validRecipients = useMemo(
    () => recipients.filter(r => hasValidTarget(r, channel)),
    [recipients, channel]
  );

  const filteredRecipients = useMemo(() => {
    const q = recipientSearch.trim().toLowerCase();
    if (!q) return recipients;
    return recipients.filter(
      r =>
        r.name.toLowerCase().includes(q) ||
        (r.subtitle || '').toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.groupLabelAr.toLowerCase().includes(q)
    );
  }, [recipients, recipientSearch]);

  // Initialize state when opened
  useEffect(() => {
    if (!isOpen) return;
    cancelFlagRef.current = false;
    setIsSending(false);
    setProgressIndex(0);
    setProgressTotal(0);
    setResults([]);
    setFormError('');
    setRecipientSearch('');
    setAttachmentFile(null);

    const resolvedAudience = initialCampaign?.targetAudience || initialAudience;
    const resolvedChannel = initialCampaign?.messagingChannel || initialChannel;
    setAudience(resolvedAudience);
    setChannel(resolvedChannel);
    setLinkedCampaignId(initialCampaign?.id || '');
    setNewCampaignTitle('');
    setSaveAsCampaignRecord(true);
    setEmailSubject(
      initialCampaign?.emailSubject ||
        (isAr ? `رسالة من ${settings.name}` : `Message from ${settings.name}`)
    );
    setMessageText(
      initialCampaign?.messageTemplate ||
        (isAr
          ? `مرحباً {{ name }}، نود التواصل معكم من ${settings.name}.`
          : `Hello {{ name }}, this is a message from ${settings.name}.`)
    );

    const list = buildAudienceRecipients(resolvedAudience, {
      clients,
      suppliers,
      employees,
      crmLeads,
      includeInactiveEmployees: false
    });
    if (initialPreselectedUids && initialPreselectedUids.length > 0) {
      const preSet = new Set(initialPreselectedUids);
      setSelectedUids(
        new Set(list.filter(r => preSet.has(r.uid) && hasValidTarget(r, resolvedChannel)).map(r => r.uid))
      );
    } else {
      setSelectedUids(new Set(list.filter(r => hasValidTarget(r, resolvedChannel)).map(r => r.uid)));
    }
  }, [isOpen, initialCampaign?.id, initialAudience, initialChannel]);

  // Keep selectedUids synced when user switches audience or channel manually
  const selectAllValid = (targetAud: CampaignAudience, targetCh: MessagingChannel) => {
    const list = buildAudienceRecipients(targetAud, {
      clients,
      suppliers,
      employees,
      crmLeads,
      includeInactiveEmployees
    });
    setSelectedUids(new Set(list.filter(r => hasValidTarget(r, targetCh)).map(r => r.uid)));
  };

  const handleAudienceChange = (nextAud: CampaignAudience) => {
    setAudience(nextAud);
    setResults([]);
    setFormError('');
    selectAllValid(nextAud, channel);
  };

  const handleChannelChange = (nextCh: MessagingChannel) => {
    setChannel(nextCh);
    setResults([]);
    setFormError('');
    if (nextCh === 'sms') setAttachmentFile(null);
    selectAllValid(audience, nextCh);
  };

  const handleSelectCampaignPreset = (campId: string) => {
    setLinkedCampaignId(campId);
    const camp = crmCampaigns.find(c => c.id === campId);
    if (camp) {
      const nextAud = camp.targetAudience || audience;
      const nextCh = camp.messagingChannel || channel;
      setAudience(nextAud);
      setChannel(nextCh);
      if (camp.emailSubject) setEmailSubject(camp.emailSubject);
      if (camp.messageTemplate) setMessageText(camp.messageTemplate);
      selectAllValid(nextAud, nextCh);
    }
  };

  const selectedValidRecipients = useMemo(
    () => validRecipients.filter(r => selectedUids.has(r.uid)),
    [validRecipients, selectedUids]
  );

  const previewRecipient = selectedValidRecipients[0] || validRecipients[0] || recipients[0];
  const previewRenderedText = useMemo(
    () =>
      previewRecipient
        ? renderCampaignMessage(messageText, previewRecipient, settings.name, isAr)
        : messageText,
    [messageText, previewRecipient, settings.name, isAr]
  );

  const smsStats = useMemo(() => countSmsSegments(previewRenderedText || messageText), [previewRenderedText, messageText]);

  const gatewayReady =
    channel === 'whatsapp'
      ? waPilotSettings.enabled
      : channel === 'email'
      ? isEmailConfigured(waPilotSettings)
      : isSmsConfigured(waPilotSettings);

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64 = await fileToBase64(file);
      const isImg = file.type.startsWith('image/');
      setAttachmentFile({
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        base64,
        kind: isImg ? 'image' : 'file'
      });
    } catch {
      setFormError(isAr ? 'تعذر قراءة الملف المرفق.' : 'Failed to read attached file.');
    }
  };

  const handleLaunchBroadcast = async () => {
    setFormError('');
    if (selectedValidRecipients.length === 0) {
      setFormError(
        isAr
          ? 'يرجى تحديد مستلم واحد على الأقل لديه بيانات تواصل صالحة لهذه القناة.'
          : 'Select at least one recipient with valid contact details for this channel.'
      );
      return;
    }
    if (!messageText.trim() && !attachmentFile) {
      setFormError(isAr ? 'يرجى كتابة نص رسالة الحملة.' : 'Please enter the campaign message text.');
      return;
    }
    if (channel === 'email' && !emailSubject.trim()) {
      setFormError(isAr ? 'يرجى كتابة عنوان البريد الإلكتروني (Subject).' : 'Please enter an email subject.');
      return;
    }
    if (!gatewayReady) {
      setFormError(
        channel === 'whatsapp'
          ? isAr ? 'بوابة الواتساب غير مفعّلة. فعّلها من إعدادات التواصل والإشعارات أولاً.' : 'WhatsApp gateway is disabled.'
          : channel === 'email'
          ? isAr ? 'بوابة البريد الإلكتروني غير مفعّلة أو غير مكتملة.' : 'Email gateway is not configured.'
          : isAr ? 'بوابة رسائل SMS غير مفعّلة أو غير مكتملة.' : 'SMS gateway is not configured.'
      );
      return;
    }

    // Resolve or create linked CRM Campaign
    const audLabelMap: Record<CampaignAudience, string> = {
      clients: isAr ? 'العملاء' : 'Clients',
      suppliers: isAr ? 'الموردون' : 'Suppliers',
      employees: isAr ? 'الموظفون' : 'Employees',
      leads: isAr ? 'العملاء المحتملون' : 'CRM Leads',
      all: isAr ? 'جميع الجهات' : 'All Contacts'
    };
    const chLabelMap: Record<MessagingChannel, string> = {
      whatsapp: isAr ? 'واتساب' : 'WhatsApp',
      email: isAr ? 'بريد إلكتروني' : 'Email',
      sms: 'SMS'
    };

    let activeCampaign = crmCampaigns.find(c => c.id === linkedCampaignId);
    if (!activeCampaign && saveAsCampaignRecord) {
      const today = new Date().toISOString().split('T')[0];
      const title =
        newCampaignTitle.trim() ||
        (isAr
          ? `حملة ${chLabelMap[channel]} — ${audLabelMap[audience]}`
          : `${chLabelMap[channel]} Campaign — ${audLabelMap[audience]}`);
      activeCampaign = addCrmCampaign({
        code: `CMP-${String(crmCampaigns.length + 1).padStart(3, '0')}`,
        name: title,
        channel: chLabelMap[channel],
        targetAudience: audience,
        messagingChannel: channel,
        emailSubject: channel === 'email' ? emailSubject.trim() : undefined,
        messageTemplate: messageText,
        startDate: today,
        budget: 0,
        actualCost: 0,
        expectedRevenue: 0,
        status: 'active',
        notes: isAr
          ? `حملة رسائل جماعية (${audLabelMap[audience]})`
          : `Bulk messaging campaign (${audLabelMap[audience]})`
      });
      setLinkedCampaignId(activeCampaign.id);
    } else if (activeCampaign) {
      updateCrmCampaign(activeCampaign.id, {
        targetAudience: audience,
        messagingChannel: channel,
        channel: chLabelMap[channel],
        emailSubject: channel === 'email' ? emailSubject.trim() : activeCampaign.emailSubject,
        messageTemplate: messageText
      });
    }

    cancelFlagRef.current = false;
    setIsSending(true);
    setResults([]);
    setProgressIndex(0);
    setProgressTotal(selectedValidRecipients.length);

    const dispatchResults: DispatchResultItem[] = [];
    let sentCount = 0;
    let failedCount = 0;
    const refId = activeCampaign?.id || `broadcast-${Date.now()}`;
    const refName = activeCampaign?.name || newCampaignTitle.trim() || audLabelMap[audience];

    for (let i = 0; i < selectedValidRecipients.length; i++) {
      if (cancelFlagRef.current) break;
      const rec = selectedValidRecipients[i];
      const body = renderCampaignMessage(messageText, rec, settings.name, isAr);
      const subj = channel === 'email' ? renderCampaignMessage(emailSubject, rec, settings.name, isAr) : '';

      try {
        let res: { ok: boolean; error?: string };
        if (channel === 'whatsapp') {
          res = await sendWaPilotMessage({
            phone: rec.phone,
            recipientName: rec.name,
            message: body,
            mediaType: attachmentFile ? attachmentFile.kind : 'text',
            fileBase64: attachmentFile?.base64,
            fileName: attachmentFile?.name,
            mimeType: attachmentFile?.mimeType,
            referenceDocType: 'campaign',
            referenceId: refId,
            referenceName: refName
          });
        } else if (channel === 'email') {
          res = await sendEmailMessage({
            to: rec.email,
            recipientName: rec.name,
            subject: subj,
            text: body,
            fileBase64: attachmentFile?.base64,
            fileName: attachmentFile?.name,
            mimeType: attachmentFile?.mimeType,
            referenceDocType: 'campaign',
            referenceId: refId,
            referenceName: refName
          });
        } else {
          res = await sendSmsMessage({
            phone: rec.phone,
            recipientName: rec.name,
            message: body,
            referenceDocType: 'campaign',
            referenceId: refId,
            referenceName: refName
          });
        }

        if (res.ok) sentCount += 1;
        else failedCount += 1;

        dispatchResults.push({
          uid: rec.uid,
          name: rec.name,
          groupLabel: isAr ? rec.groupLabelAr : rec.groupLabelEn,
          target: channel === 'email' ? rec.email : rec.phone,
          ok: res.ok,
          error: res.error
        });
      } catch (err) {
        failedCount += 1;
        dispatchResults.push({
          uid: rec.uid,
          name: rec.name,
          groupLabel: isAr ? rec.groupLabelAr : rec.groupLabelEn,
          target: channel === 'email' ? rec.email : rec.phone,
          ok: false,
          error: err instanceof Error ? err.message : 'Unexpected error'
        });
      }

      setProgressIndex(i + 1);
      setResults([...dispatchResults]);

      if (i < selectedValidRecipients.length - 1 && !cancelFlagRef.current) {
        await new Promise(resolve => setTimeout(resolve, 220));
      }
    }

    if (activeCampaign) {
      updateCrmCampaign(activeCampaign.id, {
        lastSentAt: new Date().toISOString(),
        lastSentCount: sentCount,
        lastFailedCount: failedCount,
        totalSentCount: (activeCampaign.totalSentCount || 0) + sentCount,
        targetAudience: audience,
        messagingChannel: channel,
        messageTemplate: messageText,
        emailSubject: channel === 'email' ? emailSubject.trim() : activeCampaign.emailSubject
      });
    }

    setIsSending(false);
    onCampaignCompleted?.({
      campaign: activeCampaign,
      audience,
      channel,
      sentCount,
      failedCount
    });
  };

  if (!isOpen) return null;

  const audienceOptions: {
    id: CampaignAudience;
    labelAr: string;
    labelEn: string;
    descAr: string;
    descEn: string;
    icon: React.FC<{ className?: string }>;
    colorCls: string;
  }[] = [
    {
      id: 'clients',
      labelAr: 'العملاء فقط',
      labelEn: 'Clients Only',
      descAr: 'جميع العملاء المسجلين',
      descEn: 'All customers',
      icon: Users,
      colorCls: 'text-indigo-600 dark:text-indigo-400'
    },
    {
      id: 'suppliers',
      labelAr: 'الموردون فقط',
      labelEn: 'Suppliers Only',
      descAr: 'جميع الموردين المسجلين',
      descEn: 'All suppliers',
      icon: Truck,
      colorCls: 'text-amber-600 dark:text-amber-400'
    },
    {
      id: 'employees',
      labelAr: 'الموظفون فقط',
      labelEn: 'Employees Only',
      descAr: 'جميع الموظفين في HR',
      descEn: 'All HR employees',
      icon: Briefcase,
      colorCls: 'text-emerald-600 dark:text-emerald-400'
    },
    {
      id: 'leads',
      labelAr: 'العملاء المحتملون (CRM)',
      labelEn: 'CRM Leads Only',
      descAr: 'جهات الاتصال المحتملة',
      descEn: 'CRM prospects',
      icon: UserCheck,
      colorCls: 'text-sky-600 dark:text-sky-400'
    },
    {
      id: 'all',
      labelAr: 'الجميع (إجمالي الكل)',
      labelEn: 'All Contacts',
      descAr: 'عملاء + موردون + موظفون + محتملون',
      descEn: 'Clients + Suppliers + Employees + Leads',
      icon: Globe,
      colorCls: 'text-purple-600 dark:text-purple-400'
    }
  ];

  const insertToken = (token: string) => {
    setMessageText(prev => (prev ? `${prev} ${token}` : token));
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[70] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={() => {
        if (!isSending) onClose();
      }}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden my-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center shrink-0">
              <Megaphone className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {isAr ? 'حملة إرسال رسائل جماعية (واتساب / إيميل / SMS)' : 'Bulk Messaging Campaign (WhatsApp / Email / SMS)'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {isAr
                  ? 'اختر الفئة المستهدفة (العملاء، الموردون، الموظفون، أو الجميع) وأرسل رسائل مخصصة دفعة واحدة'
                  : 'Choose your target audience and broadcast personalized messages across WhatsApp, Email, or SMS'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSending}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* 1. Target Audience Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              {isAr ? '1. اختيار الفئة المستهدفة' : '1. Select Target Audience'}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {audienceOptions.map(opt => {
                const Icon = opt.icon;
                const st = audienceStats[opt.id];
                const reachable = channel === 'email' ? st.validEmail : st.validPhone;
                const active = audience === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isSending}
                    onClick={() => handleAudienceChange(opt.id)}
                    className={`p-3 rounded-xl border text-start transition-all space-y-1.5 ${
                      active
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 ring-1 ring-indigo-500/40 shadow-xs'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <Icon className={`w-4 h-4 ${opt.colorCls}`} />
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                        {st.total}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {isAr ? opt.labelAr : opt.labelEn}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                      {isAr
                        ? `متاح للإرسال: ${reachable} / ${st.total}`
                        : `Reachable: ${reachable} / ${st.total}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Channel + Link Campaign */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 space-y-2">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                {isAr ? '2. قناة الإرسال' : '2. Messaging Channel'}
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/70">
                {[
                  { id: 'whatsapp' as MessagingChannel, labelAr: 'واتساب', labelEn: 'WhatsApp', icon: WhatsAppIcon, activeCls: 'bg-emerald-600 text-white shadow-xs' },
                  { id: 'email' as MessagingChannel, labelAr: 'بريد إلكتروني', labelEn: 'Email', icon: Mail, activeCls: 'bg-indigo-600 text-white shadow-xs' },
                  { id: 'sms' as MessagingChannel, labelAr: 'رسالة SMS', labelEn: 'SMS', icon: MessageSquare, activeCls: 'bg-sky-600 text-white shadow-xs' }
                ].map(ch => {
                  const Icon = ch.icon;
                  const active = channel === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      disabled={isSending}
                      onClick={() => handleChannelChange(ch.id)}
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

              {!gatewayReady && (
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2 text-[11px] text-amber-800 dark:text-amber-200">
                  <span>
                    {isAr ? 'هذه القناة غير مفعّلة في الإعدادات' : 'Channel not enabled in settings'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setWaPilotSubTab('settings');
                      setActiveTab('wa_pilot');
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 font-bold underline shrink-0"
                  >
                    <Settings className="w-3 h-3" />
                    <span>{isAr ? 'فتح الإعدادات' : 'Settings'}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-2">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                {isAr ? '3. ربط بحملة CRM (للحفظ والمتابعة)' : '3. Link to CRM Campaign'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  disabled={isSending}
                  value={linkedCampaignId}
                  onChange={e => handleSelectCampaignPreset(e.target.value)}
                  className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                >
                  <option value="">
                    {isAr ? '— إنشاء حملة جديدة تلقائياً عند الإرسال —' : '— Create new CRM campaign on send —'}
                  </option>
                  {crmCampaigns.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.code} · {c.name}
                    </option>
                  ))}
                </select>

                {!linkedCampaignId ? (
                  <input
                    type="text"
                    disabled={isSending}
                    value={newCampaignTitle}
                    onChange={e => setNewCampaignTitle(e.target.value)}
                    placeholder={isAr ? 'اسم الحملة الجديدة (اختياري)...' : 'New campaign name (optional)...'}
                    className="px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                ) : (
                  <div className="px-3 py-2 text-xs rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 flex items-center gap-2">
                    <Megaphone className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate font-semibold">
                      {crmCampaigns.find(c => c.id === linkedCampaignId)?.name}
                    </span>
                  </div>
                )}
              </div>
              {!linkedCampaignId && (
                <label className="inline-flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveAsCampaignRecord}
                    onChange={e => setSaveAsCampaignRecord(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>
                    {isAr
                      ? 'حفظ الحملة تلقائياً في تبويب «الحملات التسويقية» بـ CRM'
                      : 'Automatically record this broadcast under CRM Campaigns'}
                  </span>
                </label>
              )}
            </div>
          </div>

          {/* 3. Main Split: Message Composer + Recipients Checklist */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Message Composer */}
            <div className="lg:col-span-6 space-y-3 bg-slate-50/70 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              {channel === 'email' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'عنوان الرسالة (Subject) *' : 'Email Subject *'}
                  </label>
                  <input
                    type="text"
                    disabled={isSending}
                    value={emailSubject}
                    onChange={e => setEmailSubject(e.target.value)}
                    placeholder={isAr ? 'موضوع الرسالة...' : 'Email subject...'}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {isAr ? 'نص رسالة الحملة *' : 'Campaign Message *'}
                  </label>
                  {channel === 'sms' && (
                    <span className="text-[11px] font-mono text-sky-600 dark:text-sky-400">
                      {smsStats.length} {isAr ? 'حرف' : 'chars'} · {smsStats.segments} SMS
                    </span>
                  )}
                </div>

                {/* Personalization token buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-slate-500">{isAr ? 'إدراج متغير:' : 'Insert variable:'}</span>
                  {[
                    { token: '{{ name }}', labelAr: 'الاسم', labelEn: 'Name' },
                    { token: '{{ type }}', labelAr: 'الفئة', labelEn: 'Group' },
                    { token: '{{ company.name }}', labelAr: 'اسم الشركة', labelEn: 'Company' }
                  ].map(v => (
                    <button
                      key={v.token}
                      type="button"
                      disabled={isSending}
                      onClick={() => insertToken(v.token)}
                      className="px-2 py-0.5 text-[10px] font-semibold rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-indigo-700 dark:text-indigo-300 hover:border-indigo-500"
                    >
                      + {isAr ? v.labelAr : v.labelEn}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={5}
                  disabled={isSending}
                  value={messageText}
                  onChange={e => setMessageText(e.target.value)}
                  placeholder={
                    isAr
                      ? 'اكتب رسالة الحملة هنا... يمكنك استخدام {{ name }} لإدراج اسم كل مستلم تلقائياً.'
                      : 'Write your campaign message... Use {{ name }} to personalize.'
                  }
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {channel !== 'sms' && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer hover:border-indigo-500">
                    <Paperclip className="w-3.5 h-3.5 text-indigo-500" />
                    <span>{isAr ? 'إرفاق صورة أو ملف PDF (اختياري)' : 'Attach Image / PDF (Optional)'}</span>
                    <input
                      type="file"
                      accept={channel === 'email' ? '.pdf,image/*' : 'image/*,.pdf'}
                      disabled={isSending}
                      onChange={handleFilePick}
                      className="hidden"
                    />
                  </label>
                  {attachmentFile && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[11px] font-medium">
                      <FileText className="w-3.5 h-3.5" />
                      <span className="max-w-[160px] truncate">{attachmentFile.name}</span>
                      <button
                        type="button"
                        disabled={isSending}
                        onClick={() => setAttachmentFile(null)}
                        className="text-rose-500 hover:text-rose-700"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Live Preview */}
              {previewRecipient && (
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                  <div className="text-[10px] font-bold text-slate-400">
                    {isAr
                      ? `معاينة الرسالة لأول مستلم (${previewRecipient.name}):`
                      : `Preview for (${previewRecipient.name}):`}
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
                    {previewRenderedText || '—'}
                  </p>
                </div>
              )}
            </div>

            {/* Recipients Checklist */}
            <div className="lg:col-span-6 flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <div className="p-3 border-b border-slate-100 dark:border-slate-800 space-y-2.5 bg-slate-50/50 dark:bg-slate-800/30">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {isAr
                      ? `قائمة المستلمين (${selectedValidRecipients.length} محدد من ${validRecipients.length} متاح)`
                      : `Recipients (${selectedValidRecipients.length} selected of ${validRecipients.length} reachable)`}
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      disabled={isSending}
                      onClick={() => setSelectedUids(new Set(validRecipients.map(r => r.uid)))}
                      className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      {isAr ? 'تحديد الكل' : 'Select All'}
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      disabled={isSending}
                      onClick={() => setSelectedUids(new Set())}
                      className="font-semibold text-slate-500 hover:underline"
                    >
                      {isAr ? 'إلغاء الكل' : 'Clear'}
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={recipientSearch}
                    onChange={e => setRecipientSearch(e.target.value)}
                    placeholder={isAr ? 'بحث في المستلمين بالاسم أو الرقم أو الإيميل...' : 'Search recipients...'}
                    className="w-full ps-8 pe-3 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>

                {(audience === 'employees' || audience === 'all') && (
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeInactiveEmployees}
                        onChange={e => setIncludeInactiveEmployees(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600"
                      />
                      <span>{isAr ? 'تضمين الموظفين غير النشطين' : 'Include inactive employees'}</span>
                    </label>
                    {audience === 'all' && (
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={deduplicateContacts}
                          onChange={e => setDeduplicateContacts(e.target.checked)}
                          className="rounded border-slate-300 text-indigo-600"
                        />
                        <span>{isAr ? 'منع تكرار الأرقام/الإيميلات' : 'Deduplicate contacts'}</span>
                      </label>
                    )}
                  </div>
                )}
              </div>

              <div className="flex-1 max-h-[290px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
                {filteredRecipients.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    <Building2 className="w-7 h-7 mx-auto mb-2 opacity-40" />
                    <p>{isAr ? 'لا توجد جهات اتصال مطابقة في هذه الفئة.' : 'No contacts found in this audience.'}</p>
                  </div>
                ) : (
                  filteredRecipients.map(rec => {
                    const reachable = hasValidTarget(rec, channel);
                    const checked = selectedUids.has(rec.uid) && reachable;
                    return (
                      <label
                        key={rec.uid}
                        className={`flex items-center justify-between gap-2.5 px-3 py-2 text-xs transition-colors ${
                          reachable
                            ? 'hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer'
                            : 'opacity-50 bg-slate-50/50 dark:bg-slate-900/50 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            disabled={!reachable || isSending}
                            checked={checked}
                            onChange={e => {
                              const next = new Set(selectedUids);
                              if (e.target.checked) next.add(rec.uid);
                              else next.delete(rec.uid);
                              setSelectedUids(next);
                            }}
                            className="rounded border-slate-300 text-indigo-600 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-slate-900 dark:text-white truncate">{rec.name}</span>
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                                {isAr ? rec.groupLabelAr : rec.groupLabelEn}
                              </span>
                            </div>
                            {rec.subtitle && (
                              <div className="text-[10px] text-slate-400 truncate">{rec.subtitle}</div>
                            )}
                          </div>
                        </div>
                        <div className="text-end font-mono text-[11px] shrink-0">
                          {channel === 'email' ? (
                            rec.email ? (
                              <span className="text-indigo-600 dark:text-indigo-400">{rec.email}</span>
                            ) : (
                              <span className="text-rose-500 font-sans text-[10px]">
                                {isAr ? 'بدون بريد' : 'No email'}
                              </span>
                            )
                          ) : rec.phone ? (
                            <span className="text-slate-600 dark:text-slate-300" dir="ltr">{rec.phone}</span>
                          ) : (
                            <span className="text-rose-500 font-sans text-[10px]">
                              {isAr ? 'بدون رقم' : 'No phone'}
                            </span>
                          )}
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Live Progress & Dispatch Report */}
          {(isSending || results.length > 0) && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                  {isSending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                      <span>
                        {isAr
                          ? `جارٍ الإرسال... (${progressIndex} / ${progressTotal})`
                          : `Sending... (${progressIndex} / ${progressTotal})`}
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>
                        {isAr
                          ? `اكتمل الإرسال: ${results.filter(r => r.ok).length} ناجحة · ${results.filter(r => !r.ok).length} فاشلة`
                          : `Broadcast finished: ${results.filter(r => r.ok).length} sent · ${results.filter(r => !r.ok).length} failed`}
                      </span>
                    </>
                  )}
                </div>
                {isSending && (
                  <button
                    type="button"
                    onClick={() => {
                      cancelFlagRef.current = true;
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 text-[11px] font-semibold"
                  >
                    <StopCircle className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إيقاف الإرسال' : 'Stop'}</span>
                  </button>
                )}
              </div>

              <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 transition-all duration-200"
                  style={{ width: `${progressTotal > 0 ? Math.round((progressIndex / progressTotal) * 100) : 0}%` }}
                />
              </div>

              {results.length > 0 && (
                <div className="max-h-36 overflow-y-auto divide-y divide-slate-200/70 dark:divide-slate-700/70 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px]">
                  {results.map((r, idx) => (
                    <div key={`${r.uid}-${idx}`} className="flex items-center justify-between gap-2 px-3 py-1.5">
                      <div className="min-w-0 flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${r.ok ? 'bg-emerald-500' : 'bg-rose-500'}`}
                        />
                        <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">{r.name}</span>
                        <span className="text-slate-400 shrink-0">({r.groupLabel})</span>
                        <span className="font-mono text-slate-500 truncate" dir="ltr">{r.target}</span>
                      </div>
                      <span className={`font-semibold shrink-0 ${r.ok ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {r.ok ? (isAr ? 'تم الإرسال' : 'Sent') : r.error || (isAr ? 'فشل' : 'Failed')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {isAr
              ? `سيتم تسجيل كل رسالة في «سجل الرسائل» بمركز التواصل والإشعارات.`
              : `Every message is logged in Messaging Center Logs.`}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={isSending}
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-xl disabled:opacity-40"
            >
              {isAr ? 'إغلاق' : 'Close'}
            </button>
            <button
              type="button"
              disabled={isSending || selectedValidRecipients.length === 0}
              onClick={handleLaunchBroadcast}
              className={`inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white rounded-xl shadow-xs disabled:opacity-50 transition-colors ${
                channel === 'whatsapp'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : channel === 'email'
                  ? 'bg-indigo-600 hover:bg-indigo-700'
                  : 'bg-sky-600 hover:bg-sky-700'
              }`}
            >
              {isSending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>
                {isSending
                  ? isAr ? 'جارٍ الإرسال...' : 'Sending...'
                  : isAr
                  ? `إرسال الآن (${selectedValidRecipients.length})`
                  : `Send Now (${selectedValidRecipients.length})`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
