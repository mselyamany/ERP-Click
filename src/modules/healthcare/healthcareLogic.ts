import {
  AppointmentType,
  CompanySettings,
  HealthcarePractitioner,
  HealthcareServiceUnit,
  HealthcareUserReceptionConfig,
  PatientStaffCategory,
  ReceptionBooking,
  ReceptionBookingServiceRow
} from '../../types/erp';
import {
  BookingReturnRow,
  CashMovementRow,
  CenterRevenueRow,
  DoctorRevenueRow,
  HealthcareReportMeta,
  PatientDebtRow,
  PatientStatementRow,
  ReportComputationInput,
  ServicePricesRow
} from './types';

export const DEFAULT_HEALTHCARE_RECEIPT_CENTER_NAME = 'عيادات المغفرة التخصصية';
export const DEFAULT_HEALTHCARE_RECEIPT_FOOTER =
  'كفر ابراش - مشتول السوق - الشرقية\nالطريق الداخلي - أعلى مسجد المغفرة';

export function getHealthcareReceiptConfig(
  settings?: Pick<CompanySettings, 'healthcareSettings'> | null
): { logoUrl: string; centerName: string; footerLines: string[] } {
  const logoUrl = settings?.healthcareSettings?.receiptLogoUrl?.trim() || '';
  const centerName =
    settings?.healthcareSettings?.receiptCenterName?.trim() ||
    DEFAULT_HEALTHCARE_RECEIPT_CENTER_NAME;
  const rawFooter = settings?.healthcareSettings?.receiptFooterAddress;
  const footerText =
    rawFooter !== undefined ? rawFooter : DEFAULT_HEALTHCARE_RECEIPT_FOOTER;
  const footerLines = footerText
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);
  return { logoUrl, centerName, footerLines };
}

export function resolveUserAllowedUnitIds(
  config: HealthcareUserReceptionConfig | undefined,
  userRole?: string
): string[] | undefined {
  if (userRole === 'super_admin' || !config) return undefined;
  if (Array.isArray(config.allowedServiceUnitIds)) {
    return config.allowedServiceUnitIds;
  }
  if (config.laboratoryServiceUnitId) {
    return [config.laboratoryServiceUnitId];
  }
  return undefined;
}

function getEffectiveAllowedUnitIds(input: ReportComputationInput): string[] | undefined {
  if (Array.isArray(input.allowedServiceUnitIds)) {
    return input.allowedServiceUnitIds;
  }
  if (input.labRestrictionUnitId) {
    return [input.labRestrictionUnitId];
  }
  return undefined;
}

export const HEALTHCARE_REPORTS: HealthcareReportMeta[] = [
  {
    id: 'service_prices',
    titleAr: 'أسعار الخدمات',
    descriptionAr: 'عرض أسعار الخدمات الطبية وبنود الفوترة والمدة بالدقائق لكل وحدة خدمات'
  },
  {
    id: 'cash_movement',
    titleAr: 'كشف حركة الخزينة',
    descriptionAr: 'تقرير التحصيلات والمرتجعات النقدية والبنكية المرتبطة بحجوزات الاستقبال'
  },
  {
    id: 'patient_statement',
    titleAr: 'كشف حساب المريض',
    descriptionAr: 'حركة حجوزات مريض محدد خلال فترة مع حالة السداد والمتبقي'
  },
  {
    id: 'patient_debt',
    titleAr: 'مديونية المرضى',
    descriptionAr: 'قائمة المرضى ذوي الأرصدة المتبقية غير المسددة وإجمالي الفواتير المفتوحة'
  },
  {
    id: 'doctor_revenue',
    titleAr: 'كشف حساب الطبيب',
    descriptionAr: 'حساب نسب الطبيب ونسب المركز من الإيراد المحصل فعلياً عن كل خدمة'
  },
  {
    id: 'center_revenue',
    titleAr: 'إيراد المركز',
    descriptionAr: 'الإيراد المحصل الفعلي موزعاً حسب حسابات الإيرادات في شجرة الحسابات'
  },
  {
    id: 'booking_returns',
    titleAr: 'المرتجع',
    descriptionAr: 'سجل إلغاءات الخدمات بالكامل ومرتجعات الدفعات مع بقاء الخدمة'
  }
];

export const STAFF_CATEGORIES: PatientStaffCategory[] = [
  'عادي',
  'من العاملين',
  'من أقارب العاملين',
  'مؤدي الخدمات'
];

export function normalizeStaffCategory(category?: string): PatientStaffCategory {
  if (category === 'من العاملين') return 'من العاملين';
  if (category === 'من أقارب العاملين' || category === 'من أبناء العاملين') {
    return 'من أقارب العاملين';
  }
  if (category === 'مؤدي الخدمات') return 'مؤدي الخدمات';
  return 'عادي';
}

export function calculateAgeFromDob(
  dateOfBirth?: string
): { years: number; months: number; label: string } | null {
  if (!dateOfBirth) return null;
  const clean = dateOfBirth.split('T')[0];
  const parts = clean.split('-');
  if (parts.length !== 3) return null;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || !month || !day) return null;
  const dob = new Date(year, month - 1, day);
  if (
    Number.isNaN(dob.getTime()) ||
    dob.getFullYear() !== year ||
    dob.getMonth() !== month - 1 ||
    dob.getDate() !== day
  ) {
    return null;
  }

  const today = new Date();
  const todayLocal = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (dob > todayLocal) return null;

  let years = todayLocal.getFullYear() - dob.getFullYear();
  let months = todayLocal.getMonth() - dob.getMonth();
  const daysDiff = todayLocal.getDate() - dob.getDate();

  if (daysDiff < 0) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return null;

  let label = '';
  if (years >= 2) {
    label = `${years} سنة`;
  } else if (years === 1) {
    label = months > 0 ? `سنة و${months} شهر` : 'سنة واحدة';
  } else if (months > 0) {
    label = `${months} شهر`;
  } else {
    const msPerDay = 24 * 60 * 60 * 1000;
    const days = Math.max(0, Math.floor((todayLocal.getTime() - dob.getTime()) / msPerDay));
    label = days === 0 ? 'حديث الولادة' : `${days} يوم`;
  }

  return { years, months, label };
}

export function getArabicWeekdayName(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T12:00:00');
  if (Number.isNaN(d.getTime())) return '';
  const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  return days[d.getDay()] || '';
}

export function formatDateDMY(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('T')[0].split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

export function getBookingStatusLabel(status: ReceptionBooking['status']): string {
  switch (status) {
    case 'Unpaid':
      return 'غير مدفوع';
    case 'Partly Paid':
      return 'مدفوع جزئياً';
    case 'Paid':
      return 'مدفوع';
    case 'Cancelled':
      return 'ملغي';
    default:
      return status;
  }
}

export function getStaffDiscountPercent(
  staffCategory: PatientStaffCategory | string | undefined,
  serviceUnit?: HealthcareServiceUnit
): number {
  const normalized = normalizeStaffCategory(staffCategory);
  if (!serviceUnit || normalized === 'عادي') return 0;
  if (normalized === 'من العاملين') {
    return Math.min(100, Math.max(0, Number(serviceUnit.staffDiscountPercent) || 0));
  }
  if (normalized === 'من أقارب العاملين') {
    return Math.min(100, Math.max(0, Number(serviceUnit.staffChildrenDiscountPercent) || 0));
  }
  if (normalized === 'مؤدي الخدمات') {
    return Math.min(100, Math.max(0, Number(serviceUnit.serviceProviderDiscountPercent) || 0));
  }
  return 0;
}

export function resolveAppointmentServiceMatch(
  appointmentType: AppointmentType,
  serviceUnitId?: string,
  departmentId?: string
) {
  if (!appointmentType.serviceItems || appointmentType.serviceItems.length === 0) return undefined;
  if (serviceUnitId) {
    const unitMatch = appointmentType.serviceItems.find(
      s => s.dt === 'Healthcare Service Unit' && s.dn === serviceUnitId
    );
    if (unitMatch) return unitMatch;
  }
  if (departmentId) {
    const deptMatch = appointmentType.serviceItems.find(
      s => s.dt === 'Medical Department' && s.dn === departmentId
    );
    if (deptMatch) return deptMatch;
  }
  return appointmentType.serviceItems[0];
}

export function buildBookingServiceRow(
  appointmentType: AppointmentType,
  options: {
    serviceUnitId?: string;
    departmentId?: string;
    qty?: number;
    staffDiscountPercent?: number;
    existingId?: string;
  }
): ReceptionBookingServiceRow {
  const match = resolveAppointmentServiceMatch(
    appointmentType,
    options.serviceUnitId,
    options.departmentId
  );
  const qty = Math.max(1, Number(options.qty || 1));
  const rate = Number(match?.rate || 0);
  const gross = qty * rate;
  const pct = Math.min(100, Math.max(0, Number(options.staffDiscountPercent || 0)));
  const discountAmount = Math.round(gross * (pct / 100) * 100) / 100;
  const amount = Math.max(0, Math.round((gross - discountAmount) * 100) / 100);

  return {
    id: options.existingId || `rbs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    appointmentTypeId: appointmentType.id,
    appointmentTypeName: appointmentType.name,
    description: appointmentType.name,
    serviceItemId: match?.billingItemId || '',
    serviceItemName: match?.billingItemName || appointmentType.name,
    qty,
    rate,
    discountAmount,
    amount,
    incomeAccountId: match?.incomeAccountId || '',
    incomeAccountName: match?.incomeAccountName || '',
    duration: Number(appointmentType.defaultDuration || 0)
  };
}

export function recalculateServiceRow(
  row: ReceptionBookingServiceRow,
  override?: Partial<Pick<ReceptionBookingServiceRow, 'qty' | 'rate' | 'discountAmount'>>
): ReceptionBookingServiceRow {
  const qty = Math.max(1, Number(override?.qty ?? row.qty) || 1);
  const rate = Math.max(0, Number(override?.rate ?? row.rate) || 0);
  const gross = qty * rate;
  const discountAmount = Math.min(gross, Math.max(0, Number(override?.discountAmount ?? row.discountAmount) || 0));
  const amount = Math.max(0, Math.round((gross - discountAmount) * 100) / 100);
  return {
    ...row,
    qty,
    rate,
    discountAmount,
    amount
  };
}

export function computeNextQueueNumber(
  bookings: ReceptionBooking[],
  bookingDate: string,
  practitionerId: string
): number {
  if (!bookingDate || !practitionerId) return 1;
  const maxQ = bookings
    .filter(
      b => b.bookingDate === bookingDate && b.practitionerId === practitionerId && b.status !== 'Cancelled'
    )
    .reduce((max, b) => Math.max(max, b.queueNumber || 0), 0);
  return maxQ + 1;
}

export function resolveConfiguredServicePrice(
  practitioner: HealthcarePractitioner | undefined,
  appointmentType: AppointmentType | undefined,
  serviceUnitId?: string,
  departmentId?: string
): number {
  if (practitioner && appointmentType) {
    const share = practitioner.serviceRevenueShares.find(
      s => s.appointmentTypeId === appointmentType.id
    );
    if (share && share.servicePrice > 0) return share.servicePrice;
  }
  if (appointmentType) {
    const match = resolveAppointmentServiceMatch(appointmentType, serviceUnitId, departmentId);
    if (match && match.rate > 0) return match.rate;
  }
  return 0;
}

// ====================================================
// REPORT 1: SERVICE PRICES (أسعار الخدمات)
// ====================================================
export function computeServicePricesReport(
  input: ReportComputationInput,
  filters: { serviceUnitId?: string; appointmentTypeId?: string }
): ServicePricesRow[] {
  const allowedUnits = getEffectiveAllowedUnitIds(input);
  const rows: ServicePricesRow[] = [];
  const unitMap = new Map(input.serviceUnits.map(u => [u.id, u.name]));
  const deptMap = new Map(input.serviceUnits.map(u => [u.departmentId || '', u.departmentName || '']));

  input.appointmentTypes.forEach(apt => {
    if (filters.appointmentTypeId && apt.id !== filters.appointmentTypeId) return;
    apt.serviceItems.forEach((si, idx) => {
      if (filters.serviceUnitId && !(si.dt === 'Healthcare Service Unit' && si.dn === filters.serviceUnitId)) {
        return;
      }
      if (allowedUnits && !allowedUnits.includes(si.dn)) {
        return;
      }
      const targetName =
        si.dt === 'Healthcare Service Unit'
          ? unitMap.get(si.dn) || si.dn
          : deptMap.get(si.dn) || si.dn;
      rows.push({
        id: `${apt.id}-${si.id || idx}`,
        appointmentTypeId: apt.id,
        appointmentTypeName: apt.name,
        allowBookingFor:
          apt.allowBookingFor === 'Service Unit'
            ? 'وحدة خدمات'
            : apt.allowBookingFor === 'Department'
            ? 'قسم طبي'
            : 'طبيب',
        appliesTo: si.dt === 'Healthcare Service Unit' ? 'وحدة خدمات طبية' : 'قسم طبي',
        serviceUnitName: targetName,
        billingItemName: si.billingItemName,
        servicePrice: Number(si.rate || 0),
        defaultDuration: Number(apt.defaultDuration || 0)
      });
    });
  });

  return rows;
}

// ====================================================
// REPORT 2: CASH MOVEMENT STATEMENT (كشف حركة الخزينة)
// ====================================================
export function computeCashMovementReport(
  input: ReportComputationInput,
  filters: {
    fromDate: string;
    toDate: string;
    cashAccountId: string;
    modeOfPayment?: string;
    serviceUnitId?: string;
  }
): CashMovementRow[] {
  const allowedUnits = getEffectiveAllowedUnitIds(input);
  const rows: CashMovementRow[] = [];
  let idx = 1;

  input.bookings.forEach(booking => {
    if (filters.serviceUnitId && booking.serviceUnitId !== filters.serviceUnitId) return;
    if (allowedUnits && (!booking.serviceUnitId || !allowedUnits.includes(booking.serviceUnitId))) return;

    const serviceSummary = booking.services
      .map(s => s.description || s.appointmentTypeName)
      .filter(Boolean)
      .join('، ');

    booking.paymentHistory.forEach(ph => {
      if (ph.postingDate < filters.fromDate || ph.postingDate > filters.toDate) return;
      if (filters.cashAccountId && ph.cashAccountId !== filters.cashAccountId) return;
      if (filters.modeOfPayment && ph.modeOfPayment !== filters.modeOfPayment) return;
      if (Math.abs(ph.amount) <= 0.005) return;

      // Exclude cancelled vouchers if booking cancelled same day
      const linkedPe = ph.voucherId ? input.paymentEntries.find(p => p.id === ph.voucherId) : undefined;
      if (linkedPe && linkedPe.status === 'cancelled') return;

      rows.push({
        id: `${booking.id}-${ph.id}`,
        incomingIdx: idx++,
        serviceUnitName: booking.serviceUnitName || booking.departmentName || '-',
        receiptNo: booking.bookingNumber,
        patientName: booking.patientName,
        postingDate: ph.postingDate,
        serviceSummary,
        modeOfPayment: ph.modeOfPayment,
        amount: ph.amount,
        notes: ph.notes || ph.voucherNo
      });
    });

    // Include later-day cancellation refunds dated in range
    if (
      booking.status === 'Cancelled' &&
      booking.cancelledAt &&
      (booking.cancelledPaidAmount || 0) > 0.005
    ) {
      const cancelDate = booking.cancelledAt.split('T')[0];
      if (
        cancelDate >= filters.fromDate &&
        cancelDate <= filters.toDate &&
        cancelDate !== booking.bookingDate
      ) {
        const cashId = booking.cashAccountId || '';
        if (
          (!filters.cashAccountId || cashId === filters.cashAccountId) &&
          (!filters.modeOfPayment || booking.modeOfPayment === filters.modeOfPayment)
        ) {
          rows.push({
            id: `${booking.id}-cancel-ref`,
            incomingIdx: idx++,
            serviceUnitName: booking.serviceUnitName || booking.departmentName || '-',
            receiptNo: booking.returnSalesInvoiceNumber || booking.bookingNumber,
            patientName: booking.patientName,
            postingDate: cancelDate,
            serviceSummary,
            modeOfPayment: booking.modeOfPayment || 'نقداً',
            amount: -(booking.cancelledPaidAmount || 0),
            notes: `مرتجع إلغاء حجز ${booking.bookingNumber}`
          });
        }
      }
    }
  });

  return rows.sort((a, b) => a.postingDate.localeCompare(b.postingDate));
}

// ====================================================
// REPORT 3: PATIENT ACCOUNT STATEMENT (كشف حساب المريض)
// ====================================================
export function computePatientStatementReport(
  input: ReportComputationInput,
  filters: { patientId: string; fromDate: string; toDate: string }
): PatientStatementRow[] {
  if (!filters.patientId) return [];
  const allowedUnits = getEffectiveAllowedUnitIds(input);
  return input.bookings
    .filter(b => {
      if (b.status === 'Cancelled') return false;
      if (b.patientId !== filters.patientId) return false;
      if (b.bookingDate < filters.fromDate || b.bookingDate > filters.toDate) return false;
      if (allowedUnits && (!b.serviceUnitId || !allowedUnits.includes(b.serviceUnitId))) return false;
      return true;
    })
    .sort((a, b) => `${a.bookingDate} ${a.bookingTime}`.localeCompare(`${b.bookingDate} ${b.bookingTime}`))
    .map(b => ({
      id: b.id,
      bookingNumber: b.bookingNumber,
      bookingDate: b.bookingDate,
      bookingTarget: b.serviceUnitName || b.departmentName || b.practitionerName || '-',
      services: b.services.map(s => s.description || s.appointmentTypeName).join('، '),
      paymentStatus: getBookingStatusLabel(b.status),
      modeOfPayment: b.modeOfPayment || '-',
      refSalesInvoice: b.refSalesInvoiceNumber || '-',
      total: b.total,
      paidAmount: b.paidAmount,
      outstandingAmount: b.outstandingAmount,
      notes: b.notes || ''
    }));
}

// ====================================================
// REPORT 4: PATIENT DEBT (مديونية المرضى)
// ====================================================
export function computePatientDebtReport(
  input: ReportComputationInput,
  filters: { fromDate?: string; toDate: string; patientId?: string }
): PatientDebtRow[] {
  const allowedUnits = getEffectiveAllowedUnitIds(input);
  const byPatient = new Map<string, PatientDebtRow>();
  const patMap = new Map(input.patients.map(p => [p.id, p]));

  input.bookings.forEach(b => {
    if (b.status === 'Cancelled') return;
    if (b.bookingDate > filters.toDate) return;
    if (b.outstandingAmount <= 0.005) return;
    if (filters.patientId && b.patientId !== filters.patientId) return;
    if (allowedUnits && (!b.serviceUnitId || !allowedUnits.includes(b.serviceUnitId))) return;

    const p = patMap.get(b.patientId);
    const existing = byPatient.get(b.patientId);
    if (!existing) {
      byPatient.set(b.patientId, {
        id: b.patientId,
        patientId: b.patientId,
        patientCode: p?.patientCode || '-',
        patientName: p?.patientName || b.patientName,
        mobile: p?.mobile || b.patientMobile || '-',
        customerId: b.customerId,
        invoiceCount: 1,
        oldestInvoiceDate: b.bookingDate,
        invoicedAmount: b.total,
        collectedAmount: b.paidAmount,
        outstandingAmount: b.outstandingAmount
      });
    } else {
      existing.invoiceCount += 1;
      if (b.bookingDate < existing.oldestInvoiceDate) existing.oldestInvoiceDate = b.bookingDate;
      existing.invoicedAmount += b.total;
      existing.collectedAmount += b.paidAmount;
      existing.outstandingAmount += b.outstandingAmount;
    }
  });

  return Array.from(byPatient.values()).sort((a, b) => b.outstandingAmount - a.outstandingAmount);
}

// ====================================================
// REPORT 5: DOCTOR REVENUE STATEMENT (كشف حساب الطبيب)
// ====================================================
export function computeDoctorRevenueReport(
  input: ReportComputationInput,
  filters: { fromDate: string; toDate: string; practitionerId?: string; serviceUnitId?: string }
): DoctorRevenueRow[] {
  const allowedUnits = getEffectiveAllowedUnitIds(input);
  const pracMap = new Map(input.practitioners.map(p => [p.id, p]));
  const aptMap = new Map(input.appointmentTypes.map(a => [a.id, a]));
  const rows: DoctorRevenueRow[] = [];

  input.bookings.forEach(b => {
    if (b.status === 'Cancelled') return;
    if (b.bookingDate < filters.fromDate || b.bookingDate > filters.toDate) return;
    if (b.paidAmount <= 0.005 || b.total <= 0.005) return;
    if (filters.practitionerId && b.practitionerId !== filters.practitionerId) return;
    if (filters.serviceUnitId && b.serviceUnitId !== filters.serviceUnitId) return;
    if (allowedUnits && (!b.serviceUnitId || !allowedUnits.includes(b.serviceUnitId))) return;

    const collectedRatio = Math.min(1, Math.max(0, b.paidAmount / b.total));
    const collectedPercentage = Math.round(collectedRatio * 10000) / 100;
    const practitioner = pracMap.get(b.practitionerId);

    b.services.forEach(s => {
      const collectedRevenue = Math.round(s.amount * collectedRatio * 100) / 100;
      const apt = aptMap.get(s.appointmentTypeId);
      const share = practitioner?.serviceRevenueShares.find(
        sh => sh.appointmentTypeId === s.appointmentTypeId
      );
      const configuredPrice =
        share?.servicePrice ||
        resolveConfiguredServicePrice(practitioner, apt, b.serviceUnitId, b.departmentId) ||
        s.rate;

      let doctorPercentage = Number(share?.doctorPercentage || 0);
      let doctorAmount = Number(share?.doctorAmount || 0);
      let calculationMethod = 'توزيع سعر الخدمة';
      let doctorRevenue = 0;

      if (!practitioner) {
        calculationMethod = 'بدون طبيب';
        doctorPercentage = 0;
        doctorAmount = 0;
        doctorRevenue = 0;
      } else {
        if (!doctorPercentage && doctorAmount && configuredPrice > 0) {
          doctorPercentage = (doctorAmount * 100) / configuredPrice;
        }
        doctorPercentage = Math.min(100, Math.max(0, doctorPercentage));
        doctorAmount = Math.round((configuredPrice * doctorPercentage) / 100 * 100) / 100;
        doctorRevenue = Math.round((collectedRevenue * doctorPercentage) / 100 * 100) / 100;
      }

      const centerPercentage = Math.round((100 - doctorPercentage) * 100) / 100;
      const centerAmount = Math.round((configuredPrice - doctorAmount) * 100) / 100;
      const centerRevenue = Math.round((collectedRevenue - doctorRevenue) * 100) / 100;

      rows.push({
        id: `${b.id}-${s.id}`,
        bookingDate: b.bookingDate,
        practitionerId: b.practitionerId,
        practitionerName: b.practitionerName || '-',
        serviceUnitName: b.serviceUnitName || b.departmentName || '-',
        patientName: b.patientName,
        bookingNumber: b.bookingNumber,
        salesInvoice: b.refSalesInvoiceNumber || '-',
        serviceName: s.description || s.appointmentTypeName,
        qty: s.qty,
        rate: s.rate,
        discountAmount: s.discountAmount,
        collectedPercentage,
        collectedRevenue,
        calculationMethod,
        configuredServicePrice: configuredPrice,
        doctorPercentage: Math.round(doctorPercentage * 100) / 100,
        doctorAmount,
        centerPercentage,
        centerAmount,
        doctorRevenue,
        centerRevenue
      });
    });
  });

  return rows.sort((a, b) => a.bookingDate.localeCompare(b.bookingDate));
}

// ====================================================
// REPORT 6: CENTER REVENUE (إيراد المركز)
// ====================================================
export function computeCenterRevenueReport(
  input: ReportComputationInput,
  filters: { fromDate: string; toDate: string; incomeAccountId?: string }
): CenterRevenueRow[] {
  const allowedUnits = getEffectiveAllowedUnitIds(input);
  const accMap = new Map(input.chartOfAccounts.map(a => [a.id, a]));
  const grouped = new Map<
    string,
    { accountId: string; accountCode: string; accountName: string; invoices: Set<string>; paidRevenue: number }
  >();

  input.bookings.forEach(b => {
    if (b.status === 'Cancelled') return;
    if (b.bookingDate < filters.fromDate || b.bookingDate > filters.toDate) return;
    if (b.paidAmount <= 0.005 || b.total <= 0.005) return;
    if (allowedUnits && (!b.serviceUnitId || !allowedUnits.includes(b.serviceUnitId))) return;

    const totalNet = b.services.reduce((sum, s) => sum + Math.max(0, s.amount), 0);
    if (totalNet <= 0.005) return;
    const collectedRatio = Math.min(1, Math.max(0, b.paidAmount / totalNet));

    b.services.forEach(s => {
      if (filters.incomeAccountId && s.incomeAccountId !== filters.incomeAccountId) return;
      const acc = accMap.get(s.incomeAccountId);
      const key = s.incomeAccountId || 'unassigned';
      const entry = grouped.get(key) || {
        accountId: s.incomeAccountId,
        accountCode: acc?.code || '4100',
        accountName: acc?.nameAr || s.incomeAccountName || 'إيرادات خدمات طبية',
        invoices: new Set<string>(),
        paidRevenue: 0
      };
      entry.invoices.add(b.refSalesInvoiceNumber || b.bookingNumber);
      entry.paidRevenue += Math.max(0, s.amount) * collectedRatio;
      grouped.set(key, entry);
    });
  });

  return Array.from(grouped.values())
    .map(g => ({
      id: g.accountId || 'unassigned',
      incomeAccountId: g.accountId,
      incomeAccountCode: g.accountCode,
      incomeAccountName: g.accountName,
      invoiceCount: g.invoices.size,
      paidRevenue: Math.round(g.paidRevenue * 100) / 100
    }))
    .sort((a, b) => a.incomeAccountCode.localeCompare(b.incomeAccountCode));
}

// ====================================================
// REPORT 7: BOOKING RETURNS (المرتجع)
// ====================================================
export function computeBookingReturnsReport(
  input: ReportComputationInput,
  filters: { fromDate: string; toDate: string; patientId?: string }
): BookingReturnRow[] {
  const allowedUnits = getEffectiveAllowedUnitIds(input);
  const rows: BookingReturnRow[] = [];

  input.bookings.forEach(b => {
    if (filters.patientId && b.patientId !== filters.patientId) return;
    if (allowedUnits && (!b.serviceUnitId || !allowedUnits.includes(b.serviceUnitId))) return;

    const servicesLabel = b.services.map(s => s.description || s.appointmentTypeName).join('، ');

    if (b.status === 'Cancelled') {
      const cancelledAt = b.cancelledAt || b.createdAt;
      const cancelDate = cancelledAt.split('T')[0];
      if (cancelDate >= filters.fromDate && cancelDate <= filters.toDate) {
        rows.push({
          id: `${b.id}-cancel`,
          returnType: 'إلغاء خدمة',
          cancelledAt,
          bookingNumber: b.bookingNumber,
          bookingDate: b.bookingDate,
          patientName: b.patientName,
          services: servicesLabel,
          returnedAmount: Number(b.cancelledPaidAmount || 0),
          salesInvoice: b.returnSalesInvoiceNumber || b.refSalesInvoiceNumber || '-',
          cancelledBy: b.cancelledByName || b.createdByName || '-',
          cancellationReason: b.cancellationReason || '-'
        });
      }
    }

    // Partial refunds (payment returned while keeping service)
    b.paymentHistory
      .filter(ph => ph.amount < -0.005)
      .forEach(ph => {
        if (ph.postingDate >= filters.fromDate && ph.postingDate <= filters.toDate) {
          rows.push({
            id: `${b.id}-refund-${ph.id}`,
            returnType: 'مرتجع دفعة مع بقاء الخدمة',
            cancelledAt: `${ph.postingDate}T12:00:00`,
            bookingNumber: b.bookingNumber,
            bookingDate: b.bookingDate,
            patientName: b.patientName,
            services: servicesLabel,
            returnedAmount: Math.abs(ph.amount),
            salesInvoice: b.refSalesInvoiceNumber || '-',
            cancelledBy: ph.createdByName || b.createdByName || '-',
            cancellationReason: ph.notes || ph.voucherNo
          });
        }
      });
  });

  return rows.sort((a, b) => b.cancelledAt.localeCompare(a.cancelledAt));
}
