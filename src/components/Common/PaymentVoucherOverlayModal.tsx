import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useErp } from '../../context/ErpContext';
import { AttachmentItem, PaymentEntry } from '../../types/erp';
import { SelectOrAdd } from './SelectOrAdd';
import { PartySearchSelect } from './PartySearchSelect';
import { AttachmentsField } from './AttachmentsField';
import { DocumentPrintModal } from './DocumentPrintModal';
import { SendActionMenu } from './SendActionMenu';
import { ErpDocLockBanner, ErpDocToolbar, ErpDropdownItem } from './ErpDocChrome';
import { mapPaymentVoucherToPrintable } from '../../utils/printableDocMappers';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  Copy,
  GitBranch,
  Save
} from 'lucide-react';

interface PaymentVoucherOverlayModalProps {
  paymentId: string | null;
  onClose: () => void;
  onOpenPayment?: (id: string) => void;
}

export const PaymentVoucherOverlayModal: React.FC<PaymentVoucherOverlayModalProps> = ({
  paymentId,
  onClose,
  onOpenPayment
}) => {
  const {
    paymentEntries,
    addPaymentEntry,
    updatePaymentEntry,
    confirmPaymentEntry,
    deletePaymentEntry,
    paymentMethods,
    chartOfAccounts,
    costCenters,
    branches,
    clients,
    suppliers,
    employees,
    activeCompany,
    setFocusedPaymentId,
    setActiveTab,
    setAccountingSubTab,
    getPaymentMethodLabel,
    getExpenseCategoryLabel,
    hasPermission,
    language
  } = useErp();

  const canPostAccounting = hasPermission('accounting', 'post');
  const canDeleteAccounting = hasPermission('accounting', 'delete');
  const isAr = language === 'ar';

  const voucher: PaymentEntry | undefined = useMemo(
    () => (paymentId ? paymentEntries.find(p => p.id === paymentId) : undefined),
    [paymentId, paymentEntries]
  );

  const resolvePaymentMethodId = (val: string) =>
    paymentMethods.find(pm => pm.id === val || pm.code === val)?.id || val;

  const [paymentType, setPaymentType] = useState<'receive' | 'pay' | 'transfer'>('receive');
  const [partyType, setPartyType] = useState<'client' | 'supplier' | 'employee' | 'other'>('client');
  const [partyId, setPartyId] = useState('');
  const [partyName, setPartyName] = useState('');
  const [category, setCategory] = useState('');
  const [branchId, setBranchId] = useState('');
  const [costCenterId, setCostCenterId] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState('');
  const [modeOfPayment, setModeOfPayment] = useState('');
  const [bankOrCashAccountId, setBankOrCashAccountId] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [remarks, setRemarks] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  useEffect(() => {
    if (!voucher) return;
    setPaymentType(voucher.type);
    setPartyType(voucher.partyType);
    setPartyId(voucher.partyId || '');
    setPartyName(voucher.partyName || '');
    setCategory(voucher.category || '');
    setBranchId(voucher.branchId || '');
    setCostCenterId(voucher.costCenterId || '');
    setAmount(String(voucher.amount));
    setDate(voucher.date);
    setModeOfPayment(voucher.modeOfPayment || '');
    setBankOrCashAccountId(voucher.bankOrCashAccountId || '');
    setReferenceNumber(voucher.referenceNumber || '');
    setRemarks(voucher.remarks || '');
    setAttachments(voucher.attachments || []);
    setFormError(null);
    setSaveNotice(null);
    setShowPrintPreview(false);
  }, [voucher?.id]);

  if (!paymentId || !voucher) return null;

  const isCancelled = voucher.status === 'cancelled';
  const isDraft = voucher.status === 'draft';
  const isLocked = voucher.status !== 'draft';
  const activeCostCenters = costCenters.filter(cc => !cc.isGroup && cc.isActive);
  const expenseCategoryAccounts = chartOfAccounts.filter(
    a => !a.isGroup && a.rootType === 'Expense'
  );

  const getExpenseLabel = (val?: string) => {
    if (!val) return '';
    const acc = chartOfAccounts.find(a => a.id === val || a.code === val);
    return acc ? `${acc.code} - ${isAr ? acc.nameAr : acc.nameEn || acc.nameAr}` : val;
  };

  const buildOverlayFields = () => {
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setFormError(
        isAr ? 'يرجى إدخال مبلغ صحيح أكبر من صفر.' : 'Please enter a valid amount greater than 0.'
      );
      return null;
    }
    if (!modeOfPayment) {
      setFormError(isAr ? 'يرجى اختيار طريقة السداد.' : 'Please select payment mode.');
      return null;
    }
    if (!bankOrCashAccountId) {
      setFormError(
        isAr ? 'يرجى اختيار حساب الخزينة أو البنك.' : 'Please select cash or bank account.'
      );
      return null;
    }

    let resolvedPartyName = partyName;
    if (partyType === 'client') {
      const c = clients.find(cl => cl.id === partyId);
      if (c) resolvedPartyName = c.name;
    } else if (partyType === 'supplier') {
      const s = suppliers.find(sp => sp.id === partyId);
      if (s) resolvedPartyName = s.name;
    } else if (partyType === 'employee') {
      const em = employees.find(ep => ep.id === partyId);
      if (em) resolvedPartyName = em.name;
    }

    const selectedCC = costCenters.find(cc => cc.id === costCenterId);
    const selectedBranch = branches.find(b => b.id === branchId);

    return {
      type: paymentType,
      partyType,
      partyId: partyId || undefined,
      partyName: resolvedPartyName || (isAr ? 'طرف عام' : 'General Party'),
      category: paymentType === 'pay' ? category || undefined : undefined,
      costCenterId: selectedCC ? selectedCC.id : undefined,
      costCenterName: selectedCC
        ? isAr
          ? selectedCC.nameAr
          : selectedCC.nameEn || selectedCC.nameAr
        : undefined,
      branchId: branchId || undefined,
      branchName: selectedBranch
        ? isAr
          ? selectedBranch.nameAr
          : selectedBranch.nameEn || selectedBranch.nameAr
        : undefined,
      amount: parsedAmount,
      date,
      modeOfPayment,
      bankOrCashAccountId,
      referenceNumber,
      remarks,
      attachments
    };
  };

  const handleConfirmVoucher = () => {
    if (!isDraft || !canPostAccounting) return;
    setFormError(null);
    const fields = buildOverlayFields();
    if (!fields) return;
    updatePaymentEntry(voucher.id, { ...fields, status: 'confirmed' });
    setSaveNotice(
      isAr
        ? 'تم اعتماد السند وتحديث الأرصدة المرتبطة وأصبح مقفلاً.'
        : 'Voucher submitted, balances updated, and locked.'
    );
    setTimeout(() => setSaveNotice(null), 3500);
  };

  const handleCancelVoucher = () => {
    if (isCancelled) return;
    updatePaymentEntry(voucher.id, { status: 'cancelled' });
    setSaveNotice(
      isAr ? 'تم إلغاء السند وتحديث رصيد الفاتورة.' : 'Voucher cancelled and invoice updated.'
    );
    setTimeout(() => setSaveNotice(null), 3500);
  };

  const handleAmendCancelled = () => {
    const prefix = voucher.type === 'receive' ? 'RCV' : voucher.type === 'transfer' ? 'TRF' : 'PAY';
    const num = `${prefix}-${Date.now().toString().slice(-4)}`;
    const created = addPaymentEntry({
      companyId: voucher.companyId || activeCompany.id,
      paymentNumber: num,
      type: voucher.type,
      partyType: voucher.partyType,
      partyId: voucher.partyId,
      partyName: voucher.partyName,
      category: voucher.category,
      costCenterId: voucher.costCenterId,
      costCenterName: voucher.costCenterName,
      branchId: voucher.branchId,
      branchName: voucher.branchName,
      amount: voucher.amount,
      date: new Date().toISOString().split('T')[0],
      modeOfPayment: voucher.modeOfPayment,
      bankOrCashAccountId: voucher.bankOrCashAccountId,
      referenceNumber: voucher.referenceNumber,
      remarks: voucher.remarks
        ? `${voucher.remarks} (${isAr ? 'تعديل من' : 'Amended from'} ${voucher.paymentNumber})`
        : `${isAr ? 'نسخة معدلة من' : 'Amended from'} ${voucher.paymentNumber}`,
      linkedInvoiceId: voucher.linkedInvoiceId,
      linkedInvoiceNumber: voucher.linkedInvoiceNumber,
      linkedDocType: voucher.linkedDocType,
      status: 'draft',
      attachments: voucher.attachments
    });

    if (onOpenPayment) {
      onOpenPayment(created.id);
    } else {
      setFocusedPaymentId(created.id);
      setActiveTab('accounting');
      setAccountingSubTab('payments');
      onClose();
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isLocked) return;
    setFormError(null);
    setSaveNotice(null);

    const fields = buildOverlayFields();
    if (!fields) return;

    updatePaymentEntry(voucher.id, fields);

    setSaveNotice(
      isAr ? 'تم حفظ تعديلات السند كمسودة.' : 'Voucher draft saved.'
    );
    setTimeout(() => setSaveNotice(null), 3500);
  };

  const overlayActionItems: ErpDropdownItem[] = [
    ...(isDraft && canPostAccounting
      ? [
          {
            id: 'confirm',
            label: isAr ? 'اعتماد السند' : 'Submit Voucher',
            icon: CheckCircle2,
            onClick: handleConfirmVoucher
          }
        ]
      : []),
    ...(!isCancelled && !isDraft && canPostAccounting
      ? [
          {
            id: 'cancel',
            label: isAr ? 'إلغاء السند' : 'Cancel Voucher',
            icon: Ban,
            danger: true,
            confirmText: isAr ? 'تأكيد إلغاء السند وعكس أثره على الفاتورة؟' : 'Cancel voucher & update invoice?',
            confirmYesLabel: isAr ? 'نعم، إلغاء' : 'Yes, Cancel',
            onClick: handleCancelVoucher
          }
        ]
      : []),
    ...(isCancelled
      ? [
          {
            id: 'amend',
            label: isAr ? 'إنشاء نسخة معدلة (مسودة)' : 'Amend as Draft',
            icon: Copy,
            onClick: handleAmendCancelled
          }
        ]
      : [])
  ];

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs overflow-y-auto"
        onClick={onClose}
      >
        <div
          className="w-full max-w-2xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto"
          onClick={e => e.stopPropagation()}
        >
          {/* ERPNext-Style Header */}
          <div className="px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/90 shrink-0 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? `سند: ${voucher.paymentNumber}` : `Voucher: ${voucher.paymentNumber}`}
                </h3>
                {isCancelled ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-2 py-0.5 rounded">
                    <Ban className="w-3 h-3" />
                    <span>{isAr ? 'ملغي' : 'Cancelled'}</span>
                  </span>
                ) : isDraft ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded">
                    <Clock className="w-3 h-3" />
                    <span>{isAr ? 'مسودة' : 'Draft'}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{isAr ? 'معتمد' : 'Submitted'}</span>
                  </span>
                )}
                {voucher.linkedInvoiceNumber && (
                  <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-[11px] font-mono font-semibold text-indigo-700 dark:text-indigo-300">
                    {isAr ? `الفاتورة: ${voucher.linkedInvoiceNumber}` : `Ref: ${voucher.linkedInvoiceNumber}`}
                  </span>
                )}
              </div>

              <ErpDocToolbar
                isAr={isAr}
                actionItems={overlayActionItems}
                primaryAction={
                  isDraft && canPostAccounting
                    ? {
                        label: isAr ? 'اعتماد' : 'Submit',
                        icon: CheckCircle2,
                        tone: 'emerald',
                        onClick: handleConfirmVoucher
                      }
                    : undefined
                }
                onPrint={() => setShowPrintPreview(true)}
                sendMenuNode={
                  <SendActionMenu
                    docType="payment_entry"
                    variant="outline"
                    compact
                    getPayload={() => {
                      const printableDoc = mapPaymentVoucherToPrintable(
                        voucher,
                        getPaymentMethodLabel,
                        getExpenseCategoryLabel,
                        isAr
                      );
                      const matchedClient =
                        voucher.partyType === 'client' ? clients.find(c => c.id === voucher.partyId) : undefined;
                      const matchedSup =
                        voucher.partyType === 'supplier' ? suppliers.find(s => s.id === voucher.partyId) : undefined;
                      const matchedEmp =
                        voucher.partyType === 'employee' ? employees.find(em => em.id === voucher.partyId) : undefined;
                      return {
                        docData: voucher as unknown as Record<string, unknown>,
                        printableDoc,
                        referenceId: voucher.id,
                        referenceName: voucher.paymentNumber,
                        defaultPhone: matchedClient?.phone || matchedSup?.phone || matchedEmp?.phone || '',
                        defaultEmail: matchedClient?.email || matchedSup?.email || matchedEmp?.email || '',
                        defaultRecipientName: voucher.partyName || ''
                      };
                    }}
                  />
                }
                deleteConfig={
                  canDeleteAccounting && (isDraft || isCancelled)
                    ? {
                        label: isAr ? 'حذف السند' : 'Delete Voucher',
                        onDelete: () => {
                          const res = deletePaymentEntry(voucher.id);
                          if (!res.ok) {
                            setFormError(
                              res.reason === 'no_permission'
                                ? isAr
                                  ? 'ليست لديك صلاحية حذف السندات المالية.'
                                  : 'You do not have permission to delete vouchers.'
                                : isAr
                                ? 'يجب إلغاء السند أولاً قبل حذفه.'
                                : 'Voucher must be cancelled before deletion.'
                            );
                            return;
                          }
                          onClose();
                        }
                      }
                    : undefined
                }
                onClose={onClose}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                {isAr
                  ? 'الفاتورة تبقى مفتوحة بالخلفية — يمكنك المراجعة أو الاعتماد أو الإلغاء ثم الإغلاق.'
                  : 'Underlying invoice stays open — review, submit, or cancel then close.'}
              </span>
              {(branches.length > 0 || branchId) && (
                <div className="flex items-center gap-1.5 min-w-[180px]">
                  <GitBranch className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                  <div className="flex-1 min-w-[140px]">
                    <SelectOrAdd
                      entityType="branch"
                      compact
                      disabled={isLocked}
                      value={branchId}
                      placeholder={isAr ? '-- بدون فرع --' : '-- No Branch --'}
                      onChange={val => {
                        const chosen = branches.find(b => b.id === val);
                        setBranchId(val);
                        if (chosen?.costCenterId) setCostCenterId(chosen.costCenterId);
                      }}
                      options={branches
                        .filter(b => b.isActive || b.id === branchId)
                        .map(b => ({
                          value: b.id,
                          label: `${isAr ? b.nameAr : b.nameEn || b.nameAr} (${b.code})`
                        }))}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4">
            <ErpDocLockBanner
              status={voucher.status}
              isAr={isAr}
              onAmend={handleAmendCancelled}
            />

            {formError && (
              <div className="flex items-center gap-2 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {saveNotice && (
              <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{saveNotice}</span>
              </div>
            )}

            <fieldset disabled={isLocked} className="space-y-4 disabled:opacity-80">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'نوع السند' : 'Voucher Type'}
                  </label>
                  <select
                    value={paymentType}
                    onChange={e => setPaymentType(e.target.value as 'receive' | 'pay' | 'transfer')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold"
                  >
                    <option value="receive">{isAr ? 'سند قبض' : 'Receipt'}</option>
                    <option value="pay">{isAr ? 'سند صرف' : 'Payment'}</option>
                    {paymentType === 'transfer' && (
                      <option value="transfer">{isAr ? 'نقل داخلي' : 'Transfer'}</option>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'التاريخ' : 'Date'}
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'نوع الطرف' : 'Party Type'}
                  </label>
                  <select
                    value={partyType}
                    onChange={e => {
                      setPartyType(e.target.value as 'client' | 'supplier' | 'employee' | 'other');
                      setPartyId('');
                      setPartyName('');
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="client">{isAr ? 'عميل' : 'Client'}</option>
                    <option value="supplier">{isAr ? 'مورد' : 'Supplier'}</option>
                    <option value="employee">{isAr ? 'موظف' : 'Employee'}</option>
                    <option value="other">{isAr ? 'طرف عام / آخر' : 'Other'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'اسم الطرف' : 'Party Name'}
                  </label>
                  {partyType === 'client' ? (
                    <PartySearchSelect
                      type="client"
                      disabled={isLocked}
                      selectedId={partyId}
                      selectedName={partyName}
                      onSelect={party => {
                        setPartyId(party.id);
                        setPartyName(party.name);
                      }}
                    />
                  ) : partyType === 'supplier' ? (
                    <PartySearchSelect
                      type="supplier"
                      disabled={isLocked}
                      selectedId={partyId}
                      selectedName={partyName}
                      onSelect={party => {
                        setPartyId(party.id);
                        setPartyName(party.name);
                      }}
                    />
                  ) : partyType === 'employee' ? (
                    <SelectOrAdd
                      entityType="employee"
                      disabled={isLocked}
                      value={partyId}
                      onChange={setPartyId}
                      options={employees.map(em => ({
                        value: em.id,
                        label: `${em.name} - ${em.position}`
                      }))}
                    />
                  ) : (
                    <input
                      type="text"
                      value={partyName}
                      onChange={e => setPartyName(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'المبلغ' : 'Amount'}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    required
                    value={amount}
                    onChange={e => {
                      const normalized = e.target.value
                        .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
                        .replace(/[^\d.]/g, '');
                      const parts = normalized.split('.');
                      setAmount(parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : normalized);
                    }}
                    className={`w-full px-3 py-2 text-xs font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white tabular-nums ${
                      isAr ? 'text-right' : 'text-left'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'طريقة السداد' : 'Payment Mode'}
                  </label>
                  <SelectOrAdd
                    entityType="payment_method"
                    disabled={isLocked}
                    value={resolvePaymentMethodId(modeOfPayment)}
                    onChange={val => {
                      setModeOfPayment(val);
                      const pm = paymentMethods.find(p => p.id === val || p.code === val);
                      if (pm?.defaultAccountId && !bankOrCashAccountId) {
                        setBankOrCashAccountId(pm.defaultAccountId);
                      }
                    }}
                    options={paymentMethods
                      .filter(pm => pm.isActive || pm.id === modeOfPayment || pm.code === modeOfPayment)
                      .map(pm => ({
                        value: pm.id,
                        label: isAr ? pm.nameAr : pm.nameEn || pm.nameAr
                      }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'حساب الخزينة / البنك' : 'Cash / Bank Account'}
                  </label>
                  <SelectOrAdd
                    entityType="account"
                    defaultAccountRootType="Asset"
                    disabled={isLocked}
                    value={bankOrCashAccountId}
                    onChange={setBankOrCashAccountId}
                    options={chartOfAccounts
                      .filter(a => !a.isGroup && a.rootType === 'Asset')
                      .map(a => ({
                        value: a.id,
                        label: `${a.code} - ${isAr ? a.nameAr : a.nameEn}`
                      }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'مركز التكلفة' : 'Cost Center'}
                  </label>
                  <SelectOrAdd
                    entityType="cost_center"
                    disabled={isLocked}
                    value={costCenterId}
                    onChange={setCostCenterId}
                    options={activeCostCenters.map(cc => ({
                      value: cc.id,
                      label: `${cc.code} - ${isAr ? cc.nameAr : cc.nameEn || cc.nameAr}`
                    }))}
                  />
                </div>
              </div>

              {paymentType === 'pay' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'بند الصرف' : 'Expense Category'}
                  </label>
                  <SelectOrAdd
                    entityType="expense_category"
                    disabled={isLocked}
                    value={category}
                    onChange={setCategory}
                    fallbackDisplay={category ? getExpenseLabel(category) : ''}
                    options={expenseCategoryAccounts.map(acc => ({
                      value: acc.id,
                      label: `${acc.code} - ${isAr ? acc.nameAr : acc.nameEn || acc.nameAr}`
                    }))}
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'رقم الإيصال / الحوالة' : 'Reference #'}
                </label>
                <input
                  type="text"
                  value={referenceNumber}
                  onChange={e => setReferenceNumber(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'البيان والملاحظات' : 'Remarks'}
                </label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={e => setRemarks(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

            </fieldset>

            <AttachmentsField
              attachments={attachments}
              title={
                isLocked
                  ? isAr
                    ? 'المرفقات والمستندات المؤيدة (متاحة للإرفاق رغم قفل السند)'
                    : 'Attachments (Can still attach while locked)'
                  : undefined
              }
              onChange={next => {
                setAttachments(next);
                if (isLocked) {
                  updatePaymentEntry(voucher.id, { attachments: next });
                  setSaveNotice(isAr ? 'تم حفظ المرفقات بنجاح.' : 'Attachments saved.');
                  setTimeout(() => setSaveNotice(null), 2500);
                }
              }}
              compact
            />

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                {isAr ? 'إغلاق السند' : 'Close'}
              </button>
              {!isLocked && (
                <>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 rounded-lg transition-colors"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isAr ? 'حفظ كمسودة' : 'Save Draft'}</span>
                  </button>
                  {canPostAccounting && (
                    <button
                      type="button"
                      onClick={handleConfirmVoucher}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors shadow-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حفظ واعتماد السند' : 'Save & Confirm'}</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </form>
        </div>
      </div>

      {showPrintPreview && (
        <DocumentPrintModal
          doc={mapPaymentVoucherToPrintable(voucher, getPaymentMethodLabel, getExpenseCategoryLabel, isAr)}
          onClose={() => setShowPrintPreview(false)}
          titleAr={
            voucher.type === 'receive'
              ? `معاينة سند قبض: ${voucher.paymentNumber}`
              : `معاينة سند صرف: ${voucher.paymentNumber}`
          }
          titleEn={
            voucher.type === 'receive'
              ? `Receipt Voucher: ${voucher.paymentNumber}`
              : `Payment Voucher: ${voucher.paymentNumber}`
          }
          elementId="printable-document"
        />
      )}
    </>,
    document.body
  );
};

