import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Printer,
  Banknote,
  Edit3,
  RotateCcw,
  Trash2,
  X,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import {
  AppointmentType,
  HealthcareServiceUnit,
  Patient,
  ReceptionAppointmentFor,
  ReceptionBooking,
  ReceptionBookingServiceRow
} from '../../types/erp';
import {
  buildBookingServiceRow,
  calculateAgeFromDob,
  computeNextQueueNumber,
  formatDateDMY,
  getBookingStatusLabel,
  getStaffDiscountPercent,
  normalizeStaffCategory,
  recalculateServiceRow,
  resolveUserAllowedUnitIds
} from './healthcareLogic';
import { ReceptionPrintModal } from './ReceptionPrintModal';
import { ReceptionThermalReceiptView } from './ReceptionThermalReceiptView';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { NumericInput } from '../../components/Common/NumericInput';
import { SendActionMenu } from '../../components/Common/SendActionMenu';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';
import { mapReceptionBookingToPrintable } from '../../utils/printableDocMappers';

export const ReceptionBookingTab: React.FC = () => {
  const {
    receptionBookings,
    createReceptionBooking,
    collectReceptionPayment,
    reopenReceptionBookingForAmendment,
    saveAmendedReceptionBooking,
    cancelReceptionBooking,
    refundReceptionBookingPayment,
    deleteReceptionBooking,
    healthcareServiceUnits,
    medicalDepartments,
    healthcarePractitioners,
    appointmentTypes,
    patients,
    clients,
    chartOfAccounts,
    paymentMethods,
    currentUser,
    getUserReceptionConfig,
    getDefaultPrintFormat,
    settings,
    language,
    formatCurrency,
    hasPermission,
    getDocTypeConfig
  } = useErp();

  const unitDiscountOverrides = getDocTypeConfig('healthcare_service_unit').standardOverrides || {};
  const resolveVisibleStaffDiscountPct = (
    staffCategory: string | undefined,
    unit?: HealthcareServiceUnit
  ) => {
    const normalized = normalizeStaffCategory(staffCategory);
    if (normalized === 'من العاملين' && unitDiscountOverrides.staffDiscountPercent?.hidden) return 0;
    if (
      normalized === 'من أقارب العاملين' &&
      unitDiscountOverrides.staffChildrenDiscountPercent?.hidden
    ) {
      return 0;
    }
    if (normalized === 'مؤدي الخدمات' && unitDiscountOverrides.serviceProviderDiscountPercent?.hidden) {
      return 0;
    }
    return getStaffDiscountPercent(normalized, unit);
  };

  const isAr = language === 'ar';

  const canCreate = hasPermission('healthcare', 'create');
  const canEdit = hasPermission('healthcare', 'edit');
  const canDelete = hasPermission('healthcare', 'delete');

  const userConfig = getUserReceptionConfig(currentUser?.id);
  const allowedUnitIds = resolveUserAllowedUnitIds(userConfig, currentUser?.role);
  const isUnitRestricted = Boolean(allowedUnitIds);
  const restrictedServiceUnits = useMemo(
    () =>
      allowedUnitIds
        ? healthcareServiceUnits.filter(u => allowedUnitIds.includes(u.id))
        : healthcareServiceUnits,
    [allowedUnitIds, healthcareServiceUnits]
  );

  const cashBankAccounts = useMemo(
    () =>
      chartOfAccounts.filter(
        a =>
          !a.isGroup &&
          a.rootType === 'Asset' &&
          (a.code.startsWith('111') ||
            a.code.startsWith('112') ||
            a.nameAr.includes('خزين') ||
            a.nameAr.includes('بنك') ||
            a.nameAr.includes('نقد'))
      ),
    [chartOfAccounts]
  );

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ReceptionBooking['status']>('All');
  const [dateFilter, setDateFilter] = useState('');
  const [unitFilter, setUnitFilter] = useState(
    allowedUnitIds && allowedUnitIds.length === 1 ? allowedUnitIds[0] : ''
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleteWarning, setBulkDeleteWarning] = useState('');

  // Print Modal
  const [printState, setPrintState] = useState<{
    booking: ReceptionBooking;
    format: 'receipt80' | 'a4';
  } | null>(null);

  // Create / View / Amend Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [activeBookingId, setActiveBookingId] = useState<string | null>(null);
  const [isAmending, setIsAmending] = useState(false);
  const [confirmDeleteBooking, setConfirmDeleteBooking] = useState(false);
  const [formError, setFormError] = useState('');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Form fields for new or amended booking
  const today = new Date().toISOString().split('T')[0];
  const nowHHmm = new Date().toTimeString().slice(0, 5);

  const [appointmentFor, setAppointmentFor] = useState<ReceptionAppointmentFor>('Service Unit');
  const [serviceUnitId, setServiceUnitId] = useState(
    restrictedServiceUnits[0]?.id || healthcareServiceUnits[0]?.id || ''
  );
  const [departmentId, setDepartmentId] = useState(medicalDepartments[0]?.id || '');
  const [practitionerId, setPractitionerId] = useState('');
  const [bookingDate, setBookingDate] = useState(today);
  const [bookingTime, setBookingTime] = useState(nowHHmm);
  const [patientId, setPatientId] = useState('');
  const [source, setSource] = useState('حجز حضوري بالاستقبال');
  const [referringPractitionerId, setReferringPractitionerId] = useState('');
  const [notes, setNotes] = useState('');
  const [services, setServices] = useState<ReceptionBookingServiceRow[]>([]);

  // 60-day patient history collapsible toggle
  const [historyOpen, setHistoryOpen] = useState(false);

  // Expanded rows in "الخدمات الطبية المطلوبة" (collapsed shows only الخدمة، الكمية، السعر، الصافي)
  const [expandedServiceRows, setExpandedServiceRows] = useState<Record<string, boolean>>({});

  // Sub-modals: Create Payment & Cancel/Refund
  const [payModalBooking, setPayModalBooking] = useState<ReceptionBooking | null>(null);
  const [payAmountInput, setPayAmountInput] = useState('0');
  const [payMode, setPayMode] = useState(
    userConfig?.defaultModeOfPayment || paymentMethods[0]?.nameAr || 'نقداً (خزينة الكاش)'
  );
  const [payAccountId, setPayAccountId] = useState(
    userConfig?.defaultCashAccountId || cashBankAccounts[0]?.id || 'acc-111'
  );
  const [payError, setPayError] = useState('');

  const [refundModalBooking, setRefundModalBooking] = useState<ReceptionBooking | null>(null);
  const [refundMode, setRefundMode] = useState<'full_cancel' | 'partial_refund'>('full_cancel');
  const [refundAmount, setRefundAmount] = useState(0);
  const [refundReason, setRefundReason] = useState('');
  const [refundError, setRefundError] = useState('');

  const activeBooking = useMemo(
    () => (activeBookingId ? receptionBookings.find(b => b.id === activeBookingId) || null : null),
    [activeBookingId, receptionBookings]
  );

  // Filter visible bookings (multi-unit restriction applied automatically)
  const visibleBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return receptionBookings.filter(b => {
      if (allowedUnitIds && (!b.serviceUnitId || !allowedUnitIds.includes(b.serviceUnitId))) {
        return false;
      }
      if (statusFilter !== 'All' && b.status !== statusFilter) return false;
      if (dateFilter && b.bookingDate !== dateFilter) return false;
      if (unitFilter && b.serviceUnitId !== unitFilter) return false;
      if (!q) return true;
      return (
        b.bookingNumber.toLowerCase().includes(q) ||
        b.patientName.toLowerCase().includes(q) ||
        (b.patientMobile || '').toLowerCase().includes(q) ||
        b.practitionerName.toLowerCase().includes(q)
      );
    });
  }, [receptionBookings, allowedUnitIds, statusFilter, dateFilter, unitFilter, search]);

  // Practitioners filtered dynamically by selected Service Unit when booking for Service Unit
  const availablePractitioners = useMemo(() => {
    const activeOnly = healthcarePractitioners.filter(p => p.status === 'Active');
    let list = activeOnly;
    if (appointmentFor === 'Service Unit' && serviceUnitId) {
      const assigned = activeOnly.filter(p => p.serviceUnitIds.includes(serviceUnitId));
      if (assigned.length > 0) list = assigned;
    } else if (appointmentFor === 'Department' && departmentId) {
      const inDept = activeOnly.filter(p => p.departmentId === departmentId);
      if (inDept.length > 0) list = inDept;
    }
    if (practitionerId && !list.some(p => p.id === practitionerId)) {
      const picked = activeOnly.find(p => p.id === practitionerId);
      if (picked) return [picked, ...list];
    }
    return list;
  }, [healthcarePractitioners, appointmentFor, serviceUnitId, departmentId, practitionerId]);

  const selectedPatient = useMemo(
    () => patients.find(p => p.id === patientId) || null,
    [patients, patientId]
  );

  const selectedPatientAge = useMemo(
    () => calculateAgeFromDob(selectedPatient?.dateOfBirth),
    [selectedPatient?.dateOfBirth]
  );

  const selectedServiceUnit = useMemo(
    () =>
      appointmentFor === 'Service Unit'
        ? healthcareServiceUnits.find(u => u.id === serviceUnitId)
        : undefined,
    [appointmentFor, serviceUnitId, healthcareServiceUnits]
  );

  const activeStaffDiscountPct = useMemo(
    () => resolveVisibleStaffDiscountPct(selectedPatient?.staffCategory, selectedServiceUnit),
    [selectedPatient, selectedServiceUnit, unitDiscountOverrides]
  );

  const previewQueueNumber = useMemo(
    () => computeNextQueueNumber(receptionBookings, bookingDate, practitionerId),
    [receptionBookings, bookingDate, practitionerId]
  );

  // 60-day history of selected patient
  const patient60DayHistory = useMemo(() => {
    if (!patientId) return [];
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 60);
    const cutoffStr = cutoff.toISOString().split('T')[0];
    return receptionBookings
      .filter(b => b.patientId === patientId && b.id !== activeBookingId && b.bookingDate >= cutoffStr)
      .slice(0, 12);
  }, [receptionBookings, patientId, activeBookingId]);

  const bookingTotal = useMemo(
    () => Math.round(services.reduce((s, r) => s + (Number(r.amount) || 0), 0) * 100) / 100,
    [services]
  );
  const totalDuration = useMemo(
    () => services.reduce((s, r) => s + (Number(r.duration) || 0) * (Number(r.qty) || 1), 0),
    [services]
  );

  const reapplyStaffDiscountToRows = (
    rows: ReceptionBookingServiceRow[],
    pct: number
  ): ReceptionBookingServiceRow[] =>
    rows.map(r => {
      const gross = r.qty * r.rate;
      const disc = Math.round(gross * (pct / 100) * 100) / 100;
      return {
        ...r,
        discountAmount: disc,
        amount: Math.max(0, Math.round((gross - disc) * 100) / 100)
      };
    });

  const openNewBookingModal = () => {
    const defUnit = restrictedServiceUnits[0] || healthcareServiceUnits[0];
    const defUnitId = defUnit?.id || '';
    const matchingPrac = healthcarePractitioners.find(
      p => p.status === 'Active' && (!defUnitId || p.serviceUnitIds.includes(defUnitId))
    );
    const defPat = patients[0];
    const discPct = resolveVisibleStaffDiscountPct(defPat?.staffCategory, defUnit);
    const matchingApt =
      appointmentTypes.find(a =>
        a.serviceItems.some(si => si.dn === defUnitId)
      ) || appointmentTypes[0];

    const initialRows = matchingApt
      ? [
          buildBookingServiceRow(matchingApt, {
            serviceUnitId: defUnitId,
            departmentId: defUnit?.departmentId,
            qty: 1,
            staffDiscountPercent: discPct
          })
        ]
      : [];

    setActiveBookingId(null);
    setIsAmending(false);
    setConfirmDeleteBooking(false);
    setFormError('');
    setSaveNotice(null);
    setAppointmentFor('Service Unit');
    setServiceUnitId(defUnitId);
    setDepartmentId(defUnit?.departmentId || medicalDepartments[0]?.id || '');
    setPractitionerId(matchingPrac?.id || healthcarePractitioners[0]?.id || '');
    setBookingDate(today);
    setBookingTime(new Date().toTimeString().slice(0, 5));
    setPatientId(defPat?.id || '');
    setSource('حجز حضوري بالاستقبال');
    setReferringPractitionerId('');
    setNotes('');
    setServices(initialRows);
    setHistoryOpen(false);
    setExpandedServiceRows({});
    setEditorOpen(true);
  };

  const openViewBookingModal = (b: ReceptionBooking) => {
    setActiveBookingId(b.id);
    setIsAmending(!b.invoiced && b.status !== 'Cancelled');
    setConfirmDeleteBooking(false);
    setFormError('');
    setSaveNotice(null);
    setAppointmentFor(b.appointmentFor);
    setServiceUnitId(b.serviceUnitId || '');
    setDepartmentId(b.departmentId || '');
    setPractitionerId(b.practitionerId);
    setBookingDate(b.bookingDate);
    setBookingTime(b.bookingTime);
    setPatientId(b.patientId);
    setSource(b.source || '');
    setReferringPractitionerId(b.referringPractitionerId || '');
    setNotes(b.notes || '');
    setServices(b.services.map(s => ({ ...s })));
    setHistoryOpen(false);
    setExpandedServiceRows({});
    setEditorOpen(true);
  };

  const handleServiceUnitChange = (newUnitId: string, createdUnit?: HealthcareServiceUnit) => {
    setServiceUnitId(newUnitId);
    const unit = createdUnit || healthcareServiceUnits.find(u => u.id === newUnitId);
    // Keep practitioner if assigned to new unit, else auto-pick first assigned
    const currentStillValid = healthcarePractitioners.some(
      p => p.id === practitionerId && p.serviceUnitIds.includes(newUnitId)
    );
    if (!currentStillValid) {
      const nextPrac = healthcarePractitioners.find(
        p => p.status === 'Active' && p.serviceUnitIds.includes(newUnitId)
      );
      if (nextPrac) setPractitionerId(nextPrac.id);
    }
    const nextPct = resolveVisibleStaffDiscountPct(selectedPatient?.staffCategory, unit);
    const updatedRows = reapplyStaffDiscountToRows(services, nextPct);
    setServices(updatedRows);
  };

  const handlePatientChange = (newPatId: string, createdPatient?: Patient) => {
    setPatientId(newPatId);
    const pat = createdPatient || patients.find(p => p.id === newPatId);
    const nextPct = resolveVisibleStaffDiscountPct(pat?.staffCategory, selectedServiceUnit);
    const updatedRows = reapplyStaffDiscountToRows(services, nextPct);
    setServices(updatedRows);
  };

  const handleAddServiceRow = () => {
    const preferredApt =
      appointmentTypes.find(a =>
        a.serviceItems.some(si => si.dn === serviceUnitId)
      ) || appointmentTypes[0];
    if (!preferredApt) return;
    const row = buildBookingServiceRow(preferredApt, {
      serviceUnitId: appointmentFor === 'Service Unit' ? serviceUnitId : undefined,
      departmentId: appointmentFor === 'Department' ? departmentId : undefined,
      qty: 1,
      staffDiscountPercent: activeStaffDiscountPct
    });
    setServices([...services, row]);
  };

  const handleApplyAppointmentTypeToRow = (rowId: string, apt: AppointmentType) => {
    setServices(prev =>
      prev.map(r =>
        r.id === rowId
          ? buildBookingServiceRow(apt, {
              serviceUnitId: appointmentFor === 'Service Unit' ? serviceUnitId : undefined,
              departmentId: appointmentFor === 'Department' ? departmentId : undefined,
              qty: r.qty,
              staffDiscountPercent: activeStaffDiscountPct,
              existingId: r.id
            })
          : r
      )
    );
  };

  const handleChangeServiceApt = (rowId: string, aptId: string) => {
    const apt = appointmentTypes.find(a => a.id === aptId);
    if (!apt) return;
    handleApplyAppointmentTypeToRow(rowId, apt);
  };

  const handleUpdateServiceField = (
    rowId: string,
    field: 'qty' | 'rate' | 'discountAmount',
    value: number
  ) => {
    setServices(services.map(r => (r.id === rowId ? recalculateServiceRow(r, { [field]: value }) : r)));
  };

  const handleUpdateServiceDescription = (rowId: string, description: string) => {
    setServices(prev => prev.map(r => (r.id === rowId ? { ...r, description } : r)));
  };

  const toggleServiceRowExpand = (rowId: string, e?: React.MouseEvent) => {
    if (e) {
      const target = e.target as HTMLElement;
      if (target.closest('input, select, button, [role="button"], [data-stop-row-toggle]')) {
        return;
      }
    }
    setExpandedServiceRows(prev => ({ ...prev, [rowId]: !prev[rowId] }));
  };

  const handleRemoveServiceRow = (rowId: string) => {
    setServices(services.filter(r => r.id !== rowId));
  };

  const handleSubmitNewBooking = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!practitionerId) {
      setFormError('الطبيب مطلوب في كل حجز استقبال.');
      return;
    }
    if (!patientId || !selectedPatient) {
      setFormError('يجب اختيار المريض أو تسجيل ملف مريض جديد.');
      return;
    }
    if (services.length === 0) {
      setFormError('يجب إضافة خدمة واحدة على الأقل.');
      return;
    }

    const prac = healthcarePractitioners.find(p => p.id === practitionerId);
    const refPrac = healthcarePractitioners.find(p => p.id === referringPractitionerId);
    const unit = healthcareServiceUnits.find(u => u.id === serviceUnitId);
    const dept = medicalDepartments.find(d => d.id === departmentId);

    const res = createReceptionBooking({
      createdByUserId: currentUser?.id,
      createdByName: currentUser?.name,
      appointmentFor,
      serviceUnitId: appointmentFor === 'Service Unit' ? serviceUnitId : undefined,
      serviceUnitName: appointmentFor === 'Service Unit' ? unit?.name : undefined,
      departmentId: appointmentFor === 'Department' ? departmentId : undefined,
      departmentName: appointmentFor === 'Department' ? dept?.name : undefined,
      practitionerId,
      practitionerName: prac?.practitionerName || '',
      bookingDate,
      bookingTime,
      patientId: selectedPatient.id,
      patientName: selectedPatient.patientName,
      patientSex: selectedPatient.sex,
      patientMobile: selectedPatient.mobile,
      patientLocality: selectedPatient.locality,
      staffCategory: selectedPatient.staffCategory,
      staffDiscountPercent: activeStaffDiscountPct,
      customerId: selectedPatient.customerId,
      source: source.trim() || undefined,
      referringPractitionerId: refPrac?.id,
      referringPractitionerName: refPrac?.practitionerName,
      services,
      totalDuration,
      modeOfPayment: userConfig?.defaultModeOfPayment,
      cashAccountId: userConfig?.defaultCashAccountId,
      total: bookingTotal,
      notes: notes.trim() || undefined,
      initialPaymentAmount: 0
    });

    if (!res.ok || !res.booking) {
      setFormError(res.error || 'تعذر حفظ الحجز.');
      return;
    }
    setActiveBookingId(res.booking.id);
    setIsAmending(false);
    setSaveNotice('تم تأكيد وحفظ الحجز بنجاح');
  };

  const handleStartAmendment = () => {
    if (!activeBooking) return;
    const res = reopenReceptionBookingForAmendment(activeBooking.id);
    if (!res.ok) {
      setFormError(res.error || 'تعذر فتح الحجز للتعديل.');
      return;
    }
    setIsAmending(true);
    setFormError('');
  };

  const handleSaveAmendment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBooking) return;
    setFormError('');
    if (!practitionerId || services.length === 0) {
      setFormError('الطبيب وخدمة واحدة على الأقل مطلوبان.');
      return;
    }
    const prac = healthcarePractitioners.find(p => p.id === practitionerId);
    const unit = healthcareServiceUnits.find(u => u.id === serviceUnitId);
    const dept = medicalDepartments.find(d => d.id === departmentId);

    const res = saveAmendedReceptionBooking(activeBooking.id, {
      appointmentFor,
      serviceUnitId: appointmentFor === 'Service Unit' ? serviceUnitId : undefined,
      serviceUnitName: appointmentFor === 'Service Unit' ? unit?.name : undefined,
      departmentId: appointmentFor === 'Department' ? departmentId : undefined,
      departmentName: appointmentFor === 'Department' ? dept?.name : undefined,
      practitionerId,
      practitionerName: prac?.practitionerName || '',
      bookingDate,
      bookingTime,
      services,
      totalDuration,
      staffDiscountPercent: activeStaffDiscountPct,
      total: bookingTotal,
      notes: notes.trim() || undefined
    });
    if (!res.ok) {
      setFormError(res.error || 'تعذر حفظ التعديل.');
      return;
    }
    setIsAmending(false);
    setSaveNotice('تم حفظ تعديل الحجز بنجاح');
  };

  const openCollectPaymentModal = (b: ReceptionBooking) => {
    setPayModalBooking(b);
    setPayAccountId(
      userConfig?.defaultCashAccountId || b.cashAccountId || cashBankAccounts[0]?.id || ''
    );
    setPayMode(
      userConfig?.defaultModeOfPayment || b.modeOfPayment || paymentMethods[0]?.nameAr || ''
    );
    setPayAmountInput('0');
    setPayError('');
  };

  const handleConfirmCollectPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalBooking) return;
    setPayError('');
    const parsedAmount = Number(payAmountInput) || 0;
    const res = collectReceptionPayment(payModalBooking.id, {
      amount: parsedAmount,
      modeOfPayment: payMode,
      cashAccountId: payAccountId
    });
    if (!res.ok) {
      setPayError(res.error || 'تعذر تسجيل الدفعة.');
      return;
    }
    setPayModalBooking(null);
  };

  const openRefundModal = (b: ReceptionBooking, mode: 'full_cancel' | 'partial_refund') => {
    setRefundModalBooking(b);
    setRefundMode(mode);
    setRefundAmount(mode === 'partial_refund' ? b.paidAmount : b.paidAmount);
    setRefundReason('');
    setRefundError('');
  };

  const handleConfirmRefundOrCancel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundModalBooking) return;
    setRefundError('');
    if (!refundReason.trim()) {
      setRefundError('سبب الإلغاء / المرتجع مطلوب.');
      return;
    }
    if (refundMode === 'full_cancel') {
      const res = cancelReceptionBooking(refundModalBooking.id, refundReason);
      if (!res.ok) {
        setRefundError(res.error || 'تعذر إلغاء الحجز.');
        return;
      }
      setRefundModalBooking(null);
    } else {
      const res = refundReceptionBookingPayment(refundModalBooking.id, refundAmount, refundReason);
      if (!res.ok) {
        setRefundError(res.error || 'تعذر تنفيذ مرتجع الدفعة.');
        return;
      }
      setRefundModalBooking(null);
    }
  };

  const isReadOnlyView = Boolean(activeBooking && !isAmending);

  const visibleSelectedCount = visibleBookings.filter(b => selectedIds.has(b.id)).length;
  const allVisibleSelected = visibleBookings.length > 0 && visibleSelectedCount === visibleBookings.length;

  const toggleSelectBooking = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllBookings = () => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (allVisibleSelected) visibleBookings.forEach(b => next.delete(b.id));
      else visibleBookings.forEach(b => next.add(b.id));
      return next;
    });
  };

  const handleExportBookings = (format: 'excel' | 'pdf') => {
    const records = getExportRecords(visibleBookings, selectedIds);
    const title = isAr ? 'سجل حجوزات الاستقبال' : 'Reception Bookings';
    const columns = [
      { header: isAr ? 'رقم الحجز' : 'Booking No.', key: 'bookingNumber' },
      { header: isAr ? 'الدور' : 'Queue', key: 'queueNumber' },
      { header: isAr ? 'التاريخ' : 'Date', key: 'bookingDate' },
      { header: isAr ? 'الوقت' : 'Time', key: 'bookingTime' },
      { header: isAr ? 'المريض' : 'Patient', key: 'patientName' },
      { header: isAr ? 'الموبايل' : 'Mobile', key: 'patientMobile' },
      { header: isAr ? 'الوحدة / القسم' : 'Unit / Dept', key: 'unit' },
      { header: isAr ? 'الطبيب' : 'Practitioner', key: 'practitionerName' },
      { header: isAr ? 'الخدمات' : 'Services', key: 'services' },
      { header: isAr ? 'الإجمالي' : 'Total', key: 'total' },
      { header: isAr ? 'المدفوع' : 'Paid', key: 'paidAmount' },
      { header: isAr ? 'المتبقي' : 'Outstanding', key: 'outstandingAmount' },
      { header: isAr ? 'الحالة' : 'Status', key: 'status' }
    ];
    const rows = records.map(b => ({
      bookingNumber: b.bookingNumber,
      queueNumber: `#${b.queueNumber}`,
      bookingDate: formatDateDMY(b.bookingDate),
      bookingTime: b.bookingTime,
      patientName: b.patientName,
      patientMobile: b.patientMobile || '-',
      unit: b.serviceUnitName || b.departmentName || '-',
      practitionerName: b.practitionerName,
      services: b.services.map(s => s.description || s.appointmentTypeName).join('، '),
      total: b.total,
      paidAmount: b.paidAmount,
      outstandingAmount: b.outstandingAmount,
      status: getBookingStatusLabel(b.status)
    }));
    if (format === 'excel') {
      exportToExcel({
        fileName: `reception_bookings_${new Date().toISOString().split('T')[0]}`,
        sheetName: title,
        columns,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title,
        companyName: settings.name,
        companyNameEn: settings.nameEn,
        taxNumber: settings.taxNumber,
        isAr,
        columns,
        rows
      });
    }
  };

  const handleBulkDeleteBookings = (targets: ReceptionBooking[]) => {
    setBulkDeleteWarning('');
    const deletable = targets.filter(b => b.status === 'Cancelled');
    const blockedCount = targets.length - deletable.length;
    deletable.forEach(b => deleteReceptionBooking(b.id));
    if (deletable.length > 0) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        deletable.forEach(b => next.delete(b.id));
        return next;
      });
    }
    if (blockedCount > 0) {
      setBulkDeleteWarning(
        `لا يمكن حذف ${blockedCount} حجز ساري مباشرة لحماية القيود المحاسبية؛ يرجى إلغاء الحجز أولاً من نافذة الحجز ثم حذفه.`
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="بحث برقم الحجز، المريض، الموبايل، الطبيب..."
              className="w-full pr-9 pl-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <input
            type="date"
            value={dateFilter}
            onChange={e => setDateFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
            title="تصفية بالتاريخ"
          />

          <div className="w-44">
            <SelectOrAdd
              entityType="searchable"
              hideQuickAdd
              value={statusFilter}
              onChange={v => setStatusFilter((v || 'All') as 'All' | ReceptionBooking['status'])}
              allowAllOption={{ value: 'All', label: 'كل الحالات' }}
              options={[
                { value: 'Paid', label: 'مدفوع' },
                { value: 'Partly Paid', label: 'مدفوع جزئياً' },
                { value: 'Unpaid', label: 'غير مدفوع' },
                { value: 'Cancelled', label: 'ملغي' }
              ]}
            />
          </div>

          <div className="w-52">
            <SelectOrAdd
              entityType="hc_service_unit"
              hideQuickAdd
              value={
                isUnitRestricted && restrictedServiceUnits.length === 1
                  ? restrictedServiceUnits[0].id
                  : unitFilter
              }
              disabled={isUnitRestricted && restrictedServiceUnits.length <= 1}
              onChange={setUnitFilter}
              allowAllOption={{ value: '', label: 'كل الوحدات' }}
              options={restrictedServiceUnits.map(u => ({ value: u.id, label: u.name }))}
            />
          </div>

          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="px-2.5 py-2 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              مسح التاريخ
            </button>
          )}
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={openNewBookingModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            حجز استقبال جديد
          </button>
        )}
      </div>

      {bulkDeleteWarning && (
        <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{bulkDeleteWarning}</span>
          </div>
          <button
            type="button"
            onClick={() => setBulkDeleteWarning('')}
            className="p-1 rounded hover:bg-amber-100 dark:hover:bg-amber-900/50"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <SelectionExportBar
        totalCount={visibleBookings.length}
        selectedCount={visibleSelectedCount}
        onToggleSelectAll={toggleSelectAllBookings}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportExcel={() => handleExportBookings('excel')}
        onExportPdf={() => handleExportBookings('pdf')}
        onDeleteSelected={
          canDelete
            ? () => handleBulkDeleteBookings(visibleBookings.filter(b => selectedIds.has(b.id)))
            : undefined
        }
        onDeleteAll={canDelete ? () => handleBulkDeleteBookings(visibleBookings) : undefined}
        isAr={isAr}
      />

      {/* Bookings Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                <th className="py-3 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAllBookings}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-3.5 font-bold whitespace-nowrap">رقم الحجز</th>
                <th className="py-3 px-3.5 font-bold whitespace-nowrap text-center">الدور</th>
                <th className="py-3 px-3.5 font-bold whitespace-nowrap">التاريخ / الوقت</th>
                <th className="py-3 px-3.5 font-bold whitespace-nowrap">المريض</th>
                <th className="py-3 px-3.5 font-bold whitespace-nowrap">وحدة الخدمات / الطبيب</th>
                <th className="py-3 px-3.5 font-bold">الخدمات</th>
                <th className="py-3 px-3.5 font-bold whitespace-nowrap text-left">الإجمالي</th>
                <th className="py-3 px-3.5 font-bold whitespace-nowrap text-left">المدفوع</th>
                <th className="py-3 px-3.5 font-bold whitespace-nowrap text-left">المتبقي</th>
                <th className="py-3 px-3.5 font-bold whitespace-nowrap text-center">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleBookings.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-slate-400">
                    لا توجد حجوزات مطابقة للفلاتر الحالية.
                  </td>
                </tr>
              ) : (
                visibleBookings.map(b => {
                  const isSelected = selectedIds.has(b.id);
                  return (
                    <tr
                      key={b.id}
                      onClick={() => openViewBookingModal(b)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                          : 'hover:bg-indigo-50/40 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectBooking(b.id)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3.5 font-bold text-indigo-700 dark:text-indigo-400 tabular-nums whitespace-nowrap">
                        <span className="hover:underline">{b.bookingNumber}</span>
                      </td>
                      <td className="py-3 px-3.5 text-center font-extrabold text-slate-800 dark:text-slate-100 tabular-nums">
                        #{b.queueNumber}
                      </td>
                      <td className="py-3 px-3.5 text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        <div>{formatDateDMY(b.bookingDate)}</div>
                        <div className="text-[11px] text-slate-400">{b.bookingTime}</div>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="font-bold text-slate-900 dark:text-white">{b.patientName}</div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {b.patientMobile}
                          {b.staffCategory !== 'عادي' ? ` • ${b.staffCategory}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {b.serviceUnitName || b.departmentName || '-'}
                        </div>
                        <div className="text-[11px] text-slate-500">{b.practitionerName}</div>
                      </td>
                      <td className="py-3 px-3.5 text-slate-600 dark:text-slate-300 max-w-[220px] truncate">
                        {b.services.map(s => s.description || s.appointmentTypeName).join('، ')}
                      </td>
                      <td className="py-3 px-3.5 text-left tabular-nums font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                        {formatCurrency(b.total)}
                      </td>
                      <td className="py-3 px-3.5 text-left tabular-nums font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {formatCurrency(b.paidAmount)}
                      </td>
                      <td
                        className={`py-3 px-3.5 text-left tabular-nums font-bold whitespace-nowrap ${
                          b.outstandingAmount > 0.005
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {formatCurrency(b.outstandingAmount)}
                      </td>
                      <td className="py-3 px-3.5 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
                            b.status === 'Paid'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : b.status === 'Partly Paid'
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                              : b.status === 'Unpaid'
                              ? 'bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                        >
                          {getBookingStatusLabel(b.status)}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* NEW / VIEW / AMEND RECEPTION BOOKING MODAL */}
      {editorOpen && (
        <div className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[93vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
              <div className="flex items-center gap-3">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  {activeBooking
                    ? `حجز استقبال: ${activeBooking.bookingNumber}`
                    : 'حجز استقبال جديد'}
                </h3>
                {activeBooking && (
                  <span
                    className={`px-2.5 py-0.5 rounded text-[11px] font-bold ${
                      activeBooking.status === 'Paid'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : activeBooking.status === 'Partly Paid'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        : activeBooking.status === 'Unpaid'
                        ? 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                    }`}
                  >
                    {getBookingStatusLabel(activeBooking.status)}
                  </span>
                )}
                {isAmending && (
                  <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                    وضع التعديل (يحتفظ بالمدفوعات السابقة)
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeBooking && (
                  <>
                    <SendActionMenu
                      docType="reception_booking"
                      variant="outline"
                      getPayload={() => {
                        const linkedPatient = patients.find(p => p.id === activeBooking.patientId);
                        const linkedClient = linkedPatient?.customerId
                          ? clients.find(c => c.id === linkedPatient.customerId)
                          : undefined;
                        const activeBuilderFormat = getDefaultPrintFormat('reception_booking');
                        const formattedBookingDate = formatDateDMY(activeBooking.bookingDate);
                        return {
                          docData: activeBooking as unknown as Record<string, unknown>,
                          printableDoc: mapReceptionBookingToPrintable(activeBooking, true),
                          printFormatId: activeBuilderFormat?.id,
                          printableElementId: 'reception-thermal-capture',
                          pdfPaperSize: 'Thermal80',
                          referenceId: activeBooking.id,
                          referenceName: activeBooking.bookingNumber,
                          defaultPhone:
                            activeBooking.patientMobile ||
                            linkedPatient?.mobile ||
                            linkedClient?.phone ||
                            '',
                          defaultEmail: linkedClient?.email || '',
                          defaultRecipientName: activeBooking.patientName || '',
                          defaultMessage: `مرحباً ${activeBooking.patientName}، مرفق لكم إيصال الحجز رقم ${activeBooking.bookingNumber} لدى د. ${activeBooking.practitionerName} بتاريخ ${formattedBookingDate} (دور #${activeBooking.queueNumber}) من ${settings.name}.`
                        };
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setPrintState({ booking: activeBooking, format: 'receipt80' })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      إيصال 80mm
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintState({ booking: activeBooking, format: 'a4' })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      فاتورة A4
                    </button>
                    {activeBooking.status === 'Cancelled' && canDelete && (
                      confirmDeleteBooking ? (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">تأكيد الحذف؟</span>
                          <button
                            type="button"
                            onClick={() => {
                              deleteReceptionBooking(activeBooking.id);
                              setConfirmDeleteBooking(false);
                              setEditorOpen(false);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
                          >
                            نعم، احذف
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteBooking(false)}
                            className="px-2 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold"
                          >
                            تراجع
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteBooking(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          حذف السجل
                        </button>
                      )
                    )}
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <form
              onSubmit={isAmending ? handleSaveAmendment : handleSubmitNewBooking}
              className="flex-1 overflow-y-auto p-5 space-y-5"
            >
              {formError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Workflow Action Bar for existing booking */}
              {activeBooking && activeBooking.status !== 'Cancelled' && !isAmending && (
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <div>
                      <span className="text-slate-500">فاتورة المبيعات: </span>
                      <strong className="tabular-nums text-slate-900 dark:text-white">
                        {activeBooking.refSalesInvoiceNumber || '-'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500">الإجمالي: </span>
                      <strong className="tabular-nums text-slate-900 dark:text-white">
                        {formatCurrency(activeBooking.total)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500">المدفوع: </span>
                      <strong className="tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(activeBooking.paidAmount)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500">المتبقي: </span>
                      <strong className="tabular-nums text-rose-600 dark:text-rose-400">
                        {formatCurrency(activeBooking.outstandingAmount)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500">أنشأ الحجز: </span>
                      <strong className="text-slate-800 dark:text-slate-200">
                        {activeBooking.createdByName || '-'}
                      </strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {activeBooking.outstandingAmount > 0.005 && (
                      <button
                        type="button"
                        onClick={() => openCollectPaymentModal(activeBooking)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700"
                      >
                        <Banknote className="w-3.5 h-3.5" />
                        إنشاء الدفع
                      </button>
                    )}
                    {canEdit && (
                      <button
                        type="button"
                        onClick={handleStartAmendment}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        تعديل الحجز
                      </button>
                    )}
                    {canDelete && (
                      <>
                        {activeBooking.paidAmount > 0.005 && (
                          <button
                            type="button"
                            onClick={() => openRefundModal(activeBooking, 'partial_refund')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-amber-600 text-white hover:bg-amber-700"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            مرتجع دفعة مع بقاء الخدمة
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openRefundModal(activeBooking, 'full_cancel')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          إلغاء الخدمة بالكامل
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Cancelled Banner */}
              {activeBooking?.status === 'Cancelled' && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="font-extrabold">تم إلغاء هذا الحجز ({activeBooking.returnSalesInvoiceNumber})</div>
                    <div>السبب: {activeBooking.cancellationReason || '-'} • بواسطة: {activeBooking.cancelledByName || '-'}</div>
                  </div>
                </div>
              )}

              {/* Target & Scheduling Section */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    الحجز لصالح *
                  </label>
                  <SelectOrAdd
                    entityType="searchable"
                    hideQuickAdd
                    required
                    disabled={isReadOnlyView || isUnitRestricted}
                    value={appointmentFor}
                    onChange={v =>
                      setAppointmentFor((v as ReceptionAppointmentFor) || 'Service Unit')
                    }
                    options={[
                      { value: 'Service Unit', label: 'وحدة خدمات (Service Unit)' },
                      { value: 'Department', label: 'قسم طبي (Department)' },
                      { value: 'Practitioner', label: 'طبيب مباشر (Doctor)' }
                    ]}
                  />
                </div>

                {appointmentFor === 'Service Unit' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      وحدة الخدمات الطبية *
                    </label>
                    <SelectOrAdd
                      entityType="hc_service_unit"
                      hideQuickAdd={isUnitRestricted}
                      value={serviceUnitId}
                      onChange={newId => handleServiceUnitChange(newId)}
                      onCreated={unit => handleServiceUnitChange(unit.id, unit)}
                      options={restrictedServiceUnits.map(u => ({ value: u.id, label: u.name }))}
                      disabled={isReadOnlyView || (isUnitRestricted && restrictedServiceUnits.length <= 1)}
                      required
                      fallbackDisplay={activeBooking?.serviceUnitName || ''}
                    />
                  </div>
                )}

                {appointmentFor === 'Department' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      القسم الطبي *
                    </label>
                    <SelectOrAdd
                      entityType="hc_department"
                      value={departmentId}
                      onChange={setDepartmentId}
                      options={medicalDepartments.map(d => ({ value: d.id, label: d.name }))}
                      disabled={isReadOnlyView}
                      required
                      fallbackDisplay={activeBooking?.departmentName || ''}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    الطبيب *
                  </label>
                  <SelectOrAdd
                    entityType="hc_practitioner"
                    value={practitionerId}
                    onChange={setPractitionerId}
                    options={availablePractitioners.map(p => ({
                      value: p.id,
                      label: p.practitionerName
                    }))}
                    defaultServiceUnitId={appointmentFor === 'Service Unit' ? serviceUnitId : undefined}
                    defaultDepartmentId={appointmentFor === 'Department' ? departmentId : undefined}
                    disabled={isReadOnlyView}
                    required
                    fallbackDisplay={activeBooking?.practitionerName || ''}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      التاريخ
                    </label>
                    <input
                      type="date"
                      disabled={isReadOnlyView}
                      value={bookingDate}
                      onChange={e => setBookingDate(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      الدور
                    </label>
                    <div className="px-2.5 py-2 text-xs font-extrabold text-center rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 tabular-nums">
                      #{activeBooking ? activeBooking.queueNumber : previewQueueNumber}
                    </div>
                  </div>
                </div>
              </div>

              {/* Patient Section + 60-day history */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    المريض *
                  </label>
                  <SelectOrAdd
                    entityType="hc_patient"
                    value={patientId}
                    onChange={newId => handlePatientChange(newId)}
                    onCreated={createdPat => handlePatientChange(createdPat.id, createdPat)}
                    options={patients.map(p => ({
                      value: p.id,
                      label: `${p.patientName} — ${p.mobile} (${p.staffCategory})`
                    }))}
                    disabled={Boolean(activeBooking)}
                    required
                    fallbackDisplay={activeBooking?.patientName || ''}
                  />
                </div>

                {patientId && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setHistoryOpen(v => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                    >
                      {historyOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      سجل المريض (آخر 60 يوم: {patient60DayHistory.length})
                    </button>
                  </div>
                )}

                {/* Patient metadata & Staff Discount Automatic Banner */}
                {selectedPatient && (selectedPatientAge || selectedPatient.nationalId || activeStaffDiscountPct > 0) && (
                  <div className="space-y-2">
                    {(selectedPatientAge || selectedPatient.nationalId) && (
                      <div className="flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300">
                        {selectedPatientAge && (
                          <span>
                            العمر: <strong className="text-slate-900 dark:text-white tabular-nums">{selectedPatientAge.label}</strong>
                          </span>
                        )}
                        {selectedPatient.nationalId && (
                          <span>
                            الرقم القومي: <strong className="text-slate-900 dark:text-white tabular-nums" dir="ltr">{selectedPatient.nationalId}</strong>
                          </span>
                        )}
                      </div>
                    )}
                    {activeStaffDiscountPct > 0 && (
                      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-800 dark:text-indigo-200">
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-indigo-600" />
                        <span>
                          تم تطبيق خصم فئة <strong>{normalizeStaffCategory(selectedPatient.staffCategory)}</strong> بنسبة{' '}
                          <strong className="tabular-nums">{activeStaffDiscountPct}%</strong> تلقائياً حسب إعدادات وحدة الخدمات.
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* 60-Day Booking History */}
                {historyOpen && (
                  <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
                    {patient60DayHistory.length === 0 ? (
                      <div className="text-xs text-slate-400">لا توجد حجوزات سابقة لهذا المريض خلال آخر 60 يوماً.</div>
                    ) : (
                      <table className="w-full text-[11px] text-right border-collapse">
                        <thead>
                          <tr className="text-slate-500 border-b border-slate-200 dark:border-slate-700">
                            <th className="py-1.5 px-2">الحجز</th>
                            <th className="py-1.5 px-2">التاريخ</th>
                            <th className="py-1.5 px-2">العيادة / الطبيب</th>
                            <th className="py-1.5 px-2">الخدمات</th>
                            <th className="py-1.5 px-2">الحالة</th>
                            <th className="py-1.5 px-2 text-left">الإجمالي</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {patient60DayHistory.map(h => (
                            <tr key={h.id}>
                              <td className="py-1.5 px-2 font-bold tabular-nums">{h.bookingNumber}</td>
                              <td className="py-1.5 px-2 tabular-nums">{formatDateDMY(h.bookingDate)}</td>
                              <td className="py-1.5 px-2">{h.practitionerName}</td>
                              <td className="py-1.5 px-2">
                                {h.services.map(s => s.appointmentTypeName).join('، ')}
                              </td>
                              <td className="py-1.5 px-2">{getBookingStatusLabel(h.status)}</td>
                              <td className="py-1.5 px-2 text-left tabular-nums font-bold">
                                {formatCurrency(h.total)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>

              {/* Services Rows Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                    الخدمات الطبية المطلوبة (اضغط على الصف لعرض التفاصيل الكاملة)
                  </span>
                  {!isReadOnlyView && (
                    <button
                      type="button"
                      onClick={handleAddServiceRow}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      إضافة خدمة
                    </button>
                  )}
                </div>

                <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-x-auto">
                  <table className="w-full text-xs text-right border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                        <th className="p-2.5 w-8" />
                        <th className="p-2.5 font-bold">الخدمة</th>
                        <th className="p-2.5 font-bold text-center w-24">الكمية</th>
                        <th className="p-2.5 font-bold text-center w-28">السعر</th>
                        <th className="p-2.5 font-bold text-left w-28">الصافي</th>
                        {!isReadOnlyView && <th className="p-2.5 w-9" />}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {services.map(row => {
                        const isExpanded = Boolean(expandedServiceRows[row.id]);
                        return (
                          <React.Fragment key={row.id}>
                            <tr
                              onClick={e => toggleServiceRowExpand(row.id, e)}
                              className={`cursor-pointer transition-colors ${
                                isExpanded
                                  ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                                  : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                              }`}
                            >
                              <td className="p-2 text-center text-slate-400">
                                <button
                                  type="button"
                                  onClick={() => toggleServiceRowExpand(row.id)}
                                  title={isExpanded ? 'إخفاء التفاصيل' : 'عرض التفاصيل'}
                                  className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-500"
                                >
                                  {isExpanded ? (
                                    <ChevronUp className="w-4 h-4 text-indigo-600" />
                                  ) : (
                                    <ChevronDown className="w-4 h-4" />
                                  )}
                                </button>
                              </td>
                              <td className="p-2 min-w-[230px]" data-stop-row-toggle>
                                {isReadOnlyView ? (
                                  <span className="font-bold text-slate-900 dark:text-white">
                                    {row.appointmentTypeName}
                                  </span>
                                ) : (
                                  <SelectOrAdd
                                    entityType="hc_appointment_type"
                                    compact
                                    value={row.appointmentTypeId}
                                    onChange={newId => handleChangeServiceApt(row.id, newId)}
                                    onCreated={createdApt =>
                                      handleApplyAppointmentTypeToRow(row.id, createdApt)
                                    }
                                    options={appointmentTypes.map(a => ({
                                      value: a.id,
                                      label: a.name
                                    }))}
                                    defaultServiceUnitId={
                                      appointmentFor === 'Service Unit' ? serviceUnitId : undefined
                                    }
                                    required
                                    fallbackDisplay={row.appointmentTypeName}
                                  />
                                )}
                              </td>
                              <td className="p-2">
                                <NumericInput
                                  min={1}
                                  disabled={isReadOnlyView}
                                  value={row.qty}
                                  onChange={val =>
                                    handleUpdateServiceField(row.id, 'qty', val)
                                  }
                                  className="w-18 mx-auto block px-2 py-1 text-center text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums disabled:opacity-60"
                                />
                              </td>
                              <td className="p-2">
                                <NumericInput
                                  min={0}
                                  disabled={isReadOnlyView}
                                  value={row.rate}
                                  onChange={val =>
                                    handleUpdateServiceField(row.id, 'rate', val)
                                  }
                                  className="w-24 mx-auto block px-2 py-1 text-center text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums disabled:opacity-60"
                                />
                              </td>
                              <td className="p-2 text-left tabular-nums font-extrabold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                                {formatCurrency(row.amount)}
                              </td>
                              {!isReadOnlyView && (
                                <td className="p-2 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveServiceRow(row.id)}
                                    className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded"
                                    title="حذف الخدمة"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              )}
                            </tr>

                            {isExpanded && (
                              <tr className="bg-slate-50/90 dark:bg-slate-800/50 border-t border-dashed border-slate-200 dark:border-slate-700">
                                <td colSpan={isReadOnlyView ? 5 : 6} className="p-3.5">
                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-[11px]">
                                    <div>
                                      <div className="text-slate-500 font-semibold mb-1">بند الفوترة</div>
                                      <div className="font-bold text-slate-800 dark:text-slate-200">
                                        {row.serviceItemName || '-'}
                                      </div>
                                    </div>
                                    <div>
                                      <label className="block text-slate-500 font-semibold mb-1">الخصم</label>
                                      {isReadOnlyView ? (
                                        <div className="font-bold tabular-nums text-slate-800 dark:text-slate-200">
                                          {formatCurrency(row.discountAmount)}
                                        </div>
                                      ) : (
                                        <NumericInput
                                          min={0}
                                          value={row.discountAmount}
                                          onChange={val =>
                                            handleUpdateServiceField(
                                              row.id,
                                              'discountAmount',
                                              val
                                            )
                                          }
                                          className="w-full px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                                        />
                                      )}
                                    </div>
                                    <div>
                                      <div className="text-slate-500 font-semibold mb-1">حساب الإيراد</div>
                                      <div className="font-semibold text-slate-700 dark:text-slate-300">
                                        {row.incomeAccountName || '-'}
                                      </div>
                                    </div>
                                    <div>
                                      <div className="text-slate-500 font-semibold mb-1">المدة بالدقائق</div>
                                      <div className="font-bold tabular-nums text-slate-800 dark:text-slate-200">
                                        {row.duration || 0} دقيقة
                                      </div>
                                    </div>
                                    <div>
                                      <label className="block text-slate-500 font-semibold mb-1">الوصف / البيان</label>
                                      {isReadOnlyView ? (
                                        <div className="text-slate-700 dark:text-slate-300">
                                          {row.description || '-'}
                                        </div>
                                      ) : (
                                        <input
                                          type="text"
                                          value={row.description}
                                          onChange={e =>
                                            handleUpdateServiceDescription(row.id, e.target.value)
                                          }
                                          className="w-full px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                                        />
                                      )}
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Booking Total Summary on Creation OR Payment History on Existing */}
              {!activeBooking ? (
                <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    بعد حفظ الحجز وإصدار الفاتورة يمكنك الضغط على زر «إنشاء الدفع» في الأعلى لتحصيل الدفعة.
                  </span>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                    إجمالي الحجز: {formatCurrency(bookingTotal)}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                    سجل الدفعات والمرتجعات على هذا الحجز
                  </div>
                  <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-x-auto">
                    <table className="w-full text-xs text-right border-collapse">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                          <th className="p-2.5 font-bold">التاريخ</th>
                          <th className="p-2.5 font-bold">نوع المستند</th>
                          <th className="p-2.5 font-bold">رقم المستند</th>
                          <th className="p-2.5 font-bold">طريقة الدفع</th>
                          <th className="p-2.5 font-bold">الخزنة / البنك</th>
                          <th className="p-2.5 font-bold text-left">المبلغ</th>
                          <th className="p-2.5 font-bold">المستخدم المنشئ</th>
                          <th className="p-2.5 font-bold">ملاحظات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {activeBooking.paymentHistory.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="py-5 text-center text-slate-400">
                              لا توجد دفعات مسجلة على هذا الحجز حتى الآن.
                            </td>
                          </tr>
                        ) : (
                          activeBooking.paymentHistory.map(ph => (
                            <tr key={ph.id}>
                              <td className="p-2.5 tabular-nums">{formatDateDMY(ph.postingDate)}</td>
                              <td className="p-2.5">{ph.voucherType}</td>
                              <td className="p-2.5 font-bold tabular-nums">{ph.voucherNo}</td>
                              <td className="p-2.5">{ph.modeOfPayment}</td>
                              <td className="p-2.5">{ph.cashAccountName || '-'}</td>
                              <td
                                className={`p-2.5 text-left tabular-nums font-bold ${
                                  ph.amount < 0 ? 'text-rose-600' : 'text-emerald-600 dark:text-emerald-400'
                                }`}
                              >
                                {formatCurrency(ph.amount)}
                              </td>
                              <td className="p-2.5">
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                  {ph.createdByName || activeBooking.createdByName || '-'}
                                </span>
                                {ph.createdAt && (
                                  <div className="text-[10px] text-slate-400 tabular-nums">
                                    {new Date(ph.createdAt).toLocaleTimeString('ar-EG', {
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </div>
                                )}
                              </td>
                              <td className="p-2.5 text-slate-500">{ph.notes || '-'}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  ملاحظات الحجز
                </label>
                <input
                  type="text"
                  disabled={isReadOnlyView}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="ملاحظات إضافية للاستقبال أو الطبيب..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 disabled:opacity-60"
                />
              </div>

              {saveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{saveNotice}</span>
                </div>
              )}

              {/* Footer Actions */}
              {!isReadOnlyView ? (
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      if (isAmending) setIsAmending(false);
                      else setEditorOpen(false);
                    }}
                    className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                  >
                    إغلاق
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700"
                  >
                    {isAmending ? 'حفظ التعديل وإعادة إصدار الفاتورة' : 'تأكيد الحجز وإصدار الفاتورة'}
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                  >
                    إغلاق
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* CREATE PAYMENT MODAL */}
      {payModalBooking && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                إنشاء الدفع — {payModalBooking.bookingNumber}
              </h3>
              <button type="button" onClick={() => setPayModalBooking(null)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleConfirmCollectPayment} className="p-5 space-y-4">
              {payError && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-bold">
                  {payError}
                </div>
              )}
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 text-xs flex justify-between">
                <span>المريض: <strong>{payModalBooking.patientName}</strong></span>
                <span>المتبقي: <strong className="text-rose-600 tabular-nums">{formatCurrency(payModalBooking.outstandingAmount)}</strong></span>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">حساب الخزنة / البنك *</label>
                <SelectOrAdd
                  entityType="account"
                  defaultAccountRootType="Asset"
                  value={payAccountId}
                  onChange={setPayAccountId}
                  options={cashBankAccounts.map(acc => ({
                    value: acc.id,
                    label: `${acc.code} — ${acc.nameAr}`
                  }))}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">طريقة الدفع *</label>
                <SelectOrAdd
                  entityType="payment_method"
                  value={payMode}
                  onChange={val => {
                    const found = paymentMethods.find(p => p.id === val || p.nameAr === val);
                    setPayMode(found ? found.nameAr : val);
                  }}
                  onCreated={pm => setPayMode(pm.nameAr)}
                  options={paymentMethods.map(pm => ({
                    value: pm.nameAr,
                    label: pm.nameAr
                  }))}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">المبلغ المدفوع *</label>
                <NumericInput
                  required
                  min={0.01}
                  max={payModalBooking.outstandingAmount}
                  allowBlank
                  value={payAmountInput}
                  onChange={val => setPayAmountInput(val > 0 ? String(val) : '')}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums font-bold"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setPayModalBooking(null)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  تأكيد إنشاء الدفع
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CANCEL OR PARTIAL REFUND MODAL */}
      {refundModalBooking && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {refundMode === 'full_cancel'
                  ? 'إلغاء الخدمة بالكامل والمرتجع'
                  : 'مرتجع دفعة مع بقاء الخدمة'}
              </h3>
              <button type="button" onClick={() => setRefundModalBooking(null)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleConfirmRefundOrCancel} className="p-5 space-y-4">
              {refundError && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-bold">
                  {refundError}
                </div>
              )}

              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                {refundMode === 'full_cancel'
                  ? 'سيتم إلغاء الحجز بالكامل وعكس الفاتورة والدفعات المحصلة (أو إصدار إشعار مرتجع بتاريخ اليوم إذا كان الحجز في يوم سابق).'
                  : 'سيتم رد المبلغ المحدد للمريض مع بقاء الحجز والخدمة ساريين وإبقاء المديونية مفتوحة.'}
              </div>

              {refundMode === 'partial_refund' && (
                <div>
                  <label className="block text-xs font-bold mb-1">
                    قيمة المرتجع (الحد الأقصى: {formatCurrency(refundModalBooking.paidAmount)}) *
                  </label>
                  <NumericInput
                    required
                    min={0.01}
                    max={refundModalBooking.paidAmount}
                    value={refundAmount}
                    onChange={val => setRefundAmount(val)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums font-bold"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold mb-1">سبب الإلغاء / المرتجع *</label>
                <textarea
                  required
                  rows={2}
                  value={refundReason}
                  onChange={e => setRefundReason(e.target.value)}
                  placeholder="اكتب السبب بوضوح لتوثيقه في تقرير المرتجعات..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setRefundModalBooking(null)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800"
                >
                  تراجع
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-700"
                >
                  تأكيد العملية
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OFF-SCREEN THERMAL 80MM RECEIPT FOR DIRECT WHATSAPP/EMAIL PDF SEND */}
      {activeBooking && (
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
          <ReceptionThermalReceiptView booking={activeBooking} id="reception-thermal-capture" />
        </div>
      )}

      {/* PRINT PREVIEW MODAL */}
      {printState && (
        <ReceptionPrintModal
          booking={printState.booking}
          initialFormat={printState.format}
          onClose={() => setPrintState(null)}
        />
      )}
    </div>
  );
};
