import {
  ActivityLog,
  BiometricSyncLog,
  EmployeeExpenseClaim,
  ErpNotification,
  ErpNotificationCategory,
  ErpNotificationSeverity,
  HrLeaveRequest,
  InventoryItem,
  Invoice,
  MaintenanceIssue,
  NotificationPreferences,
  Project,
  PurchaseInvoice,
  ReceptionBooking,
  SystemSettings,
  WaPilotMessageLog
} from '../types/erp';

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  enableSystemNotification: true,
  openDocuments: [
    'sales_invoice',
    'purchase_invoice',
    'leave_request',
    'maintenance_issue',
    'reception_booking'
  ],
  enableEmailNotifications: true,
  emailNotificationTypes: {
    alert: true,
    assignment: true,
    energyPoint: false,
    mention: true,
    share: false
  },
  emailThreadsOnAssignedDocument: true,
  eventReminders: true,
  enableToasts: true,
  enableSound: true,
  enableDesktopPush: false,
  categories: {
    finance: true,
    selling: true,
    buying: true,
    stock: true,
    hr: true,
    healthcare: true,
    maintenance: true,
    projects: true,
    system: true
  }
};

export interface OpenDocumentOption {
  key: string;
  labelAr: string;
  labelEn: string;
  moduleKey: string;
}

export const OPEN_DOCUMENT_OPTIONS: OpenDocumentOption[] = [
  { key: 'sales_invoice', labelAr: 'فاتورة مبيعات', labelEn: 'Sales Invoice', moduleKey: 'selling' },
  { key: 'quotation', labelAr: 'عرض سعر', labelEn: 'Quotation', moduleKey: 'selling' },
  { key: 'sales_order', labelAr: 'أمر بيع', labelEn: 'Sales Order', moduleKey: 'selling' },
  { key: 'purchase_invoice', labelAr: 'فاتورة مشتريات', labelEn: 'Purchase Invoice', moduleKey: 'buying' },
  { key: 'purchase_order', labelAr: 'أمر شراء', labelEn: 'Purchase Order', moduleKey: 'buying' },
  { key: 'journal_entry', labelAr: 'قيد يومية', labelEn: 'Journal Entry', moduleKey: 'accounting' },
  { key: 'payment_entry', labelAr: 'سند قبض / صرف', labelEn: 'Payment Entry', moduleKey: 'accounting' },
  { key: 'stock_reconciliation', labelAr: 'جرد مخزون', labelEn: 'Stock Reconciliation', moduleKey: 'stock' },
  { key: 'leave_request', labelAr: 'طلب إجازة', labelEn: 'Leave Request', moduleKey: 'hr' },
  { key: 'expense_claim', labelAr: 'مطالبة مصروف موظف', labelEn: 'Expense Claim', moduleKey: 'hr' },
  { key: 'maintenance_issue', labelAr: 'بلاغ صيانة', labelEn: 'Maintenance Issue', moduleKey: 'maintenance' },
  { key: 'reception_booking', labelAr: 'حجز استقبال', labelEn: 'Reception Booking', moduleKey: 'healthcare' },
  { key: 'work_order', labelAr: 'أمر تصنيع', labelEn: 'Work Order', moduleKey: 'manufacturing' },
  { key: 'project_task', labelAr: 'مهمة مشروع', labelEn: 'Project Task', moduleKey: 'projects' }
];

export const NOTIFICATION_CATEGORY_LABELS: Record<
  ErpNotificationCategory,
  { ar: string; en: string }
> = {
  finance: { ar: 'المالية والمحاسبة', en: 'Accounting & Finance' },
  selling: { ar: 'المبيعات والعملاء', en: 'Selling & Invoices' },
  buying: { ar: 'المشتريات والموردون', en: 'Buying & Suppliers' },
  stock: { ar: 'المخزون ونواقص الأصناف', en: 'Stock & Low Inventory' },
  hr: { ar: 'الموارد البشرية والبصمة', en: 'HR & Biometric' },
  healthcare: { ar: 'العيادات والاستقبال', en: 'Healthcare Reception' },
  maintenance: { ar: 'الصيانة والأعطال', en: 'Maintenance & Issues' },
  projects: { ar: 'المشاريع والعقود', en: 'Projects & Contracts' },
  system: { ar: 'النظام والرسائل', en: 'System & Messaging' }
};

export const normalizeNotificationPreferences = (
  raw?: Partial<NotificationPreferences> | null
): NotificationPreferences => {
  return {
    enableSystemNotification:
      raw?.enableSystemNotification ?? DEFAULT_NOTIFICATION_PREFERENCES.enableSystemNotification,
    openDocuments: Array.isArray(raw?.openDocuments)
      ? raw.openDocuments
      : [...DEFAULT_NOTIFICATION_PREFERENCES.openDocuments],
    enableEmailNotifications:
      raw?.enableEmailNotifications ?? DEFAULT_NOTIFICATION_PREFERENCES.enableEmailNotifications,
    emailNotificationTypes: {
      ...DEFAULT_NOTIFICATION_PREFERENCES.emailNotificationTypes,
      ...(raw?.emailNotificationTypes || {})
    },
    emailThreadsOnAssignedDocument:
      raw?.emailThreadsOnAssignedDocument ?? DEFAULT_NOTIFICATION_PREFERENCES.emailThreadsOnAssignedDocument,
    eventReminders: raw?.eventReminders ?? DEFAULT_NOTIFICATION_PREFERENCES.eventReminders,
    enableToasts: raw?.enableToasts ?? DEFAULT_NOTIFICATION_PREFERENCES.enableToasts,
    enableSound: raw?.enableSound ?? DEFAULT_NOTIFICATION_PREFERENCES.enableSound,
    enableDesktopPush: raw?.enableDesktopPush ?? DEFAULT_NOTIFICATION_PREFERENCES.enableDesktopPush,
    categories: {
      ...DEFAULT_NOTIFICATION_PREFERENCES.categories,
      ...(raw?.categories || {})
    }
  };
};

export const playNotificationSound = (severity: ErpNotificationSeverity = 'info'): void => {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.connect(ctx.destination);

    const freqs =
      severity === 'urgent'
        ? [784, 659, 784]
        : severity === 'warning'
        ? [587.33, 659.25]
        : severity === 'success'
        ? [523.25, 659.25, 783.99]
        : [587.33, 880];

    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const noteStart = now + idx * 0.085;
      const noteEnd = noteStart + 0.14;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, noteStart);
      gain.gain.setValueAtTime(0.0001, noteStart);
      gain.gain.exponentialRampToValueAtTime(0.045, noteStart + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteEnd);
      osc.connect(gain);
      osc.start(noteStart);
      osc.stop(noteEnd + 0.01);
    });

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 600);
  } catch {
    // Ignore audio context errors when browser autoplay blocks sound
  }
};

export const formatNotificationRelativeTime = (
  isoDate: string,
  language: 'ar' | 'en'
): string => {
  const ts = Date.parse(isoDate);
  if (!Number.isFinite(ts)) return isoDate;
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return language === 'ar' ? 'الآن' : 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) {
    return language === 'ar' ? `منذ ${mins} د` : `${mins}m ago`;
  }
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    return language === 'ar' ? `منذ ${hours} س` : `${hours}h ago`;
  }
  const days = Math.floor(hours / 24);
  if (days < 30) {
    return language === 'ar' ? `منذ ${days} ي` : `${days}d ago`;
  }
  return isoDate.slice(0, 10);
};

const parseYmdDaysDiff = (ymd?: string): number | null => {
  if (!ymd) return null;
  const match = ymd.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

export interface LiveAlertBuilderInput {
  companyId: string;
  currencySymbol: string;
  systemSettings: SystemSettings;
  inventory: InventoryItem[];
  invoices: Invoice[];
  purchaseInvoices: PurchaseInvoice[];
  hrLeaveRequests: HrLeaveRequest[];
  employeeExpenseClaims: EmployeeExpenseClaim[];
  biometricSyncLogs: BiometricSyncLog[];
  maintenanceIssues: MaintenanceIssue[];
  receptionBookings: ReceptionBooking[];
  projects: Project[];
  waPilotLogs: WaPilotMessageLog[];
  eventReminders?: boolean;
  openDocuments?: string[];
}

export const buildLiveErpAlerts = (input: LiveAlertBuilderInput): ErpNotification[] => {
  const alerts: ErpNotification[] = [];
  const { companyId, currencySymbol, systemSettings } = input;
  const eventRemindersEnabled = input.eventReminders !== false;
  const openDocSet = new Set(input.openDocuments || DEFAULT_NOTIFICATION_PREFERENCES.openDocuments);
  const fmtMoney = (n: number) =>
    `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n)} ${currencySymbol}`;

  // 1. Low Stock / Out of Stock Inventory Alerts
  if (systemSettings.globalLowStockAlerts !== false) {
    const lowStockItems = input.inventory
      .filter(it => it.type !== 'service' && it.isActive !== false && it.stockQuantity <= (it.minStockAlert ?? 0))
      .sort((a, b) => a.stockQuantity - b.stockQuantity)
      .slice(0, 12);

    for (const item of lowStockItems) {
      const isOut = item.stockQuantity <= 0;
      alerts.push({
        id: `live-stock-${item.id}`,
        companyId,
        titleAr: isOut ? `نفاد مخزون: ${item.name}` : `مخزون منخفض: ${item.name}`,
        titleEn: isOut ? `Out of stock: ${item.name}` : `Low stock: ${item.name}`,
        messageAr: isOut
          ? `الرصيد الحالي 0 ${item.unit || 'وحدة'} (حد التنبيه ${item.minStockAlert})`
          : `المتوفر ${item.stockQuantity} ${item.unit || 'وحدة'} من حد أدنى ${item.minStockAlert}`,
        messageEn: isOut
          ? `Current qty is 0 ${item.unit || 'units'} (min threshold ${item.minStockAlert})`
          : `${item.stockQuantity} ${item.unit || 'units'} remaining (min threshold ${item.minStockAlert})`,
        category: 'stock',
        severity: isOut ? 'urgent' : 'warning',
        targetTab: 'stock',
        targetSubTab: 'catalog',
        moduleKey: 'stock',
        refNumber: item.sku,
        createdAt: new Date().toISOString(),
        isLiveAlert: true
      });
    }
  }

  // 2. Overdue & Due-Soon Sales Invoices (and tracked Open Quotations/Sales Orders if configured)
  const dueSalesInvoices = input.invoices
    .filter(inv => {
      if (inv.type !== 'invoice' || inv.status === 'cancelled' || inv.status === 'paid' || inv.isReturn) {
        return false;
      }
      const remaining = (inv.grandTotal || 0) - (inv.amountPaid || 0);
      if (remaining <= 0.01) return false;
      const days = parseYmdDaysDiff(inv.dueDate);
      const isOverdue = inv.status === 'overdue' || (days !== null && days < 0);
      if (isOverdue) return true;
      return eventRemindersEnabled && days !== null && days <= 3;
    })
    .slice(0, 10);

  if (openDocSet.has('quotation')) {
    input.invoices
      .filter(inv => inv.type === 'quote' && (inv.status === 'draft' || inv.status === 'sent'))
      .slice(0, 6)
      .forEach(quote => {
        alerts.push({
          id: `live-quote-${quote.id}`,
          companyId,
          titleAr: `عرض سعر مفتوح: ${quote.number}`,
          titleEn: `Open Quotation: ${quote.number}`,
          messageAr: `${quote.clientName} · ${fmtMoney(quote.grandTotal)}`,
          messageEn: `${quote.clientName} · ${fmtMoney(quote.grandTotal)}`,
          category: 'selling',
          severity: 'info',
          targetTab: 'selling',
          targetSubTab: 'quotes',
          moduleKey: 'selling',
          refNumber: quote.number,
          createdAt: quote.createdAt || new Date().toISOString(),
          isLiveAlert: true
        });
      });
  }

  if (openDocSet.has('sales_order')) {
    input.invoices
      .filter(inv => inv.type === 'sales_order' && inv.status !== 'cancelled' && inv.status !== 'paid')
      .slice(0, 6)
      .forEach(ord => {
        alerts.push({
          id: `live-sord-${ord.id}`,
          companyId,
          titleAr: `أمر بيع قيد المتابعة: ${ord.number}`,
          titleEn: `Open Sales Order: ${ord.number}`,
          messageAr: `${ord.clientName} · ${fmtMoney(ord.grandTotal)}`,
          messageEn: `${ord.clientName} · ${fmtMoney(ord.grandTotal)}`,
          category: 'selling',
          severity: 'info',
          targetTab: 'selling',
          targetSubTab: 'orders',
          moduleKey: 'selling',
          refNumber: ord.number,
          createdAt: ord.createdAt || new Date().toISOString(),
          isLiveAlert: true
        });
      });
  }

  for (const inv of dueSalesInvoices) {
    const remaining = Math.max(0, (inv.grandTotal || 0) - (inv.amountPaid || 0));
    const days = parseYmdDaysDiff(inv.dueDate);
    const isOverdue = inv.status === 'overdue' || (days !== null && days < 0);
    alerts.push({
      id: `live-sinv-${inv.id}`,
      companyId,
      titleAr: isOverdue ? `فاتورة مبيعات متأخرة: ${inv.number}` : `فاتورة مبيعات تستحق قريباً: ${inv.number}`,
      titleEn: isOverdue ? `Overdue Sales Invoice: ${inv.number}` : `Due Soon Invoice: ${inv.number}`,
      messageAr: `العميل ${inv.clientName} · المتبقي ${fmtMoney(remaining)} · الاستحقاق ${inv.dueDate}`,
      messageEn: `${inv.clientName} · Remaining ${fmtMoney(remaining)} · Due ${inv.dueDate}`,
      category: 'selling',
      severity: isOverdue ? 'urgent' : 'warning',
      targetTab: 'selling',
      targetSubTab: 'invoices',
      moduleKey: 'selling',
      refNumber: inv.number,
      createdAt: inv.createdAt || new Date().toISOString(),
      isLiveAlert: true
    });
  }

  // 3. Overdue & Due-Soon Purchase Bills
  const duePurchaseBills = input.purchaseInvoices
    .filter(bill => {
      if (bill.docType === 'purchase_order' || bill.status === 'cancelled' || bill.status === 'paid' || bill.isReturn) {
        return false;
      }
      const remaining = (bill.grandTotal || 0) - (bill.amountPaid || 0);
      if (remaining <= 0.01) return false;
      const days = parseYmdDaysDiff(bill.dueDate);
      const isOverdue = days !== null && days < 0;
      if (isOverdue) return true;
      return eventRemindersEnabled && days !== null && days <= 3;
    })
    .slice(0, 10);

  if (openDocSet.has('purchase_order')) {
    input.purchaseInvoices
      .filter(po => po.docType === 'purchase_order' && (po.status === 'draft' || po.status === 'submitted'))
      .slice(0, 6)
      .forEach(po => {
        alerts.push({
          id: `live-po-${po.id}`,
          companyId,
          titleAr: `أمر شراء مفتوح: ${po.billNumber}`,
          titleEn: `Open Purchase Order: ${po.billNumber}`,
          messageAr: `${po.supplierName} · ${fmtMoney(po.grandTotal)}`,
          messageEn: `${po.supplierName} · ${fmtMoney(po.grandTotal)}`,
          category: 'buying',
          severity: 'info',
          targetTab: 'buying',
          targetSubTab: 'orders',
          moduleKey: 'buying',
          refNumber: po.billNumber,
          createdAt: po.createdAt || new Date().toISOString(),
          isLiveAlert: true
        });
      });
  }

  for (const bill of duePurchaseBills) {
    const remaining = Math.max(0, (bill.grandTotal || 0) - (bill.amountPaid || 0));
    const days = parseYmdDaysDiff(bill.dueDate);
    const isOverdue = days !== null && days < 0;
    alerts.push({
      id: `live-pinv-${bill.id}`,
      companyId,
      titleAr: isOverdue ? `فاتورة مورد متأخرة: ${bill.billNumber}` : `فاتورة مورد تستحق قريباً: ${bill.billNumber}`,
      titleEn: isOverdue ? `Overdue Supplier Bill: ${bill.billNumber}` : `Due Soon Supplier Bill: ${bill.billNumber}`,
      messageAr: `المورد ${bill.supplierName} · المتبقي ${fmtMoney(remaining)} · الاستحقاق ${bill.dueDate}`,
      messageEn: `${bill.supplierName} · Remaining ${fmtMoney(remaining)} · Due ${bill.dueDate}`,
      category: 'buying',
      severity: isOverdue ? 'urgent' : 'warning',
      targetTab: 'buying',
      targetSubTab: 'invoices',
      moduleKey: 'buying',
      refNumber: bill.billNumber,
      createdAt: bill.createdAt || new Date().toISOString(),
      isLiveAlert: true
    });
  }

  // 4. Pending HR Leave Requests & Expense Claims + Biometric Sync Issues
  input.hrLeaveRequests
    .filter(req => req.status === 'pending')
    .slice(0, 8)
    .forEach(req => {
      alerts.push({
        id: `live-hr-leave-${req.id}`,
        companyId,
        titleAr: `طلب إجازة بانتظار الاعتماد: ${req.employeeName}`,
        titleEn: `Pending Leave Request: ${req.employeeName}`,
        messageAr: `${req.days} أيام (${req.fromDate} إلى ${req.toDate})`,
        messageEn: `${req.days} days (${req.fromDate} to ${req.toDate})`,
        category: 'hr',
        severity: 'warning',
        targetTab: 'hr',
        targetSubTab: 'leaves',
        moduleKey: 'hr',
        createdAt: req.createdAt || new Date().toISOString(),
        isLiveAlert: true
      });
    });

  input.employeeExpenseClaims
    .filter(claim => claim.status === 'draft')
    .slice(0, 6)
    .forEach(claim => {
      alerts.push({
        id: `live-hr-claim-${claim.id}`,
        companyId,
        titleAr: `مطالبة مصروف موظف مسودة: ${claim.claimNumber}`,
        titleEn: `Draft Employee Expense Claim: ${claim.claimNumber}`,
        messageAr: `${claim.employeeName} · ${fmtMoney(claim.amount)}`,
        messageEn: `${claim.employeeName} · ${fmtMoney(claim.amount)}`,
        category: 'hr',
        severity: 'info',
        targetTab: 'hr',
        targetSubTab: 'expenses',
        moduleKey: 'hr',
        refNumber: claim.claimNumber,
        createdAt: claim.createdAt || new Date().toISOString(),
        isLiveAlert: true
      });
    });

  const latestBiometricLog = input.biometricSyncLogs[0];
  if (latestBiometricLog && (latestBiometricLog.status === 'error' || latestBiometricLog.status === 'partial')) {
    alerts.push({
      id: `live-hr-bio-${latestBiometricLog.id}`,
      companyId,
      titleAr:
        latestBiometricLog.status === 'error'
          ? `فشل مزامنة جهاز البصمة: ${latestBiometricLog.deviceName}`
          : `تنبيه مزامنة البصمة: ${latestBiometricLog.deviceName}`,
      titleEn:
        latestBiometricLog.status === 'error'
          ? `Biometric Sync Failed: ${latestBiometricLog.deviceName}`
          : `Biometric Sync Partial: ${latestBiometricLog.deviceName}`,
      messageAr: latestBiometricLog.message,
      messageEn: latestBiometricLog.message,
      category: 'hr',
      severity: latestBiometricLog.status === 'error' ? 'urgent' : 'warning',
      targetTab: 'hr',
      targetSubTab: 'attendance',
      moduleKey: 'hr',
      createdAt: latestBiometricLog.timestamp || new Date().toISOString(),
      isLiveAlert: true
    });
  }

  // 5. Open / Critical Maintenance Issues
  input.maintenanceIssues
    .filter(issue => issue.status === 'open' || issue.status === 'in_progress')
    .slice(0, 8)
    .forEach(issue => {
      const isUrgent = issue.priority === 'critical' || issue.priority === 'high';
      alerts.push({
        id: `live-mnt-${issue.id}`,
        companyId,
        titleAr: `بلاغ صيانة مفتوح: ${issue.subject}`,
        titleEn: `Open Maintenance Issue: ${issue.subject}`,
        messageAr: `${issue.assetName} · ${issue.customerName || issue.reportedBy}`,
        messageEn: `${issue.assetName} · ${issue.customerName || issue.reportedBy}`,
        category: 'maintenance',
        severity: isUrgent ? 'urgent' : 'warning',
        targetTab: 'maintenance',
        targetSubTab: 'issues',
        moduleKey: 'maintenance',
        refNumber: issue.issueNo,
        createdAt: issue.createdAt || new Date().toISOString(),
        isLiveAlert: true
      });
    });

  // 6. Unpaid / Partly Paid Healthcare Reception Bookings
  input.receptionBookings
    .filter(b => b.status === 'Unpaid' || b.status === 'Partly Paid')
    .slice(0, 8)
    .forEach(booking => {
      alerts.push({
        id: `live-hc-${booking.id}`,
        companyId,
        titleAr: `حجز استقبال غير مسدد بالكامل: ${booking.bookingNumber}`,
        titleEn: `Unpaid Reception Booking: ${booking.bookingNumber}`,
        messageAr: `${booking.patientName} · المتبقي ${fmtMoney(booking.outstandingAmount)}`,
        messageEn: `${booking.patientName} · Outstanding ${fmtMoney(booking.outstandingAmount)}`,
        category: 'healthcare',
        severity: booking.status === 'Unpaid' ? 'warning' : 'info',
        targetTab: 'healthcare',
        targetSubTab: 'reception',
        moduleKey: 'healthcare',
        refNumber: booking.bookingNumber,
        createdAt: booking.createdAt || new Date().toISOString(),
        isLiveAlert: true
      });
    });

  // 7. Approaching / Overdue Project Deadlines
  if (eventRemindersEnabled) {
    input.projects
      .filter(p => {
        if (p.status === 'completed' || p.status === 'on_hold') return false;
        const days = parseYmdDaysDiff(p.deadline);
        return days !== null && days <= 3;
      })
      .slice(0, 6)
      .forEach(proj => {
        const days = parseYmdDaysDiff(proj.deadline);
        const isOverdue = days !== null && days < 0;
        alerts.push({
          id: `live-proj-${proj.id}`,
          companyId,
          titleAr: isOverdue ? `تجاوز موعد تسليم مشروع: ${proj.title}` : `موعد تسليم مشروع قريب: ${proj.title}`,
          titleEn: isOverdue ? `Project Deadline Overdue: ${proj.title}` : `Project Deadline Soon: ${proj.title}`,
          messageAr: `تاريخ التسليم ${proj.deadline} · نسبة الإنجاز ${proj.progressPercent}%`,
          messageEn: `Deadline ${proj.deadline} · Progress ${proj.progressPercent}%`,
          category: 'projects',
          severity: isOverdue ? 'urgent' : 'warning',
          targetTab: 'projects',
          targetSubTab: 'projects',
          moduleKey: 'projects',
          createdAt: new Date().toISOString(),
          isLiveAlert: true
        });
      });
  }

  // 8. Recent Failed Messaging Logs (WhatsApp / Email / SMS)
  const cutoffMs = Date.now() - 48 * 60 * 60 * 1000;
  input.waPilotLogs
    .filter(log => log.status === 'Failed' && Date.parse(log.createdAt) >= cutoffMs)
    .slice(0, 5)
    .forEach(log => {
      alerts.push({
        id: `live-msg-${log.id}`,
        companyId,
        titleAr: `تعذر إرسال رسالة إلى ${log.recipientName || log.phoneNumber}`,
        titleEn: `Message delivery failed: ${log.recipientName || log.phoneNumber}`,
        messageAr: log.errorMessage || log.text.slice(0, 80),
        messageEn: log.errorMessage || log.text.slice(0, 80),
        category: 'system',
        severity: 'warning',
        targetTab: 'wa_pilot',
        targetSubTab: 'logs',
        moduleKey: 'wa_pilot',
        refNumber: log.referenceName,
        createdAt: log.createdAt,
        isLiveAlert: true
      });
    });

  return alerts;
};

export const mapActivityLogToNotificationMeta = (
  logType: ActivityLog['type'],
  action: string
): {
  category: ErpNotificationCategory;
  severity: ErpNotificationSeverity;
  targetTab: string;
  targetSubTab?: string;
  moduleKey: string;
} => {
  const lower = action.toLowerCase();
  const isFailure =
    action.includes('فشل') ||
    action.includes('حذف') ||
    action.includes('إلغاء') ||
    lower.includes('error') ||
    lower.includes('cancel') ||
    lower.includes('delete');
  const severity: ErpNotificationSeverity = isFailure ? 'warning' : 'success';

  switch (logType) {
    case 'invoice':
      return { category: 'selling', severity, targetTab: 'selling', targetSubTab: 'invoices', moduleKey: 'selling' };
    case 'client':
      return { category: 'selling', severity, targetTab: 'selling', targetSubTab: 'clients', moduleKey: 'selling' };
    case 'purchase':
      return { category: 'buying', severity, targetTab: 'buying', targetSubTab: 'invoices', moduleKey: 'buying' };
    case 'stock':
      return { category: 'stock', severity, targetTab: 'stock', targetSubTab: 'catalog', moduleKey: 'stock' };
    case 'journal':
    case 'payment':
    case 'asset':
    case 'cost_center':
      return {
        category: 'finance',
        severity,
        targetTab: 'accounting',
        targetSubTab: logType === 'payment' ? 'payments' : logType === 'asset' ? 'assets' : 'journals',
        moduleKey: 'accounting'
      };
    case 'project':
    case 'task':
    case 'contract':
    case 'certificate':
      return {
        category: 'projects',
        severity,
        targetTab: 'projects',
        targetSubTab:
          logType === 'contract'
            ? 'contracts'
            : logType === 'certificate'
            ? 'certificates'
            : logType === 'task'
            ? 'tasks'
            : 'projects',
        moduleKey: 'projects'
      };
    case 'healthcare':
      return { category: 'healthcare', severity, targetTab: 'healthcare', targetSubTab: 'reception', moduleKey: 'healthcare' };
    case 'user':
      return { category: 'system', severity, targetTab: 'users', moduleKey: 'users' };
    case 'build':
      return { category: 'system', severity, targetTab: 'build', moduleKey: 'build' };
    case 'zatca':
      return { category: 'finance', severity, targetTab: 'zatca', targetSubTab: 'invoices', moduleKey: 'zatca' };
    case 'company':
    case 'branch':
    default:
      return { category: 'system', severity, targetTab: 'dashboard', moduleKey: 'dashboard' };
  }
};
