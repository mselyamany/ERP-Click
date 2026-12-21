import React, { useState, useEffect } from 'react';
import { useErp } from '../../context/ErpContext';
import { Supplier } from '../../types/erp';
import {
  Trash2,
  Eye,
  X,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { SelectOrAdd } from '../Common/SelectOrAdd';
import { SendActionMenu } from '../Common/SendActionMenu';
import {
  CustomFieldsSection,
  buildCustomFieldInitialValues,
  validateRequiredCustomFields
} from '../Common/CustomFieldsSection';
import { PartyStatementModal } from '../Common/PartyStatementModal';

interface SupplierRecordModalProps {
  isOpen: boolean;
  supplier: Supplier | null;
  onClose: () => void;
  onSaved?: (savedSupplier: Supplier) => void;
  onDeleted?: (deletedId: string) => void;
  onCreateBill?: (type: 'purchase_order' | 'purchase_invoice', supplierId: string) => void;
  onOpenStatement?: (supplier: Supplier) => void;
}

export const SupplierRecordModal: React.FC<SupplierRecordModalProps> = ({
  isOpen,
  supplier,
  onClose,
  onSaved,
  onDeleted,
  onCreateBill,
  onOpenStatement
}) => {
  const {
    suppliers,
    supplierGroups,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    getSupplierTransactionsCount,
    getDocTypeConfig,
    evaluateBuildRules,
    language
  } = useErp();

  const isAr = language === 'ar';
  const supDocCfg = getDocTypeConfig('supplier');
  const supStdOv = (key: string) => supDocCfg.standardOverrides?.[key] || {};

  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(supplier);
  const [confirmDeleteSupplier, setConfirmDeleteSupplier] = useState(false);
  const [showStatementPopup, setShowStatementPopup] = useState(false);
  const [supplierFormError, setSupplierFormError] = useState('');
  const [supplierSaveNotice, setSupplierSaveNotice] = useState('');
  const [supplierCustomFields, setSupplierCustomFields] = useState<Record<string, string | number | boolean>>({});

  const [supplierForm, setSupplierForm] = useState<{
    name: string;
    supplierType: 'company' | 'individual';
    groupId: string;
    email: string;
    phone: string;
    city: string;
    address: string;
    taxNumber: string;
    notes: string;
  }>({
    name: '',
    supplierType: 'company',
    groupId: '',
    email: '',
    phone: '',
    city: isAr ? 'الرياض' : 'Riyadh',
    address: '',
    taxNumber: '',
    notes: ''
  });

  useEffect(() => {
    if (!isOpen) return;
    const live = supplier ? suppliers.find(s => s.id === supplier.id) || supplier : null;
    setEditingSupplier(live);
    setConfirmDeleteSupplier(false);
    setShowStatementPopup(false);
    setSupplierFormError('');
    setSupplierSaveNotice('');

    if (live) {
      setSupplierCustomFields(buildCustomFieldInitialValues(supDocCfg.customFields, live.customFields));
      const matchedGroup =
        supplierGroups.find(g => g.id === live.groupId) ||
        supplierGroups.find(
          g => g.nameAr === (live.groupName || live.category) || g.nameEn === (live.groupName || live.category)
        );
      setSupplierForm({
        name: live.name || live.companyName || '',
        supplierType: live.supplierType || (live.companyName ? 'company' : 'individual'),
        groupId: matchedGroup?.id || live.groupId || '',
        email: live.email || '',
        phone: live.phone || '',
        city: live.city || (isAr ? 'القاهرة' : 'Cairo'),
        address: live.address || '',
        taxNumber: live.taxNumber || '',
        notes: live.notes || ''
      });
    } else {
      setSupplierCustomFields(buildCustomFieldInitialValues(supDocCfg.customFields));
      setSupplierForm({
        name: '',
        supplierType: 'company',
        groupId: supplierGroups[0]?.id || '',
        email: '',
        phone: '',
        city: isAr ? 'القاهرة' : 'Cairo',
        address: '',
        taxNumber: '',
        notes: String(supStdOv('paymentTerms').defaultValue || '')
      });
    }
  }, [isOpen, supplier?.id]);

  if (!isOpen) return null;

  const liveEditingSupplier = editingSupplier
    ? suppliers.find(s => s.id === editingSupplier.id) || editingSupplier
    : null;
  const linkedTxCount = liveEditingSupplier ? getSupplierTransactionsCount(liveEditingSupplier.id) : 0;

  const handleSaveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    setSupplierFormError('');
    setSupplierSaveNotice('');
    const trimmedName = supplierForm.name.trim();
    if (!trimmedName || !supplierForm.phone.trim()) return;
    if (supStdOv('taxNumber').required && !supStdOv('taxNumber').hidden && !supplierForm.taxNumber.trim()) {
      setSupplierFormError(
        isAr ? 'الرقم الضريبي للمورد إلزامي.' : 'Supplier VAT number is required.'
      );
      return;
    }
    if (supStdOv('address').required && !supStdOv('address').hidden && !supplierForm.address.trim()) {
      setSupplierFormError(isAr ? 'عنوان المورد إلزامي.' : 'Supplier address is required.');
      return;
    }
    const cfError = validateRequiredCustomFields(supDocCfg.customFields, supplierCustomFields, isAr);
    if (cfError) {
      setSupplierFormError(cfError);
      return;
    }

    const pickedGroup = supplierGroups.find(g => g.id === supplierForm.groupId);
    const resolvedGroupName = pickedGroup
      ? isAr
        ? pickedGroup.nameAr
        : pickedGroup.nameEn || pickedGroup.nameAr
      : isAr
      ? 'توريدات عامة'
      : 'General Supplies';

    const ruleRes = evaluateBuildRules('before_save', 'supplier', {
      name: trimmedName,
      phone: supplierForm.phone,
      taxNumber: supplierForm.taxNumber,
      address: supplierForm.address,
      notes: supplierForm.notes,
      customFields: supplierCustomFields
    });
    if (ruleRes.blockedError) {
      setSupplierFormError(ruleRes.blockedError);
      return;
    }
    const patched = ruleRes.patchedFields || {};
    const finalNotesBase = patched.notes !== undefined ? String(patched.notes) : supplierForm.notes;
    const finalNotes = ruleRes.appendedNote
      ? [finalNotesBase, ruleRes.appendedNote].filter(Boolean).join('\n')
      : finalNotesBase;
    const standardSupKeys = new Set(['notes', 'taxNumber', 'address']);
    const cfPatches: Record<string, string | number | boolean> = {};
    Object.entries(patched).forEach(([k, v]) => {
      if (!standardSupKeys.has(k)) cfPatches[k] = v;
    });
    const mergedCf = { ...supplierCustomFields, ...cfPatches };

    const payload = {
      name: trimmedName,
      companyName: supplierForm.supplierType === 'company' ? trimmedName : '',
      supplierType: supplierForm.supplierType,
      groupId: pickedGroup?.id || undefined,
      groupName: resolvedGroupName,
      email: supplierForm.email,
      phone: supplierForm.phone,
      city: supplierForm.city,
      address: patched.address !== undefined ? String(patched.address) : supplierForm.address,
      taxNumber: patched.taxNumber !== undefined ? String(patched.taxNumber) : supplierForm.taxNumber,
      category: resolvedGroupName,
      notes: finalNotes,
      customFields: Object.keys(mergedCf).length > 0 ? mergedCf : undefined
    };

    if (liveEditingSupplier) {
      updateSupplier(liveEditingSupplier.id, payload);
      const nextSup = { ...liveEditingSupplier, ...payload };
      setEditingSupplier(nextSup);
      onSaved?.(nextSup);
    } else {
      const created = addSupplier(payload);
      setEditingSupplier(created);
      onSaved?.(created);
    }

    setSupplierSaveNotice(
      isAr
        ? 'تم حفظ بيانات المورد بنجاح — يمكنك متابعة التعديل أو الإغلاق.'
        : 'Supplier saved successfully — continue editing or close when ready.'
    );
    setTimeout(() => setSupplierSaveNotice(''), 3500);
  };

  const handleDeleteSupplier = () => {
    if (!liveEditingSupplier) return;
    const res = deleteSupplier(liveEditingSupplier.id);
    if (!res.ok) {
      setConfirmDeleteSupplier(false);
      setSupplierFormError(
        isAr
          ? res.messageAr || 'لا يمكن حذف المورد لوجود معاملات مرتبطة به على النظام.'
          : res.messageEn || 'Cannot delete supplier with linked transactions.'
      );
      return;
    }
    setConfirmDeleteSupplier(false);
    onDeleted?.(liveEditingSupplier.id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {liveEditingSupplier
              ? isAr
                ? 'تعديل بيانات المورد'
                : 'Edit Supplier'
              : isAr
              ? 'إضافة مورد جديد'
              : 'New Supplier'}
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            {liveEditingSupplier && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenStatement) {
                      onClose();
                      onOpenStatement(liveEditingSupplier);
                    } else {
                      setShowStatementPopup(true);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{isAr ? 'كشف الحساب' : 'Statement'}</span>
                </button>
                {onCreateBill && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = liveEditingSupplier.id;
                        onClose();
                        onCreateBill('purchase_order', targetId);
                      }}
                      className="px-2.5 py-1.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap"
                    >
                      {isAr ? '+ طلب شراء' : '+ PO'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = liveEditingSupplier.id;
                        onClose();
                        onCreateBill('purchase_invoice', targetId);
                      }}
                      className="px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap"
                    >
                      {isAr ? '+ فاتورة شراء' : '+ Bill'}
                    </button>
                  </>
                )}
                <SendActionMenu
                  docType="supplier"
                  getPayload={() => ({
                    docData: liveEditingSupplier as unknown as Record<string, unknown>,
                    referenceId: liveEditingSupplier.id,
                    referenceName: liveEditingSupplier.name,
                    defaultPhone: supplierForm.phone || liveEditingSupplier.phone || '',
                    defaultEmail: supplierForm.email || liveEditingSupplier.email || '',
                    defaultRecipientName: supplierForm.name || liveEditingSupplier.name
                  })}
                />
                {confirmDeleteSupplier ? (
                  <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800">
                    <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                      {isAr ? 'تأكيد الحذف؟' : 'Confirm?'}
                    </span>
                    <button
                      type="button"
                      onClick={handleDeleteSupplier}
                      className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
                    >
                      {isAr ? 'نعم' : 'Yes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSupplier(false)}
                      className="px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300 text-[11px]"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (linkedTxCount > 0) {
                        handleDeleteSupplier();
                      } else {
                        setConfirmDeleteSupplier(true);
                      }
                    }}
                    title={
                      linkedTxCount > 0
                        ? isAr
                          ? 'لا يمكن حذف المورد لوجود معاملات مرتبطة به على النظام'
                          : 'Cannot delete supplier with linked transactions'
                        : isAr
                        ? 'حذف المورد'
                        : 'Delete supplier'
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                      linkedTxCount > 0
                        ? 'text-slate-400 bg-slate-100 dark:bg-slate-800 cursor-not-allowed'
                        : 'text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'حذف' : 'Delete'}</span>
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveSupplier} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {supplierFormError && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{supplierFormError}</span>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'اسم المورد *' : 'Supplier Name *'}
              </label>
              <input
                type="text"
                required
                value={supplierForm.name}
                onChange={e => setSupplierForm(p => ({ ...p, name: e.target.value }))}
                placeholder={isAr ? 'مثال: شركة التقنية للتوريدات أو اسم المورد' : 'e.g. Modern Tech Supplies'}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'نوع المورد' : 'Supplier Type'}
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setSupplierForm(p => ({ ...p, supplierType: 'company' }))}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    supplierForm.supplierType === 'company'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isAr ? 'شركة / مؤسسة' : 'Company'}
                </button>
                <button
                  type="button"
                  onClick={() => setSupplierForm(p => ({ ...p, supplierType: 'individual' }))}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    supplierForm.supplierType === 'individual'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isAr ? 'فرد' : 'Individual'}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'رقم الهاتف *' : 'Phone *'}
              </label>
              <input
                type="text"
                required
                value={supplierForm.phone}
                onChange={e => setSupplierForm(p => ({ ...p, phone: e.target.value }))}
                placeholder="+966 50 123 4567"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'البريد الإلكتروني' : 'Email'}
              </label>
              <input
                type="email"
                value={supplierForm.email}
                onChange={e => setSupplierForm(p => ({ ...p, email: e.target.value }))}
                placeholder="supplier@company.com"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <SelectOrAdd
                entityType="supplier_group"
                label={isAr ? 'مجموعة الموردين' : 'Supplier Group'}
                value={supplierForm.groupId}
                onChange={val => setSupplierForm(p => ({ ...p, groupId: val }))}
                onCreated={grp => {
                  if (grp?.id) setSupplierForm(p => ({ ...p, groupId: grp.id }));
                }}
                placeholder={isAr ? '— اختر المجموعة أو أضف —' : '— Select or add group —'}
                options={supplierGroups.map(g => ({
                  value: g.id,
                  label: `${g.code} - ${isAr ? g.nameAr : g.nameEn || g.nameAr}`
                }))}
              />
            </div>
            {!supStdOv('taxNumber').hidden && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {(isAr ? supStdOv('taxNumber').labelAr : supStdOv('taxNumber').labelEn) ||
                    (isAr ? 'الرقم الضريبي للمورد' : 'Supplier VAT Number')}
                  {supStdOv('taxNumber').required && <span className="text-rose-500 ms-1">*</span>}
                </label>
                <input
                  type="text"
                  required={Boolean(supStdOv('taxNumber').required)}
                  value={supplierForm.taxNumber}
                  onChange={e => setSupplierForm(p => ({ ...p, taxNumber: e.target.value }))}
                  placeholder="300000000000003"
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            )}
          </div>

          {!supStdOv('address').hidden && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {(isAr ? supStdOv('address').labelAr : supStdOv('address').labelEn) ||
                  (isAr ? 'العنوان' : 'Address')}
                {supStdOv('address').required && <span className="text-rose-500 ms-1">*</span>}
              </label>
              <input
                type="text"
                required={Boolean(supStdOv('address').required)}
                value={supplierForm.address}
                onChange={e => setSupplierForm(p => ({ ...p, address: e.target.value }))}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          )}

          <CustomFieldsSection
            fields={supDocCfg.customFields}
            values={supplierCustomFields}
            onChange={setSupplierCustomFields}
            isAr={isAr}
            titleAr={supDocCfg.customSectionTitleAr}
            titleEn={supDocCfg.customSectionTitleEn}
          />

          {supplierSaveNotice && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{supplierSaveNotice}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
              >
                {isAr ? 'حفظ' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {liveEditingSupplier && (
        <PartyStatementModal
          isOpen={showStatementPopup}
          partyType="supplier"
          partyId={liveEditingSupplier.id}
          partyName={liveEditingSupplier.name}
          onClose={() => setShowStatementPopup(false)}
        />
      )}
    </div>
  );
};
