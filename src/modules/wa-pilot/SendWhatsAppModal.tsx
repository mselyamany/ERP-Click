import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  Invoice,
  MaintenanceVisit,
  MessagingChannel,
  PaymentEntry,
  PosInvoice,
  PrintFormat,
  PurchaseInvoice,
  ReceptionBooking,
  WorkOrder
} from '../../types/erp';
import { PrintableDocData, PrintableDocumentView } from '../../components/Common/PrintableDocumentView';
import { getPrintDocCatalogEntry } from '../../utils/printFormatCatalog';
import {
  mapMaintenanceVisitToPrintable,
  mapPaymentVoucherToPrintable,
  mapPosInvoiceToPrintable,
  mapPurchaseBillToPrintable,
  mapReceptionBookingToPrintable,
  mapSalesInvoiceToPrintable,
  mapWorkOrderToPrintable
} from '../../utils/printableDocMappers';
import {
  captureDocumentSummaryPdfBase64,
  captureElementToPdfBase64,
  fileToBase64
} from '../../utils/waPilotPdf';
import {
  countSmsSegments,
  getActiveInstancePhone,
  getDocTypeAllowedChannels,
  isEmailConfigured,
  isSmsConfigured,
  isWhatsAppProviderConfigured,
  normalizePhonePreview,
  plainPhoneDigits
} from '../../utils/waPilotUtils';
import { WhatsAppIcon } from '../../components/Common/WhatsAppIcon';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Mail,
  MessageSquare,
  Paperclip,
  Send,
  Settings,
  Video,
  X
} from 'lucide-react';

export const SendWhatsAppModal: React.FC = () => {
  const {
    waPilotSendModal,
    closeWaPilotSendModal,
    waPilotSettings,
    sendWaPilotMessage,
    sendEmailMessage,
    sendSmsMessage,
    setActiveTab,
    setWaPilotSubTab,
    settings,
    systemSettings,
    printFormats,
    getDefaultPrintFormat,
    getDocTypeConfig,
    formatCurrency,
    warehouses,
    suppliers,
    getPaymentMethodLabel,
    getExpenseCategoryLabel,
    isModuleEnabledForCompany,
    language
  } = useErp();

  const isAr = language === 'ar';
  const isZatcaEnabled = isModuleEnabledForCompany('zatca');
  const [channel, setChannel] = useState<MessagingChannel>('whatsapp');
  const [phone, setPhone] = useState('');
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [message, setMessage] = useState('');
  const [sendMode, setSendMode] = useState<'text' | 'doc_pdf' | 'file' | 'image' | 'video'>('text');
  const [customFileName, setCustomFileName] = useState('');
  const [customFileMime, setCustomFileMime] = useState('');
  const [customFileBase64, setCustomFileBase64] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const printableCaptureRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!waPilotSendModal?.open) return;
    const allowed = getDocTypeAllowedChannels(waPilotSettings, waPilotSendModal.docType).channels;
    const requested: MessagingChannel = waPilotSendModal.defaultChannel || 'whatsapp';
    const initChannel: MessagingChannel =
      allowed.length > 0 && !allowed.includes(requested) ? allowed[0] : requested;
    setChannel(initChannel);
    setPhone(waPilotSendModal.defaultPhone || '');
    setEmailTo(waPilotSendModal.defaultEmail || '');
    const companyTitle = settings.name || settings.nameEn || 'Click ERP';
    setEmailSubject(
      waPilotSendModal.referenceName
        ? isAr
          ? `${waPilotSendModal.referenceName} — من ${companyTitle}`
          : `${waPilotSendModal.referenceName} — From ${companyTitle}`
        : isAr
        ? `مستند من ${companyTitle}`
        : `Document from ${companyTitle}`
    );
    setRecipientName(waPilotSendModal.defaultRecipientName || '');
    setMessage(
      waPilotSendModal.defaultMessage ||
        (waPilotSendModal.referenceName
          ? isAr
            ? `مرحباً ${waPilotSendModal.defaultRecipientName || ''}، مرفق لكم المستند رقم ${
                waPilotSendModal.referenceName
              } من ${settings.name}.`
            : `Hello ${waPilotSendModal.defaultRecipientName || ''}, please find document ${
                waPilotSendModal.referenceName
              } from ${settings.nameEn || settings.name}.`
          : '')
    );
    const pdfEligible = Boolean(
      waPilotSendModal.printableElementId ||
        waPilotSendModal.printableDoc ||
        (waPilotSendModal.docType &&
          [
            'sales_invoice',
            'pos_invoice',
            'quotation',
            'sales_order',
            'purchase_invoice',
            'purchase_order',
            'payment_entry',
            'work_order',
            'maintenance_visit',
            'reception_booking',
            'client',
            'supplier'
          ].includes(waPilotSendModal.docType))
    );
    setSendMode(initChannel === 'sms' ? 'text' : pdfEligible ? 'doc_pdf' : 'text');
    setCustomFileName('');
    setCustomFileMime('');
    setCustomFileBase64('');
    setSending(false);
    setErrorMsg('');
    setSuccessMsg('');
  }, [waPilotSendModal, isAr, settings.name, settings.nameEn]);

  const phonePreview = useMemo(
    () => normalizePhonePreview(phone, waPilotSettings.defaultCountryCode, waPilotSettings.appendCUs),
    [phone, waPilotSettings.defaultCountryCode, waPilotSettings.appendCUs]
  );

  const isSameAsInstance = useMemo(() => {
    const inst = plainPhoneDigits(getActiveInstancePhone(waPilotSettings));
    return Boolean(inst && phonePreview.digits && inst === phonePreview.digits);
  }, [waPilotSettings, phonePreview.digits]);

  const smsStats = useMemo(() => countSmsSegments(message), [message]);

  const resolvedPrintableDoc = useMemo<PrintableDocData | null>(() => {
    if (!waPilotSendModal?.open) return null;
    if (waPilotSendModal.printableDoc) return waPilotSendModal.printableDoc;

    const raw = waPilotSendModal.docData;
    const dt = waPilotSendModal.docType;
    if (!raw || !dt) return null;

    if (
      (dt === 'sales_invoice' || dt === 'quotation' || dt === 'sales_order') &&
      Array.isArray(raw.items) &&
      typeof raw.clientName === 'string'
    ) {
      return mapSalesInvoiceToPrintable(raw as unknown as Invoice, warehouses, getPaymentMethodLabel);
    }
    if (dt === 'pos_invoice' && typeof raw.posInvoiceNo === 'string') {
      return mapPosInvoiceToPrintable(raw as unknown as PosInvoice, isAr);
    }
    if (
      (dt === 'purchase_invoice' || dt === 'purchase_order') &&
      Array.isArray(raw.items) &&
      typeof raw.supplierName === 'string'
    ) {
      return mapPurchaseBillToPrintable(raw as unknown as PurchaseInvoice, warehouses, suppliers);
    }
    if (dt === 'payment_entry' && typeof raw.paymentNumber === 'string') {
      return mapPaymentVoucherToPrintable(
        raw as unknown as PaymentEntry,
        getPaymentMethodLabel,
        getExpenseCategoryLabel,
        isAr
      );
    }
    if (dt === 'work_order' && typeof raw.workOrderNo === 'string') {
      return mapWorkOrderToPrintable(raw as unknown as WorkOrder, undefined, [], isAr);
    }
    if (dt === 'maintenance_visit' && typeof raw.visitNo === 'string') {
      return mapMaintenanceVisitToPrintable(raw as unknown as MaintenanceVisit, isAr);
    }
    if (dt === 'reception_booking' && typeof raw.bookingNumber === 'string') {
      return mapReceptionBookingToPrintable(raw as unknown as ReceptionBooking, isAr);
    }
    return null;
  }, [
    waPilotSendModal,
    warehouses,
    suppliers,
    getPaymentMethodLabel,
    getExpenseCategoryLabel,
    isAr
  ]);

  const resolvedPrintMeta = useMemo(() => {
    if (!resolvedPrintableDoc) return null;
    const catalogEntry = getPrintDocCatalogEntry(resolvedPrintableDoc.docType);
    const availableFormats = printFormats.filter(pf => pf.docType === resolvedPrintableDoc.docType);
    const found =
      (waPilotSendModal?.printFormatId &&
        availableFormats.find(f => f.id === waPilotSendModal.printFormatId)) ||
      getDefaultPrintFormat(resolvedPrintableDoc.docType) ||
      availableFormats[0];

    const format: PrintFormat = found || {
      id: `fallback-${resolvedPrintableDoc.docType}`,
      docType: resolvedPrintableDoc.docType,
      nameAr: 'النموذج القياسي',
      nameEn: 'Standard Format',
      isDefault: true,
      layoutPreset:
        !isZatcaEnabled && catalogEntry.defaultPreset === 'zatca_bilingual'
          ? 'classic'
          : catalogEntry.defaultPreset,
      paperSize: catalogEntry.defaultPaperSize,
      accentColor: catalogEntry.defaultAccentColor,
      fontScale: 'md',
      headerStyle: 'split',
      showLogo: true,
      showCompanyDetails: true,
      showVatCr: true,
      showQrCode: isZatcaEnabled && catalogEntry.defaultPreset === 'thermal',
      showClientDetails: true,
      showCostCenter: true,
      showWarehouse: true,
      showPaymentMethod: true,
      showItemCode: false,
      showDiscountColumn: true,
      showTaxColumn: !catalogEntry.hideTaxTotals,
      showBankDetails: false,
      showNotes: true,
      showTerms: false,
      showCustomFields: true,
      showSignature: catalogEntry.defaultPreset !== 'thermal',
      createdAt: ''
    };

    const customFieldDefs =
      waPilotSendModal?.customFieldDefs ||
      (catalogEntry.linkedBuildDocTypeKey
        ? getDocTypeConfig(catalogEntry.linkedBuildDocTypeKey).customFields
        : []);

    const captureWidthPx =
      format.layoutPreset === 'thermal' ? 380 : format.paperSize === 'A5' ? 595 : 794;

    return { format, customFieldDefs, captureWidthPx };
  }, [
    resolvedPrintableDoc,
    printFormats,
    waPilotSendModal?.printFormatId,
    waPilotSendModal?.customFieldDefs,
    getDefaultPrintFormat,
    getDocTypeConfig,
    isZatcaEnabled
  ]);

  if (!waPilotSendModal?.open) return null;

  const isWaConfigured = isWhatsAppProviderConfigured(waPilotSettings);
  const isMailConfigured = isEmailConfigured(waPilotSettings);
  const isSmsReady = isSmsConfigured(waPilotSettings);
  const isChannelConfigured =
    channel === 'email' ? isMailConfigured : channel === 'sms' ? isSmsReady : isWaConfigured;

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const b64 = await fileToBase64(file);
      setCustomFileName(file.name);
      setCustomFileMime(file.type || 'application/octet-stream');
      setCustomFileBase64(b64);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to read file');
    }
  };

  const captureDocPdfBase64 = async (): Promise<string | undefined> => {
    const captureEl = printableCaptureRef.current;
    const explicitElId = waPilotSendModal.printableElementId;
    const elId = explicitElId || 'printable-invoice';
    const mountedDomEl = typeof document !== 'undefined' ? document.getElementById(elId) : null;
    const resolvedPaperSize = waPilotSendModal.pdfPaperSize || resolvedPrintMeta?.format.paperSize;
    let fileBase64: string | undefined;

    if (explicitElId && mountedDomEl && mountedDomEl.offsetHeight > 20) {
      try {
        fileBase64 = await captureElementToPdfBase64(mountedDomEl, {
          paperSize: resolvedPaperSize
        });
      } catch {
        fileBase64 = undefined;
      }
    }

    if (!fileBase64 && captureEl && captureEl.offsetHeight > 20) {
      try {
        fileBase64 = await captureElementToPdfBase64(captureEl, {
          paperSize: resolvedPaperSize
        });
      } catch {
        fileBase64 = undefined;
      }
    }

    if (!fileBase64 && mountedDomEl && mountedDomEl.offsetHeight > 20) {
      try {
        fileBase64 = await captureElementToPdfBase64(mountedDomEl, {
          paperSize: resolvedPaperSize
        });
      } catch {
        fileBase64 = undefined;
      }
    }

    if (!fileBase64) {
      fileBase64 = await captureDocumentSummaryPdfBase64({
        companyName: settings.name || settings.nameEn,
        companyLogoUrl: settings.logoUrl || systemSettings.systemLogoUrl,
        receiptLogoUrl: settings.healthcareSettings?.receiptLogoUrl,
        receiptCenterName: settings.healthcareSettings?.receiptCenterName,
        receiptFooterAddress: settings.healthcareSettings?.receiptFooterAddress,
        docType: waPilotSendModal.docType,
        referenceName: waPilotSendModal.referenceName,
        recipientName,
        currency: settings.currencySymbol || settings.currency,
        caption: message.trim(),
        docData: waPilotSendModal.docData || {},
        isAr
      });
    }
    return fileBase64;
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (channel === 'email') {
      if (!emailTo.trim()) {
        setErrorMsg(isAr ? 'يرجى إدخال البريد الإلكتروني للمستلم.' : 'Recipient email is required.');
        return;
      }
      if (!emailSubject.trim()) {
        setErrorMsg(isAr ? 'يرجى إدخال عنوان الرسالة (Subject).' : 'Email subject is required.');
        return;
      }
      if (!message.trim() && sendMode === 'text') {
        setErrorMsg(isAr ? 'يرجى كتابة نص الرسالة.' : 'Message body is required.');
        return;
      }
      if (sendMode === 'file' && !customFileBase64) {
        setErrorMsg(isAr ? 'يرجى اختيار الملف المراد إرفاقه أولاً.' : 'Please attach a file first.');
        return;
      }

      setSending(true);
      try {
        let fileBase64: string | undefined;
        let fileName: string | undefined;
        let mimeType: string | undefined;

        if (sendMode === 'doc_pdf') {
          fileName = `${waPilotSendModal.referenceName || waPilotSendModal.docType || 'document'}.pdf`;
          mimeType = 'application/pdf';
          fileBase64 = await captureDocPdfBase64();
        } else if (sendMode === 'file' && customFileBase64) {
          fileBase64 = customFileBase64;
          fileName = customFileName;
          mimeType = customFileMime || 'application/octet-stream';
        }

        const res = await sendEmailMessage({
          to: emailTo.trim(),
          recipientName: recipientName.trim() || undefined,
          subject: emailSubject.trim(),
          text: message.trim(),
          fileBase64,
          fileName,
          mimeType,
          referenceDocType: waPilotSendModal.docType,
          referenceId: waPilotSendModal.referenceId,
          referenceName: waPilotSendModal.referenceName
        });

        if (res.ok) {
          setSuccessMsg(
            isAr
              ? `تم إرسال البريد الإلكتروني بنجاح${res.log.messageId ? ` — ID: ${res.log.messageId}` : ''}`
              : `Email sent successfully${res.log.messageId ? ` — ID: ${res.log.messageId}` : ''}`
          );
        } else {
          setErrorMsg(
            res.error ||
              (isAr
                ? 'فشل إرسال البريد الإلكتروني. راجع الإعدادات وسجل الرسائل.'
                : 'Failed to send email. Check settings & message logs.')
          );
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unexpected error while sending email');
      } finally {
        setSending(false);
      }
      return;
    }

    if (channel === 'sms') {
      if (!phonePreview.valid) {
        setErrorMsg(
          isAr
            ? 'يرجى إدخال رقم هاتف جوال صحيح (8 إلى 15 رقماً مع رمز الدولة).'
            : phonePreview.error || 'Valid mobile number is required.'
        );
        return;
      }
      if (!message.trim()) {
        setErrorMsg(isAr ? 'يرجى كتابة نص رسالة الـ SMS.' : 'SMS message text is required.');
        return;
      }
      setSending(true);
      try {
        const res = await sendSmsMessage({
          phone: phone.trim(),
          recipientName: recipientName.trim() || undefined,
          message: message.trim(),
          referenceDocType: waPilotSendModal.docType,
          referenceId: waPilotSendModal.referenceId,
          referenceName: waPilotSendModal.referenceName
        });
        if (res.ok) {
          setSuccessMsg(
            isAr
              ? `تم إرسال رسالة SMS بنجاح (${res.log.status})${res.log.messageId ? ` — ID: ${res.log.messageId}` : ''}`
              : `SMS dispatched (${res.log.status})${res.log.messageId ? ` — ID: ${res.log.messageId}` : ''}`
          );
        } else {
          setErrorMsg(
            res.error ||
              (isAr ? 'فشل إرسال رسالة SMS. راجع الإعدادات وسجل الرسائل.' : 'Failed to send SMS.')
          );
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unexpected error while sending SMS');
      } finally {
        setSending(false);
      }
      return;
    }

    // WhatsApp channel
    if (!phonePreview.valid) {
      setErrorMsg(
        isAr
          ? 'يرجى إدخال رقم واتساب صحيح (8 إلى 15 رقماً مع رمز الدولة).'
          : phonePreview.error || 'Valid WhatsApp number is required.'
      );
      return;
    }

    if (isSameAsInstance) {
      setErrorMsg(
        isAr
          ? 'لا يمكن إرسال رسالة واتساب إلى نفس رقم الواتساب المتصل في الإعدادات.'
          : 'Cannot send a WhatsApp message to the same number as the connected instance.'
      );
      return;
    }

    if (!message.trim() && sendMode === 'text') {
      setErrorMsg(isAr ? 'يرجى كتابة نص الرسالة.' : 'Message text is required.');
      return;
    }

    if ((sendMode === 'file' || sendMode === 'image' || sendMode === 'video') && !customFileBase64) {
      setErrorMsg(isAr ? 'يرجى اختيار الملف المراد إرفاقه أولاً.' : 'Please attach a file first.');
      return;
    }

    setSending(true);
    try {
      let mediaType: 'text' | 'image' | 'file' | 'video' = 'text';
      let fileBase64: string | undefined;
      let fileName: string | undefined;
      let mimeType: string | undefined;

      if (sendMode === 'doc_pdf') {
        mediaType = 'file';
        fileName = `${waPilotSendModal.referenceName || waPilotSendModal.docType || 'document'}.pdf`;
        mimeType = 'application/pdf';
        fileBase64 = await captureDocPdfBase64();
      } else if (sendMode !== 'text') {
        mediaType = sendMode;
        fileBase64 = customFileBase64;
        fileName = customFileName;
        mimeType = customFileMime;
      }

      const res = await sendWaPilotMessage({
        phone: phone.trim(),
        recipientName: recipientName.trim() || undefined,
        message: message.trim(),
        mediaType,
        fileBase64,
        fileName,
        mimeType,
        referenceDocType: waPilotSendModal.docType,
        referenceId: waPilotSendModal.referenceId,
        referenceName: waPilotSendModal.referenceName
      });

      if (res.ok) {
        setSuccessMsg(
          isAr
            ? `تم الإرسال بنجاح (${res.log.status})${res.log.messageId ? ` — ID: ${res.log.messageId}` : ''}`
            : `Message dispatched (${res.log.status})${res.log.messageId ? ` — ID: ${res.log.messageId}` : ''}`
        );
      } else {
        setErrorMsg(
          res.error ||
            (isAr
              ? 'فشل الإرسال إلى بوابة واتساب. تم تسجيل المحاولة في سجل الرسائل.'
              : 'Failed to send via WhatsApp gateway. Check Message Logs for details.')
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unexpected error while sending');
    } finally {
      setSending(false);
    }
  };

  const headerBgClass =
    channel === 'email'
      ? 'bg-indigo-50/80 dark:bg-indigo-950/30'
      : channel === 'sms'
      ? 'bg-sky-50/80 dark:bg-sky-950/30'
      : 'bg-emerald-50/70 dark:bg-emerald-950/30';

  const headerIconBg =
    channel === 'email'
      ? 'bg-indigo-600'
      : channel === 'sms'
      ? 'bg-sky-600'
      : 'bg-emerald-600';

  const submitBtnClass =
    channel === 'email'
      ? 'bg-indigo-600 hover:bg-indigo-700'
      : channel === 'sms'
      ? 'bg-sky-600 hover:bg-sky-700'
      : 'bg-emerald-600 hover:bg-emerald-700';

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs overflow-y-auto">
      {/* Off-screen PrintableDocumentView host matching the exact configured print format */}
      {resolvedPrintableDoc && resolvedPrintMeta && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: 0,
            top: 0,
            width: 0,
            height: 0,
            overflow: 'hidden',
            pointerEvents: 'none',
            zIndex: -9999
          }}
        >
          <div
            ref={printableCaptureRef}
            style={{
              width: `${resolvedPrintMeta.captureWidthPx}px`,
              backgroundColor: '#ffffff',
              color: '#0f172a'
            }}
          >
            <PrintableDocumentView
              doc={resolvedPrintableDoc}
              format={resolvedPrintMeta.format}
              settings={settings}
              isAr={isAr}
              formatCurrency={formatCurrency}
              customFieldDefs={resolvedPrintMeta.customFieldDefs}
              elementId="wa-pilot-printable-capture"
              zatcaEnabled={isZatcaEnabled}
            />
          </div>
        </div>
      )}

      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-auto">
        <div className={`flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 ${headerBgClass}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-9 h-9 rounded-xl ${headerIconBg} text-white flex items-center justify-center shrink-0`}>
              {channel === 'email' ? (
                <Mail className="w-5 h-5" />
              ) : channel === 'sms' ? (
                <MessageSquare className="w-5 h-5" />
              ) : (
                <WhatsAppIcon className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {channel === 'email'
                  ? isAr
                    ? 'إرسال عبر البريد الإلكتروني'
                    : 'Send via Email'
                  : channel === 'sms'
                  ? isAr
                    ? 'إرسال رسالة نصية SMS'
                    : 'Send via SMS'
                  : isAr
                  ? 'إرسال عبر واتساب'
                  : 'Send via WhatsApp'}
              </h3>
              {waPilotSendModal.referenceName && (
                <p className="text-[11px] font-mono text-slate-600 dark:text-slate-400 truncate">
                  {waPilotSendModal.referenceName}
                  {recipientName ? ` · ${recipientName}` : ''}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={closeWaPilotSendModal}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/80 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSend} className="p-5 space-y-4">
          {/* Channel Switcher */}
          {(() => {
            const allowedCh = getDocTypeAllowedChannels(waPilotSettings, waPilotSendModal.docType).channels;
            const channelTabs = [
              { id: 'whatsapp' as MessagingChannel, labelAr: 'واتساب', labelEn: 'WhatsApp', icon: WhatsAppIcon, activeCls: 'bg-emerald-600 text-white shadow-xs' },
              { id: 'email' as MessagingChannel, labelAr: 'بريد إلكتروني', labelEn: 'Email', icon: Mail, activeCls: 'bg-indigo-600 text-white shadow-xs' },
              { id: 'sms' as MessagingChannel, labelAr: 'رسالة SMS', labelEn: 'SMS', icon: MessageSquare, activeCls: 'bg-sky-600 text-white shadow-xs' }
            ].filter(ch => allowedCh.includes(ch.id));
            if (channelTabs.length <= 1) return null;
            return (
              <div className={`grid gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/70 ${channelTabs.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                {channelTabs.map(ch => {
                  const Icon = ch.icon;
                  const active = channel === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        const prevChannel = channel;
                        setChannel(ch.id);
                        setErrorMsg('');
                        setSuccessMsg('');
                        const canUseDocPdf = Boolean(
                          waPilotSendModal.printableElementId ||
                            waPilotSendModal.printableDoc ||
                            waPilotSendModal.docType
                        );
                        if (ch.id === 'sms') {
                          setSendMode('text');
                        } else if (
                          sendMode === 'image' ||
                          sendMode === 'video' ||
                          (prevChannel === 'sms' && canUseDocPdf)
                        ) {
                          setSendMode(canUseDocPdf ? 'doc_pdf' : 'text');
                        }
                      }}
                      className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                        active
                          ? ch.activeCls
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{isAr ? ch.labelAr : ch.labelEn}</span>
                    </button>
                  );
                })}
              </div>
            );
          })()}

          {!isChannelConfigured && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {channel === 'email'
                    ? isAr
                      ? 'تنبيه: يرجى تفعيل وإعداد بوابة البريد الإلكتروني (SMTP / Resend / SendGrid) في الإعدادات.'
                      : 'Note: Enable & configure Email gateway in Messaging Settings before sending.'
                    : channel === 'sms'
                    ? isAr
                      ? 'تنبيه: يرجى تفعيل وإعداد بوابة رسائل SMS (Twilio / Unifonic / Taqnyat) في الإعدادات.'
                      : 'Note: Enable & configure SMS gateway in Messaging Settings before sending.'
                    : isAr
                    ? 'تنبيه: يرجى تفعيل الربط وإدخال بيانات البوابة في إعدادات واتساب.'
                    : 'Note: Configure WhatsApp settings before live sending.'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  closeWaPilotSendModal();
                  setWaPilotSubTab('settings');
                  setActiveTab('wa_pilot');
                }}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>{isAr ? 'الإعدادات' : 'Settings'}</span>
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-start gap-2 text-xs text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {channel === 'email' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'البريد الإلكتروني للمستلم *' : 'Recipient Email *'}
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    value={emailTo}
                    onChange={e => setEmailTo(e.target.value)}
                    placeholder="client@company.com"
                    className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'اسم المستلم (اختياري)' : 'Recipient Name (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={e => setRecipientName(e.target.value)}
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
                  value={emailSubject}
                  onChange={e => setEmailSubject(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'المرفقات' : 'Attachment Mode'}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'text', labelAr: 'نص فقط', labelEn: 'Text Only', icon: Mail },
                    ...(waPilotSendModal.docType
                      ? [{ id: 'doc_pdf', labelAr: 'إرفاق المستند PDF', labelEn: 'Attach Doc PDF', icon: FileText }]
                      : []),
                    { id: 'file', labelAr: 'ملف مرفق', labelEn: 'Attach File', icon: Paperclip }
                  ].map(opt => {
                    const IconComp = opt.icon;
                    const active = sendMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSendMode(opt.id as typeof sendMode)}
                        className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-semibold border transition-colors ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <IconComp className="w-3.5 h-3.5" />
                        <span>{isAr ? opt.labelAr : opt.labelEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {sendMode === 'file' && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-300 dark:border-slate-700">
                  <label className="flex items-center justify-between gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                    <span className="truncate font-medium">
                      {customFileName || (isAr ? 'اختر ملفاً للإرفاق بالبريد...' : 'Choose file to attach...')}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold shrink-0">
                      {isAr ? 'استعراض' : 'Browse'}
                    </span>
                    <input type="file" accept="*/*" onChange={handleFilePick} className="hidden" />
                  </label>
                </div>
              )}
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {channel === 'sms'
                    ? isAr
                      ? 'رقم الجوال المستلم (SMS) *'
                      : 'Recipient Mobile (SMS) *'
                    : isAr
                    ? 'رقم الواتساب المستلم *'
                    : 'Recipient WhatsApp Phone *'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="01012345678 / 201012345678"
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
                {phone.trim() && (
                  <p
                    className={`text-[11px] mt-1 font-mono ${
                      !phonePreview.valid || (channel === 'whatsapp' && isSameAsInstance)
                        ? 'text-rose-600'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {channel === 'whatsapp' && isSameAsInstance
                      ? isAr
                        ? 'تحذير: نفس رقم الجهاز المرسل'
                        : 'Matches own instance number'
                      : phonePreview.valid
                      ? channel === 'sms'
                        ? `+${phonePreview.digits}`
                        : `Chat ID: ${phonePreview.chatId}`
                      : isAr
                      ? 'رقم غير مكتمل'
                      : phonePreview.error}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'اسم المستلم (اختياري)' : 'Recipient Name (Optional)'}
                </label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={e => setRecipientName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          )}

          {channel === 'whatsapp' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'نوع الرسالة والمرفق' : 'Message & Attachment Mode'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {[
                    { id: 'text', labelAr: 'نص فقط', labelEn: 'Text', icon: WhatsAppIcon },
                    ...(waPilotSendModal.docType
                      ? [{ id: 'doc_pdf', labelAr: 'PDF المستند', labelEn: 'Doc PDF', icon: FileText }]
                      : []),
                    { id: 'file', labelAr: 'ملف', labelEn: 'File', icon: Paperclip },
                    { id: 'image', labelAr: 'صورة', labelEn: 'Image', icon: ImageIcon },
                    { id: 'video', labelAr: 'فيديو', labelEn: 'Video', icon: Video }
                  ].map(opt => {
                    const IconComp = opt.icon;
                    const active = sendMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSendMode(opt.id as typeof sendMode)}
                        className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-semibold border transition-colors ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <IconComp className="w-3.5 h-3.5" />
                        <span>{isAr ? opt.labelAr : opt.labelEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {(sendMode === 'file' || sendMode === 'image' || sendMode === 'video') && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-300 dark:border-slate-700">
                  <label className="flex items-center justify-between gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                    <span className="truncate font-medium">
                      {customFileName || (isAr ? 'اختر ملفاً للإرفاق...' : 'Choose file to attach...')}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold shrink-0">
                      {isAr ? 'استعراض' : 'Browse'}
                    </span>
                    <input
                      type="file"
                      accept={
                        sendMode === 'image'
                          ? 'image/*'
                          : sendMode === 'video'
                          ? 'video/*'
                          : '*/*'
                      }
                      onChange={handleFilePick}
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
                {channel === 'sms'
                  ? isAr
                    ? 'نص رسالة SMS *'
                    : 'SMS Message Text *'
                  : sendMode === 'text'
                  ? isAr
                    ? 'نص الرسالة *'
                    : 'Message Text *'
                  : isAr
                  ? 'نص الرسالة / التعليق المصاحب للمرفق'
                  : 'Message Body / Attachment Caption'}
              </label>
              {channel === 'sms' && (
                <span className="text-[11px] font-mono text-sky-700 dark:text-sky-400">
                  {smsStats.length} {isAr ? 'حرف' : 'chars'} · {smsStats.segments} SMS ({smsStats.isUnicode ? 'Unicode' : 'GSM-7'})
                </span>
              )}
            </div>
            <textarea
              rows={channel === 'sms' ? 3 : 4}
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder={
                channel === 'email'
                  ? isAr
                    ? 'اكتب محتوى رسالة البريد الإلكتروني هنا...'
                    : 'Type your email message...'
                  : channel === 'sms'
                  ? isAr
                    ? 'اكتب نص رسالة الـ SMS هنا...'
                    : 'Type your SMS message...'
                  : isAr
                  ? 'اكتب نص رسالة الواتساب هنا...'
                  : 'Type your WhatsApp message...'
              }
              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={closeWaPilotSendModal}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              {isAr ? 'إغلاق' : 'Close'}
            </button>
            <button
              type="submit"
              disabled={sending}
              className={`inline-flex items-center gap-1.5 px-4 py-2 disabled:opacity-60 text-white text-xs font-semibold rounded-xl transition-colors ${submitBtnClass}`}
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>
                {sending
                  ? isAr
                    ? 'جارٍ الإرسال...'
                    : 'Sending...'
                  : channel === 'email'
                  ? isAr
                    ? 'إرسال إيميل'
                    : 'Send Email'
                  : channel === 'sms'
                  ? isAr
                    ? 'إرسال SMS'
                    : 'Send SMS'
                  : isAr
                  ? 'إرسال واتساب'
                  : 'Send WhatsApp'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
