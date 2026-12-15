import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, Printer, BarChart3, Lock } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { exportToExcel, triggerPdfExport, ExportColumn } from '../../utils/exportUtils';
import {
  HEALTHCARE_REPORTS,
  computeBookingReturnsReport,
  computeCashMovementReport,
  computeCenterRevenueReport,
  computeDoctorRevenueReport,
  computePatientDebtReport,
  computePatientStatementReport,
  computeServicePricesReport,
  formatDateDMY,
  resolveUserAllowedUnitIds
} from './healthcareLogic';
import { HealthcareReportId } from './types';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';

export const HealthcareReportsTab: React.FC = () => {
  const {
    receptionBookings,
    appointmentTypes,
    healthcareServiceUnits,
    healthcarePractitioners,
    patients,
    chartOfAccounts,
    journalEntries,
    paymentEntries,
    inventory,
    paymentMethods,
    activeCompany,
    currentUser,
    getUserReceptionConfig,
    formatCurrency
  } = useErp();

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

  const incomeAccounts = useMemo(
    () => chartOfAccounts.filter(a => a.rootType === 'Income' && !a.isGroup),
    [chartOfAccounts]
  );

  const today = new Date().toISOString().split('T')[0];
  const monthStart = `${today.slice(0, 8)}01`;

  const [selectedReport, setSelectedReport] = useState<HealthcareReportId>('cash_movement');
  const [fromDate, setFromDate] = useState(monthStart);
  const [toDate, setToDate] = useState(today);
  const [serviceUnitId, setServiceUnitId] = useState(
    allowedUnitIds && allowedUnitIds.length === 1 ? allowedUnitIds[0] : ''
  );
  const [appointmentTypeId, setAppointmentTypeId] = useState('');
  const [cashAccountId, setCashAccountId] = useState(
    userConfig?.defaultCashAccountId || cashBankAccounts[0]?.id || 'acc-111'
  );
  const [modeOfPayment, setModeOfPayment] = useState('');
  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [debtPatientId, setDebtPatientId] = useState('');
  const [practitionerId, setPractitionerId] = useState('');
  const [incomeAccountId, setIncomeAccountId] = useState('');

  const reportInput = useMemo(
    () => ({
      bookings: receptionBookings,
      appointmentTypes,
      serviceUnits: healthcareServiceUnits,
      practitioners: healthcarePractitioners,
      patients,
      chartOfAccounts,
      journalEntries,
      paymentEntries,
      inventory,
      allowedServiceUnitIds: allowedUnitIds
    }),
    [
      receptionBookings,
      appointmentTypes,
      healthcareServiceUnits,
      healthcarePractitioners,
      patients,
      chartOfAccounts,
      journalEntries,
      paymentEntries,
      inventory,
      allowedUnitIds
    ]
  );

  const servicePricesRows = useMemo(
    () => computeServicePricesReport(reportInput, { serviceUnitId, appointmentTypeId }),
    [reportInput, serviceUnitId, appointmentTypeId]
  );

  const cashMovementRows = useMemo(
    () =>
      computeCashMovementReport(reportInput, {
        fromDate,
        toDate,
        cashAccountId,
        modeOfPayment,
        serviceUnitId
      }),
    [reportInput, fromDate, toDate, cashAccountId, modeOfPayment, serviceUnitId]
  );

  const patientStatementRows = useMemo(
    () => computePatientStatementReport(reportInput, { patientId, fromDate, toDate }),
    [reportInput, patientId, fromDate, toDate]
  );

  const patientDebtRows = useMemo(
    () => computePatientDebtReport(reportInput, { toDate, patientId: debtPatientId }),
    [reportInput, toDate, debtPatientId]
  );

  const doctorRevenueRows = useMemo(
    () =>
      computeDoctorRevenueReport(reportInput, {
        fromDate,
        toDate,
        practitionerId,
        serviceUnitId
      }),
    [reportInput, fromDate, toDate, practitionerId, serviceUnitId]
  );

  const centerRevenueRows = useMemo(
    () => computeCenterRevenueReport(reportInput, { fromDate, toDate, incomeAccountId }),
    [reportInput, fromDate, toDate, incomeAccountId]
  );

  const bookingReturnsRows = useMemo(
    () =>
      computeBookingReturnsReport(reportInput, {
        fromDate,
        toDate,
        patientId: debtPatientId
      }),
    [reportInput, fromDate, toDate, debtPatientId]
  );

  const activeMeta = HEALTHCARE_REPORTS.find(r => r.id === selectedReport)!;

  // Build normalized columns + rows + summary KPIs for active report
  const { columns, rows, summaryCards } = useMemo(() => {
    if (selectedReport === 'service_prices') {
      const cols: ExportColumn[] = [
        { header: 'الخدمة', key: 'appointmentTypeName' },
        { header: 'الحجز على', key: 'allowBookingFor' },
        { header: 'نوع النطاق', key: 'appliesTo' },
        { header: 'وحدة الخدمات', key: 'serviceUnitName' },
        { header: 'بند الفوترة', key: 'billingItemName' },
        { header: 'سعر الخدمة', key: 'servicePriceFmt' },
        { header: 'المدة بالدقائق', key: 'defaultDuration' }
      ];
      const formatted = servicePricesRows.map(r => ({
        ...r,
        servicePriceFmt: formatCurrency(r.servicePrice)
      }));
      const totalPrices = servicePricesRows.reduce((s, r) => s + r.servicePrice, 0);
      return {
        columns: cols,
        rows: formatted,
        summaryCards: [
          { label: 'عدد الخدمات', value: String(servicePricesRows.length) },
          { label: 'إجمالي أسعار الخدمات', value: formatCurrency(totalPrices) }
        ]
      };
    }

    if (selectedReport === 'cash_movement') {
      const cols: ExportColumn[] = [
        { header: 'م', key: 'incomingIdx' },
        { header: 'الفرع / الوحدة', key: 'serviceUnitName' },
        { header: 'رقم الإيصال', key: 'receiptNo' },
        { header: 'المريض', key: 'patientName' },
        { header: 'التاريخ', key: 'postingDateFmt' },
        { header: 'الخدمة', key: 'serviceSummary' },
        { header: 'البيان', key: 'modeOfPayment' },
        { header: 'القيمة', key: 'amountFmt' },
        { header: 'الملاحظات', key: 'notes' }
      ];
      const formatted = cashMovementRows.map(r => ({
        ...r,
        postingDateFmt: formatDateDMY(r.postingDate),
        amountFmt: formatCurrency(r.amount)
      }));
      const totalCollected = cashMovementRows.reduce((s, r) => s + r.amount, 0);
      return {
        columns: cols,
        rows: formatted,
        summaryCards: [
          { label: 'عدد الحركات', value: String(cashMovementRows.length) },
          { label: 'إجمالي المحصل الصافي', value: formatCurrency(totalCollected) }
        ]
      };
    }

    if (selectedReport === 'patient_statement') {
      const cols: ExportColumn[] = [
        { header: 'التاريخ', key: 'bookingDateFmt' },
        { header: 'رقم الحجز', key: 'bookingNumber' },
        { header: 'وحدة الخدمات / الطبيب', key: 'bookingTarget' },
        { header: 'الخدمات', key: 'services' },
        { header: 'حالة الدفع', key: 'paymentStatus' },
        { header: 'طريقة السداد', key: 'modeOfPayment' },
        { header: 'فاتورة المبيعات', key: 'refSalesInvoice' },
        { header: 'الإجمالي', key: 'totalFmt' },
        { header: 'المدفوع', key: 'paidFmt' },
        { header: 'المتبقي', key: 'outstandingFmt' },
        { header: 'ملاحظات', key: 'notes' }
      ];
      const formatted = patientStatementRows.map(r => ({
        ...r,
        bookingDateFmt: formatDateDMY(r.bookingDate),
        totalFmt: formatCurrency(r.total),
        paidFmt: formatCurrency(r.paidAmount),
        outstandingFmt: formatCurrency(r.outstandingAmount)
      }));
      const total = patientStatementRows.reduce((s, r) => s + r.total, 0);
      const paid = patientStatementRows.reduce((s, r) => s + r.paidAmount, 0);
      const outstanding = patientStatementRows.reduce((s, r) => s + r.outstandingAmount, 0);
      return {
        columns: cols,
        rows: formatted,
        summaryCards: [
          { label: 'عدد الحجوزات', value: String(patientStatementRows.length) },
          { label: 'إجمالي الحجوزات', value: formatCurrency(total) },
          { label: 'إجمالي المدفوع', value: formatCurrency(paid) },
          { label: 'إجمالي المتبقي', value: formatCurrency(outstanding) }
        ]
      };
    }

    if (selectedReport === 'patient_debt') {
      const cols: ExportColumn[] = [
        { header: 'كود المريض', key: 'patientCode' },
        { header: 'اسم المريض', key: 'patientName' },
        { header: 'الموبايل', key: 'mobile' },
        { header: 'الفواتير المفتوحة', key: 'invoiceCount' },
        { header: 'أقدم فاتورة', key: 'oldestFmt' },
        { header: 'إجمالي الفواتير', key: 'invoicedFmt' },
        { header: 'المحصل', key: 'collectedFmt' },
        { header: 'المديونية', key: 'outstandingFmt' }
      ];
      const formatted = patientDebtRows.map(r => ({
        ...r,
        oldestFmt: formatDateDMY(r.oldestInvoiceDate),
        invoicedFmt: formatCurrency(r.invoicedAmount),
        collectedFmt: formatCurrency(r.collectedAmount),
        outstandingFmt: formatCurrency(r.outstandingAmount)
      }));
      const totalDebt = patientDebtRows.reduce((s, r) => s + r.outstandingAmount, 0);
      const totalOpen = patientDebtRows.reduce((s, r) => s + r.invoiceCount, 0);
      return {
        columns: cols,
        rows: formatted,
        summaryCards: [
          { label: 'عدد المرضى المدينين', value: String(patientDebtRows.length) },
          { label: 'عدد الفواتير المفتوحة', value: String(totalOpen) },
          { label: 'إجمالي المديونية', value: formatCurrency(totalDebt) }
        ]
      };
    }

    if (selectedReport === 'doctor_revenue') {
      const cols: ExportColumn[] = [
        { header: 'تاريخ التحصيل', key: 'bookingDateFmt' },
        { header: 'الطبيب', key: 'practitionerName' },
        { header: 'وحدة الخدمات', key: 'serviceUnitName' },
        { header: 'المريض', key: 'patientName' },
        { header: 'الحجز', key: 'bookingNumber' },
        { header: 'الخدمة', key: 'serviceName' },
        { header: 'الكمية', key: 'qty' },
        { header: 'السعر', key: 'rateFmt' },
        { header: 'الخصم', key: 'discountFmt' },
        { header: 'نسبة التحصيل %', key: 'collectedPctFmt' },
        { header: 'المبلغ المحصل', key: 'collectedFmt' },
        { header: 'سعر الخدمة المسجل', key: 'configuredFmt' },
        { header: 'نسبة الطبيب %', key: 'doctorPctFmt' },
        { header: 'إيراد الطبيب', key: 'doctorRevFmt' },
        { header: 'نسبة المركز %', key: 'centerPctFmt' },
        { header: 'إيراد المركز', key: 'centerRevFmt' }
      ];
      const formatted = doctorRevenueRows.map(r => ({
        ...r,
        bookingDateFmt: formatDateDMY(r.bookingDate),
        rateFmt: formatCurrency(r.rate),
        discountFmt: formatCurrency(r.discountAmount),
        collectedPctFmt: `${r.collectedPercentage}%`,
        collectedFmt: formatCurrency(r.collectedRevenue),
        configuredFmt: formatCurrency(r.configuredServicePrice),
        doctorPctFmt: `${r.doctorPercentage}%`,
        doctorRevFmt: formatCurrency(r.doctorRevenue),
        centerPctFmt: `${r.centerPercentage}%`,
        centerRevFmt: formatCurrency(r.centerRevenue)
      }));
      const totalCollected = doctorRevenueRows.reduce((s, r) => s + r.collectedRevenue, 0);
      const totalDoc = doctorRevenueRows.reduce((s, r) => s + r.doctorRevenue, 0);
      const totalCenter = doctorRevenueRows.reduce((s, r) => s + r.centerRevenue, 0);
      return {
        columns: cols,
        rows: formatted,
        summaryCards: [
          { label: 'إجمالي المحصل', value: formatCurrency(totalCollected) },
          { label: 'إجمالي حصة الأطباء', value: formatCurrency(totalDoc) },
          { label: 'إجمالي حصة المركز', value: formatCurrency(totalCenter) }
        ]
      };
    }

    if (selectedReport === 'center_revenue') {
      const cols: ExportColumn[] = [
        { header: 'كود الحساب', key: 'incomeAccountCode' },
        { header: 'حساب الإيراد', key: 'incomeAccountName' },
        { header: 'عدد الفواتير', key: 'invoiceCount' },
        { header: 'الإيراد المحصل', key: 'paidRevenueFmt' }
      ];
      const formatted = centerRevenueRows.map(r => ({
        ...r,
        paidRevenueFmt: formatCurrency(r.paidRevenue)
      }));
      const total = centerRevenueRows.reduce((s, r) => s + r.paidRevenue, 0);
      return {
        columns: cols,
        rows: formatted,
        summaryCards: [
          { label: 'عدد حسابات الإيراد', value: String(centerRevenueRows.length) },
          { label: 'إجمالي الإيراد المحصل', value: formatCurrency(total) }
        ]
      };
    }

    // booking_returns
    const cols: ExportColumn[] = [
      { header: 'نوع المرتجع', key: 'returnType' },
      { header: 'تاريخ الإلغاء', key: 'cancelledDateFmt' },
      { header: 'رقم الحجز', key: 'bookingNumber' },
      { header: 'تاريخ الحجز', key: 'bookingDateFmt' },
      { header: 'المريض', key: 'patientName' },
      { header: 'الخدمات', key: 'services' },
      { header: 'قيمة المرتجع', key: 'returnedAmountFmt' },
      { header: 'فاتورة / مستند', key: 'salesInvoice' },
      { header: 'بواسطة', key: 'cancelledBy' },
      { header: 'سبب الإلغاء / المرتجع', key: 'cancellationReason' }
    ];
    const formatted = bookingReturnsRows.map(r => ({
      ...r,
      cancelledDateFmt: formatDateDMY(r.cancelledAt),
      bookingDateFmt: formatDateDMY(r.bookingDate),
      returnedAmountFmt: formatCurrency(r.returnedAmount)
    }));
    const totalRet = bookingReturnsRows.reduce((s, r) => s + r.returnedAmount, 0);
    return {
      columns: cols,
      rows: formatted,
      summaryCards: [
        { label: 'عدد عمليات المرتجع', value: String(bookingReturnsRows.length) },
        { label: 'إجمالي المبالغ المرتجعة', value: formatCurrency(totalRet) }
      ]
    };
  }, [
    selectedReport,
    servicePricesRows,
    cashMovementRows,
    patientStatementRows,
    patientDebtRows,
    doctorRevenueRows,
    centerRevenueRows,
    bookingReturnsRows,
    formatCurrency
  ]);

  const handleExportExcel = () => {
    exportToExcel({
      fileName: `maghfira_${selectedReport}_${toDate}`,
      sheetName: activeMeta.titleAr,
      columns,
      rows,
      isAr: true
    });
  };

  const handleExportPdf = () => {
    triggerPdfExport({
      title: activeMeta.titleAr,
      subtitle: `${activeMeta.descriptionAr} (${formatDateDMY(fromDate)} — ${formatDateDMY(toDate)})`,
      companyName: activeCompany.settings.name,
      companyNameEn: activeCompany.settings.nameEn,
      taxNumber: activeCompany.settings.taxNumber,
      isAr: true,
      columns,
      rows
    });
  };

  return (
    <div className="space-y-4">
      {isUnitRestricted && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            حسابك مقيد بوحدات الخدمات المحددة في إعدادات الاستقبال — تعرض التقارير بيانات الوحدات المصرح لك بها فقط.
          </span>
        </div>
      )}

      {/* Report Picker Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {HEALTHCARE_REPORTS.map(rep => {
          const active = selectedReport === rep.id;
          return (
            <button
              key={rep.id}
              type="button"
              onClick={() => setSelectedReport(rep.id)}
              className={`text-right p-3 rounded-xl border transition-colors ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 hover:border-indigo-400'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <BarChart3 className={`w-4 h-4 ${active ? 'text-white' : 'text-indigo-600'}`} />
              </div>
              <div className="text-xs font-extrabold leading-snug">{rep.titleAr}</div>
            </button>
          );
        })}
      </div>

      {/* Filters & Export Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{activeMeta.titleAr}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{activeMeta.descriptionAr}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              تصدير Excel
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-white hover:bg-slate-900 dark:bg-slate-700 whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              تصدير / طباعة PDF
            </button>
          </div>
        </div>

        {/* Dynamic Report Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          {selectedReport !== 'service_prices' && selectedReport !== 'patient_debt' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                من تاريخ
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={e => setFromDate(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
              />
            </div>
          )}

          {selectedReport !== 'service_prices' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                إلى تاريخ
              </label>
              <input
                type="date"
                value={toDate}
                onChange={e => setToDate(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
              />
            </div>
          )}

          {(selectedReport === 'service_prices' ||
            selectedReport === 'cash_movement' ||
            selectedReport === 'doctor_revenue') && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                وحدة الخدمات الطبية
              </label>
              <SelectOrAdd
                entityType="hc_service_unit"
                hideQuickAdd
                value={
                  isUnitRestricted && restrictedServiceUnits.length === 1
                    ? restrictedServiceUnits[0].id
                    : serviceUnitId
                }
                disabled={isUnitRestricted && restrictedServiceUnits.length <= 1}
                onChange={setServiceUnitId}
                allowAllOption={{ value: '', label: 'كل الوحدات' }}
                options={restrictedServiceUnits.map(u => ({ value: u.id, label: u.name }))}
              />
            </div>
          )}

          {selectedReport === 'service_prices' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                الخدمة / نوع الموعد
              </label>
              <SelectOrAdd
                entityType="hc_appointment_type"
                hideQuickAdd
                value={appointmentTypeId}
                onChange={setAppointmentTypeId}
                allowAllOption={{ value: '', label: 'كل الخدمات' }}
                options={appointmentTypes.map(a => ({ value: a.id, label: a.name }))}
              />
            </div>
          )}

          {selectedReport === 'cash_movement' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  حساب الخزنة / البنك
                </label>
                <SelectOrAdd
                  entityType="account"
                  hideQuickAdd
                  value={cashAccountId}
                  onChange={setCashAccountId}
                  allowAllOption={{ value: '', label: 'كل حسابات الخزنة والبنوك' }}
                  options={cashBankAccounts.map(acc => ({
                    value: acc.id,
                    label: `${acc.code} — ${acc.nameAr}`
                  }))}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  طريقة الدفع
                </label>
                <SelectOrAdd
                  entityType="searchable"
                  hideQuickAdd
                  value={modeOfPayment}
                  onChange={setModeOfPayment}
                  allowAllOption={{ value: '', label: 'كل طرق الدفع' }}
                  options={paymentMethods.map(pm => ({ value: pm.nameAr, label: pm.nameAr }))}
                />
              </div>
            </>
          )}

          {selectedReport === 'patient_statement' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                المريض (مطلوب)
              </label>
              <SelectOrAdd
                entityType="hc_patient"
                hideQuickAdd
                value={patientId}
                onChange={setPatientId}
                allowAllOption={{ value: '', label: '-- اختر مريضاً --' }}
                options={patients.map(p => ({
                  value: p.id,
                  label: `${p.patientName} (${p.mobile})`
                }))}
              />
            </div>
          )}

          {(selectedReport === 'patient_debt' || selectedReport === 'booking_returns') && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                المريض (اختياري)
              </label>
              <SelectOrAdd
                entityType="hc_patient"
                hideQuickAdd
                value={debtPatientId}
                onChange={setDebtPatientId}
                allowAllOption={{ value: '', label: 'كل المرضى' }}
                options={patients.map(p => ({
                  value: p.id,
                  label: `${p.patientName} (${p.mobile})`
                }))}
              />
            </div>
          )}

          {selectedReport === 'doctor_revenue' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                الطبيب
              </label>
              <SelectOrAdd
                entityType="hc_practitioner"
                hideQuickAdd
                value={practitionerId}
                onChange={setPractitionerId}
                allowAllOption={{ value: '', label: 'كل الأطباء' }}
                options={healthcarePractitioners.map(p => ({
                  value: p.id,
                  label: p.practitionerName
                }))}
              />
            </div>
          )}

          {selectedReport === 'center_revenue' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                حساب الإيراد
              </label>
              <SelectOrAdd
                entityType="account"
                hideQuickAdd
                value={incomeAccountId}
                onChange={setIncomeAccountId}
                allowAllOption={{ value: '', label: 'كل حسابات الإيراد' }}
                options={incomeAccounts.map(acc => ({
                  value: acc.id,
                  label: `${acc.code} — ${acc.nameAr}`
                }))}
              />
            </div>
          )}
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {summaryCards.map((card, i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5"
          >
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{card.label}</div>
            <div className="text-lg font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Results Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                {columns.map(c => (
                  <th key={c.key} className="py-3 px-3.5 font-bold whitespace-nowrap">
                    {c.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="py-10 text-center text-slate-400">
                    لا توجد بيانات مطابقة لمعايير البحث الحالية.
                  </td>
                </tr>
              ) : (
                rows.map((row: Record<string, any>, idx) => (
                  <tr key={row.id || idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    {columns.map(col => (
                      <td
                        key={col.key}
                        className="py-2.5 px-3.5 text-slate-700 dark:text-slate-200 tabular-nums whitespace-nowrap"
                      >
                        {String(row[col.key] ?? '-')}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
