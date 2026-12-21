import React, { useState, useEffect } from 'react';
import { useErp } from '../../context/ErpContext';
import { Client } from '../../types/erp';
import {
  MapPin,
  Trash2,
  Eye,
  X,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { SelectOrAdd } from '../Common/SelectOrAdd';
import {
  CustomFieldsSection,
  buildCustomFieldInitialValues,
  validateRequiredCustomFields
} from '../Common/CustomFieldsSection';
import { PartyStatementModal } from '../Common/PartyStatementModal';

interface ClientRecordModalProps {
  isOpen: boolean;
  client: Client | null;
  onClose: () => void;
  onSaved?: (savedClient: Client) => void;
  onDeleted?: (deletedId: string) => void;
  onOpenStatement?: (client: Client) => void;
}

export const ClientRecordModal: React.FC<ClientRecordModalProps> = ({
  isOpen,
  client,
  onClose,
  onSaved,
  onDeleted,
  onOpenStatement
}) => {
  const {
    clients,
    clientGroups,
    addClient,
    updateClient,
    deleteClient,
    getClientTransactionsCount,
    getDocTypeConfig,
    evaluateBuildRules,
    isModuleEnabledForCompany,
    language
  } = useErp();

  const isAr = language === 'ar';
  const clientDocCfg = getDocTypeConfig('client');
  const stdOv = (key: string) => clientDocCfg.standardOverrides?.[key] || {};

  const [editingClient, setEditingClient] = useState<Client | null>(client);
  const [confirmDeleteClient, setConfirmDeleteClient] = useState(false);
  const [showStatementPopup, setShowStatementPopup] = useState(false);

  const [name, setName] = useState('');
  const [clientType, setClientType] = useState<'company' | 'individual'>('company');
  const [groupId, setGroupId] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [taxNumber, setTaxNumber] = useState('');
  const [crn, setCrn] = useState('');
  const [buildingNo, setBuildingNo] = useState('');
  const [streetName, setStreetName] = useState('');
  const [district, setDistrict] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [additionalNo, setAdditionalNo] = useState('');
  const [countryCode, setCountryCode] = useState('SA');
  const [showNationalAddr, setShowNationalAddr] = useState(false);
  const [notes, setNotes] = useState('');
  const [customFields, setCustomFields] = useState<Record<string, string | number | boolean>>({});
  const [formError, setFormError] = useState('');
  const [clientSaveNotice, setClientSaveNotice] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const live = client ? clients.find(c => c.id === client.id) || client : null;
    setEditingClient(live);
    setConfirmDeleteClient(false);
    setShowStatementPopup(false);
    setFormError('');
    setClientSaveNotice('');

    if (live) {
      setName(live.name || live.companyName || '');
      setClientType(live.clientType || (live.companyName ? 'company' : 'individual'));
      setGroupId(live.groupId || '');
      setEmail(live.email || '');
      setPhone(live.phone || '');
      setCity(live.city || '');
      setAddress(live.address || '');
      setTaxNumber(live.taxNumber || '');
      setCrn(live.crn || '');
      setBuildingNo(live.buildingNo || '');
      setStreetName(live.streetName || '');
      setDistrict(live.district || '');
      setPostalCode(live.postalCode || '');
      setAdditionalNo(live.additionalNo || '');
      setCountryCode(live.countryCode || 'SA');
      setShowNationalAddr(
        Boolean(live.crn || live.buildingNo || live.streetName || live.district || live.postalCode)
      );
      setNotes(live.notes || '');
      setCustomFields(buildCustomFieldInitialValues(clientDocCfg.customFields, live.customFields));
    } else {
      setName('');
      setClientType('company');
      setGroupId(clientGroups[0]?.id || '');
      setEmail('');
      setPhone('');
      setCity('');
      setAddress('');
      setTaxNumber('');
      setCrn('');
      setBuildingNo('');
      setStreetName('');
      setDistrict('');
      setPostalCode('');
      setAdditionalNo('');
      setCountryCode('SA');
      setShowNationalAddr(false);
      setNotes('');
      setCustomFields(buildCustomFieldInitialValues(clientDocCfg.customFields));
    }
  }, [isOpen, client?.id]);

  if (!isOpen) return null;

  const liveEditingClient = editingClient
    ? clients.find(c => c.id === editingClient.id) || editingClient
    : null;
  const linkedTxCount = liveEditingClient ? getClientTransactionsCount(liveEditingClient.id) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setClientSaveNotice('');
    if (!name.trim()) return;
    if (stdOv('taxNumber').required && !stdOv('taxNumber').hidden && !taxNumber.trim()) {
      setFormError(
        isAr
          ? 'الرقم الضريبي للعميل إلزامي حسب تخصيص النظام.'
          : 'Customer VAT number is required.'
      );
      return;
    }
    if (stdOv('address').required && !stdOv('address').hidden && !address.trim()) {
      setFormError(isAr ? 'عنوان العميل إلزامي.' : 'Customer address is required.');
      return;
    }
    const cfErr = validateRequiredCustomFields(clientDocCfg.customFields, customFields, isAr);
    if (cfErr) {
      setFormError(cfErr);
      return;
    }

    const defCreditRaw = stdOv('creditLimit').defaultValue;
    const defCreditLimit =
      defCreditRaw !== undefined && defCreditRaw !== '' && Number.isFinite(Number(defCreditRaw))
        ? Math.max(0, Number(defCreditRaw))
        : 50000;
    const defPaymentTerms = String(stdOv('paymentTerms').defaultValue || '') || '30 Days Net';

    const ruleRes = evaluateBuildRules('before_save', 'client', {
      name: name.trim(),
      phone,
      email,
      city,
      address,
      taxNumber,
      notes,
      creditLimit: liveEditingClient ? liveEditingClient.creditLimit : defCreditLimit,
      paymentTerms: liveEditingClient ? liveEditingClient.paymentTerms : defPaymentTerms,
      customFields
    });
    if (ruleRes.blockedError) {
      setFormError(ruleRes.blockedError);
      return;
    }

    const patched = ruleRes.patchedFields || {};
    const finalNotesBase = patched.notes !== undefined ? String(patched.notes) : notes;
    const finalNotes = ruleRes.appendedNote
      ? [finalNotesBase, ruleRes.appendedNote].filter(Boolean).join('\n')
      : finalNotesBase;
    const stdKeys = new Set(['notes', 'taxNumber', 'address', 'creditLimit', 'paymentTerms']);
    const cfPatches: Record<string, string | number | boolean> = {};
    Object.entries(patched).forEach(([k, v]) => {
      if (!stdKeys.has(k)) cfPatches[k] = v;
    });
    const mergedCf = { ...customFields, ...cfPatches };

    const pickedGroup = clientGroups.find(g => g.id === groupId);
    const resolvedGroupName = pickedGroup
      ? isAr
        ? pickedGroup.nameAr
        : pickedGroup.nameEn || pickedGroup.nameAr
      : undefined;
    const trimmedName = name.trim();

    const updatedPayload = {
      name: trimmedName,
      companyName: clientType === 'company' ? trimmedName : '',
      clientType,
      groupId: pickedGroup?.id || undefined,
      groupName: resolvedGroupName,
      email,
      phone,
      city,
      address: patched.address !== undefined ? String(patched.address) : address,
      taxNumber: patched.taxNumber !== undefined ? String(patched.taxNumber) : taxNumber,
      crn: crn.trim() || undefined,
      buildingNo: buildingNo.trim() || undefined,
      streetName: streetName.trim() || undefined,
      district: district.trim() || undefined,
      postalCode: postalCode.trim() || undefined,
      additionalNo: additionalNo.trim() || undefined,
      countryCode: (countryCode.trim() || 'SA').toUpperCase(),
      notes: finalNotes,
      customFields: Object.keys(mergedCf).length > 0 ? mergedCf : undefined
    };

    if (liveEditingClient) {
      updateClient(liveEditingClient.id, updatedPayload);
      const nextClient = { ...liveEditingClient, ...updatedPayload };
      setEditingClient(nextClient);
      onSaved?.(nextClient);
    } else {
      const created = addClient({
        ...updatedPayload,
        creditLimit: patched.creditLimit !== undefined ? Number(patched.creditLimit) : defCreditLimit,
        paymentTerms: patched.paymentTerms !== undefined ? String(patched.paymentTerms) : defPaymentTerms
      });
      setEditingClient(created);
      onSaved?.(created);
    }
    setClientSaveNotice(
      isAr
        ? 'تم حفظ بيانات العميل بنجاح — يمكنك متابعة التعديل أو الإغلاق.'
        : 'Client saved successfully — continue editing or close when ready.'
    );
    setTimeout(() => setClientSaveNotice(''), 3500);
  };

  const handleDelete = () => {
    if (!liveEditingClient) return;
    const res = deleteClient(liveEditingClient.id);
    if (!res.ok) {
      setConfirmDeleteClient(false);
      setFormError(
        isAr
          ? res.messageAr || 'لا يمكن حذف العميل لوجود معاملات مرتبطة به على النظام.'
          : res.messageEn || 'Cannot delete client with linked transactions.'
      );
      return;
    }
    setConfirmDeleteClient(false);
    onDeleted?.(liveEditingClient.id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {liveEditingClient
              ? isAr
                ? 'تعديل بيانات العميل'
                : 'Edit Client'
              : isAr
              ? 'إضافة عميل جديد'
              : 'New Client'}
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            {liveEditingClient && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenStatement) {
                      onClose();
                      onOpenStatement(liveEditingClient);
                    } else {
                      setShowStatementPopup(true);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{isAr ? 'كشف الحساب' : 'Statement'}</span>
                </button>
                {confirmDeleteClient ? (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800">
                    <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                      {isAr ? 'تأكيد الحذف؟' : 'Confirm?'}
                    </span>
                    <button
                      type="button"
                      onClick={handleDelete}
                      className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
                    >
                      {isAr ? 'نعم' : 'Yes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteClient(false)}
                      className="px-2 py-0.5 rounded text-slate-600 dark:text-slate-300 text-[11px]"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (linkedTxCount > 0) {
                        handleDelete();
                      } else {
                        setConfirmDeleteClient(true);
                      }
                    }}
                    title={
                      linkedTxCount > 0
                        ? isAr
                          ? 'لا يمكن حذف العميل لوجود معاملات مرتبطة به على النظام'
                          : 'Cannot delete client with linked transactions'
                        : isAr
                        ? 'حذف العميل'
                        : 'Delete client'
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
              className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 max-h-[78vh] overflow-y-auto">
          {formError && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isAr ? 'اسم العميل *' : 'Client Name *'}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder={isAr ? 'أدخل اسم العميل مباشرة...' : 'Enter client name...'}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'نوع العميل' : 'Client Type'}
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setClientType('company')}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    clientType === 'company'
                      ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isAr ? 'شركة / مؤسسة' : 'Company'}
                </button>
                <button
                  type="button"
                  onClick={() => setClientType('individual')}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    clientType === 'individual'
                      ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isAr ? 'فرد' : 'Individual'}
                </button>
              </div>
            </div>
            <div>
              <SelectOrAdd
                entityType="client_group"
                label={isAr ? 'مجموعة العملاء' : 'Client Group'}
                value={groupId}
                onChange={val => setGroupId(val)}
                options={clientGroups.map(g => ({
                  value: g.id,
                  label: isAr ? g.nameAr : g.nameEn || g.nameAr
                }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'رقم الهاتف' : 'Phone'}
              </label>
              <input
                type="text"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+966 5X XXX XXXX"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'البريد الإلكتروني' : 'Email'}
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isAr ? 'المدينة' : 'City'}
              </label>
              <input
                type="text"
                value={city}
                onChange={e => setCity(e.target.value)}
                placeholder={isAr ? 'الرياض، جدة، ...' : 'City'}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            {!stdOv('taxNumber').hidden && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {(isAr ? stdOv('taxNumber').labelAr : stdOv('taxNumber').labelEn) ||
                    (isAr ? 'الرقم الضريبي' : 'Tax / VAT #')}
                  {stdOv('taxNumber').required && <span className="text-rose-500 ms-1">*</span>}
                </label>
                <input
                  type="text"
                  required={Boolean(stdOv('taxNumber').required)}
                  value={taxNumber}
                  onChange={e => setTaxNumber(e.target.value)}
                  placeholder="300XXXXXXXXXXX"
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                />
              </div>
            )}
          </div>

          {!stdOv('address').hidden && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {(isAr ? stdOv('address').labelAr : stdOv('address').labelEn) ||
                  (isAr ? 'العنوان التفصيلي' : 'Address')}
                {stdOv('address').required && <span className="text-rose-500 ms-1">*</span>}
              </label>
              <input
                type="text"
                required={Boolean(stdOv('address').required)}
                value={address}
                onChange={e => setAddress(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          )}

          {isModuleEnabledForCompany('zatca') && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowNationalAddr(v => !v)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-slate-800"
              >
                <span className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{isAr ? 'العنوان الوطني (ZATCA B2B)' : 'ZATCA National Address (B2B)'}</span>
                </span>
                <span className="text-[11px] text-slate-500">
                  {showNationalAddr ? (isAr ? 'إخفاء' : 'Hide') : isAr ? 'توسيع' : 'Expand'}
                </span>
              </button>
              {showNationalAddr && (
                <div className="p-3.5 pt-1 border-t border-slate-200 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      {isAr ? 'السجل التجاري (CRN)' : 'CR Number'}
                    </label>
                    <input
                      type="text"
                      value={crn}
                      onChange={e => setCrn(e.target.value)}
                      placeholder="1010XXXXXX"
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      {isAr ? 'رقم المبنى (4 أرقام)' : 'Building No'}
                    </label>
                    <input
                      type="text"
                      value={buildingNo}
                      onChange={e => setBuildingNo(e.target.value)}
                      placeholder="2322"
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      {isAr ? 'الرمز البريدي (5 أرقام)' : 'Postal Code'}
                    </label>
                    <input
                      type="text"
                      value={postalCode}
                      onChange={e => setPostalCode(e.target.value)}
                      placeholder="12271"
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      {isAr ? 'اسم الشارع' : 'Street Name'}
                    </label>
                    <input
                      type="text"
                      value={streetName}
                      onChange={e => setStreetName(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      {isAr ? 'الحي' : 'District'}
                    </label>
                    <input
                      type="text"
                      value={district}
                      onChange={e => setDistrict(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      {isAr ? 'الرقم الإضافي / الدولة' : 'Add. No / Country'}
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={additionalNo}
                        onChange={e => setAdditionalNo(e.target.value)}
                        placeholder="4567"
                        className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        maxLength={2}
                        value={countryCode}
                        onChange={e => setCountryCode(e.target.value.toUpperCase())}
                        placeholder="SA"
                        className="w-12 px-1.5 py-1.5 text-center text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono uppercase text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <CustomFieldsSection
            fields={clientDocCfg.customFields}
            values={customFields}
            onChange={setCustomFields}
            isAr={isAr}
            titleAr={clientDocCfg.customSectionTitleAr}
            titleEn={clientDocCfg.customSectionTitleEn}
          />

          {clientSaveNotice && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{clientSaveNotice}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
              >
                {isAr ? 'حفظ' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {liveEditingClient && (
        <PartyStatementModal
          isOpen={showStatementPopup}
          partyType="client"
          partyId={liveEditingClient.id}
          partyName={liveEditingClient.name}
          onClose={() => setShowStatementPopup(false)}
        />
      )}
    </div>
  );
};
