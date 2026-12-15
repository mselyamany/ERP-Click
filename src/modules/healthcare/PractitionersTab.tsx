import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Search, X, Stethoscope, CheckCircle2 } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import {
  AppointmentType,
  HealthcarePractitioner,
  PractitionerServiceRevenueShare
} from '../../types/erp';
import { resolveAppointmentServiceMatch } from './healthcareLogic';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { NumericInput } from '../../components/Common/NumericInput';
import { SelectionExportBar } from '../../components/Common/SelectionExportBar';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';

export const PractitionersTab: React.FC = () => {
  const {
    healthcarePractitioners,
    medicalDepartments,
    healthcareServiceUnits,
    appointmentTypes,
    addHealthcarePractitioner,
    updateHealthcarePractitioner,
    deleteHealthcarePractitioner,
    settings,
    language,
    formatCurrency,
    hasPermission
  } = useErp();

  const isAr = language === 'ar';
  const canCreate = hasPermission('healthcare', 'create');
  const canEdit = hasPermission('healthcare', 'edit');
  const canDelete = hasPermission('healthcare', 'delete');

  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HealthcarePractitioner | null>(null);
  const [confirmModalDelete, setConfirmModalDelete] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const [practitionerName, setPractitionerName] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [serviceUnitIds, setServiceUnitIds] = useState<string[]>([]);
  const [mobile, setMobile] = useState('');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [notes, setNotes] = useState('');
  const [shares, setShares] = useState<PractitionerServiceRevenueShare[]>([]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return healthcarePractitioners.filter(p => {
      if (!q) return true;
      return (
        p.practitionerName.toLowerCase().includes(q) ||
        (p.departmentName || '').toLowerCase().includes(q) ||
        (p.mobile || '').toLowerCase().includes(q)
      );
    });
  }, [healthcarePractitioners, search]);

  const unitMap = useMemo(
    () => new Map(healthcareServiceUnits.map(u => [u.id, u.name])),
    [healthcareServiceUnits]
  );

  const openCreateModal = () => {
    setEditing(null);
    setConfirmModalDelete(false);
    setSaveNotice(null);
    setPractitionerName('');
    setDepartmentId(medicalDepartments[0]?.id || '');
    setServiceUnitIds(healthcareServiceUnits[0] ? [healthcareServiceUnits[0].id] : []);
    setMobile('');
    setStatus('Active');
    setNotes('');
    setShares([]);
    setModalOpen(true);
  };

  const openEditModal = (p: HealthcarePractitioner) => {
    setEditing(p);
    setConfirmModalDelete(false);
    setSaveNotice(null);
    setPractitionerName(p.practitionerName);
    setDepartmentId(p.departmentId || '');
    setServiceUnitIds([...(p.serviceUnitIds || [])]);
    setMobile(p.mobile || '');
    setStatus(p.status);
    setNotes(p.notes || '');
    setShares((p.serviceRevenueShares || []).map(s => ({ ...s })));
    setModalOpen(true);
  };

  const toggleServiceUnit = (unitId: string) => {
    setServiceUnitIds(prev =>
      prev.includes(unitId) ? prev.filter(id => id !== unitId) : [...prev, unitId]
    );
  };

  const addShareRow = () => {
    const firstApt = appointmentTypes[0];
    const match = firstApt
      ? resolveAppointmentServiceMatch(firstApt, serviceUnitIds[0], departmentId)
      : undefined;
    const price = Number(match?.rate || 0);
    const doctorPct = 60;
    const centerPct = 40;
    const doctorAmt = Math.round(((price * doctorPct) / 100) * 100) / 100;
    const centerAmt = Math.round((price - doctorAmt) * 100) / 100;

    setShares(prev => [
      ...prev,
      {
        id: `prs-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        appointmentTypeId: firstApt?.id || '',
        appointmentTypeName: firstApt?.name || '',
        servicePrice: price,
        doctorPercentage: doctorPct,
        doctorAmount: doctorAmt,
        centerPercentage: centerPct,
        centerAmount: centerAmt
      }
    ]);
  };

  const applyShareAppointment = (rowId: string, apt: AppointmentType) => {
    const match = resolveAppointmentServiceMatch(apt, serviceUnitIds[0], departmentId);
    const price = Number(match?.rate || 0);

    setShares(prev =>
      prev.map(row => {
        if (row.id !== rowId) return row;
        const doctorPct = Math.min(100, Math.max(0, row.doctorPercentage));
        const doctorAmt = Math.round(((price * doctorPct) / 100) * 100) / 100;
        const centerPct = Math.round((100 - doctorPct) * 100) / 100;
        const centerAmt = Math.round((price - doctorAmt) * 100) / 100;
        return {
          ...row,
          appointmentTypeId: apt.id,
          appointmentTypeName: apt.name,
          servicePrice: price,
          doctorPercentage: doctorPct,
          doctorAmount: doctorAmt,
          centerPercentage: centerPct,
          centerAmount: centerAmt
        };
      })
    );
  };

  const updateShareAppointment = (rowId: string, appointmentTypeId: string) => {
    const apt = appointmentTypes.find(a => a.id === appointmentTypeId);
    if (!apt) return;
    applyShareAppointment(rowId, apt);
  };

  const updateShareByField = (
    rowId: string,
    field: 'doctorPercentage' | 'doctorAmount' | 'centerPercentage' | 'centerAmount',
    rawVal: number
  ) => {
    const val = Math.max(0, Number(rawVal) || 0);
    setShares(prev =>
      prev.map(row => {
        if (row.id !== rowId) return row;
        const price = Math.max(0, Number(row.servicePrice) || 0);
        let doctorPct = row.doctorPercentage;

        if (field === 'doctorPercentage') {
          doctorPct = Math.min(100, val);
        } else if (field === 'centerPercentage') {
          doctorPct = 100 - Math.min(100, val);
        } else if (field === 'doctorAmount' && price > 0) {
          doctorPct = Math.min(100, (Math.min(price, val) * 100) / price);
        } else if (field === 'centerAmount' && price > 0) {
          const cPct = Math.min(100, (Math.min(price, val) * 100) / price);
          doctorPct = 100 - cPct;
        }

        doctorPct = Math.round(doctorPct * 100) / 100;
        const centerPct = Math.round((100 - doctorPct) * 100) / 100;
        const doctorAmt = Math.round(((price * doctorPct) / 100) * 100) / 100;
        const centerAmt = Math.round((price - doctorAmt) * 100) / 100;

        return {
          ...row,
          doctorPercentage: doctorPct,
          doctorAmount: doctorAmt,
          centerPercentage: centerPct,
          centerAmount: centerAmt
        };
      })
    );
  };

  const removeShareRow = (rowId: string) => {
    setShares(prev => prev.filter(s => s.id !== rowId));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing && !canEdit) return;
    if (!editing && !canCreate) return;
    if (!practitionerName.trim()) return;
    const dept = medicalDepartments.find(d => d.id === departmentId);

    const payload = {
      practitionerName: practitionerName.trim(),
      departmentId: departmentId || undefined,
      departmentName: dept?.name || undefined,
      serviceUnitIds,
      status,
      mobile: mobile.trim() || undefined,
      notes: notes.trim() || undefined,
      serviceRevenueShares: shares
    };

    if (editing) {
      updateHealthcarePractitioner(editing.id, payload);
      setEditing({ ...editing, ...payload });
      setSaveNotice('تم حفظ بيانات الطبيب بنجاح');
    } else {
      const created = addHealthcarePractitioner(payload);
      setEditing(created);
      setSaveNotice('تم تسجيل وحفظ بيانات الطبيب بنجاح');
    }
  };

  const visibleSelectedCount = filtered.filter(p => selectedIds.has(p.id)).length;
  const allSelected = filtered.length > 0 && visibleSelectedCount === filtered.length;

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
      if (allSelected) filtered.forEach(p => next.delete(p.id));
      else filtered.forEach(p => next.add(p.id));
      return next;
    });
  };

  const handleExport = (format: 'excel' | 'pdf') => {
    const records = getExportRecords(filtered, selectedIds);
    const title = isAr ? 'دليل الأطباء والممارسين' : 'Healthcare Practitioners';
    const columns = [
      { header: isAr ? 'اسم الطبيب' : 'Practitioner Name', key: 'practitionerName' },
      { header: isAr ? 'القسم الطبي' : 'Department', key: 'departmentName' },
      { header: isAr ? 'الموبايل' : 'Mobile', key: 'mobile' },
      { header: isAr ? 'وحدات الخدمة المعينة' : 'Service Units', key: 'serviceUnits' },
      { header: isAr ? 'الحالة' : 'Status', key: 'status' }
    ];
    const rows = records.map(p => ({
      practitionerName: p.practitionerName,
      departmentName: p.departmentName || '-',
      mobile: p.mobile || '-',
      serviceUnits:
        p.serviceUnitIds.length > 0
          ? p.serviceUnitIds.map(uid => unitMap.get(uid) || uid).join('، ')
          : '-',
      status: p.status === 'Active' ? (isAr ? 'نشط' : 'Active') : isAr ? 'موقوف' : 'Inactive'
    }));
    if (format === 'excel') {
      exportToExcel({
        fileName: `healthcare_practitioners_${new Date().toISOString().split('T')[0]}`,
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
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="بحث باسم الطبيب أو القسم أو الموبايل..."
            className="w-full pr-9 pl-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            إضافة طبيب
          </button>
        )}
      </div>

      <SelectionExportBar
        totalCount={filtered.length}
        selectedCount={visibleSelectedCount}
        onToggleSelectAll={toggleSelectAll}
        onClearSelection={() => setSelectedIds(new Set())}
        onExportExcel={() => handleExport('excel')}
        onExportPdf={() => handleExport('pdf')}
        onDeleteSelected={
          canDelete
            ? () => {
                const ids = filtered.filter(p => selectedIds.has(p.id)).map(p => p.id);
                ids.forEach(id => deleteHealthcarePractitioner(id));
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
                filtered.forEach(p => deleteHealthcarePractitioner(p.id));
                setSelectedIds(new Set());
              }
            : undefined
        }
        isAr={isAr}
      />

      {/* Practitioners Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-12 text-center text-xs text-slate-400">
            لا يوجد أطباء مضافون حالياً.
          </div>
        ) : (
          filtered.map(p => {
            const isSelected = selectedIds.has(p.id);
            return (
              <div
                key={p.id}
                onClick={() => openEditModal(p)}
                className={`bg-white dark:bg-slate-900 border rounded-xl p-4 space-y-3 cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-indigo-500 ring-1 ring-indigo-500/30 bg-indigo-50/20 dark:bg-indigo-950/10'
                    : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onClick={e => e.stopPropagation()}
                      onChange={() => toggleSelect(p.id)}
                      className="mt-1 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                    />
                    <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                      <Stethoscope className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                        {p.practitionerName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {p.departmentName || 'بدون قسم محدد'}
                        {p.mobile ? ` • ${p.mobile}` : ''}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-bold shrink-0 ${
                      p.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {p.status === 'Active' ? 'نشط' : 'موقوف'}
                  </span>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-bold">وحدات الخدمة المعينة: </span>
                  {p.serviceUnitIds.length > 0
                    ? p.serviceUnitIds.map(uid => unitMap.get(uid) || uid).join('، ')
                    : 'غير محدد'}
                </div>

                {/* Revenue shares summary */}
                {p.serviceRevenueShares.length > 0 && (
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-2.5">
                    <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                      توزيع إيراد الخدمات للطبيب:
                    </div>
                    <div className="space-y-1">
                      {p.serviceRevenueShares.map(sh => (
                        <div
                          key={sh.id}
                          className="flex items-center justify-between text-xs bg-slate-50 dark:bg-slate-800/50 rounded-lg px-2.5 py-1.5"
                        >
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {sh.appointmentTypeName}
                          </span>
                          <span className="tabular-nums text-slate-600 dark:text-slate-300">
                            الطبيب: <strong className="text-indigo-600 dark:text-indigo-400">{sh.doctorPercentage}%</strong> ({formatCurrency(sh.doctorAmount)}) | المركز: <strong>{sh.centerPercentage}%</strong>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Practitioner Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white min-w-0 flex-1 truncate">
                {editing ? `تعديل بيانات الطبيب: ${editing.practitionerName}` : 'إضافة طبيب جديد'}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {editing && canDelete && (
                  confirmModalDelete ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteHealthcarePractitioner(editing.id);
                          setConfirmModalDelete(false);
                          setModalOpen(false);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
                      >
                        تأكيد الحذف
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmModalDelete(false)}
                        className="px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                      >
                        تراجع
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmModalDelete(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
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

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    اسم الطبيب *
                  </label>
                  <input
                    type="text"
                    required
                    value={practitionerName}
                    onChange={e => setPractitionerName(e.target.value)}
                    placeholder="د. أحمد محمد..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    القسم الطبي
                  </label>
                  <SelectOrAdd
                    entityType="hc_department"
                    value={departmentId}
                    onChange={setDepartmentId}
                    allowAllOption={{ value: '', label: '-- بدون قسم --' }}
                    options={medicalDepartments.map(d => ({ value: d.id, label: d.name }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    الموبايل
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={mobile}
                    onChange={e => setMobile(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    الحالة
                  </label>
                  <SelectOrAdd
                    entityType="searchable"
                    hideQuickAdd
                    required
                    value={status}
                    onChange={v => setStatus((v as 'Active' | 'Inactive') || 'Active')}
                    options={[
                      { value: 'Active', label: 'نشط (Active)' },
                      { value: 'Inactive', label: 'موقوف (Inactive)' }
                    ]}
                  />
                </div>
              </div>

              {/* Service Units checkboxes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  وحدات الخدمات المعين عليها الطبيب (Service Units)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {healthcareServiceUnits.map(unit => (
                    <label
                      key={unit.id}
                      className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 cursor-pointer text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={serviceUnitIds.includes(unit.id)}
                        onChange={() => toggleServiceUnit(unit.id)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="font-medium text-slate-800 dark:text-slate-200">{unit.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Practitioner Service Revenue Share table */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                    نسب توزيع إيراد الخدمات (تستخدم في كشف حساب الطبيب)
                  </label>
                  <button
                    type="button"
                    onClick={addShareRow}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    إضافة خدمة
                  </button>
                </div>

                <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-x-auto">
                  <table className="w-full text-xs text-right border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                        <th className="p-2.5 font-bold">الخدمة</th>
                        <th className="p-2.5 font-bold text-center">سعر الخدمة</th>
                        <th className="p-2.5 font-bold text-center">نسبة الطبيب %</th>
                        <th className="p-2.5 font-bold text-center">قيمة الطبيب</th>
                        <th className="p-2.5 font-bold text-center">نسبة المركز %</th>
                        <th className="p-2.5 font-bold text-center">قيمة المركز</th>
                        <th className="p-2.5 text-center w-10" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {shares.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-5 text-center text-slate-400">
                            اضغط "إضافة خدمة" لتحديد نسبة الطبيب والمركز لكل خدمة.
                          </td>
                        </tr>
                      ) : (
                        shares.map(row => (
                          <tr key={row.id}>
                            <td className="p-2 min-w-[210px]">
                              <SelectOrAdd
                                entityType="hc_appointment_type"
                                compact
                                required
                                value={row.appointmentTypeId}
                                onChange={newId => updateShareAppointment(row.id, newId)}
                                onCreated={createdApt => applyShareAppointment(row.id, createdApt)}
                                options={appointmentTypes.map(a => ({ value: a.id, label: a.name }))}
                                defaultServiceUnitId={serviceUnitIds[0]}
                                defaultDepartmentId={departmentId}
                                fallbackDisplay={row.appointmentTypeName}
                              />
                            </td>
                            <td className="p-2 text-center tabular-nums font-bold text-slate-700 dark:text-slate-200">
                              {row.servicePrice.toFixed(2)}
                            </td>
                            <td className="p-2">
                              <NumericInput
                                min={0}
                                max={100}
                                value={row.doctorPercentage}
                                onChange={val =>
                                  updateShareByField(row.id, 'doctorPercentage', val)
                                }
                                className="w-20 mx-auto block px-2 py-1 text-center text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                              />
                            </td>
                            <td className="p-2">
                              <NumericInput
                                min={0}
                                value={row.doctorAmount}
                                onChange={val =>
                                  updateShareByField(row.id, 'doctorAmount', val)
                                }
                                className="w-22 mx-auto block px-2 py-1 text-center text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                              />
                            </td>
                            <td className="p-2">
                              <NumericInput
                                min={0}
                                max={100}
                                value={row.centerPercentage}
                                onChange={val =>
                                  updateShareByField(row.id, 'centerPercentage', val)
                                }
                                className="w-20 mx-auto block px-2 py-1 text-center text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                              />
                            </td>
                            <td className="p-2">
                              <NumericInput
                                min={0}
                                value={row.centerAmount}
                                onChange={val =>
                                  updateShareByField(row.id, 'centerAmount', val)
                                }
                                className="w-22 mx-auto block px-2 py-1 text-center text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                              />
                            </td>
                            <td className="p-2 text-center">
                              <button
                                type="button"
                                onClick={() => removeShareRow(row.id)}
                                className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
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
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  إغلاق
                </button>
                {(!editing || canEdit) && (
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700"
                  >
                    حفظ الطبيب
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
