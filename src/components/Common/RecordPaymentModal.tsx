import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useErp } from '../../context/ErpContext';
import { NumericInput } from './NumericInput';
import { SelectOrAdd } from './SelectOrAdd';
import { AlertCircle, CheckCircle2, CreditCard, Layers, X } from 'lucide-react';

export interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  direction: 'receive' | 'pay';
  isReturnDoc?: boolean;
  documentNumber: string;
  partyName: string;
  totalAmount: number;
  alreadyPaid: number;
  defaultPaymentMethod?: string;
  onConfirm: (payload: {
    amount: number;
    date: string;
    modeOfPayment: string;
    bankOrCashAccountId: string;
    referenceNumber?: string;
    remarks: string;
  }) => void;
}

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  isOpen,
  onClose,
  direction,
  isReturnDoc = false,
  documentNumber,
  partyName,
  totalAmount,
  alreadyPaid,
  defaultPaymentMethod,
  onConfirm
}) => {
  const {
    language,
    formatCurrency,
    paymentMethods,
    chartOfAccounts,
    activeCompany
  } = useErp();

  const isAr = language === 'ar';

  const absTotal = Math.max(0, Math.round(Math.abs(totalAmount) * 100) / 100);
  const absPaid = Math.max(0, Math.round(Math.abs(alreadyPaid) * 100) / 100);
  const remaining = Math.max(0, Math.round((absTotal - absPaid) * 100) / 100);

  const assetAccounts = useMemo(
    () => chartOfAccounts.filter(a => !a.isGroup && a.rootType === 'Asset'),
    [chartOfAccounts]
  );

  const resolveDefaultAccountId = () => {
    if (activeCompany.settings.defaultBankAccountId) {
      const configured = assetAccounts.find(a => a.id === activeCompany.settings.defaultBankAccountId);
      if (configured) return configured.id;
    }
    if (activeCompany.settings.defaultCashAccountId) {
      const configuredCash = assetAccounts.find(a => a.id === activeCompany.settings.defaultCashAccountId);
      if (configuredCash) return configuredCash.id;
    }
    const preferred =
      assetAccounts.find(a => a.code === '1120') ||
      assetAccounts.find(a => a.code === '1110') ||
      assetAccounts[0];
    return preferred?.id || '';
  };

  const resolveDefaultModeId = () => {
    if (defaultPaymentMethod) {
      const found = paymentMethods.find(
        pm => pm.id === defaultPaymentMethod || pm.code === defaultPaymentMethod
      );
      if (found) return found.id;
    }
    const firstActive = paymentMethods.find(pm => pm.isActive) || paymentMethods[0];
    return firstActive?.id || '';
  };

  const [payModeType, setPayModeType] = useState<'full' | 'partial'>('full');
  const [amount, setAmount] = useState<number>(remaining);
  const [date, setDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [modeOfPayment, setModeOfPayment] = useState<string>('');
  const [bankOrCashAccountId, setBankOrCashAccountId] = useState<string>('');
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [remarks, setRemarks] = useState<string>('');
  const [remarksEdited, setRemarksEdited] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const buildAutoRemarks = (val: number, mode: 'full' | 'partial') => {
    const isFullNow = mode === 'full' || val >= remaining - 0.01;
    if (isReturnDoc) {
      if (direction === 'pay') {
        return isAr
          ? `${isFullNow ? 'صرف كامل مسترد' : 'صرف دفعة من مسترد'} مرتجع المبيعات ${documentNumber}`
          : `${isFullNow ? 'Full refund' : 'Partial refund'} for sales return ${documentNumber}`;
      }
      return isAr
        ? `${isFullNow ? 'تحصيل كامل مسترد' : 'تحصيل دفعة من مسترد'} مرتجع المشتريات ${documentNumber}`
        : `${isFullNow ? 'Full refund collected' : 'Partial refund collected'} for purchase return ${documentNumber}`;
    }
    if (direction === 'receive') {
      return isAr
        ? `${isFullNow && absPaid === 0 ? 'سداد قيمة الفاتورة' : isFullNow ? 'سداد باقي الفاتورة' : 'دفعة من الفاتورة'} ${documentNumber}`
        : `${isFullNow ? 'Full payment' : 'Installment payment'} for invoice ${documentNumber}`;
    }
    return isAr
      ? `${isFullNow && absPaid === 0 ? 'سداد مستحقات فاتورة الشراء' : isFullNow ? 'سداد باقي فاتورة الشراء' : 'دفعة من فاتورة الشراء'} ${documentNumber}`
      : `${isFullNow ? 'Full payment' : 'Installment payment'} for bill ${documentNumber}`;
  };

  useEffect(() => {
    if (!isOpen) return;
    setPayModeType('full');
    setAmount(remaining);
    setDate(new Date().toISOString().split('T')[0]);
    const defMode = resolveDefaultModeId();
    setModeOfPayment(defMode);
    const pmObj = paymentMethods.find(p => p.id === defMode);
    setBankOrCashAccountId(pmObj?.defaultAccountId || resolveDefaultAccountId());
    setReferenceNumber('');
    setRemarksEdited(false);
    setRemarks(buildAutoRemarks(remaining, 'full'));
    setError('');
  }, [isOpen, documentNumber, remaining]);

  useEffect(() => {
    if (!isOpen || remarksEdited) return;
    setRemarks(buildAutoRemarks(amount, payModeType));
  }, [amount, payModeType, isOpen, remarksEdited]);

  if (!isOpen) return null;

  const afterPaymentRemaining = Math.max(0, Math.round((remaining - (Number(amount) || 0)) * 100) / 100);
  const isFinalSettlement = afterPaymentRemaining <= 0.01 && (Number(amount) || 0) > 0;

  const titleText = isReturnDoc
    ? direction === 'pay'
      ? isAr ? 'صرف مسترد للعميل' : 'Refund Client'
      : isAr ? 'تحصيل مسترد من المورد' : 'Collect Vendor Refund'
    : direction === 'receive'
    ? isAr ? 'تحصيل / سداد فاتورة مبيعات' : 'Collect Sales Payment'
    : isAr ? 'سداد فاتورة مشتريات' : 'Pay Purchase Bill';

  const handleSelectMode = (mode: 'full' | 'partial') => {
    setPayModeType(mode);
    setError('');
    if (mode === 'full') {
      setAmount(remaining);
    } else if (amount >= remaining && remaining > 0) {
      setAmount(Math.round((remaining / 2) * 100) / 100);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setError('');

    const cleanAmt = Math.round((Number(amount) || 0) * 100) / 100;
    if (cleanAmt <= 0) {
      setError(isAr ? 'يرجى إدخال مبلغ صحيح أكبر من صفر.' : 'Please enter a valid amount greater than 0.');
      return;
    }
    if (cleanAmt > remaining + 0.01) {
      setError(
        isAr
          ? `المبلغ المدخل أكبر من المتبقي المستحق (${formatCurrency(remaining)}).`
          : `Entered amount exceeds remaining balance (${formatCurrency(remaining)}).`
      );
      return;
    }
    if (!modeOfPayment) {
      setError(isAr ? 'يرجى اختيار طريقة السداد.' : 'Please select payment mode.');
      return;
    }
    if (!bankOrCashAccountId) {
      setError(isAr ? 'يرجى اختيار حساب الخزينة أو البنك.' : 'Please select cash or bank account.');
      return;
    }

    onConfirm({
      amount: Math.min(cleanAmt, remaining),
      date,
      modeOfPayment,
      bankOrCashAccountId,
      referenceNumber: referenceNumber.trim() || undefined,
      remarks: remarks.trim() || buildAutoRemarks(cleanAmt, payModeType)
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{titleText}</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
              {documentNumber} · {partyName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
            aria-label={isAr ? 'إغلاق' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Totals Breakdown */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block">
                {isReturnDoc ? (isAr ? 'إجمالي المرتجع' : 'Return Total') : (isAr ? 'إجمالي الفاتورة' : 'Document Total')}
              </span>
              <span className="text-xs font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5 block">
                {formatCurrency(absTotal)}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900">
              <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 block">
                {isReturnDoc ? (isAr ? 'المسترد سابقاً' : 'Previously Refunded') : (isAr ? 'المدفوع سابقاً' : 'Previously Paid')}
              </span>
              <span className="text-xs font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 mt-0.5 block">
                {formatCurrency(absPaid)}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900">
              <span className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 block">
                {isReturnDoc ? (isAr ? 'المتبقي للاسترداد' : 'Remaining') : (isAr ? 'المتبقي للسداد' : 'Remaining Due')}
              </span>
              <span className="text-xs font-bold font-mono tabular-nums text-indigo-700 dark:text-indigo-300 mt-0.5 block">
                {formatCurrency(remaining)}
              </span>
            </div>
          </div>

          {/* Payment Type Choice: Full vs Installments (Partial) */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isAr ? 'اختر طريقة السداد (كامل أو على دفعات)' : 'Payment Option (Full or Installments)'}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleSelectMode('full')}
                className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all ${
                  payModeType === 'full'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{isAr ? 'سداد بالكامل' : 'Pay in Full'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectMode('partial')}
                className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all ${
                  payModeType === 'partial'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                <Layers className="w-4 h-4 shrink-0" />
                <span>{isAr ? 'سداد على دفعات (جزئي)' : 'Partial / Installment'}</span>
              </button>
            </div>
          </div>

          {/* Amount Input + Quick Percentages */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {isAr ? 'المبلغ المدفوع في هذه الدفعة' : 'Payment Amount'} <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-1">
                {[25, 50, 75, 100].map(pct => {
                  const chipAmt = Math.round((remaining * (pct / 100)) * 100) / 100;
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => {
                        setAmount(chipAmt);
                        setPayModeType(pct === 100 ? 'full' : 'partial');
                      }}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                        Math.abs(amount - chipAmt) < 0.02
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {pct}%
                    </button>
                  );
                })}
              </div>
            </div>

            <NumericInput
              min={0}
              max={remaining}
              required
              value={amount}
              onChange={val => {
                setAmount(val);
                if (val >= remaining - 0.01) {
                  setPayModeType('full');
                } else {
                  setPayModeType('partial');
                }
              }}
              className="w-full px-3 py-2.5 text-sm font-mono font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:border-indigo-500 tabular-nums"
            />

            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500 dark:text-slate-400">
                {isAr ? 'المتبقي بعد هذه الدفعة:' : 'Remaining after payment:'}{' '}
                <strong className="font-mono text-slate-800 dark:text-slate-200">
                  {formatCurrency(afterPaymentRemaining)}
                </strong>
              </span>
              <span
                className={`px-2 py-0.5 rounded font-semibold ${
                  isFinalSettlement
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                }`}
              >
                {isFinalSettlement
                  ? isAr ? 'سداد كامل الفاتورة' : 'Full Settlement'
                  : isAr ? 'سداد جزئي (دفعة)' : 'Partial Installment'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'تاريخ السند' : 'Voucher Date'}
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'رقم الإيصال / المرجع' : 'Reference #'}
              </label>
              <input
                type="text"
                value={referenceNumber}
                onChange={e => setReferenceNumber(e.target.value)}
                placeholder="e.g. TR-1042"
                className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <SelectOrAdd
                entityType="payment_method"
                required
                label={isAr ? 'طريقة السداد' : 'Payment Method'}
                value={modeOfPayment}
                onChange={val => {
                  setModeOfPayment(val);
                  const pm = paymentMethods.find(p => p.id === val || p.code === val);
                  if (pm?.defaultAccountId) {
                    setBankOrCashAccountId(pm.defaultAccountId);
                  }
                }}
                placeholder={isAr ? 'اختر طريقة السداد...' : 'Select payment method...'}
                options={paymentMethods
                  .filter(pm => pm.isActive || pm.id === modeOfPayment)
                  .map(pm => ({
                    value: pm.id,
                    label: isAr ? pm.nameAr : pm.nameEn || pm.nameAr
                  }))}
              />
            </div>

            <div>
              <SelectOrAdd
                entityType="account"
                defaultAccountRootType="Asset"
                required
                label={isAr ? 'حساب الخزينة / البنك' : 'Cash / Bank Account'}
                value={bankOrCashAccountId}
                onChange={setBankOrCashAccountId}
                placeholder={isAr ? 'اختر الخزينة / البنك...' : 'Select cash / bank...'}
                options={assetAccounts.map(a => ({
                  value: a.id,
                  label: `${a.code} - ${isAr ? a.nameAr : a.nameEn}`
                }))}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'البيان والملاحظات' : 'Remarks'}
            </label>
            <input
              type="text"
              value={remarks}
              onChange={e => {
                setRemarks(e.target.value);
                setRemarksEdited(true);
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {isReturnDoc
                  ? direction === 'pay'
                    ? isAr ? 'تأكيد صرف المسترد' : 'Confirm Refund'
                    : isAr ? 'تأكيد تحصيل المسترد' : 'Confirm Refund Receipt'
                  : direction === 'receive'
                  ? isAr ? 'تأكيد التحصيل' : 'Confirm Collection'
                  : isAr ? 'تأكيد السداد' : 'Confirm Payment'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
