import React, { useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { PaymentMethod, PaymentMethodCategory } from '../../types/erp';
import {
  Wallet,
  Plus,
  Search,
  Trash2,
  Power,
  X,
  AlertCircle,
  Landmark,
  Banknote,
  CreditCard,
  FileCheck,
  Smartphone,
  CircleDollarSign,
  CheckCircle2
} from 'lucide-react';
import { SelectionExportBar } from './SelectionExportBar';
import { SelectOrAdd } from './SelectOrAdd';
import { exportToExcel, triggerPdfExport, getExportRecords } from '../../utils/exportUtils';

export const PaymentMethodsManager: React.FC = () => {
  const {
    paymentMethods,
    addPaymentMethod,
    updatePaymentMethod,
    deletePaymentMethod,
    chartOfAccounts,
    settings,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [confirmDeleteInModal, setConfirmDeleteInModal] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Form state
  const [code, setCode] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [type, setType] = useState<PaymentMethodCategory>('bank');
  const [defaultAccountId, setDefaultAccountId] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [notes, setNotes] = useState('');

  const assetLedgerAccounts = chartOfAccounts.filter(a => !a.isGroup && a.rootType === 'Asset');

  const categoryMeta: Record<
    PaymentMethodCategory,
    { labelAr: string; labelEn: string; icon: React.ElementType; tone: string }
  > = {
    cash: {
      labelAr: 'نقدي / خزينة',
      labelEn: 'Cash',
      icon: Banknote,
      tone: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/50 dark:border-emerald-800'
    },
    bank: {
      labelAr: 'تحويل بنكي',
      labelEn: 'Bank Transfer',
      icon: Landmark,
      tone: 'text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-950/50 dark:border-indigo-800'
    },
    card: {
      labelAr: 'بطاقة بنكية',
      labelEn: 'Bank Card',
      icon: CreditCard,
      tone: 'text-blue-700 bg-blue-50 border-blue-200 dark:text-blue-300 dark:bg-blue-950/50 dark:border-blue-800'
    },
    check: {
      labelAr: 'شيك مصرفي',
      labelEn: 'Cheque',
      icon: FileCheck,
      tone: 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/50 dark:border-amber-800'
    },
    wallet: {
      labelAr: 'محفظة إلكترونية / فوري',
      labelEn: 'E-Wallet / Instant',
      icon: Smartphone,
      tone: 'text-purple-700 bg-purple-50 border-purple-200 dark:text-purple-300 dark:bg-purple-950/50 dark:border-purple-800'
    },
    other: {
      labelAr: 'طريقة أخرى',
      labelEn: 'Other',
      icon: CircleDollarSign,
      tone: 'text-slate-700 bg-slate-100 border-slate-200 dark:text-slate-300 dark:bg-slate-800 dark:border-slate-700'
    }
  };

  const openAddModal = () => {
    setEditingMethod(null);
    setConfirmDeleteInModal(false);
    setFormError(null);
    setSaveNotice(null);
    setCode(`PM-${String(paymentMethods.length + 1).padStart(2, '0')}`);
    setNameAr('');
    setNameEn('');
    setType('bank');
    setDefaultAccountId(assetLedgerAccounts[0]?.id || '');
    setIsActive(true);
    setNotes('');
    setIsModalOpen(true);
  };

  const openEditModal = (pm: PaymentMethod) => {
    setEditingMethod(pm);
    setConfirmDeleteInModal(false);
    setFormError(null);
    setSaveNotice(null);
    setCode(pm.code);
    setNameAr(pm.nameAr);
    setNameEn(pm.nameEn);
    setType(pm.type);
    setDefaultAccountId(pm.defaultAccountId || '');
    setIsActive(pm.isActive);
    setNotes(pm.notes || '');
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!nameAr.trim()) {
      setFormError(isAr ? 'يرجى إدخال اسم طريقة السداد.' : 'Please enter payment method name.');
      return;
    }

    const cleanCode =
      code.trim() ||
      `pm_${nameAr
        .trim()
        .slice(0, 6)
        .replace(/\s+/g, '_')}_${Date.now().toString().slice(-3)}`;

    const duplicateCode = paymentMethods.find(
      pm => pm.code.toLowerCase() === cleanCode.toLowerCase() && pm.id !== editingMethod?.id
    );
    if (duplicateCode) {
      setFormError(isAr ? 'رمز طريقة السداد مستخدم بالفعل في هذه الشركة.' : 'Code already exists.');
      return;
    }

    const payload = {
      code: cleanCode,
      nameAr: nameAr.trim(),
      nameEn: nameEn.trim() || nameAr.trim(),
      type,
      defaultAccountId: defaultAccountId || undefined,
      isActive,
      notes: notes.trim() || undefined
    };

    if (editingMethod) {
      updatePaymentMethod(editingMethod.id, payload);
      setEditingMethod({ ...editingMethod, ...payload });
    } else {
      const created = addPaymentMethod(payload);
      setEditingMethod(created);
      setCode(created.code);
    }

    setSaveNotice(isAr ? 'تم الحفظ بنجاح' : 'Saved successfully');
    setTimeout(() => setSaveNotice(null), 3500);
  };

  const filtered = paymentMethods.filter(pm => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      pm.nameAr.toLowerCase().includes(q) ||
      pm.nameEn.toLowerCase().includes(q) ||
      pm.code.toLowerCase().includes(q)
    );
  });

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    const allSelected = filtered.length > 0 && filtered.every(p => selectedIds.has(p.id));
    setSelectedIds(allSelected ? new Set() : new Set(filtered.map(p => p.id)));
  };

  const handleDeleteSelected = () => {
    const deletedIds = new Set<string>();
    filtered.forEach(pm => {
      if (!selectedIds.has(pm.id)) return;
      if (deletePaymentMethod(pm.id)) {
        deletedIds.add(pm.id);
      }
    });
    if (deletedIds.size > 0) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        deletedIds.forEach(id => next.delete(id));
        return next;
      });
    }
  };

  const handleExport = (format: 'excel' | 'pdf') => {
    const target = getExportRecords(filtered, selectedIds);
    const columns = [
      { header: isAr ? 'الرمز' : 'Code', key: 'code' },
      { header: isAr ? 'الاسم' : 'Name', key: 'name' },
      { header: isAr ? 'النوع' : 'Category', key: 'category' },
      { header: isAr ? 'الحساب المرتبط' : 'Account', key: 'account' },
      { header: isAr ? 'الحالة' : 'Status', key: 'status' },
      { header: isAr ? 'ملاحظات' : 'Notes', key: 'notes' }
    ];
    const rows = target.map(pm => {
      const meta = categoryMeta[pm.type] || categoryMeta.other;
      const acc = pm.defaultAccountId ? chartOfAccounts.find(a => a.id === pm.defaultAccountId) : undefined;
      return {
        code: pm.code,
        name: isAr ? pm.nameAr : pm.nameEn || pm.nameAr,
        category: isAr ? meta.labelAr : meta.labelEn,
        account: acc ? `${acc.code} - ${isAr ? acc.nameAr : acc.nameEn}` : '—',
        status: pm.isActive ? (isAr ? 'مفعلة' : 'Active') : isAr ? 'معطلة' : 'Inactive',
        notes: pm.notes || '—'
      };
    });
    if (format === 'excel') {
      exportToExcel({
        fileName: isAr ? 'طرق_السداد' : 'payment_methods',
        sheetName: isAr ? 'طرق السداد' : 'Payment Methods',
        columns,
        rows,
        isAr
      });
    } else {
      triggerPdfExport({
        title: isAr ? 'طرق السداد والتحصيل المعتمدة' : 'Payment & Receipt Methods',
        companyName: isAr ? settings.name : settings.nameEn || settings.name,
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
      {/* Header Bar */}
      <div className="p-4 sm:p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {isAr ? 'طرق السداد والتحصيل المعتمدة' : 'Payment & Receipt Methods'}
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {isAr
              ? 'أنشئ وأدر طرق السداد (خزينة، حسابات بنكية، محافظ إلكترونية، نقاط بيع، شيكات) وربطها بالحساب المحاسبي الافتراضي.'
              : 'Create and manage payment methods linked to treasury or bank ledger accounts.'}
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'إنشاء طريقة سداد جديدة' : 'New Payment Method'}</span>
        </button>
      </div>

      {/* Search & Table */}
      <div className="p-4 sm:p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 ${
                isAr ? 'right-3' : 'left-3'
              }`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={isAr ? 'بحث بالاسم أو الرمز...' : 'Search by name or code...'}
              className={`w-full py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 ${
                isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
              }`}
            />
          </div>

          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {isAr
              ? `الإجمالي: ${paymentMethods.length} · النشطة: ${paymentMethods.filter(p => p.isActive).length}`
              : `Total: ${paymentMethods.length} · Active: ${paymentMethods.filter(p => p.isActive).length}`}
          </div>
        </div>

        <SelectionExportBar
          totalCount={filtered.length}
          selectedCount={selectedIds.size}
          onToggleSelectAll={toggleSelectAll}
          onClearSelection={() => setSelectedIds(new Set())}
          onExportExcel={() => handleExport('excel')}
          onExportPdf={() => handleExport('pdf')}
          onDeleteSelected={handleDeleteSelected}
          isAr={isAr}
        />

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-semibold">
              <tr>
                <th className="py-3 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && filtered.every(p => selectedIds.has(p.id))}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-4 text-start">{isAr ? 'الرمز' : 'Code'}</th>
                <th className="py-3 px-4 text-start">{isAr ? 'اسم طريقة السداد' : 'Method Name'}</th>
                <th className="py-3 px-4 text-start">{isAr ? 'النوع / التصنيف' : 'Category'}</th>
                <th className="py-3 px-4 text-start">{isAr ? 'الحساب المرتبط' : 'Default Account'}</th>
                <th className="py-3 px-4 text-center">{isAr ? 'الحالة' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    {isAr ? 'لا توجد طرق سداد مطابقة للبحث' : 'No payment methods found'}
                  </td>
                </tr>
              ) : (
                filtered.map(pm => {
                  const meta = categoryMeta[pm.type] || categoryMeta.other;
                  const TypeIcon = meta.icon;
                  const linkedAcc = pm.defaultAccountId
                    ? chartOfAccounts.find(a => a.id === pm.defaultAccountId)
                    : undefined;
                  const isSelected = selectedIds.has(pm.id);

                  return (
                    <tr
                      key={pm.id}
                      onClick={() => openEditModal(pm)}
                      className={`cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors ${
                        isSelected ? 'bg-indigo-50/40 dark:bg-indigo-950/25' : ''
                      }`}
                    >
                      <td className="py-3 px-3 text-center" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(pm.id)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        {pm.code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {isAr ? pm.nameAr : pm.nameEn || pm.nameAr}
                        </div>
                        {pm.notes && (
                          <div className="text-[11px] text-slate-400 truncate max-w-xs mt-0.5">{pm.notes}</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${meta.tone}`}
                        >
                          <TypeIcon className="w-3 h-3 shrink-0" />
                          <span>{isAr ? meta.labelAr : meta.labelEn}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {linkedAcc ? (
                          <span className="font-mono text-[11px]">
                            {linkedAcc.code} · {isAr ? linkedAcc.nameAr : linkedAcc.nameEn}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                            pm.isActive
                              ? 'text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-950/50'
                              : 'text-slate-500 bg-slate-100 dark:text-slate-400 dark:bg-slate-800'
                          }`}
                        >
                          <Power className="w-3 h-3" />
                          <span>{pm.isActive ? (isAr ? 'مفعلة' : 'Active') : isAr ? 'معطلة' : 'Inactive'}</span>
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

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Wallet className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {editingMethod
                    ? isAr
                      ? `تعديل طريقة السداد: ${editingMethod.nameAr}`
                      : `Edit Payment Method: ${editingMethod.nameEn}`
                    : isAr
                    ? 'إنشاء طريقة سداد جديدة'
                    : 'Create New Payment Method'}
                </h3>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {editingMethod && (
                  !confirmDeleteInModal ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteInModal(true)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors text-xs whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const ok = deletePaymentMethod(editingMethod.id);
                          if (!ok) {
                            setFormError(
                              isAr
                                ? 'لا يمكن حذف طريقة السداد لارتباطها بسجلات قائمة.'
                                : 'Cannot delete this payment method.'
                            );
                            setConfirmDeleteInModal(false);
                            return;
                          }
                          setIsModalOpen(false);
                          setEditingMethod(null);
                          setConfirmDeleteInModal(false);
                        }}
                        className="px-2.5 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteInModal(false)}
                        className="px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                      >
                        {isAr ? 'تراجع' : 'Keep'}
                      </button>
                    </div>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs">
              {formError && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الاسم بالعربية' : 'Name (Arabic)'} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={nameAr}
                    onChange={e => setNameAr(e.target.value)}
                    placeholder={isAr ? 'مثال: فودافون كاش / بنك CIB' : 'e.g. CIB Bank Transfer'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الاسم بالإنجليزية' : 'Name (English)'}
                  </label>
                  <input
                    type="text"
                    value={nameEn}
                    onChange={e => setNameEn(e.target.value)}
                    placeholder="e.g. Vodafone Cash"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'التصنيف' : 'Category'}
                  </label>
                  <select
                    value={type}
                    onChange={e => setType(e.target.value as PaymentMethodCategory)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="cash">{isAr ? 'نقدي / خزينة' : 'Cash'}</option>
                    <option value="bank">{isAr ? 'تحويل بنكي' : 'Bank Transfer'}</option>
                    <option value="card">{isAr ? 'بطاقة بنكية / فيزا' : 'Card / POS'}</option>
                    <option value="check">{isAr ? 'شيك مصرفي' : 'Cheque'}</option>
                    <option value="wallet">{isAr ? 'محفظة إلكترونية / إنستاباي' : 'E-Wallet / Instant'}</option>
                    <option value="other">{isAr ? 'طريقة أخرى' : 'Other'}</option>
                  </select>
                </div>

                <div className="hidden">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'رمز الطريقة' : 'Code'}
                  </label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={code}
                    title={isAr ? 'رمز الطريقة ثابت ولا يمكن تعديله' : 'Payment method code is fixed and cannot be modified'}
                    placeholder="PM-01"
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-600 dark:text-slate-300 cursor-not-allowed select-all"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الحساب المحاسبي الافتراضي (خزينة / بنك)' : 'Default Treasury / Bank Account'}
                </label>
                <SelectOrAdd
                  entityType="account"
                  defaultAccountRootType="Asset"
                  compact
                  value={defaultAccountId}
                  onChange={setDefaultAccountId}
                  allowAllOption={{ value: '', label: isAr ? '— بدون ربط افتراضي —' : '— None —' }}
                  options={assetLedgerAccounts.map(acc => ({
                    value: acc.id,
                    label: `${acc.code} - ${isAr ? acc.nameAr : acc.nameEn}`
                  }))}
                  placeholder={isAr ? 'ابحث أو أضف حساب خزينة / بنك...' : 'Search or add treasury/bank account...'}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'ملاحظات (اختياري)' : 'Notes (optional)'}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder={isAr ? 'تفاصيل أو تعليمات استخدام طريقة السداد...' : 'Usage instructions...'}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={e => setIsActive(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {isAr ? 'تفعيل طريقة السداد للاستخدام في الفواتير والسندات' : 'Active for invoices and vouchers'}
                </span>
              </label>

              {saveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{saveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
                >
                  {isAr ? 'حفظ طريقة السداد' : 'Save Method'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
