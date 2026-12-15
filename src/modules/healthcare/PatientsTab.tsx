import React, { useMemo, useState } from 'react';
import {
  Search,
  UserPlus,
  Trash2,
  Phone,
  MapPin,
  X,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { Patient, PatientGender, PatientStaffCategory } from '../../types/erp';
import { normalizeEgyptianMobile } from '../../data/healthcareData';
import {
  STAFF_CATEGORIES,
  calculateAgeFromDob,
  formatDateDMY,
  normalizeStaffCategory
} from './healthcareLogic';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';

export const PatientsTab: React.FC = () => {
  const {
    patients,
    clients,
    receptionBookings,
    addPatient,
    updatePatient,
    deletePatient,
    settings,
    language,
    formatCurrency,
    hasPermission,
    getDocTypeConfig
  } = useErp();

  const isAr = language === 'ar';
  const canCreate = hasPermission('healthcare', 'create');
  const canEdit = hasPermission('healthcare', 'edit');
  const canDelete = hasPermission('healthcare', 'delete');

  const unitStdOv = getDocTypeConfig('healthcare_service_unit').standardOverrides || {};
  const availableStaffCategories = useMemo(
    () =>
      STAFF_CATEGORIES.filter(cat => {
        if (cat === 'من العاملين') return !unitStdOv.staffDiscountPercent?.hidden;
        if (cat === 'من أقارب العاملين') return !unitStdOv.staffChildrenDiscountPercent?.hidden;
        if (cat === 'مؤدي الخدمات') return !unitStdOv.serviceProviderDiscountPercent?.hidden;
        return true;
      }),
    [unitStdOv]
  );

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | PatientStaffCategory>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmModalDelete, setConfirmModalDelete] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const [form, setForm] = useState({
    patientName: '',
    sex: 'ذكر' as PatientGender,
    mobile: '',
    dateOfBirth: '',
    nationalId: '',
    locality: '',
    fullAddress: '',
    staffCategory: 'عادي' as PatientStaffCategory
  });

  const computedAge = useMemo(() => calculateAgeFromDob(form.dateOfBirth), [form.dateOfBirth]);
  const todayIso = new Date().toISOString().split('T')[0];

  const filteredPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qNormPhone = normalizeEgyptianMobile(q);
    return patients.filter(p => {
      if (categoryFilter !== 'all' && normalizeStaffCategory(p.staffCategory) !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.patientName.toLowerCase().includes(q) ||
        p.patientCode.toLowerCase().includes(q) ||
        p.mobile.toLowerCase().includes(q) ||
        (qNormPhone && normalizeEgyptianMobile(p.mobile).includes(qNormPhone)) ||
        (p.nationalId || '').toLowerCase().includes(q) ||
        (p.locality || '').toLowerCase().includes(q)
      );
    });
  }, [patients, search, categoryFilter]);

  const patientBalanceMap = useMemo(() => {
    const map = new Map<string, { bookingsCount: number; balanceDue: number }>();
    patients.forEach(p => {
      const patBookings = receptionBookings.filter(
        b => b.patientId === p.id && b.status !== 'Cancelled'
      );
      const client = clients.find(c => c.id === p.customerId);
      const bookingBalance = patBookings.reduce((s, b) => s + (b.outstandingAmount || 0), 0);
      map.set(p.id, {
        bookingsCount: patBookings.length,
        balanceDue: Math.max(bookingBalance, client?.balanceDue || 0)
      });
    });
    return map;
  }, [patients, receptionBookings, clients]);

  const openCreateModal = () => {
    setEditingPatient(null);
    setConfirmModalDelete(false);
    setErrorMsg('');
    setSaveNotice(null);
    setForm({
      patientName: '',
      sex: 'ذكر',
      mobile: '',
      dateOfBirth: '',
      nationalId: '',
      locality: '',
      fullAddress: '',
      staffCategory: 'عادي'
    });
    setModalOpen(true);
  };

  const openEditModal = (p: Patient) => {
    setEditingPatient(p);
    setConfirmModalDelete(false);
    setErrorMsg('');
    setSaveNotice(null);
    setForm({
      patientName: p.patientName,
      sex: p.sex || 'ذكر',
      mobile: p.mobile,
      dateOfBirth: p.dateOfBirth ? p.dateOfBirth.split('T')[0] : '',
      nationalId: p.nationalId || '',
      locality: p.locality || '',
      fullAddress: p.fullAddress || '',
      staffCategory: normalizeStaffCategory(p.staffCategory)
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSaveNotice(null);
    if (!form.patientName.trim()) {
      setErrorMsg('اسم المريض مطلوب.');
      return;
    }
    if (!form.mobile.trim()) {
      setErrorMsg('رقم الموبايل مطلوب.');
      return;
    }

    const payload = {
      patientName: form.patientName.trim(),
      sex: form.sex || 'ذكر',
      mobile: form.mobile.trim(),
      dateOfBirth: form.dateOfBirth || undefined,
      nationalId: form.nationalId.trim() || undefined,
      locality: form.locality.trim(),
      fullAddress: form.fullAddress.trim(),
      staffCategory: normalizeStaffCategory(form.staffCategory)
    };

    if (editingPatient) {
      const res = updatePatient(editingPatient.id, payload);
      if (!res.ok) {
        setErrorMsg(res.error || 'تعذر تحديث بيانات المريض.');
        return;
      }
      setEditingPatient({ ...editingPatient, ...payload });
      setSaveNotice('تم حفظ بيانات المريض بنجاح');
    } else {
      const res = addPatient(payload);
      if (!res.ok || !res.patient) {
        setErrorMsg(res.error || 'تعذر تسجيل المريض.');
        return;
      }
      setEditingPatient(res.patient);
      setSaveNotice('تم تسجيل وحفظ ملف المريض بنجاح');
    }
  };

  const visibleSelectedCount = filteredPatients.filter(p => selectedIds.has(p.id)).length;
  const allSelected = filteredPatients.length > 0 && visibleSelectedCount === filteredPatients.length;

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (allSelected) filteredPatients.forEach(p => next.delete(p.id));
      else filteredPatients.forEach(p => next.add(p.id));
      return next;
    });
  };

  const handleExport = (format: 'excel' | 'pdf') => {
    const records = getExportRecords(filteredPatients, selectedIds);
    const title = isAr ? 'سجل المرضى' : 'Patients Directory';
    const columns = [
      { header: isAr ? 'كود المريض' : 'Code', key: 'patientCode' },
      { header: isAr ? 'اسم المريض' : 'Patient Name', key: 'patientName' },
      { header: isAr ? 'النوع' : 'Gender', key: 'sex' },
      { header: isAr ? 'تاريخ الميلاد' : 'Date of Birth', key: 'dateOfBirth' },
      { header: isAr ? 'رقم الموبايل' : 'Mobile', key: 'mobile' },
      { header: isAr ? 'الرقم القومي' : 'National ID', key: 'nationalId' },
      { header: isAr ? 'البلد / العنوان' : 'Address', key: 'address' },
      { header: isAr ? 'فئة الخصم' : 'Category', key: 'staffCategory' },
      { header: isAr ? 'عدد الحجوزات' : 'Bookings', key: 'bookingsCount' },
      { header: isAr ? 'الرصيد المتبقي' : 'Balance Due', key: 'balanceDue' }
    ];
    const rows = records.map(p => {
      const summary = patientBalanceMap.get(p.id) || { bookingsCount: 0, balanceDue: 0 };
      return {
        patientCode: p.patientCode,
        patientName: p.patientName,
        sex: p.sex,
        dateOfBirth: p.dateOfBirth ? formatDateDMY(p.dateOfBirth) : '-',
        mobile: p.mobile,
        nationalId: p.nationalId || '-',
        address: [p.locality, p.fullAddress].filter(Boolean).join(' — ') || '-',
        staffCategory: normalizeStaffCategory(p.staffCategory),
        bookingsCount: summary.bookingsCount,
        balanceDue: summary.balanceDue
      };
    });
    if (format === 'excel') {
      exportToExcel({
        fileName: `patients_${new Date().toISOString().split('T')[0]}`,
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

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="بحث باسم المريض أو الموبايل أو البلد..."
              className="w-full pr-9 pl-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {availableStaffCategories.length > 1 && (
            <div className="w-56">
              <SelectOrAdd
                entityType="searchable"
                hideQuickAdd
                value={categoryFilter}
                onChange={v => setCategoryFilter((v || 'all') as 'all' | PatientStaffCategory)}
                allowAllOption={{ value: 'all', label: 'كل الفئات (عادي / عاملين)' }}
                options={availableStaffCategories.map(cat => ({ value: cat, label: cat }))}
              />
            </div>
          )}
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            تسجيل مريض جديد
          </button>
        )}
      </div>

      <SelectionExportBar
        totalCount={filteredPatients.length}
        selectedCount={visibleSelectedCount}
        onToggleSelectAll={toggleSelectAll}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportExcel={() => handleExport('excel')}
        onExportPdf={() => handleExport('pdf')}
        onDeleteSelected={
          canDelete
            ? () => {
                const ids = filteredPatients.filter(p => selectedIds.has(p.id)).map(p => p.id);
                ids.forEach(id => deletePatient(id));
                setSelectedIds(prev => {
                  const next = new Set(prev);
                  ids.forEach(id => next.delete(id));
                  return next;
                });
              }
            : undefined
        }
        onDeleteAll={
          canDelete
            ? () => {
                filteredPatients.forEach(p => deletePatient(p.id));
                setSelectedIds(new Set());
              }
            : undefined
        }
        isAr={isAr}
      />

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                <th className="py-3 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-4 font-bold whitespace-nowrap">كود المريض</th>
                <th className="py-3 px-4 font-bold whitespace-nowrap">اسم المريض</th>
                <th className="py-3 px-4 font-bold whitespace-nowrap">النوع</th>
                <th className="py-3 px-4 font-bold whitespace-nowrap">العمر / الميلاد</th>
                <th className="py-3 px-4 font-bold whitespace-nowrap">رقم الموبايل</th>
                <th className="py-3 px-4 font-bold whitespace-nowrap">الرقم القومي</th>
                <th className="py-3 px-4 font-bold whitespace-nowrap">البلد / العنوان</th>
                <th className="py-3 px-4 font-bold whitespace-nowrap">فئة الخصم</th>
                <th className="py-3 px-4 font-bold whitespace-nowrap text-center">عدد الحجوزات</th>
                <th className="py-3 px-4 font-bold whitespace-nowrap text-left">الرصيد المتبقي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredPatients.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-slate-400">
                    لا توجد ملفات مرضى مطابقة للبحث.
                  </td>
                </tr>
              ) : (
                filteredPatients.map(p => {
                  const summary = patientBalanceMap.get(p.id) || { bookingsCount: 0, balanceDue: 0 };
                  const ageInfo = calculateAgeFromDob(p.dateOfBirth);
                  const isSelected = selectedIds.has(p.id);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => openEditModal(p)}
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
                          onChange={() => toggleSelect(p.id)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-200 tabular-nums whitespace-nowrap">
                        {p.patientCode}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                        {p.patientName}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{p.sex}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {ageInfo ? (
                          <div>
                            <div className="font-bold text-indigo-700 dark:text-indigo-400 tabular-nums">
                              {ageInfo.label}
                            </div>
                            <div className="text-[10px] text-slate-400 tabular-nums" dir="ltr">
                              {formatDateDMY(p.dateOfBirth || '')}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="py-3 px-4 tabular-nums font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-indigo-600" />
                          <span dir="ltr">{p.mobile}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap" dir="ltr">
                        {p.nationalId || '-'}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                          <span>
                            {p.locality || '-'}
                            {p.fullAddress ? ` — ${p.fullAddress}` : ''}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-semibold text-slate-700 dark:text-slate-200">
                        {normalizeStaffCategory(p.staffCategory)}
                      </td>
                      <td className="py-3 px-4 text-center tabular-nums font-bold text-slate-700 dark:text-slate-200">
                        {summary.bookingsCount}
                      </td>
                      <td
                        className={`py-3 px-4 text-left tabular-nums font-bold whitespace-nowrap ${
                          summary.balanceDue > 0.005
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {formatCurrency(summary.balanceDue)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Patient Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editingPatient ? `تعديل ملف المريض: ${editingPatient.patientName}` : 'تسجيل مريض جديد'}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editingPatient && canDelete && (
                  confirmModalDelete ? (
                    <div className="inline-flex items-center gap-1.5">
                      <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                        تأكيد حذف المريض؟
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          deletePatient(editingPatient.id);
                          setConfirmModalDelete(false);
                          setModalOpen(false);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
                      >
                        نعم، احذف
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmModalDelete(false)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-xs font-bold"
                      >
                        تراجع
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmModalDelete(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-950/70"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      حذف المريض
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {errorMsg && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    اسم المريض بالكامل *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingPatient && !canEdit)}
                    value={form.patientName}
                    onChange={e => setForm(f => ({ ...f, patientName: e.target.value }))}
                    placeholder="مثال: محمد إبراهيم عبد العزيز"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    رقم الموبايل *
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    required
                    disabled={Boolean(editingPatient && !canEdit)}
                    value={form.mobile}
                    onChange={e => setForm(f => ({ ...f, mobile: e.target.value }))}
                    placeholder="01012345678"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    النوع
                  </label>
                  <SelectOrAdd
                    entityType="searchable"
                    hideQuickAdd
                    disabled={Boolean(editingPatient && !canEdit)}
                    value={form.sex}
                    onChange={v => setForm(f => ({ ...f, sex: (v as PatientGender) || 'ذكر' }))}
                    options={[
                      { value: 'ذكر', label: 'ذكر' },
                      { value: 'أنثى', label: 'أنثى' }
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    تاريخ الميلاد <span className="font-normal text-slate-400">(اختياري)</span>
                  </label>
                  <input
                    type="date"
                    max={todayIso}
                    disabled={Boolean(editingPatient && !canEdit)}
                    value={form.dateOfBirth}
                    onChange={e => setForm(f => ({ ...f, dateOfBirth: e.target.value }))}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60 tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    العمر <span className="font-normal text-slate-400">(يحسب تلقائياً)</span>
                  </label>
                  <div className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 font-bold tabular-nums min-h-[34px] flex items-center">
                    {computedAge ? (
                      <span className="text-indigo-700 dark:text-indigo-400">{computedAge.label}</span>
                    ) : (
                      <span className="font-normal text-slate-400">يُحسب تلقائياً عند إدخال تاريخ الميلاد</span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    الرقم القومي <span className="font-normal text-slate-400">(اختياري)</span>
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={14}
                    disabled={Boolean(editingPatient && !canEdit)}
                    value={form.nationalId}
                    onChange={e => setForm(f => ({ ...f, nationalId: e.target.value }))}
                    placeholder="14 رقم (اختياري)"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60 tabular-nums"
                  />
                </div>

                {(availableStaffCategories.length > 1 || form.staffCategory !== 'عادي') && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      فئة الخصم
                    </label>
                    <SelectOrAdd
                      entityType="searchable"
                      hideQuickAdd
                      disabled={Boolean(editingPatient && !canEdit)}
                      value={form.staffCategory}
                      onChange={v =>
                        setForm(f => ({ ...f, staffCategory: normalizeStaffCategory(v) }))
                      }
                      options={(availableStaffCategories.includes(form.staffCategory)
                        ? availableStaffCategories
                        : [...availableStaffCategories, form.staffCategory]
                      ).map(cat => ({ value: cat, label: cat }))}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    البلد / المنطقة <span className="font-normal text-slate-400">(اختياري)</span>
                  </label>
                  <input
                    type="text"
                    disabled={Boolean(editingPatient && !canEdit)}
                    value={form.locality}
                    onChange={e => setForm(f => ({ ...f, locality: e.target.value }))}
                    placeholder="كفر ابراش / مشتول السوق"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    العنوان بالكامل <span className="font-normal text-slate-400">(اختياري)</span>
                  </label>
                  <input
                    type="text"
                    disabled={Boolean(editingPatient && !canEdit)}
                    value={form.fullAddress}
                    onChange={e => setForm(f => ({ ...f, fullAddress: e.target.value }))}
                    placeholder="الشارع / القرية / العلامة المميزة"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
                  />
                </div>
              </div>

              {saveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{saveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  إغلاق
                </button>
                {(!editingPatient || canEdit) && (
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700"
                  >
                    {editingPatient ? 'حفظ التعديلات' : 'حفظ ملف المريض'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
