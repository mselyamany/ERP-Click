import React, { useEffect, useMemo, useState } from 'react';
import {
  Save,
  Shield,
  CheckCircle2,
  Building2,
  Check,
  ReceiptText,
  Upload,
  Trash2,
  Image as ImageIcon,
  X
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { SelectOrAdd } from '../../components/Common/SelectOrAdd';
import { processCompanyLogoFile } from '../../utils/fileUtils';
import {
  DEFAULT_HEALTHCARE_RECEIPT_CENTER_NAME,
  DEFAULT_HEALTHCARE_RECEIPT_FOOTER,
  getHealthcareReceiptConfig
} from './healthcareLogic';

export const HealthcareSettingsTab: React.FC = () => {
  const {
    activeCompany,
    settings,
    updateSettings,
    language,
    users,
    currentUser,
    chartOfAccounts,
    paymentMethods,
    healthcareServiceUnits,
    getUserReceptionConfig,
    saveUserReceptionConfig,
    hasPermission
  } = useErp();

  const isAr = language === 'ar';
  const canEditSettings =
    hasPermission('healthcare', 'settings') || hasPermission('healthcare', 'edit');

  const initialReceiptCfg = getHealthcareReceiptConfig(settings);
  const [receiptLogoUrl, setReceiptLogoUrl] = useState(initialReceiptCfg.logoUrl);
  const [receiptLogoError, setReceiptLogoError] = useState<string | null>(null);
  const [receiptCenterName, setReceiptCenterName] = useState(initialReceiptCfg.centerName);
  const [receiptFooterAddress, setReceiptFooterAddress] = useState(
    settings.healthcareSettings?.receiptFooterAddress !== undefined
      ? settings.healthcareSettings.receiptFooterAddress
      : DEFAULT_HEALTHCARE_RECEIPT_FOOTER
  );
  const [receiptSavedBanner, setReceiptSavedBanner] = useState(false);

  useEffect(() => {
    const cfg = getHealthcareReceiptConfig(settings);
    setReceiptLogoUrl(cfg.logoUrl);
    setReceiptLogoError(null);
    setReceiptCenterName(cfg.centerName);
    setReceiptFooterAddress(
      settings.healthcareSettings?.receiptFooterAddress !== undefined
        ? settings.healthcareSettings.receiptFooterAddress
        : DEFAULT_HEALTHCARE_RECEIPT_FOOTER
    );
  }, [activeCompany.id, settings]);

  const [selectedUserId, setSelectedUserId] = useState(currentUser?.id || users[0]?.id || '');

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

  const existingConfig = getUserReceptionConfig(selectedUserId);

  const [modeOfPayment, setModeOfPayment] = useState(
    existingConfig?.defaultModeOfPayment || paymentMethods[0]?.nameAr || 'نقداً (خزينة الكاش)'
  );
  const [cashAccountId, setCashAccountId] = useState(
    existingConfig?.defaultCashAccountId || cashBankAccounts[0]?.id || 'acc-111'
  );
  const [unitAccessMode, setUnitAccessMode] = useState<'all' | 'specific'>(() =>
    Array.isArray(existingConfig?.allowedServiceUnitIds) || existingConfig?.laboratoryServiceUnitId
      ? 'specific'
      : 'all'
  );
  const [allowedServiceUnitIds, setAllowedServiceUnitIds] = useState<string[]>(() => {
    if (Array.isArray(existingConfig?.allowedServiceUnitIds)) {
      return existingConfig.allowedServiceUnitIds;
    }
    if (existingConfig?.laboratoryServiceUnitId) {
      return [existingConfig.laboratoryServiceUnitId];
    }
    return [];
  });
  const [savedBanner, setSavedBanner] = useState(false);

  const handleUserChange = (uid: string) => {
    setSelectedUserId(uid);
    const cfg = getUserReceptionConfig(uid);
    setModeOfPayment(cfg?.defaultModeOfPayment || paymentMethods[0]?.nameAr || 'نقداً (خزينة الكاش)');
    setCashAccountId(cfg?.defaultCashAccountId || cashBankAccounts[0]?.id || 'acc-111');
    if (Array.isArray(cfg?.allowedServiceUnitIds)) {
      setUnitAccessMode('specific');
      setAllowedServiceUnitIds(cfg.allowedServiceUnitIds);
    } else if (cfg?.laboratoryServiceUnitId) {
      setUnitAccessMode('specific');
      setAllowedServiceUnitIds([cfg.laboratoryServiceUnitId]);
    } else {
      setUnitAccessMode('all');
      setAllowedServiceUnitIds([]);
    }
    setSavedBanner(false);
  };

  const toggleServiceUnit = (unitId: string) => {
    setAllowedServiceUnitIds(prev =>
      prev.includes(unitId) ? prev.filter(id => id !== unitId) : [...prev, unitId]
    );
  };

  const toggleAllServiceUnits = () => {
    const allIds = healthcareServiceUnits.map(u => u.id);
    const allSelected = allIds.length > 0 && allIds.every(id => allowedServiceUnitIds.includes(id));
    setAllowedServiceUnitIds(allSelected ? [] : allIds);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;
    saveUserReceptionConfig({
      userId: selectedUserId,
      companyId: activeCompany.id,
      defaultModeOfPayment: modeOfPayment,
      defaultCashAccountId: cashAccountId,
      allowedServiceUnitIds: unitAccessMode === 'all' ? undefined : allowedServiceUnitIds,
      laboratoryServiceUnitId: undefined
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  const handleSaveReceiptSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditSettings) return;
    updateSettings({
      healthcareSettings: {
        ...settings.healthcareSettings,
        receiptLogoUrl: receiptLogoUrl.trim() || undefined,
        receiptCenterName: receiptCenterName.trim() || DEFAULT_HEALTHCARE_RECEIPT_CENTER_NAME,
        receiptFooterAddress: receiptFooterAddress.trim()
      }
    });
    setReceiptSavedBanner(true);
    setTimeout(() => setReceiptSavedBanner(false), 3000);
  };

  const allUnitsSelected =
    healthcareServiceUnits.length > 0 &&
    healthcareServiceUnits.every(u => allowedServiceUnitIds.includes(u.id));

  return (
    <div className="space-y-5">
      {/* Thermal Receipt Center Branding Settings */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ReceiptText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                إعدادات الإيصال الحراري وبيانات المركز بالاستقبال
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                يُستخدم هذا الشعار واسم المركز والتذييل حصرياً في الإيصال الحراري 80mm بشكل مستقل عن شعار الشركة الرئيسي.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveReceiptSettings} className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Dedicated Thermal Receipt Logo */}
            <div className="lg:col-span-5 border border-slate-200 dark:border-slate-700/80 rounded-xl p-3.5 bg-slate-50/50 dark:bg-slate-800/30 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    شعار الإيصال الحراري (لوجو المركز)
                  </span>
                </div>
                {receiptLogoUrl && canEditSettings && (
                  <button
                    type="button"
                    onClick={() => {
                      setReceiptLogoUrl('');
                      setReceiptLogoError(null);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>إزالة</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="w-20 h-20 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden shrink-0">
                  {receiptLogoUrl ? (
                    <img
                      src={receiptLogoUrl}
                      alt={receiptCenterName || 'شعار الإيصال الحراري'}
                      className="w-full h-full object-contain p-1.5"
                    />
                  ) : (
                    <ImageIcon className="w-7 h-7 text-slate-300 dark:text-slate-600" />
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  {canEditSettings && (
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" />
                      <span>رفع شعار الإيصال</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="hidden"
                        onChange={async e => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          setReceiptLogoError(null);
                          const res = await processCompanyLogoFile(file, isAr);
                          if (res.error) {
                            setReceiptLogoError(res.error);
                          } else if (res.dataUrl) {
                            setReceiptLogoUrl(res.dataUrl);
                          }
                        }}
                      />
                    </label>
                  )}
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    يظهر في أعلى الإيصال الحراري 80mm فقط ولا يأخذ من شعار الشركة العام.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  أو رابط شعار مباشر (URL)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  disabled={!canEditSettings}
                  value={receiptLogoUrl.startsWith('data:') ? '' : receiptLogoUrl}
                  onChange={e => setReceiptLogoUrl(e.target.value)}
                  placeholder="https://example.com/clinic-logo.png"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-slate-900 dark:text-white disabled:opacity-60"
                />
              </div>

              {receiptLogoError && (
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] text-rose-700 dark:text-rose-300">
                  <span>{receiptLogoError}</span>
                  <button type="button" onClick={() => setReceiptLogoError(null)}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Center Name & Footer */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  اسم المركز في الإيصال (تحت الصورة / الشعار) *
                </label>
                <input
                  type="text"
                  disabled={!canEditSettings}
                  value={receiptCenterName}
                  onChange={e => setReceiptCenterName(e.target.value)}
                  placeholder={DEFAULT_HEALTHCARE_RECEIPT_CENTER_NAME}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  العنوان / نص تذييل الإيصال الحراري
                </label>
                <textarea
                  rows={3}
                  disabled={!canEditSettings}
                  value={receiptFooterAddress}
                  onChange={e => setReceiptFooterAddress(e.target.value)}
                  placeholder={DEFAULT_HEALTHCARE_RECEIPT_FOOTER}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            {receiptSavedBanner ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                تم حفظ بيانات الإيصال الحراري بنجاح
              </span>
            ) : (
              <span />
            )}
            {canEditSettings && (
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700"
              >
                <Save className="w-4 h-4" />
                حفظ بيانات الإيصال
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Per-User Reception Defaults & Permissions */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                إعدادات الدفع الافتراضية وصلاحيات وحدات الخدمات لكل مستخدم
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                يتم استخدام طريقة الدفع وحساب الخزنة تلقائياً عند إنشاء حجوزات الاستقبال أو تحصيل الدفعات.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              المستخدم
            </label>
            <SelectOrAdd
              entityType="searchable"
              hideQuickAdd
              required
              value={selectedUserId}
              onChange={handleUserChange}
              placeholder="ابحث واختر المستخدم..."
              options={users.map(u => ({
                value: u.id,
                label: `${u.name} (@${u.username})`
              }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                طريقة الدفع الافتراضية
              </label>
              <SelectOrAdd
                entityType="payment_method"
                required
                value={modeOfPayment}
                onChange={val => {
                  const found = paymentMethods.find(p => p.id === val || p.nameAr === val);
                  setModeOfPayment(found ? found.nameAr : val);
                }}
                onCreated={pm => setModeOfPayment(pm.nameAr)}
                options={paymentMethods.map(pm => ({
                  value: pm.nameAr,
                  label: pm.nameAr
                }))}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                حساب الخزنة / البنك الافتراضي
              </label>
              <SelectOrAdd
                entityType="account"
                defaultAccountRootType="Asset"
                required
                value={cashAccountId}
                onChange={setCashAccountId}
                options={cashBankAccounts.map(acc => ({
                  value: acc.id,
                  label: `${acc.code} — ${acc.nameAr}`
                }))}
              />
            </div>
          </div>

          {/* Multi-Unit Checkbox Access Panel (matching Company Access UX) */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/45 border border-slate-200 dark:border-slate-700/80 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <div>
                  <div className="font-extrabold text-slate-900 dark:text-white">
                    تقييد المستخدم بوحدات الخدمات الطبية
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    اختر فتح جميع الوحدات للمستخدم أم قصره على وحدة أو عدة وحدات محددة في الاستقبال والتقارير (باستثناء مدير النظام).
                  </div>
                </div>
              </div>

              <div className="inline-flex bg-white dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setUnitAccessMode('all')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    unitAccessMode === 'all'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  جميع الوحدات (مفتوح)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUnitAccessMode('specific');
                    if (allowedServiceUnitIds.length === 0 && healthcareServiceUnits.length > 0) {
                      setAllowedServiceUnitIds([healthcareServiceUnits[0].id]);
                    }
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    unitAccessMode === 'specific'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  وحدات محددة
                </button>
              </div>
            </div>

            {unitAccessMode === 'all' ? (
              <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                يمكن للمستخدم الوصول إلى جميع وحدات الخدمات الطبية ({healthcareServiceUnits.length}) دون تقييد.
              </p>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    الوحدات المختارة ({allowedServiceUnitIds.length} / {healthcareServiceUnits.length})
                  </span>
                  {healthcareServiceUnits.length > 0 && (
                    <button
                      type="button"
                      onClick={toggleAllServiceUnits}
                      className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      {allUnitsSelected ? 'إلغاء الكل' : 'تحديد الكل'}
                    </button>
                  )}
                </div>

                {healthcareServiceUnits.length === 0 ? (
                  <p className="text-[11px] text-slate-400">لا توجد وحدات خدمات مسجلة حالياً.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {healthcareServiceUnits.map(unit => {
                      const isChecked = allowedServiceUnitIds.includes(unit.id);
                      return (
                        <button
                          key={unit.id}
                          type="button"
                          onClick={() => toggleServiceUnit(unit.id)}
                          className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-start transition-colors ${
                            isChecked
                              ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-700 text-slate-900 dark:text-white'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-300'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold truncate">{unit.name}</div>
                            {unit.departmentName && (
                              <div className="text-[10px] text-slate-400 truncate">
                                {unit.departmentName}
                              </div>
                            )}
                          </div>
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                              isChecked
                                ? 'bg-indigo-600 border-indigo-600 text-white'
                                : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {isChecked && <Check className="w-2.5 h-2.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            {savedBanner ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                تم حفظ إعدادات المستخدم بنجاح
              </span>
            ) : (
              <span />
            )}
            {canEditSettings && (
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700"
              >
                <Save className="w-4 h-4" />
                حفظ الإعدادات
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
