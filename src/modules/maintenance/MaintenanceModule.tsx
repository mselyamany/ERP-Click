import React, { useEffect, useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  MaintenanceSchedule,
  MaintenanceVisit,
  MaintenanceIssue,
  MaintenanceType,
  MaintenancePeriodicity,
  MaintenancePriority,
  MaintenanceVisitStatus,
  MaintenanceIssueStatus,
  MaintenanceIssueResponsibility,
  InvoiceItem,
  TaxDiscountLevel,
  TaxMode,
  InvoiceDiscountType,
  Invoice,
  AttachmentItem
} from '../../types/erp';
import { calculateDocumentTotals } from '../../utils/invoiceMath';
import { AttachmentsField } from '../../components/Common/AttachmentsField';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { NumericInput } from '../../components/Common/NumericInput';
import { PartySearchSelect } from '../../components/Common/PartySearchSelect';
import { RecordPaymentModal } from '../../components/Common/RecordPaymentModal';
import { ModuleSettingsPanel } from '../../components/Common/ModuleSettingsPanel';
import {
  ReportDateRangeFilter,
  isDateInRange,
  formatReportPeriodLabel
} from '../../components/Common/ReportDateRangeFilter';
import { DocumentPrintModal } from '../../components/Common/DocumentPrintModal';
import { SendActionMenu } from '../../components/Common/SendActionMenu';
import { ModuleSubTabsBar } from '../../components/Common/ModuleSubTabsBar';
import { mapMaintenanceVisitToPrintable } from '../../utils/printableDocMappers';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';
import {
  CalendarClock,
  Wrench,
  AlertTriangle,
  BarChart3,
  Plus,
  Search,
  CheckCircle2,
  Coins,
  Trash2,
  X,
  Printer,
  ShieldCheck,
  ArrowRightLeft,
  Settings,
  Receipt,
  CreditCard,
  AlertCircle
} from 'lucide-react';

export const MaintenanceModule: React.FC = () => {
  const {
    maintenanceSchedules,
    addMaintenanceSchedule,
    updateMaintenanceSchedule,
    deleteMaintenanceSchedule,
    maintenanceVisits,
    addMaintenanceVisit,
    updateMaintenanceVisit,
    deleteMaintenanceVisit,
    maintenanceIssues,
    addMaintenanceIssue,
    updateMaintenanceIssue,
    deleteMaintenanceIssue,
    fixedAssets,
    clients,
    employees,
    inventory,
    warehouses,
    invoices,
    addInvoice,
    markInvoicePaid,
    openInvoiceModal,
    maintenanceSubTab,
    setMaintenanceSubTab,
    settings,
    formatCurrency,
    hasPermission,
    language
  } = useErp();

  const isAr = language === 'ar';
  const activeSubTab = maintenanceSubTab;
  const setActiveSubTab = setMaintenanceSubTab;
  const canViewMaintenanceReports = hasPermission('maintenance', 'reports');
  const canAccessMaintenanceSettings = hasPermission('maintenance', 'settings');

  useEffect(() => {
    if (
      (activeSubTab === 'reports' && !canViewMaintenanceReports) ||
      (activeSubTab === 'settings' && !canAccessMaintenanceSettings)
    ) {
      setActiveSubTab('schedules');
    }
  }, [activeSubTab, canViewMaintenanceReports, canAccessMaintenanceSettings, setActiveSubTab]);

  const [searchTerm, setSearchTerm] = useState('');
  const [visitStatusFilter, setVisitStatusFilter] = useState<'all' | MaintenanceVisitStatus>('all');
  const [issueStatusFilter, setIssueStatusFilter] = useState<'all' | MaintenanceIssueStatus>('all');

  const [selectedScheduleIds, setSelectedScheduleIds] = useState<Set<string>>(new Set());
  const [selectedVisitIds, setSelectedVisitIds] = useState<Set<string>>(new Set());
  const [selectedIssueIds, setSelectedIssueIds] = useState<Set<string>>(new Set());

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [lastCreatedInvoiceId, setLastCreatedInvoiceId] = useState<string | null>(null);
  const [payingInvoiceId, setPayingInvoiceId] = useState<string | null>(null);
  const [printingVisit, setPrintingVisit] = useState<MaintenanceVisit | null>(null);

  const flashNotice = (msg: string, createdInvId?: string) => {
    setNotice(msg);
    setLastCreatedInvoiceId(createdInvId || null);
    setTimeout(() => {
      setNotice(null);
      setLastCreatedInvoiceId(null);
    }, 6500);
  };

  // Schedule Modal
  const [isSchModalOpen, setIsSchModalOpen] = useState(false);
  const [editingSch, setEditingSch] = useState<MaintenanceSchedule | null>(null);
  const [confirmDeleteSch, setConfirmDeleteSch] = useState(false);
  const [schSaveNotice, setSchSaveNotice] = useState<string | null>(null);
  const [schForm, setSchForm] = useState({
    scheduleNo: '',
    title: '',
    assetId: '',
    assetName: '',
    customerId: '',
    customerName: '',
    maintenanceType: 'preventive' as MaintenanceType,
    periodicity: 'monthly' as MaintenancePeriodicity,
    startDate: new Date().toISOString().split('T')[0],
    nextDueDate: new Date().toISOString().split('T')[0],
    assignedToId: '',
    status: 'active' as MaintenanceSchedule['status'],
    checklist: '',
    notes: '',
    attachments: [] as AttachmentItem[]
  });

  // Visit Modal
  const [isVisitModalOpen, setIsVisitModalOpen] = useState(false);
  const [editingVisit, setEditingVisit] = useState<MaintenanceVisit | null>(null);
  const [confirmDeleteVisit, setConfirmDeleteVisit] = useState(false);
  const [visitError, setVisitError] = useState('');
  const [visitSaveNotice, setVisitSaveNotice] = useState<string | null>(null);
  const [visitForm, setVisitForm] = useState({
    visitNo: '',
    scheduleId: '',
    scheduleNo: '',
    issueId: '',
    assetId: '',
    assetName: '',
    customerId: '',
    customerName: '',
    responsibilityParty: 'customer' as MaintenanceIssueResponsibility,
    warehouseId: '',
    visitDate: new Date().toISOString().split('T')[0],
    technicianId: '',
    maintenanceType: 'preventive' as MaintenanceType,
    priority: 'medium' as MaintenancePriority,
    workPerformed: '',
    items: [] as InvoiceItem[],
    discountLevel: 'invoice' as TaxDiscountLevel,
    taxLevel: 'none' as TaxMode,
    invoiceDiscountType: 'percent' as InvoiceDiscountType,
    invoiceDiscountValue: 0,
    invoiceTaxPercent: settings.taxRate,
    sparePartsCost: 0,
    laborCost: 0,
    status: 'scheduled' as MaintenanceVisitStatus,
    notes: '',
    attachments: [] as AttachmentItem[]
  });

  // Issue Modal
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [editingIssue, setEditingIssue] = useState<MaintenanceIssue | null>(null);
  const [confirmDeleteIssue, setConfirmDeleteIssue] = useState(false);
  const [issueError, setIssueError] = useState('');
  const [issueSaveNotice, setIssueSaveNotice] = useState<string | null>(null);
  const [issueForm, setIssueForm] = useState({
    issueNo: '',
    subject: '',
    assetId: '',
    assetName: '',
    serialNumber: '',
    customerId: '',
    customerName: '',
    responsibilityParty: 'customer' as MaintenanceIssueResponsibility,
    reportedBy: '',
    reportedDate: new Date().toISOString().split('T')[0],
    priority: 'medium' as MaintenancePriority,
    warrantyStatus: 'out_of_warranty' as MaintenanceIssue['warrantyStatus'],
    assignedToId: '',
    status: 'open' as MaintenanceIssueStatus,
    resolutionDetails: '',
    notes: '',
    attachments: [] as AttachmentItem[]
  });

  // KPIs
  const kpis = useMemo(() => {
    const activeSchedules = maintenanceSchedules.filter(s => s.status === 'active').length;
    const completedVisits = maintenanceVisits.filter(v => v.status === 'completed').length;
    const openIssues = maintenanceIssues.filter(i => i.status === 'open' || i.status === 'in_progress').length;
    const criticalIssues = maintenanceIssues.filter(
      i => (i.status === 'open' || i.status === 'in_progress') && i.priority === 'critical'
    ).length;
    const totalCost = maintenanceVisits.reduce((s, v) => s + (v.totalCost || 0), 0);
    return {
      activeSchedules,
      totalSchedules: maintenanceSchedules.length,
      totalVisits: maintenanceVisits.length,
      completedVisits,
      openIssues,
      criticalIssues,
      totalCost
    };
  }, [maintenanceSchedules, maintenanceVisits, maintenanceIssues]);

  // Filtered Lists
  const filteredSchedules = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return maintenanceSchedules;
    return maintenanceSchedules.filter(
      s =>
        s.scheduleNo.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        s.assetName.toLowerCase().includes(q) ||
        (s.customerName || '').toLowerCase().includes(q)
    );
  }, [maintenanceSchedules, searchTerm]);

  const filteredVisits = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return maintenanceVisits.filter(v => {
      if (visitStatusFilter !== 'all' && v.status !== visitStatusFilter) return false;
      if (!q) return true;
      return (
        v.visitNo.toLowerCase().includes(q) ||
        v.assetName.toLowerCase().includes(q) ||
        v.workPerformed.toLowerCase().includes(q) ||
        (v.technicianName || '').toLowerCase().includes(q)
      );
    });
  }, [maintenanceVisits, searchTerm, visitStatusFilter]);

  const filteredIssues = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return maintenanceIssues.filter(i => {
      if (issueStatusFilter !== 'all' && i.status !== issueStatusFilter) return false;
      if (!q) return true;
      return (
        i.issueNo.toLowerCase().includes(q) ||
        i.subject.toLowerCase().includes(q) ||
        i.assetName.toLowerCase().includes(q) ||
        i.reportedBy.toLowerCase().includes(q)
      );
    });
  }, [maintenanceIssues, searchTerm, issueStatusFilter]);

  // Label helpers
  const typeLabel = (t: MaintenanceType) => {
    const map: Record<MaintenanceType, { ar: string; en: string }> = {
      preventive: { ar: 'صيانة وقائية', en: 'Preventive' },
      corrective: { ar: 'صيانة علاجية', en: 'Corrective' },
      calibration: { ar: 'معايرة وفحص', en: 'Calibration' },
      inspection: { ar: 'تفتيش دوري', en: 'Inspection' }
    };
    return isAr ? map[t].ar : map[t].en;
  };

  const periodicityLabel = (p: MaintenancePeriodicity) => {
    const map: Record<MaintenancePeriodicity, { ar: string; en: string }> = {
      weekly: { ar: 'أسبوعي', en: 'Weekly' },
      monthly: { ar: 'شهري', en: 'Monthly' },
      quarterly: { ar: 'ربع سنوي', en: 'Quarterly' },
      semi_annual: { ar: 'نصف سنوي', en: 'Semi-Annual' },
      annual: { ar: 'سنوي', en: 'Annual' }
    };
    return isAr ? map[p].ar : map[p].en;
  };

  const priorityMeta = (p: MaintenancePriority) => {
    const map: Record<MaintenancePriority, { ar: string; en: string; cls: string }> = {
      low: { ar: 'منخفضة', en: 'Low', cls: 'text-slate-500' },
      medium: { ar: 'متوسطة', en: 'Medium', cls: 'text-sky-600 dark:text-sky-400' },
      high: { ar: 'عالية', en: 'High', cls: 'text-amber-600 dark:text-amber-400' },
      critical: { ar: 'حرجة / عاجلة', en: 'Critical', cls: 'text-rose-600 dark:text-rose-400' }
    };
    return map[p];
  };

  const visitStatusMeta = (s: MaintenanceVisitStatus) => {
    const map: Record<MaintenanceVisitStatus, { ar: string; en: string; cls: string }> = {
      scheduled: { ar: 'مجدولة', en: 'Scheduled', cls: 'text-sky-600 dark:text-sky-400' },
      in_progress: { ar: 'قيد التنفيذ', en: 'In Progress', cls: 'text-amber-600 dark:text-amber-400' },
      completed: { ar: 'مكتملة', en: 'Completed', cls: 'text-emerald-600 dark:text-emerald-400' },
      cancelled: { ar: 'ملغاة', en: 'Cancelled', cls: 'text-rose-600 dark:text-rose-400' }
    };
    return map[s];
  };

  const issueStatusMeta = (s: MaintenanceIssueStatus) => {
    const map: Record<MaintenanceIssueStatus, { ar: string; en: string; cls: string }> = {
      open: { ar: 'بلاغ مفتوح', en: 'Open', cls: 'text-rose-600 dark:text-rose-400' },
      in_progress: { ar: 'تحت المعالجة', en: 'In Progress', cls: 'text-amber-600 dark:text-amber-400' },
      resolved: { ar: 'تم الحل', en: 'Resolved', cls: 'text-emerald-600 dark:text-emerald-400' },
      closed: { ar: 'مغلق', en: 'Closed', cls: 'text-slate-500' }
    };
    return map[s];
  };

  const responsibilityMeta = (r?: MaintenanceIssueResponsibility, warrantyStatus?: MaintenanceIssue['warrantyStatus']) => {
    const resolved: MaintenanceIssueResponsibility =
      r || (warrantyStatus === 'under_warranty' ? 'company_warranty' : 'customer');
    const map: Record<MaintenanceIssueResponsibility, { ar: string; en: string; cls: string }> = {
      customer: {
        ar: 'على العميل',
        en: 'Billable to Customer',
        cls: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
      },
      company_warranty: {
        ar: 'على الشركة (ضمان)',
        en: 'Company Warranty',
        cls: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
      },
      internal: {
        ar: 'صيانة داخلية',
        en: 'Internal Asset',
        cls: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
      }
    };
    return map[resolved];
  };

  // Modal Openers
  const openAddSchedule = () => {
    setEditingSch(null);
    setConfirmDeleteSch(false);
    setSchSaveNotice(null);
    const firstAsset = fixedAssets[0];
    setSchForm({
      scheduleNo: `MSCH-${String(maintenanceSchedules.length + 1).padStart(3, '0')}`,
      title: '',
      assetId: firstAsset?.id || '',
      assetName: firstAsset?.name || '',
      customerId: '',
      customerName: '',
      maintenanceType: 'preventive',
      periodicity: 'monthly',
      startDate: new Date().toISOString().split('T')[0],
      nextDueDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      assignedToId: employees[0]?.id || '',
      status: 'active',
      checklist: '',
      notes: '',
      attachments: []
    });
    setIsSchModalOpen(true);
  };

  const openEditSchedule = (sch: MaintenanceSchedule) => {
    setEditingSch(sch);
    setConfirmDeleteSch(false);
    setSchSaveNotice(null);
    setSchForm({
      scheduleNo: sch.scheduleNo,
      title: sch.title,
      assetId: sch.assetId || '',
      assetName: sch.assetName,
      customerId: sch.customerId || '',
      customerName: sch.customerName || '',
      maintenanceType: sch.maintenanceType,
      periodicity: sch.periodicity,
      startDate: sch.startDate,
      nextDueDate: sch.nextDueDate,
      assignedToId: sch.assignedToId || '',
      status: sch.status,
      checklist: sch.checklist || '',
      notes: sch.notes || '',
      attachments: sch.attachments || []
    });
    setIsSchModalOpen(true);
  };

  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schForm.title.trim()) return;
    const emp = employees.find(em => em.id === schForm.assignedToId);
    const cust = clients.find(c => c.id === schForm.customerId);
    const payload: Omit<MaintenanceSchedule, 'id' | 'createdAt'> = {
      scheduleNo: schForm.scheduleNo.trim() || `MSCH-${Date.now()}`,
      title: schForm.title.trim(),
      assetId: schForm.assetId || undefined,
      assetName: schForm.assetName.trim() || (isAr ? 'أصل / معدة عامة' : 'General Equipment'),
      customerId: cust?.id,
      customerName: cust?.name || schForm.customerName.trim() || undefined,
      maintenanceType: schForm.maintenanceType,
      periodicity: schForm.periodicity,
      startDate: schForm.startDate,
      nextDueDate: schForm.nextDueDate,
      assignedToId: emp?.id,
      assignedToName: emp?.name,
      status: schForm.status,
      checklist: schForm.checklist.trim() || undefined,
      notes: schForm.notes.trim() || undefined,
      attachments: schForm.attachments
    };
    if (editingSch) {
      updateMaintenanceSchedule(editingSch.id, payload);
      setEditingSch({ ...editingSch, ...payload });
      setSchSaveNotice(isAr ? 'تم حفظ تعديلات جدول الصيانة بنجاح' : 'Maintenance schedule updated');
      flashNotice(isAr ? 'تم تحديث جدول الصيانة' : 'Maintenance schedule updated');
    } else {
      const created = addMaintenanceSchedule(payload);
      setEditingSch(created);
      setSchForm(prev => ({ ...prev, scheduleNo: created.scheduleNo }));
      setSchSaveNotice(isAr ? 'تم إنشاء وحفظ جدول الصيانة بنجاح' : 'Maintenance schedule created');
      flashNotice(isAr ? 'تم إنشاء جدول الصيانة بنجاح' : 'Maintenance schedule created');
    }
  };

  const defaultWarehouseId = useMemo(
    () => warehouses.find(w => w.isDefault)?.id || warehouses[0]?.id || '',
    [warehouses]
  );

  const makeBlankVisitItem = (): InvoiceItem => ({
    id: `mvit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    description: '',
    quantity: 1,
    unitPrice: 0,
    discountPercent: 0,
    taxPercent: settings.taxRate,
    total: 0
  });

  const visitTotals = useMemo(
    () =>
      calculateDocumentTotals(visitForm.items, {
        discountLevel: visitForm.discountLevel,
        taxLevel: visitForm.taxLevel,
        invoiceDiscountType: visitForm.invoiceDiscountType,
        invoiceDiscountValue: visitForm.invoiceDiscountValue,
        invoiceTaxPercent: visitForm.invoiceTaxPercent
      }),
    [
      visitForm.items,
      visitForm.discountLevel,
      visitForm.taxLevel,
      visitForm.invoiceDiscountType,
      visitForm.invoiceDiscountValue,
      visitForm.invoiceTaxPercent
    ]
  );

  const hasVisitItemValues = useMemo(
    () =>
      visitForm.items.some(
        it => Boolean(it.productId) || it.description.trim() !== '' || Number(it.unitPrice) > 0
      ),
    [visitForm.items]
  );

  const computedVisitGrandTotal = useMemo(() => {
    const labor = Number(visitForm.laborCost) || 0;
    if (hasVisitItemValues) {
      return Math.round((visitTotals.grandTotal + labor) * 100) / 100;
    }
    return Math.round(((Number(visitForm.sparePartsCost) || 0) + labor) * 100) / 100;
  }, [hasVisitItemValues, visitTotals.grandTotal, visitForm.laborCost, visitForm.sparePartsCost]);

  const handleVisitItemProductSelect = (idx: number, productId: string) => {
    const prod = inventory.find(p => p.id === productId);
    setVisitForm(prev => {
      const next = prev.items.map((it, i) => {
        if (i !== idx) return it;
        if (!prod) return { ...it, productId: undefined };
        const price = prod.salePrice || prod.costPrice || 0;
        return {
          ...it,
          productId: prod.id,
          description: prod.name,
          unitPrice: price,
          warehouseId: prev.warehouseId || defaultWarehouseId
        };
      });
      return { ...prev, items: next };
    });
  };

  const handleVisitItemChange = (
    idx: number,
    field: 'description' | 'quantity' | 'unitPrice' | 'discountPercent' | 'taxPercent',
    val: string | number
  ) => {
    setVisitForm(prev => ({
      ...prev,
      items: prev.items.map((it, i) => (i === idx ? { ...it, [field]: val } : it))
    }));
  };

  const openAddVisit = (fromSch?: MaintenanceSchedule, fromIssue?: MaintenanceIssue) => {
    setEditingVisit(null);
    setConfirmDeleteVisit(false);
    setVisitError('');
    setVisitSaveNotice(null);
    const defaultAsset = fixedAssets[0];
    setVisitForm({
      visitNo: `MVIS-${String(maintenanceVisits.length + 1).padStart(3, '0')}`,
      scheduleId: fromSch?.id || '',
      scheduleNo: fromSch?.scheduleNo || '',
      issueId: fromIssue?.id || '',
      assetId: fromSch?.assetId || fromIssue?.assetId || defaultAsset?.id || '',
      assetName: fromSch?.assetName || fromIssue?.assetName || defaultAsset?.name || '',
      customerId: fromSch?.customerId || fromIssue?.customerId || '',
      customerName: fromSch?.customerName || fromIssue?.customerName || '',
      responsibilityParty:
        fromIssue?.responsibilityParty ||
        (fromSch?.customerId || fromIssue?.customerId ? 'customer' : 'internal'),
      warehouseId: defaultWarehouseId,
      visitDate: new Date().toISOString().split('T')[0],
      technicianId: fromSch?.assignedToId || fromIssue?.assignedToId || employees[0]?.id || '',
      maintenanceType: fromSch?.maintenanceType || (fromIssue ? 'corrective' : 'preventive'),
      priority: fromIssue?.priority || 'medium',
      workPerformed: fromIssue
        ? `${isAr ? 'معالجة بلاغ: ' : 'Resolve issue: '}${fromIssue.subject}`
        : fromSch?.title || '',
      items: [makeBlankVisitItem()],
      discountLevel: 'invoice',
      taxLevel: 'none',
      invoiceDiscountType: 'percent',
      invoiceDiscountValue: 0,
      invoiceTaxPercent: settings.taxRate,
      sparePartsCost: 0,
      laborCost: 0,
      status: 'scheduled',
      notes: '',
      attachments: []
    });
    if (fromSch || fromIssue) setActiveSubTab('visits');
    setIsVisitModalOpen(true);
  };

  const openEditVisit = (v: MaintenanceVisit) => {
    setEditingVisit(v);
    setConfirmDeleteVisit(false);
    setVisitError('');
    setVisitSaveNotice(null);
    const initialItems =
      v.items && v.items.length > 0 ? v.items.map(it => ({ ...it })) : [makeBlankVisitItem()];
    setVisitForm({
      visitNo: v.visitNo,
      scheduleId: v.scheduleId || '',
      scheduleNo: v.scheduleNo || '',
      issueId: v.issueId || '',
      assetId: v.assetId || '',
      assetName: v.assetName,
      customerId: v.customerId || '',
      customerName: v.customerName || '',
      responsibilityParty: v.responsibilityParty || (v.customerId ? 'customer' : 'internal'),
      warehouseId: v.warehouseId || defaultWarehouseId,
      visitDate: v.visitDate,
      technicianId: v.technicianId || '',
      maintenanceType: v.maintenanceType,
      priority: v.priority,
      workPerformed: v.workPerformed,
      items: initialItems,
      discountLevel: v.discountLevel || 'invoice',
      taxLevel: v.taxLevel || 'none',
      invoiceDiscountType: v.invoiceDiscountType || 'percent',
      invoiceDiscountValue: v.invoiceDiscountValue ?? 0,
      invoiceTaxPercent: v.invoiceTaxPercent ?? settings.taxRate,
      sparePartsCost: v.sparePartsCost,
      laborCost: v.laborCost,
      status: v.status,
      notes: v.notes || '',
      attachments: v.attachments || []
    });
    setIsVisitModalOpen(true);
  };

  const buildVisitPayload = (): Omit<MaintenanceVisit, 'id' | 'createdAt'> => {
    const tech = employees.find(em => em.id === visitForm.technicianId);
    const cust = clients.find(c => c.id === visitForm.customerId);
    const activeItems = visitTotals.computedItems.filter(
      it => Boolean(it.productId) || it.description.trim() !== '' || Number(it.unitPrice) > 0
    );
    const partsCost =
      activeItems.length > 0 ? visitTotals.subtotal : Number(visitForm.sparePartsCost) || 0;
    const labor = Number(visitForm.laborCost) || 0;
    const total =
      activeItems.length > 0
        ? Math.round((visitTotals.grandTotal + labor) * 100) / 100
        : Math.round((partsCost + labor) * 100) / 100;

    return {
      visitNo: visitForm.visitNo.trim() || `MVIS-${Date.now()}`,
      scheduleId: visitForm.scheduleId || undefined,
      scheduleNo: visitForm.scheduleNo || undefined,
      issueId: visitForm.issueId || undefined,
      assetId: visitForm.assetId || undefined,
      assetName: visitForm.assetName.trim() || (isAr ? 'أصل عام' : 'Asset'),
      customerId: cust?.id || visitForm.customerId || undefined,
      customerName: cust?.name || visitForm.customerName || undefined,
      responsibilityParty: visitForm.responsibilityParty,
      warehouseId: visitForm.warehouseId || defaultWarehouseId || undefined,
      visitDate: visitForm.visitDate,
      completionDate:
        visitForm.status === 'completed' ? new Date().toISOString().split('T')[0] : undefined,
      technicianId: tech?.id,
      technicianName: tech?.name,
      maintenanceType: visitForm.maintenanceType,
      priority: visitForm.priority,
      workPerformed: visitForm.workPerformed.trim(),
      items: activeItems.length > 0 ? activeItems : undefined,
      discountLevel: visitForm.discountLevel,
      taxLevel: visitForm.taxLevel,
      invoiceDiscountType: visitForm.invoiceDiscountType,
      invoiceDiscountValue: visitForm.invoiceDiscountValue,
      invoiceTaxPercent: visitForm.invoiceTaxPercent,
      subtotal: activeItems.length > 0 ? visitTotals.subtotal : total,
      totalDiscount: activeItems.length > 0 ? visitTotals.totalDiscount : 0,
      totalTax: activeItems.length > 0 ? visitTotals.totalTax : 0,
      grandTotal: total,
      sparePartsCost: partsCost,
      laborCost: labor,
      totalCost: total,
      invoiceId: editingVisit?.invoiceId,
      invoiceNumber: editingVisit?.invoiceNumber,
      status: visitForm.status,
      notes: visitForm.notes.trim() || undefined,
      attachments: visitForm.attachments
    };
  };

  const handleSaveVisit = (e: React.FormEvent) => {
    e.preventDefault();
    setVisitError('');
    if (!visitForm.workPerformed.trim()) {
      setVisitError(isAr ? 'يرجى إدخال وصف الأعمال المنفذة.' : 'Please enter work performed.');
      return;
    }
    const payload = buildVisitPayload();

    if (editingVisit) {
      updateMaintenanceVisit(editingVisit.id, payload);
      setEditingVisit({ ...editingVisit, ...payload });
      setVisitSaveNotice(isAr ? 'تم حفظ تعديلات زيارة الصيانة بنجاح' : 'Maintenance visit updated');
      flashNotice(isAr ? 'تم تحديث زيارة الصيانة' : 'Maintenance visit updated');
    } else {
      const created = addMaintenanceVisit(payload);
      setEditingVisit(created);
      setVisitForm(prev => ({ ...prev, visitNo: created.visitNo }));
      if (visitForm.issueId) {
        updateMaintenanceIssue(visitForm.issueId, { status: 'in_progress' });
      }
      setVisitSaveNotice(isAr ? 'تم تسجيل وحفظ زيارة الصيانة بنجاح' : 'Maintenance visit logged');
      flashNotice(isAr ? 'تم تسجيل زيارة الصيانة بنجاح' : 'Maintenance visit logged');
    }
  };

  const handleConvertVisitToInvoice = (visit: MaintenanceVisit, openPaymentAfter = false) => {
    const existing = visit.invoiceId ? invoices.find(inv => inv.id === visit.invoiceId) : undefined;
    if (existing) {
      if (openPaymentAfter) {
        setPayingInvoiceId(existing.id);
      } else {
        openInvoiceModal('invoice', existing);
      }
      return;
    }

    const cust = clients.find(c => c.id === visit.customerId);
    if (!cust) {
      openEditVisit(visit);
      setVisitError(
        isAr
          ? 'يرجى اختيار العميل أولاً قبل تحويل زيارة الصيانة إلى فاتورة مبيعات.'
          : 'Please select a customer before converting this maintenance visit to a sales invoice.'
      );
      return;
    }

    const invItems: InvoiceItem[] = [];
    const visitLines = (visit.items || []).filter(
      it => Boolean(it.productId) || it.description.trim() !== '' || Number(it.unitPrice) > 0
    );
    if (visitLines.length > 0) {
      visitLines.forEach((it, idx) => {
        invItems.push({
          ...it,
          id: `minv-item-${Date.now()}-${idx}`,
          warehouseId: it.warehouseId || visit.warehouseId || defaultWarehouseId || undefined
        });
      });
    } else if (visit.sparePartsCost > 0) {
      invItems.push({
        id: `minv-parts-${Date.now()}`,
        description: isAr
          ? `قطع غيار ومواد صيانة — ${visit.assetName}`
          : `Spare Parts — ${visit.assetName}`,
        quantity: 1,
        unitPrice: visit.sparePartsCost,
        discountPercent: 0,
        taxPercent: visit.invoiceTaxPercent ?? settings.taxRate,
        total: visit.sparePartsCost
      });
    }

    if (visit.laborCost > 0 || invItems.length === 0) {
      invItems.push({
        id: `minv-labor-${Date.now()}`,
        description: isAr
          ? `خدمة صيانة: ${visit.workPerformed} (${visit.assetName})`
          : `Maintenance Service: ${visit.workPerformed} (${visit.assetName})`,
        quantity: 1,
        unitPrice: visit.laborCost || 0,
        discountPercent: 0,
        taxPercent: visit.invoiceTaxPercent ?? settings.taxRate,
        total: visit.laborCost || 0
      });
    }

    const dLevel: TaxDiscountLevel = visit.discountLevel || 'invoice';
    const tLevel: TaxMode = visit.taxLevel || 'none';
    const dType: InvoiceDiscountType = visit.invoiceDiscountType || 'percent';
    const dVal = visit.invoiceDiscountValue ?? 0;
    const tPct = visit.invoiceTaxPercent ?? settings.taxRate;

    const totals = calculateDocumentTotals(invItems, {
      discountLevel: dLevel,
      taxLevel: tLevel,
      invoiceDiscountType: dType,
      invoiceDiscountValue: dVal,
      invoiceTaxPercent: tPct
    });

    const today = new Date().toISOString().split('T')[0];
    const createdInv = addInvoice({
      number: '',
      type: 'invoice',
      clientId: cust.id,
      clientName: cust.name,
      clientPhone: cust.phone,
      clientEmail: cust.email,
      clientTaxNumber: cust.taxNumber,
      issueDate: today,
      dueDate: today,
      items: totals.computedItems,
      subtotal: totals.subtotal,
      totalDiscount: totals.totalDiscount,
      totalTax: totals.totalTax,
      grandTotal: totals.grandTotal,
      discountLevel: dLevel,
      taxLevel: tLevel,
      invoiceDiscountType: dType,
      invoiceDiscountValue: dVal,
      invoiceTaxPercent: tPct,
      status: 'submitted',
      amountPaid: 0,
      warehouseId: visit.warehouseId || defaultWarehouseId || undefined,
      notes: isAr
        ? `فاتورة صادرة عن زيارة الصيانة ${visit.visitNo}${visit.workPerformed ? ` — ${visit.workPerformed}` : ''}`
        : `Generated from Maintenance Visit ${visit.visitNo}${visit.workPerformed ? ` — ${visit.workPerformed}` : ''}`
    });

    updateMaintenanceVisit(visit.id, {
      invoiceId: createdInv.id,
      invoiceNumber: createdInv.number,
      status: visit.status === 'cancelled' ? 'cancelled' : 'completed',
      completionDate: visit.completionDate || today
    });

    if (openPaymentAfter) {
      setPayingInvoiceId(createdInv.id);
    } else {
      flashNotice(
        isAr
          ? `تم تحويل الزيارة إلى فاتورة مبيعات (${createdInv.number}) بنجاح`
          : `Converted visit to Sales Invoice (${createdInv.number})`,
        createdInv.id
      );
    }
  };

  const openAddIssue = () => {
    setEditingIssue(null);
    setConfirmDeleteIssue(false);
    setIssueError('');
    setIssueSaveNotice(null);
    setIssueForm({
      issueNo: `ISS-${String(maintenanceIssues.length + 1).padStart(3, '0')}`,
      subject: '',
      assetId: '',
      assetName: '',
      serialNumber: '',
      customerId: '',
      customerName: '',
      responsibilityParty: 'customer',
      reportedBy: '',
      reportedDate: new Date().toISOString().split('T')[0],
      priority: 'high',
      warrantyStatus: 'out_of_warranty',
      assignedToId: employees[0]?.id || '',
      status: 'open',
      resolutionDetails: '',
      notes: '',
      attachments: []
    });
    setIsIssueModalOpen(true);
  };

  const openEditIssue = (issue: MaintenanceIssue) => {
    setEditingIssue(issue);
    setConfirmDeleteIssue(false);
    setIssueError('');
    setIssueSaveNotice(null);
    setIssueForm({
      issueNo: issue.issueNo,
      subject: issue.subject,
      assetId: issue.assetId || '',
      assetName: issue.assetName,
      serialNumber: issue.serialNumber || '',
      customerId: issue.customerId || '',
      customerName: issue.customerName || '',
      responsibilityParty:
        issue.responsibilityParty ||
        (issue.warrantyStatus === 'under_warranty'
          ? 'company_warranty'
          : issue.customerId
          ? 'customer'
          : 'internal'),
      reportedBy: issue.reportedBy,
      reportedDate: issue.reportedDate,
      priority: issue.priority,
      warrantyStatus: issue.warrantyStatus,
      assignedToId: issue.assignedToId || '',
      status: issue.status,
      resolutionDetails: issue.resolutionDetails || '',
      notes: issue.notes || '',
      attachments: issue.attachments || []
    });
    setIsIssueModalOpen(true);
  };

  const handleSaveIssue = (e: React.FormEvent) => {
    e.preventDefault();
    setIssueError('');
    if (!issueForm.subject.trim()) return;
    const cust = clients.find(c => c.id === issueForm.customerId);
    if (issueForm.responsibilityParty === 'customer' && !cust && !issueForm.customerName.trim()) {
      setIssueError(
        isAr
          ? 'بما أن البلاغ على العميل، يرجى اختيار العميل أولاً.'
          : 'Please select the customer since this issue is assigned to a customer.'
      );
      return;
    }
    const emp = employees.find(em => em.id === issueForm.assignedToId);
    const payload: Omit<MaintenanceIssue, 'id' | 'createdAt'> = {
      issueNo: issueForm.issueNo.trim() || `ISS-${Date.now()}`,
      subject: issueForm.subject.trim(),
      assetId: issueForm.assetId || undefined,
      assetName: issueForm.assetName.trim() || (isAr ? 'معدة / جهاز' : 'Equipment'),
      serialNumber: issueForm.serialNumber.trim() || undefined,
      customerId: cust?.id || undefined,
      customerName: cust?.name || issueForm.customerName.trim() || undefined,
      responsibilityParty: issueForm.responsibilityParty,
      reportedBy:
        issueForm.reportedBy.trim() ||
        cust?.name ||
        (isAr ? 'عميل / قسم التشغيل' : 'Operations'),
      reportedDate: issueForm.reportedDate,
      priority: issueForm.priority,
      warrantyStatus: issueForm.warrantyStatus,
      assignedToId: emp?.id,
      assignedToName: emp?.name,
      status: issueForm.status,
      resolutionDetails: issueForm.resolutionDetails.trim() || undefined,
      notes: issueForm.notes.trim() || undefined,
      attachments: issueForm.attachments
    };
    if (editingIssue) {
      updateMaintenanceIssue(editingIssue.id, payload);
      setEditingIssue({ ...editingIssue, ...payload });
      setIssueSaveNotice(isAr ? 'تم حفظ تعديلات بلاغ الصيانة بنجاح' : 'Issue ticket updated');
      flashNotice(isAr ? 'تم تحديث بلاغ الصيانة' : 'Issue ticket updated');
    } else {
      const created = addMaintenanceIssue(payload);
      setEditingIssue(created);
      setIssueForm(prev => ({ ...prev, issueNo: created.issueNo }));
      setIssueSaveNotice(isAr ? 'تم تسجيل وحفظ بلاغ العطل بنجاح' : 'Issue ticket created');
      flashNotice(isAr ? 'تم تسجيل بلاغ العطل بنجاح' : 'Issue ticket created');
    }
  };

  // Exports
  const scheduleCols = [
    { header: isAr ? 'رقم الجدول' : 'Schedule No', key: 'scheduleNo' },
    { header: isAr ? 'العنوان' : 'Title', key: 'title' },
    { header: isAr ? 'الأصل / العميل' : 'Asset / Customer', key: 'party' },
    { header: isAr ? 'النوع' : 'Type', key: 'type' },
    { header: isAr ? 'الدورية' : 'Periodicity', key: 'periodicity' },
    { header: isAr ? 'تاريخ الاستحقاق التالي' : 'Next Due', key: 'nextDueDate' }
  ];

  const visitCols = [
    { header: isAr ? 'رقم الزيارة' : 'Visit No', key: 'visitNo' },
    { header: isAr ? 'الأصل / العميل' : 'Asset / Customer', key: 'party' },
    { header: isAr ? 'التاريخ' : 'Visit Date', key: 'visitDate' },
    { header: isAr ? 'الفني المسؤول' : 'Technician', key: 'technicianName' },
    { header: isAr ? 'قطع الغيار' : 'Parts Cost', key: 'sparePartsCost' },
    { header: isAr ? 'أجور العمل' : 'Labor Cost', key: 'laborCost' },
    { header: isAr ? 'إجمالي التكلفة' : 'Total Cost', key: 'totalCost' }
  ];

  const issueCols = [
    { header: isAr ? 'رقم البلاغ' : 'Issue No', key: 'issueNo' },
    { header: isAr ? 'الموضوع' : 'Subject', key: 'subject' },
    { header: isAr ? 'الأصل' : 'Asset', key: 'assetName' },
    { header: isAr ? 'المبلّغ' : 'Reported By', key: 'reportedBy' },
    { header: isAr ? 'الأولوية' : 'Priority', key: 'priority' },
    { header: isAr ? 'الحالة' : 'Status', key: 'status' }
  ];

  const handleExportSchedules = (fmt: 'excel' | 'pdf', forceAll?: boolean) => {
    const recs = getExportRecords(filteredSchedules, forceAll ? new Set<string>() : selectedScheduleIds);
    if (recs.length === 0) return;
    const rows = recs.map(r => ({
      scheduleNo: r.scheduleNo,
      title: r.title,
      party: r.customerName || r.assetName,
      type: typeLabel(r.maintenanceType),
      periodicity: periodicityLabel(r.periodicity),
      nextDueDate: r.nextDueDate
    }));
    if (fmt === 'excel') {
      exportToExcel({
        fileName: 'Maintenance_Schedules',
        sheetName: isAr ? 'جداول الصيانة' : 'Schedules',
        columns: scheduleCols,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title: isAr ? 'جداول الصيانة الوقائية والدورية' : 'Maintenance Schedules',
        subtitle: settings.address,
        columns: scheduleCols,
        rows,
        isAr,
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber
      });
    }
  };

  const handleExportVisits = (fmt: 'excel' | 'pdf', forceAll?: boolean) => {
    const recs = getExportRecords(filteredVisits, forceAll ? new Set<string>() : selectedVisitIds);
    if (recs.length === 0) return;
    const rows = recs.map(r => ({
      visitNo: r.visitNo,
      party: r.customerName || r.assetName,
      visitDate: r.visitDate,
      technicianName: r.technicianName || '',
      sparePartsCost: fmt === 'pdf' ? formatCurrency(r.sparePartsCost) : r.sparePartsCost,
      laborCost: fmt === 'pdf' ? formatCurrency(r.laborCost) : r.laborCost,
      totalCost: fmt === 'pdf' ? formatCurrency(r.totalCost) : r.totalCost
    }));
    if (fmt === 'excel') {
      exportToExcel({
        fileName: 'Maintenance_Visits',
        sheetName: isAr ? 'زيارات الصيانة' : 'Visits',
        columns: visitCols,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title: isAr ? 'سجل زيارات الصيانة والتكاليف' : 'Maintenance Visits & Costs',
        subtitle: settings.address,
        columns: visitCols,
        rows,
        isAr,
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber
      });
    }
  };

  const handleExportIssues = (fmt: 'excel' | 'pdf', forceAll?: boolean) => {
    const recs = getExportRecords(filteredIssues, forceAll ? new Set<string>() : selectedIssueIds);
    if (recs.length === 0) return;
    const rows = recs.map(r => ({
      issueNo: r.issueNo,
      subject: r.subject,
      assetName: r.assetName,
      reportedBy: r.reportedBy,
      priority: isAr ? priorityMeta(r.priority).ar : priorityMeta(r.priority).en,
      status: isAr ? issueStatusMeta(r.status).ar : issueStatusMeta(r.status).en
    }));
    if (fmt === 'excel') {
      exportToExcel({
        fileName: 'Maintenance_Issues',
        sheetName: isAr ? 'بلاغات الأعطال' : 'Issues',
        columns: issueCols,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title: isAr ? 'تقرير بلاغات الأعطال والضمان' : 'Maintenance Issues & Warranty Tickets',
        subtitle: settings.address,
        columns: issueCols,
        rows,
        isAr,
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber
      });
    }
  };

  // Report stats
  const reportVisits = useMemo(
    () => maintenanceVisits.filter(v => isDateInRange(v.visitDate, dateFrom, dateTo)),
    [maintenanceVisits, dateFrom, dateTo]
  );

  const reportCostSummary = useMemo(() => {
    const parts = reportVisits.reduce((s, v) => s + v.sparePartsCost, 0);
    const labor = reportVisits.reduce((s, v) => s + v.laborCost, 0);
    const total = parts + labor;
    const byType: MaintenanceType[] = ['preventive', 'corrective', 'calibration', 'inspection'];
    const breakdown = byType.map(t => {
      const list = reportVisits.filter(v => v.maintenanceType === t);
      const cost = list.reduce((s, v) => s + v.totalCost, 0);
      return {
        type: t,
        label: typeLabel(t),
        count: list.length,
        cost,
        share: total > 0 ? Math.round((cost / total) * 100) : 0
      };
    });
    return { parts, labor, total, breakdown };
  }, [reportVisits, isAr]);

  return (
    <div className="space-y-6">
      {/* 1. TOP KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'جداول الصيانة النشطة' : 'Active Schedules'}</span>
            <CalendarClock className="w-4 h-4 text-indigo-500 shrink-0" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {kpis.activeSchedules}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
            {kpis.totalSchedules} {isAr ? 'إجمالي الخطط المجدولة' : 'total schedules'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'زيارات الصيانة' : 'Maintenance Visits'}</span>
            <Wrench className="w-4 h-4 text-emerald-500 shrink-0" />
          </div>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
            {kpis.totalVisits}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            {kpis.completedVisits} {isAr ? 'زيارة مكتملة' : 'completed visits'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'بلاغات الأعطال المفتوحة' : 'Open Issue Tickets'}</span>
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
          </div>
          <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 font-mono tabular-nums">
            {kpis.openIssues}
          </div>
          <div className="text-[11px] text-rose-500 mt-1 tabular-nums">
            {kpis.criticalIssues} {isAr ? 'بلاغ عاجل / حرج' : 'critical issues'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">{isAr ? 'إجمالي تكلفة الصيانة' : 'Total Maintenance Cost'}</span>
            <Coins className="w-4 h-4 text-sky-500 shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums truncate">
            {formatCurrency(kpis.totalCost)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {isAr ? 'قطع الغيار وأجور الفنيين' : 'Spare parts & technician labor'}
          </div>
        </div>
      </div>

      {notice && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <div className="flex items-center gap-2">
            {lastCreatedInvoiceId && (() => {
              const inv = invoices.find(i => i.id === lastCreatedInvoiceId);
              if (!inv) return null;
              return (
                <>
                  <button
                    type="button"
                    onClick={() => setPayingInvoiceId(inv.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold"
                  >
                    <CreditCard className="w-3 h-3" />
                    <span>{isAr ? 'تسجيل السداد الآن' : 'Record Payment'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openInvoiceModal('invoice', inv)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold"
                  >
                    <Receipt className="w-3 h-3" />
                    <span>{isAr ? 'فتح الفاتورة' : 'Open Invoice'}</span>
                  </button>
                </>
              );
            })()}
            <button type="button" onClick={() => setNotice(null)} className="text-emerald-600 hover:opacity-75">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 2. SUB-TABS */}
      <ModuleSubTabsBar
        activeId={activeSubTab}
        onSelect={setActiveSubTab}
        items={[
          { id: 'schedules' as const, label: isAr ? 'جداول الصيانة' : 'Schedules', icon: CalendarClock, count: maintenanceSchedules.length },
          { id: 'visits' as const, label: isAr ? 'زيارات الصيانة' : 'Visits', icon: Wrench, count: maintenanceVisits.length },
          { id: 'issues' as const, label: isAr ? 'بلاغات الأعطال والضمان' : 'Issue Tickets', icon: AlertTriangle, count: maintenanceIssues.length },
          ...(canViewMaintenanceReports
            ? [{ id: 'reports' as const, label: isAr ? 'تقارير الصيانة' : 'Maintenance Reports', icon: BarChart3 }]
            : []),
          ...(canAccessMaintenanceSettings
            ? [{ id: 'settings' as const, label: isAr ? 'الإعدادات' : 'Settings', icon: Settings }]
            : [])
        ]}
        actions={
          (activeSubTab === 'schedules' || activeSubTab === 'visits' || activeSubTab === 'issues') ? (
            <>
              {activeSubTab !== 'issues' && (
                <button
                  type="button"
                  onClick={openAddIssue}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{isAr ? 'بلاغ عطل جديد' : 'New Issue'}</span>
                </button>
              )}
              {activeSubTab === 'schedules' && (
                <button
                  type="button"
                  onClick={openAddSchedule}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'جدول صيانة جديد' : 'New Schedule'}</span>
                </button>
              )}
              {activeSubTab === 'visits' && (
                <button
                  type="button"
                  onClick={() => openAddVisit()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تسجيل زيارة صيانة' : 'New Visit'}</span>
                </button>
              )}
              {activeSubTab === 'issues' && (
                <button
                  type="button"
                  onClick={openAddIssue}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'بلاغ عطل جديد' : 'New Issue'}</span>
                </button>
              )}
            </>
          ) : undefined
        }
      />

      {/* 3. SUB-TAB VIEWS */}
      {activeSubTab === 'schedules' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="relative">
              <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={isAr ? 'بحث في جداول الصيانة والأصول...' : 'Search schedules, assets, customers...'}
                className={`w-full py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 ${
                  isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
                }`}
              />
            </div>
          </div>

          <SelectionExportBar
            selectedCount={selectedScheduleIds.size}
            totalCount={filteredSchedules.length}
            onToggleSelectAll={() =>
              setSelectedScheduleIds(
                filteredSchedules.length > 0 && selectedScheduleIds.size === filteredSchedules.length
                  ? new Set()
                  : new Set(filteredSchedules.map(s => s.id))
              )
            }
            onClearSelection={() => setSelectedScheduleIds(new Set())}
            onExportExcel={() => handleExportSchedules('excel')}
            onExportPdf={() => handleExportSchedules('pdf')}
            onDeleteSelected={() => {
              selectedScheduleIds.forEach(id => deleteMaintenanceSchedule(id));
              setSelectedScheduleIds(new Set());
              flashNotice(isAr ? 'تم حذف جداول الصيانة المحددة' : 'Selected schedules deleted');
            }}
            onDeleteAll={() => {
              filteredSchedules.forEach(s => deleteMaintenanceSchedule(s.id));
              setSelectedScheduleIds(new Set());
              flashNotice(isAr ? 'تم حذف جميع جداول الصيانة المعروضة' : 'All displayed schedules deleted');
            }}
            isAr={isAr}
          />

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <tr>
                    <th className="p-3 w-8">
                      <input
                        type="checkbox"
                        checked={filteredSchedules.length > 0 && selectedScheduleIds.size === filteredSchedules.length}
                        onChange={e =>
                          setSelectedScheduleIds(
                            e.target.checked ? new Set(filteredSchedules.map(s => s.id)) : new Set()
                          )
                        }
                        className="rounded border-slate-300 dark:border-slate-600"
                      />
                    </th>
                    <th className="p-3 font-semibold">{isAr ? 'جدول الصيانة' : 'Schedule'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'الأصل / العميل' : 'Asset / Customer'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'النوع والدورية' : 'Type & Periodicity'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'الاستحقاق التالي' : 'Next Due'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'الفني المسؤول' : 'Technician'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredSchedules.map(sch => (
                    <tr
                      key={sch.id}
                      onClick={() => openEditSchedule(sch)}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                    >
                      <td className="p-3" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedScheduleIds.has(sch.id)}
                          onChange={e => {
                            const next = new Set(selectedScheduleIds);
                            if (e.target.checked) next.add(sch.id);
                            else next.delete(sch.id);
                            setSelectedScheduleIds(next);
                          }}
                          className="rounded border-slate-300 dark:border-slate-600"
                        />
                      </td>
                      <td className="p-3">
                        <div className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400">{sch.scheduleNo}</div>
                        <div className="font-bold text-slate-900 dark:text-white">{sch.title}</div>
                      </td>
                      <td className="p-3">
                        <div className="font-medium text-slate-800 dark:text-slate-200">{sch.assetName}</div>
                        {sch.customerName && (
                          <div className="text-[11px] text-slate-400">{sch.customerName}</div>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="text-slate-700 dark:text-slate-300">{typeLabel(sch.maintenanceType)}</div>
                        <div className="text-[11px] text-slate-400">{periodicityLabel(sch.periodicity)}</div>
                      </td>
                      <td className="p-3 font-mono tabular-nums text-slate-700 dark:text-slate-200">
                        {sch.nextDueDate}
                      </td>
                      <td className="p-3 text-slate-600 dark:text-slate-300">{sch.assignedToName || '—'}</td>
                        <td className="p-3">
                          <span
                            className={`font-semibold whitespace-nowrap ${
                              sch.status === 'active'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : sch.status === 'paused'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-slate-500'
                            }`}
                          >
                            {sch.status === 'active'
                              ? isAr ? 'نشط' : 'Active'
                              : sch.status === 'paused'
                              ? isAr ? 'متوقف مؤقتاً' : 'Paused'
                              : isAr ? 'مكتمل' : 'Completed'}
                          </span>
                        </td>
                      </tr>
                  ))}
                  {filteredSchedules.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        {isAr ? 'لا توجد جداول صيانة مضافة.' : 'No maintenance schedules found.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'visits' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="relative flex-1 min-w-[220px]">
              <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={isAr ? 'بحث في زيارات الصيانة والفنيين...' : 'Search visits, assets, technicians...'}
                className={`w-full py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 ${
                  isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
                }`}
              />
            </div>

            <select
              value={visitStatusFilter}
              onChange={e => setVisitStatusFilter(e.target.value as 'all' | MaintenanceVisitStatus)}
              className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
            >
              <option value="all">{isAr ? 'جميع الحالات' : 'All Statuses'}</option>
              <option value="scheduled">{isAr ? 'مجدولة' : 'Scheduled'}</option>
              <option value="in_progress">{isAr ? 'قيد التنفيذ' : 'In Progress'}</option>
              <option value="completed">{isAr ? 'مكتملة' : 'Completed'}</option>
              <option value="cancelled">{isAr ? 'ملغاة' : 'Cancelled'}</option>
            </select>
          </div>

          <SelectionExportBar
            selectedCount={selectedVisitIds.size}
            totalCount={filteredVisits.length}
            onToggleSelectAll={() =>
              setSelectedVisitIds(
                filteredVisits.length > 0 && selectedVisitIds.size === filteredVisits.length
                  ? new Set()
                  : new Set(filteredVisits.map(v => v.id))
              )
            }
            onClearSelection={() => setSelectedVisitIds(new Set())}
            onExportExcel={() => handleExportVisits('excel')}
            onExportPdf={() => handleExportVisits('pdf')}
            onDeleteSelected={() => {
              selectedVisitIds.forEach(id => deleteMaintenanceVisit(id));
              setSelectedVisitIds(new Set());
              flashNotice(isAr ? 'تم حذف زيارات الصيانة المحددة' : 'Selected visits deleted');
            }}
            onDeleteAll={() => {
              filteredVisits.forEach(v => deleteMaintenanceVisit(v.id));
              setSelectedVisitIds(new Set());
              flashNotice(isAr ? 'تم حذف جميع زيارات الصيانة المعروضة' : 'All displayed visits deleted');
            }}
            isAr={isAr}
          />

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <tr>
                    <th className="p-3 w-8">
                      <input
                        type="checkbox"
                        checked={filteredVisits.length > 0 && selectedVisitIds.size === filteredVisits.length}
                        onChange={e =>
                          setSelectedVisitIds(
                            e.target.checked ? new Set(filteredVisits.map(v => v.id)) : new Set()
                          )
                        }
                        className="rounded border-slate-300 dark:border-slate-600"
                      />
                    </th>
                    <th className="p-3 font-semibold">{isAr ? 'الزيارة والأعمال' : 'Visit & Work'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'الأصل / العميل' : 'Asset / Customer'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'التاريخ والفني' : 'Date & Technician'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'التكلفة الإجمالية' : 'Total Cost'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredVisits.map(v => {
                    const st = visitStatusMeta(v.status);
                    const linkedInv = v.invoiceId
                      ? invoices.find(inv => inv.id === v.invoiceId)
                      : undefined;
                    const invPaid = linkedInv ? linkedInv.amountPaid >= linkedInv.grandTotal : false;
                    const invPartial =
                      linkedInv && linkedInv.amountPaid > 0 && linkedInv.amountPaid < linkedInv.grandTotal;
                    const itemsCount = v.items?.length || 0;
                    return (
                      <tr
                        key={v.id}
                        onClick={() => openEditVisit(v)}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                      >
                        <td className="p-3" onClick={e => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedVisitIds.has(v.id)}
                            onChange={e => {
                              const next = new Set(selectedVisitIds);
                              if (e.target.checked) next.add(v.id);
                              else next.delete(v.id);
                              setSelectedVisitIds(next);
                            }}
                            className="rounded border-slate-300 dark:border-slate-600"
                          />
                        </td>
                        <td className="p-3">
                          <div className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                            {v.visitNo} {v.scheduleNo ? `· ${v.scheduleNo}` : ''}
                          </div>
                          <div className="font-bold text-slate-900 dark:text-white line-clamp-1">{v.workPerformed}</div>
                          <div className="text-[11px] text-slate-400">
                            {typeLabel(v.maintenanceType)}
                            {itemsCount > 0 ? ` · ${itemsCount} ${isAr ? 'بند' : 'items'}` : ''}
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="font-medium text-slate-800 dark:text-slate-200">{v.assetName}</div>
                          {v.customerName && <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">{v.customerName}</div>}
                        </td>
                        <td className="p-3">
                          <div className="font-mono tabular-nums text-slate-700 dark:text-slate-300">{v.visitDate}</div>
                          <div className="text-[11px] text-slate-400">{v.technicianName || '—'}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                            {formatCurrency(v.totalCost)}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                            {isAr ? 'بنود/قطع:' : 'Items:'} {formatCurrency(v.sparePartsCost)} · {isAr ? 'أجور:' : 'Labor:'}{' '}
                            {formatCurrency(v.laborCost)}
                          </div>
                        </td>
                        <td className="p-3">
                          <span className={`font-semibold whitespace-nowrap ${st.cls}`}>
                            {isAr ? st.ar : st.en}
                          </span>
                          {linkedInv && (
                            <div className="mt-1">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                                  invPaid
                                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                    : invPartial
                                    ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                    : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                                }`}
                              >
                                <Receipt className="w-2.5 h-2.5" />
                                <span>
                                  {linkedInv.number} ·{' '}
                                  {invPaid
                                    ? isAr ? 'مسددة' : 'Paid'
                                    : invPartial
                                    ? isAr ? 'جزئي' : 'Partial'
                                    : isAr ? 'غير مسددة' : 'Unpaid'}
                                </span>
                              </span>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredVisits.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">
                        {isAr ? 'لا توجد زيارات صيانة مسجلة.' : 'No maintenance visits found.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'issues' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="relative flex-1 min-w-[220px]">
              <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isAr ? 'right-3' : 'left-3'}`} />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={isAr ? 'بحث في البلاغات، السيريال، الأصول...' : 'Search issue tickets...'}
                className={`w-full py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 ${
                  isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
                }`}
              />
            </div>

            <select
              value={issueStatusFilter}
              onChange={e => setIssueStatusFilter(e.target.value as 'all' | MaintenanceIssueStatus)}
              className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
            >
              <option value="all">{isAr ? 'جميع الحالات' : 'All Statuses'}</option>
              <option value="open">{isAr ? 'مفتوح' : 'Open'}</option>
              <option value="in_progress">{isAr ? 'تحت المعالجة' : 'In Progress'}</option>
              <option value="resolved">{isAr ? 'تم الحل' : 'Resolved'}</option>
              <option value="closed">{isAr ? 'مغلق' : 'Closed'}</option>
            </select>
          </div>

          <SelectionExportBar
            selectedCount={selectedIssueIds.size}
            totalCount={filteredIssues.length}
            onToggleSelectAll={() =>
              setSelectedIssueIds(
                filteredIssues.length > 0 && selectedIssueIds.size === filteredIssues.length
                  ? new Set()
                  : new Set(filteredIssues.map(i => i.id))
              )
            }
            onClearSelection={() => setSelectedIssueIds(new Set())}
            onExportExcel={() => handleExportIssues('excel')}
            onExportPdf={() => handleExportIssues('pdf')}
            onDeleteSelected={() => {
              selectedIssueIds.forEach(id => deleteMaintenanceIssue(id));
              setSelectedIssueIds(new Set());
              flashNotice(isAr ? 'تم حذف البلاغات المحددة' : 'Selected issues deleted');
            }}
            onDeleteAll={() => {
              filteredIssues.forEach(i => deleteMaintenanceIssue(i.id));
              setSelectedIssueIds(new Set());
              flashNotice(isAr ? 'تم حذف جميع البلاغات المعروضة' : 'All displayed issues deleted');
            }}
            isAr={isAr}
          />

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <tr>
                    <th className="p-3 w-8">
                      <input
                        type="checkbox"
                        checked={filteredIssues.length > 0 && selectedIssueIds.size === filteredIssues.length}
                        onChange={e =>
                          setSelectedIssueIds(
                            e.target.checked ? new Set(filteredIssues.map(i => i.id)) : new Set()
                          )
                        }
                        className="rounded border-slate-300 dark:border-slate-600"
                      />
                    </th>
                    <th className="p-3 font-semibold">{isAr ? 'البلاغ والعطل' : 'Issue'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'الأصل والضمان' : 'Asset & Warranty'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'المبلّغ والتاريخ' : 'Reported By'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'الأولوية' : 'Priority'}</th>
                    <th className="p-3 font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredIssues.map(issue => {
                    const pr = priorityMeta(issue.priority);
                    const st = issueStatusMeta(issue.status);
                    const resp = responsibilityMeta(issue.responsibilityParty, issue.warrantyStatus);
                    return (
                      <tr
                        key={issue.id}
                        onClick={() => openEditIssue(issue)}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                      >
                        <td className="p-3" onClick={e => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedIssueIds.has(issue.id)}
                            onChange={e => {
                              const next = new Set(selectedIssueIds);
                              if (e.target.checked) next.add(issue.id);
                              else next.delete(issue.id);
                              setSelectedIssueIds(next);
                            }}
                            className="rounded border-slate-300 dark:border-slate-600"
                          />
                        </td>
                        <td className="p-3">
                          <div className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400">{issue.issueNo}</div>
                          <div className="font-bold text-slate-900 dark:text-white">{issue.subject}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-medium text-slate-800 dark:text-slate-200">{issue.assetName}</div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                            <span className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-semibold ${resp.cls}`}>
                              {isAr ? resp.ar : resp.en}
                            </span>
                            <ShieldCheck className="w-3 h-3 shrink-0" />
                            <span>
                              {issue.warrantyStatus === 'under_warranty'
                                ? isAr ? 'ضمن الضمان' : 'Under Warranty'
                                : isAr ? 'خارج الضمان' : 'Out of Warranty'}
                            </span>
                            {issue.serialNumber && <span className="font-mono">· {issue.serialNumber}</span>}
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">
                            {issue.customerName || issue.reportedBy}
                          </div>
                          {issue.customerName && issue.reportedBy && issue.reportedBy !== issue.customerName && (
                            <div className="text-[11px] text-slate-500">{issue.reportedBy}</div>
                          )}
                          <div className="font-mono text-[11px] text-slate-400">{issue.reportedDate}</div>
                        </td>
                        <td className="p-3">
                          <span className={`font-semibold whitespace-nowrap ${pr.cls}`}>
                            {isAr ? pr.ar : pr.en}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className={`font-semibold whitespace-nowrap ${st.cls}`}>
                            {isAr ? st.ar : st.en}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredIssues.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">
                        {isAr ? 'لا توجد بلاغات أعطال مطابقة.' : 'No issue tickets found.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'reports' && canViewMaintenanceReports && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <ReportDateRangeFilter
              dateFrom={dateFrom}
              dateTo={dateTo}
              onChangeFrom={setDateFrom}
              onChangeTo={setDateTo}
              onReset={() => {
                setDateFrom('');
                setDateTo('');
              }}
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleExportVisits('excel', true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold whitespace-nowrap"
              >
                <span>{isAr ? 'تصدير Excel' : 'Export Excel'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isAr ? 'طباعة التقرير' : 'Print Report'}</span>
              </button>
            </div>
          </div>

          <div id="printable-report" className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                <div className="text-xs text-slate-500 mb-1">{isAr ? 'تكلفة قطع الغيار' : 'Spare Parts Cost'}</div>
                <div className="text-xl font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                  {formatCurrency(reportCostSummary.parts)}
                </div>
              </div>
              <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                <div className="text-xs text-slate-500 mb-1">{isAr ? 'تكلفة أجور الفنيين' : 'Labor Cost'}</div>
                <div className="text-xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
                  {formatCurrency(reportCostSummary.labor)}
                </div>
              </div>
              <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                <div className="text-xs text-slate-500 mb-1">{isAr ? 'إجمالي تكلفة الصيانة للفترة' : 'Total Period Cost'}</div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatCurrency(reportCostSummary.total)}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">{formatReportPeriodLabel(dateFrom, dateTo, isAr)}</div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
                {isAr ? 'توزيع تكاليف وزيارات الصيانة حسب النوع' : 'Maintenance Visits & Costs by Type'}
              </h3>
              <div className="space-y-3">
                {reportCostSummary.breakdown.map(row => (
                  <div key={row.type} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {row.label} ({row.count} {isAr ? 'زيارة' : 'visits'})
                      </span>
                      <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                        {formatCurrency(row.cost)} · {row.share}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full"
                        style={{ width: `${Math.max(row.share, row.count > 0 ? 4 : 0)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'settings' && canAccessMaintenanceSettings && (
        <ModuleSettingsPanel moduleKey="maintenance" />
      )}

      {/* SCHEDULE MODAL */}
      {isSchModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingSch ? (isAr ? 'تعديل جدول الصيانة' : 'Edit Schedule') : isAr ? 'جدول صيانة جديد' : 'New Maintenance Schedule'}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingSch && (
                  <button
                    type="button"
                    onClick={() => {
                      const sch = editingSch;
                      setIsSchModalOpen(false);
                      openAddVisit(sch, undefined);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 text-xs font-semibold"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تسجيل زيارة صيانة' : 'Log Visit'}</span>
                  </button>
                )}
                {editingSch && (
                  confirmDeleteSch ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          deleteMaintenanceSchedule(editingSch.id);
                          setIsSchModalOpen(false);
                          flashNotice(isAr ? 'تم حذف جدول الصيانة' : 'Maintenance schedule deleted');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSch(false)}
                        className="px-2 py-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSch(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button type="button" onClick={() => setIsSchModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveSchedule} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'رقم الجدول' : 'Schedule No'}</label>
                  <input
                    type="text"
                    value={schForm.scheduleNo}
                    onChange={e => setSchForm({ ...schForm, scheduleNo: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'عنوان خطة الصيانة *' : 'Title *'}</label>
                  <input
                    type="text"
                    required
                    value={schForm.title}
                    onChange={e => setSchForm({ ...schForm, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الأصل الثابت المرتبط' : 'Fixed Asset'}</label>
                  <SelectOrAdd
                    entityType="fixed_asset"
                    value={schForm.assetId}
                    placeholder={isAr ? '-- معدة خارجية / مخصصة --' : '-- Custom Asset --'}
                    onChange={val => {
                      const ast = fixedAssets.find(a => a.id === val);
                      setSchForm(prev => ({
                        ...prev,
                        assetId: val,
                        assetName: ast ? ast.name : prev.assetName
                      }));
                    }}
                    onCreated={ast => {
                      setSchForm(prev => ({
                        ...prev,
                        assetName: ast.name
                      }));
                    }}
                    options={fixedAssets.map(a => ({ value: a.id, label: a.name, sublabel: a.assetCode }))}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'اسم المعدة / الجهاز *' : 'Asset / Equipment Name *'}</label>
                  <input
                    type="text"
                    required
                    value={schForm.assetName}
                    onChange={e => setSchForm({ ...schForm, assetName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'العميل (اختياري)' : 'Customer (Optional)'}</label>
                  <PartySearchSelect
                    type="client"
                    selectedId={schForm.customerId}
                    selectedName={schForm.customerName}
                    placeholder={isAr ? 'صيانة أصول داخلية' : 'Internal Asset'}
                    onSelect={party =>
                      setSchForm(prev => ({
                        ...prev,
                        customerId: party.id,
                        customerName: party.name
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'نوع الصيانة' : 'Type'}</label>
                  <select
                    value={schForm.maintenanceType}
                    onChange={e => setSchForm({ ...schForm, maintenanceType: e.target.value as MaintenanceType })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="preventive">{isAr ? 'صيانة وقائية' : 'Preventive'}</option>
                    <option value="corrective">{isAr ? 'صيانة علاجية' : 'Corrective'}</option>
                    <option value="calibration">{isAr ? 'معايرة' : 'Calibration'}</option>
                    <option value="inspection">{isAr ? 'تفتيش دوري' : 'Inspection'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الدورية' : 'Periodicity'}</label>
                  <select
                    value={schForm.periodicity}
                    onChange={e => setSchForm({ ...schForm, periodicity: e.target.value as MaintenancePeriodicity })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="weekly">{isAr ? 'أسبوعي' : 'Weekly'}</option>
                    <option value="monthly">{isAr ? 'شهري' : 'Monthly'}</option>
                    <option value="quarterly">{isAr ? 'ربع سنوي' : 'Quarterly'}</option>
                    <option value="semi_annual">{isAr ? 'نصف سنوي' : 'Semi-Annual'}</option>
                    <option value="annual">{isAr ? 'سنوي' : 'Annual'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'تاريخ الاستحقاق التالي' : 'Next Due Date'}</label>
                  <input
                    type="date"
                    value={schForm.nextDueDate}
                    onChange={e => setSchForm({ ...schForm, nextDueDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'المهندس / الفني المسؤول' : 'Assigned Technician'}</label>
                  <SelectOrAdd
                    entityType="employee"
                    value={schForm.assignedToId}
                    placeholder={isAr ? 'غير محدد' : 'Unassigned'}
                    onChange={val => setSchForm(prev => ({ ...prev, assignedToId: val }))}
                    options={employees.map(emp => ({ value: emp.id, label: emp.name }))}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الحالة' : 'Status'}</label>
                  <select
                    value={schForm.status}
                    onChange={e => setSchForm({ ...schForm, status: e.target.value as MaintenanceSchedule['status'] })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="active">{isAr ? 'نشط' : 'Active'}</option>
                    <option value="paused">{isAr ? 'متوقف مؤقتاً' : 'Paused'}</option>
                    <option value="completed">{isAr ? 'مكتمل' : 'Completed'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">{isAr ? 'بنود الفحص (Checklist)' : 'Checklist'}</label>
                <textarea
                  rows={2}
                  value={schForm.checklist}
                  onChange={e => setSchForm({ ...schForm, checklist: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <AttachmentsField
                attachments={schForm.attachments}
                onChange={attachments => setSchForm({ ...schForm, attachments })}
              />

              {schSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{schSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsSchModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                >
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VISIT MODAL */}
      {isVisitModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {editingVisit ? (isAr ? 'تعديل زيارة الصيانة وبنود الفوترة' : 'Edit Visit & Items') : isAr ? 'تسجيل زيارة صيانة جديدة' : 'Log Maintenance Visit'}
                </h3>
                {editingVisit?.invoiceNumber && (
                  <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-mono text-[11px] font-semibold shrink-0">
                    {editingVisit.invoiceNumber}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingVisit?.invoiceId ? (() => {
                  const linked = invoices.find(inv => inv.id === editingVisit.invoiceId);
                  if (!linked) return null;
                  return (
                    <>
                      {linked.amountPaid < linked.grandTotal && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsVisitModalOpen(false);
                            setPayingInvoiceId(linked.id);
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>{isAr ? 'سداد الفاتورة' : 'Record Payment'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setIsVisitModalOpen(false);
                          openInvoiceModal('invoice', linked);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span>{isAr ? `عرض الفاتورة (${linked.number})` : `View ${linked.number}`}</span>
                      </button>
                    </>
                  );
                })() : (
                  <button
                    type="button"
                    onClick={() => {
                      setVisitError('');
                      if (!visitForm.workPerformed.trim()) {
                        setVisitError(isAr ? 'يرجى إدخال وصف الأعمال المنفذة.' : 'Please enter work performed.');
                        return;
                      }
                      if (!visitForm.customerId) {
                        setVisitError(
                          isAr
                            ? 'يرجى اختيار العميل أولاً لتحويل الزيارة إلى فاتورة مبيعات.'
                            : 'Please select a customer first.'
                        );
                        return;
                      }
                      const payload = buildVisitPayload();
                      let saved: MaintenanceVisit;
                      if (editingVisit) {
                        updateMaintenanceVisit(editingVisit.id, payload);
                        saved = { ...editingVisit, ...payload };
                      } else {
                        saved = addMaintenanceVisit(payload);
                        if (visitForm.issueId) {
                          updateMaintenanceIssue(visitForm.issueId, { status: 'in_progress' });
                        }
                      }
                      setIsVisitModalOpen(false);
                      handleConvertVisitToInvoice(saved, false);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تحويل لفاتورة مبيعات' : 'Convert to Invoice'}</span>
                  </button>
                )}
                {editingVisit && (
                  <>
                    {editingVisit.status !== 'completed' && editingVisit.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => {
                          const todayStr = new Date().toISOString().split('T')[0];
                          updateMaintenanceVisit(editingVisit.id, {
                            status: 'completed',
                            completionDate: todayStr
                          });
                          setVisitForm(prev => ({ ...prev, status: 'completed', completionDate: todayStr }));
                          setEditingVisit({ ...editingVisit, status: 'completed', completionDate: todayStr });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-xs font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إتمام الزيارة' : 'Complete'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPrintingVisit(editingVisit)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{isAr ? 'طباعة' : 'Print'}</span>
                    </button>
                  </>
                )}
                {editingVisit && (() => {
                  const visitClient = editingVisit.customerId
                    ? clients.find(c => c.id === editingVisit.customerId)
                    : clients.find(c => c.name === editingVisit.customerName);
                  return (
                    <SendActionMenu
                      docType="maintenance_visit"
                      variant="outline"
                      getPayload={() => ({
                        docData: editingVisit as unknown as Record<string, unknown>,
                        printableDoc: mapMaintenanceVisitToPrintable(editingVisit, isAr),
                        referenceId: editingVisit.id,
                        referenceName: editingVisit.visitNo,
                        defaultPhone: visitClient?.phone || '',
                        defaultEmail: visitClient?.email || '',
                        defaultRecipientName: editingVisit.customerName || visitClient?.name || '',
                        defaultMessage: isAr
                          ? `مرحباً ${editingVisit.customerName || ''}، مرفق لكم تقرير زيارة الصيانة رقم ${editingVisit.visitNo} من ${settings.name}.`
                          : `Hello ${editingVisit.customerName || ''}, please find attached Maintenance Visit ${editingVisit.visitNo} from ${settings.name}.`
                      })}
                    />
                  );
                })()}
                {editingVisit && (
                  confirmDeleteVisit ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          deleteMaintenanceVisit(editingVisit.id);
                          setIsVisitModalOpen(false);
                          flashNotice(isAr ? 'تم حذف زيارة الصيانة' : 'Maintenance visit deleted');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteVisit(false)}
                        className="px-2 py-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteVisit(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button type="button" onClick={() => setIsVisitModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {visitError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{visitError}</span>
              </div>
            )}

            <form onSubmit={handleSaveVisit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="hidden">
                  <label className="block font-semibold mb-1">{isAr ? 'رقم الزيارة' : 'Visit No'}</label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={visitForm.visitNo}
                    title={isAr ? 'رقم الزيارة ثابت ولا يمكن تعديله' : 'Visit number is fixed and cannot be modified'}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 font-mono cursor-not-allowed select-all"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'تاريخ الزيارة' : 'Visit Date'}</label>
                  <input
                    type="date"
                    value={visitForm.visitDate}
                    onChange={e => setVisitForm({ ...visitForm, visitDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'هو على مين (جهة التحمل)' : 'Borne By'}</label>
                  <select
                    value={visitForm.responsibilityParty}
                    onChange={e =>
                      setVisitForm({
                        ...visitForm,
                        responsibilityParty: e.target.value as MaintenanceIssueResponsibility
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="customer">{isAr ? 'على العميل (يُفوتر للعميل)' : 'Billable to Customer'}</option>
                    <option value="company_warranty">{isAr ? 'على الشركة (ضمن الضمان)' : 'Company Warranty'}</option>
                    <option value="internal">{isAr ? 'صيانة داخلية (على الشركة)' : 'Internal Maintenance'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    {visitForm.responsibilityParty === 'customer'
                      ? isAr ? 'العميل (للفوترة والسداد) *' : 'Customer *'
                      : isAr ? 'العميل (اختياري)' : 'Customer (Optional)'}
                  </label>
                  <PartySearchSelect
                    type="client"
                    selectedId={visitForm.customerId}
                    selectedName={visitForm.customerName}
                    placeholder={isAr ? 'ابحث واختر العميل...' : 'Select customer...'}
                    onSelect={party => {
                      setVisitError('');
                      setVisitForm(prev => ({
                        ...prev,
                        customerId: party.id,
                        customerName: party.name
                      }));
                    }}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الأصل / الجهاز / المعدة *' : 'Asset / Equipment *'}</label>
                  <input
                    type="text"
                    required
                    value={visitForm.assetName}
                    onChange={e => setVisitForm({ ...visitForm, assetName: e.target.value })}
                    placeholder={isAr ? 'مثال: مكيف / ماكينة / سيارة...' : 'e.g. Equipment / Machine'}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الفني المنفذ' : 'Technician'}</label>
                  <SelectOrAdd
                    entityType="employee"
                    value={visitForm.technicianId}
                    placeholder={isAr ? 'غير محدد' : 'Unassigned'}
                    onChange={val => setVisitForm(prev => ({ ...prev, technicianId: val }))}
                    options={employees.map(emp => ({ value: emp.id, label: emp.name }))}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'نوع الصيانة' : 'Type'}</label>
                  <select
                    value={visitForm.maintenanceType}
                    onChange={e => setVisitForm({ ...visitForm, maintenanceType: e.target.value as MaintenanceType })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="preventive">{isAr ? 'وقائية' : 'Preventive'}</option>
                    <option value="corrective">{isAr ? 'علاجية' : 'Corrective'}</option>
                    <option value="calibration">{isAr ? 'معايرة' : 'Calibration'}</option>
                    <option value="inspection">{isAr ? 'تفتيش' : 'Inspection'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'المستودع (لصرف قطع الغيار)' : 'Warehouse'}</label>
                  <SelectOrAdd
                    entityType="warehouse"
                    value={visitForm.warehouseId}
                    placeholder={isAr ? 'اختر المستودع...' : 'Select warehouse...'}
                    onChange={val => setVisitForm(prev => ({ ...prev, warehouseId: val }))}
                    options={warehouses.map(w => ({ value: w.id, label: `${w.code} - ${w.name}` }))}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الحالة' : 'Status'}</label>
                  <select
                    value={visitForm.status}
                    onChange={e => setVisitForm({ ...visitForm, status: e.target.value as MaintenanceVisitStatus })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="scheduled">{isAr ? 'مجدولة' : 'Scheduled'}</option>
                    <option value="in_progress">{isAr ? 'قيد التنفيذ' : 'In Progress'}</option>
                    <option value="completed">{isAr ? 'مكتملة' : 'Completed'}</option>
                    <option value="cancelled">{isAr ? 'ملغاة' : 'Cancelled'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">{isAr ? 'الأعمال المنفذة ووصف الصيانة *' : 'Work Performed *'}</label>
                <textarea
                  rows={2}
                  required
                  value={visitForm.workPerformed}
                  onChange={e => setVisitForm({ ...visitForm, workPerformed: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              {/* Sales-Invoice-Style Services & Spare Parts Items Table */}
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      {isAr ? 'الخدمات وقطع الغيار والبنود' : 'Services & Line Items'}
                    </h4>

                    <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                      <span className="text-[11px] font-semibold text-slate-500">
                        {isAr ? 'الخصم:' : 'Discount:'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setVisitForm(p => ({ ...p, discountLevel: 'invoice' }))}
                        className={`px-2 py-0.5 text-[11px] font-semibold rounded ${
                          visitForm.discountLevel === 'invoice'
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {isAr ? 'على الزيارة' : 'Document'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisitForm(p => ({ ...p, discountLevel: 'item' }))}
                        className={`px-2 py-0.5 text-[11px] font-semibold rounded ${
                          visitForm.discountLevel === 'item'
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {isAr ? 'على البند' : 'Per Item'}
                      </button>
                    </div>

                    <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                      <span className="text-[11px] font-semibold text-slate-500">
                        {isAr ? 'الضريبة:' : 'Tax:'}
                      </span>
                      {(
                        [
                          { id: 'invoice' as const, ar: 'إجمالية', en: 'Invoice' },
                          { id: 'item' as const, ar: 'على البند', en: 'Per Item' },
                          { id: 'none' as const, ar: 'بدون ضريبة', en: 'None' }
                        ] as const
                      ).map(tm => (
                        <button
                          key={tm.id}
                          type="button"
                          onClick={() => setVisitForm(p => ({ ...p, taxLevel: tm.id }))}
                          className={`px-2 py-0.5 text-[11px] font-semibold rounded ${
                            visitForm.taxLevel === tm.id
                              ? 'bg-indigo-600 text-white'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {isAr ? tm.ar : tm.en}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setVisitForm(prev => ({ ...prev, items: [...prev.items, makeBlankVisitItem()] }))
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إضافة خدمة / بند' : 'Add Service / Item'}</span>
                  </button>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                  <table className="w-full text-xs text-start">
                    <thead>
                      <tr className="bg-slate-100/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 font-semibold">
                        <th className="py-2 px-3 min-w-[220px]">
                          {isAr ? 'الخدمة / قطعة الغيار والوصف' : 'Service / Item & Description'}
                        </th>
                        <th className="py-2 px-2 text-center w-20">{isAr ? 'الكمية' : 'Qty'}</th>
                        <th className="py-2 px-2 text-end w-28">{isAr ? 'السعر' : 'Price'}</th>
                        {visitForm.discountLevel === 'item' && (
                          <th className="py-2 px-2 text-center w-20">{isAr ? 'خصم %' : 'Disc %'}</th>
                        )}
                        {visitForm.taxLevel === 'item' && (
                          <th className="py-2 px-2 text-center w-20">{isAr ? 'ضريبة %' : 'Tax %'}</th>
                        )}
                        <th className="py-2 px-3 text-end w-28">{isAr ? 'الإجمالي' : 'Total'}</th>
                        <th className="py-2 px-2 w-9"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {visitForm.items.map((item, idx) => (
                        <tr key={item.id} className="align-top">
                          <td className="p-2">
                            <div className="space-y-1.5">
                              <SelectOrAdd
                                entityType="inventory_item"
                                compact
                                value={item.productId || ''}
                                onChange={val => handleVisitItemProductSelect(idx, val)}
                                placeholder={isAr ? 'اختر خدمة / صنف أو أضف جديد...' : 'Select service or item...'}
                                options={inventory.map(p => ({
                                  value: p.id,
                                  label: `${p.name} (${p.type === 'service' ? (isAr ? 'خدمة' : 'Service') : p.sku})`
                                }))}
                              />
                              <input
                                type="text"
                                value={item.description}
                                onChange={e => handleVisitItemChange(idx, 'description', e.target.value)}
                                placeholder={isAr ? 'وصف الخدمة أو قطعة الغيار...' : 'Service or part description...'}
                                className="w-full px-2.5 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                              />
                            </div>
                          </td>
                          <td className="p-2">
                            <NumericInput
                              min={1}
                              value={item.quantity}
                              onChange={val => handleVisitItemChange(idx, 'quantity', val)}
                              className="w-full px-2 py-1.5 text-xs text-center font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded tabular-nums"
                            />
                          </td>
                          <td className="p-2">
                            <NumericInput
                              min={0}
                              value={item.unitPrice}
                              onChange={val => handleVisitItemChange(idx, 'unitPrice', val)}
                              className="w-full px-2 py-1.5 text-xs text-end font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded tabular-nums"
                            />
                          </td>
                          {visitForm.discountLevel === 'item' && (
                            <td className="p-2">
                              <NumericInput
                                min={0}
                                max={100}
                                value={item.discountPercent}
                                onChange={val => handleVisitItemChange(idx, 'discountPercent', val)}
                                className="w-full px-2 py-1.5 text-xs text-center font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded tabular-nums"
                              />
                            </td>
                          )}
                          {visitForm.taxLevel === 'item' && (
                            <td className="p-2">
                              <NumericInput
                                min={0}
                                max={100}
                                value={item.taxPercent}
                                onChange={val => handleVisitItemChange(idx, 'taxPercent', val)}
                                className="w-full px-2 py-1.5 text-xs text-center font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded tabular-nums"
                              />
                            </td>
                          )}
                          <td className="p-2 text-end font-semibold text-slate-900 dark:text-white tabular-nums font-mono">
                            {formatCurrency(visitTotals.computedItems[idx]?.total ?? item.total)}
                          </td>
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              disabled={visitForm.items.length <= 1}
                              onClick={() =>
                                setVisitForm(prev => ({
                                  ...prev,
                                  items: prev.items.filter((_, i) => i !== idx)
                                }))
                              }
                              className="text-slate-400 hover:text-rose-500 disabled:opacity-30"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Visit Totals & Additional Labor */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold mb-1">
                        {isAr ? 'أجور فنية / مصنعية إضافية' : 'Additional Labor Fee'}
                      </label>
                      <NumericInput
                        min={0}
                        value={visitForm.laborCost}
                        onChange={val => setVisitForm({ ...visitForm, laborCost: val })}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                      />
                    </div>
                    {!hasVisitItemValues && (
                      <div>
                        <label className="block font-semibold mb-1">
                          {isAr ? 'تكلفة قطع غيار (يدوي)' : 'Manual Parts Cost'}
                        </label>
                        <NumericInput
                          min={0}
                          value={visitForm.sparePartsCost}
                          onChange={val => setVisitForm({ ...visitForm, sparePartsCost: val })}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                        />
                      </div>
                    )}
                    {visitForm.discountLevel === 'invoice' && (
                      <div>
                        <label className="block font-semibold mb-1">
                          {isAr ? 'خصم على إجمالي الزيارة' : 'Document Discount'}
                        </label>
                        <div className="flex gap-1">
                          <select
                            value={visitForm.invoiceDiscountType}
                            onChange={e =>
                              setVisitForm({
                                ...visitForm,
                                invoiceDiscountType: e.target.value as InvoiceDiscountType
                              })
                            }
                            className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                          >
                            <option value="percent">%</option>
                            <option value="amount">{isAr ? 'مبلغ' : 'Amt'}</option>
                          </select>
                          <NumericInput
                            min={0}
                            value={visitForm.invoiceDiscountValue}
                            onChange={val => setVisitForm({ ...visitForm, invoiceDiscountValue: val })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                          />
                        </div>
                      </div>
                    )}
                    {visitForm.taxLevel === 'invoice' && (
                      <div>
                        <label className="block font-semibold mb-1">
                          {isAr ? 'نسبة الضريبة الإجمالية (%)' : 'Invoice Tax (%)'}
                        </label>
                        <NumericInput
                          min={0}
                          max={100}
                          value={visitForm.invoiceTaxPercent}
                          onChange={val => setVisitForm({ ...visitForm, invoiceTaxPercent: val })}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">{isAr ? 'ملاحظات الزيارة' : 'Visit Notes'}</label>
                    <input
                      type="text"
                      value={visitForm.notes}
                      onChange={e => setVisitForm({ ...visitForm, notes: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2 h-fit">
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                    <span>{isAr ? 'مجموع البنود والخدمات:' : 'Items Subtotal:'}</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(hasVisitItemValues ? visitTotals.grossSubtotal : visitForm.sparePartsCost)}
                    </span>
                  </div>
                  {visitTotals.totalDiscount > 0 && (
                    <div className="flex items-center justify-between text-rose-600">
                      <span>{isAr ? 'إجمالي الخصم:' : 'Discount:'}</span>
                      <span className="font-mono tabular-nums">-{formatCurrency(visitTotals.totalDiscount)}</span>
                    </div>
                  )}
                  {visitTotals.totalTax > 0 && (
                    <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                      <span>{isAr ? 'الضريبة:' : 'Tax:'}</span>
                      <span className="font-mono tabular-nums">{formatCurrency(visitTotals.totalTax)}</span>
                    </div>
                  )}
                  {Number(visitForm.laborCost) > 0 && (
                    <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                      <span>{isAr ? 'أجور فنية إضافية:' : 'Labor Fee:'}</span>
                      <span className="font-mono tabular-nums">{formatCurrency(Number(visitForm.laborCost))}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-sm font-bold text-indigo-600 dark:text-indigo-400">
                    <span>{isAr ? 'الصافي الإجمالي للزيارة:' : 'Grand Total:'}</span>
                    <span className="font-mono tabular-nums">{formatCurrency(computedVisitGrandTotal)}</span>
                  </div>
                </div>
              </div>

              <AttachmentsField
                attachments={visitForm.attachments}
                onChange={attachments => setVisitForm({ ...visitForm, attachments })}
              />

              {visitSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{visitSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsVisitModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                >
                  {isAr ? 'حفظ الزيارة' : 'Save Visit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ISSUE MODAL */}
      {isIssueModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingIssue ? (isAr ? 'تعديل بلاغ العطل' : 'Edit Issue') : isAr ? 'بلاغ عطل / صيانة جديد' : 'New Maintenance Issue'}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingIssue && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const iss = editingIssue;
                        setIsIssueModalOpen(false);
                        openAddVisit(undefined, iss);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 hover:bg-sky-100 text-xs font-semibold"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                      <span>{isAr ? 'زيارة صيانة' : 'Log Visit'}</span>
                    </button>
                    {editingIssue.status !== 'resolved' && editingIssue.status !== 'closed' && (
                      <button
                        type="button"
                        onClick={() => {
                          updateMaintenanceIssue(editingIssue.id, { status: 'resolved' });
                          setIssueForm(prev => ({ ...prev, status: 'resolved' }));
                          setEditingIssue({ ...editingIssue, status: 'resolved' });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-xs font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تم الحل' : 'Resolve'}</span>
                      </button>
                    )}
                  </>
                )}
                {editingIssue && (() => {
                  const issueClient = editingIssue.customerId
                    ? clients.find(c => c.id === editingIssue.customerId)
                    : clients.find(c => c.name === editingIssue.customerName);
                  return (
                    <SendActionMenu
                      docType="maintenance_issue"
                      variant="outline"
                      getPayload={() => ({
                        docData: editingIssue as unknown as Record<string, unknown>,
                        referenceId: editingIssue.id,
                        referenceName: editingIssue.issueNo,
                        defaultPhone: issueClient?.phone || '',
                        defaultEmail: issueClient?.email || '',
                        defaultRecipientName: editingIssue.customerName || editingIssue.reportedBy || issueClient?.name || '',
                        defaultMessage: isAr
                          ? `مرحباً ${editingIssue.customerName || ''}، بخصوص بلاغ الصيانة رقم ${editingIssue.issueNo} (${editingIssue.subject}) من ${settings.name}.`
                          : `Hello ${editingIssue.customerName || ''}, regarding maintenance ticket ${editingIssue.issueNo} (${editingIssue.subject}) from ${settings.name}.`
                      })}
                    />
                  );
                })()}
                {editingIssue && (
                  confirmDeleteIssue ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          deleteMaintenanceIssue(editingIssue.id);
                          setIsIssueModalOpen(false);
                          flashNotice(isAr ? 'تم حذف بلاغ العطل' : 'Issue ticket deleted');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteIssue(false)}
                        className="px-2 py-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteIssue(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )
                )}
                <button type="button" onClick={() => setIsIssueModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {issueError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{issueError}</span>
              </div>
            )}

            <form onSubmit={handleSaveIssue} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3">
                <div className="hidden">
                  <label className="block font-semibold mb-1">{isAr ? 'رقم البلاغ' : 'Issue No'}</label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={issueForm.issueNo}
                    title={isAr ? 'رقم البلاغ ثابت ولا يمكن تعديله' : 'Issue number is fixed and cannot be modified'}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 font-mono cursor-not-allowed select-all"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'عنوان العطل *' : 'Subject *'}</label>
                  <input
                    type="text"
                    required
                    value={issueForm.subject}
                    onChange={e => setIssueForm({ ...issueForm, subject: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'هو على مين (جهة التحمل) *' : 'Responsibility *'}</label>
                  <select
                    value={issueForm.responsibilityParty}
                    onChange={e => {
                      const val = e.target.value as MaintenanceIssueResponsibility;
                      setIssueError('');
                      setIssueForm(prev => ({
                        ...prev,
                        responsibilityParty: val,
                        warrantyStatus: val === 'company_warranty' ? 'under_warranty' : 'out_of_warranty'
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="customer">{isAr ? 'على العميل (مأجور)' : 'On Customer (Billable)'}</option>
                    <option value="company_warranty">{isAr ? 'على الشركة (ضمن الضمان)' : 'On Company (Under Warranty)'}</option>
                    <option value="internal">{isAr ? 'صيانة داخلية (أصول الشركة)' : 'Internal Maintenance'}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">
                    {issueForm.responsibilityParty === 'customer'
                      ? isAr ? 'اختيار العميل *' : 'Select Customer *'
                      : isAr ? 'العميل (اختياري)' : 'Customer (Optional)'}
                  </label>
                  <PartySearchSelect
                    type="client"
                    selectedId={issueForm.customerId}
                    selectedName={issueForm.customerName}
                    placeholder={isAr ? 'ابحث واختر العميل...' : 'Search & select customer...'}
                    onSelect={party => {
                      setIssueError('');
                      setIssueForm(prev => ({
                        ...prev,
                        customerId: party.id,
                        customerName: party.name,
                        reportedBy: prev.reportedBy || party.name
                      }));
                    }}
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الأصل الثابت المرتبط (اختياري)' : 'Fixed Asset (Optional)'}</label>
                  <SelectOrAdd
                    entityType="fixed_asset"
                    value={issueForm.assetId}
                    placeholder={isAr ? '-- معدة / جهاز عميل أو مخصص --' : '-- Custom / Client Equipment --'}
                    onChange={val => {
                      const ast = fixedAssets.find(a => a.id === val);
                      setIssueForm(prev => ({
                        ...prev,
                        assetId: val,
                        assetName: ast ? ast.name : prev.assetName,
                        serialNumber: ast?.serialNumber || prev.serialNumber
                      }));
                    }}
                    onCreated={ast => {
                      setIssueForm(prev => ({
                        ...prev,
                        assetName: ast.name,
                        serialNumber: ast.serialNumber || prev.serialNumber
                      }));
                    }}
                    options={fixedAssets.map(a => ({ value: a.id, label: a.name, sublabel: a.assetCode }))}
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'اسم المعدة / الجهاز *' : 'Asset / Device Name *'}</label>
                  <input
                    type="text"
                    required
                    value={issueForm.assetName}
                    onChange={e => setIssueForm({ ...issueForm, assetName: e.target.value })}
                    placeholder={isAr ? 'أدخل اسم الجهاز أو المعدة...' : 'Equipment / device name...'}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الرقم التسلسلي (Serial)' : 'Serial Number'}</label>
                  <input
                    type="text"
                    value={issueForm.serialNumber}
                    onChange={e => setIssueForm({ ...issueForm, serialNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'المبلّغ / الشخص المسؤول' : 'Reported By'}</label>
                  <input
                    type="text"
                    value={issueForm.reportedBy}
                    onChange={e => setIssueForm({ ...issueForm, reportedBy: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'حالة الضمان' : 'Warranty Status'}</label>
                  <select
                    value={issueForm.warrantyStatus}
                    onChange={e => setIssueForm({ ...issueForm, warrantyStatus: e.target.value as MaintenanceIssue['warrantyStatus'] })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="under_warranty">{isAr ? 'ضمن الضمان' : 'Under Warranty'}</option>
                    <option value="out_of_warranty">{isAr ? 'خارج الضمان' : 'Out of Warranty'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الأولوية' : 'Priority'}</label>
                  <select
                    value={issueForm.priority}
                    onChange={e => setIssueForm({ ...issueForm, priority: e.target.value as MaintenancePriority })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="low">{isAr ? 'منخفضة' : 'Low'}</option>
                    <option value="medium">{isAr ? 'متوسطة' : 'Medium'}</option>
                    <option value="high">{isAr ? 'عالية' : 'High'}</option>
                    <option value="critical">{isAr ? 'حرجة' : 'Critical'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الحالة' : 'Status'}</label>
                  <select
                    value={issueForm.status}
                    onChange={e => setIssueForm({ ...issueForm, status: e.target.value as MaintenanceIssueStatus })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="open">{isAr ? 'مفتوح' : 'Open'}</option>
                    <option value="in_progress">{isAr ? 'تحت المعالجة' : 'In Progress'}</option>
                    <option value="resolved">{isAr ? 'تم الحل' : 'Resolved'}</option>
                    <option value="closed">{isAr ? 'مغلق' : 'Closed'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">{isAr ? 'تفاصيل الحل / الفحص' : 'Resolution Details'}</label>
                <textarea
                  rows={2}
                  value={issueForm.resolutionDetails}
                  onChange={e => setIssueForm({ ...issueForm, resolutionDetails: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <AttachmentsField
                attachments={issueForm.attachments}
                onChange={attachments => setIssueForm({ ...issueForm, attachments })}
              />

              {issueSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{issueSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsIssueModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                >
                  {isAr ? 'حفظ البلاغ' : 'Save Issue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {payingInvoiceId && (() => {
        const payingInv: Invoice | undefined = invoices.find(inv => inv.id === payingInvoiceId);
        if (!payingInv) return null;
        return (
          <RecordPaymentModal
            isOpen={true}
            onClose={() => setPayingInvoiceId(null)}
            direction="receive"
            documentNumber={payingInv.number}
            partyName={payingInv.clientName}
            totalAmount={Math.abs(payingInv.grandTotal)}
            alreadyPaid={Math.abs(payingInv.amountPaid)}
            defaultPaymentMethod={payingInv.paymentMethod}
            onConfirm={payload => {
              markInvoicePaid(payingInv.id, payload.amount, payload);
              setPayingInvoiceId(null);
              flashNotice(
                isAr
                  ? `تم تسجيل سداد مبلغ ${formatCurrency(payload.amount)} للفاتورة ${payingInv.number}`
                  : `Recorded payment of ${formatCurrency(payload.amount)} for ${payingInv.number}`
              );
            }}
          />
        );
      })()}

      {printingVisit && (
        <DocumentPrintModal
          doc={mapMaintenanceVisitToPrintable(printingVisit, isAr)}
          onClose={() => setPrintingVisit(null)}
          titleAr={`تقرير زيارة الصيانة: ${printingVisit.visitNo}`}
          titleEn={`Maintenance Visit Report: ${printingVisit.visitNo}`}
          elementId="printable-document"
        />
      )}
    </div>
  );
};
