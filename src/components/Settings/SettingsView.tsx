import React, { useEffect, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { NumericInput } from '../Common/NumericInput';
import { ModuleSubTabsBar } from '../Common/ModuleSubTabsBar';
import {
  CurrencyCode,
  ExternalLinksWarning,
  SystemDateFormat,
  SystemNumberFormat,
  SystemRoundingMethod,
  SystemSettings,
  SystemTimeFormat,
  WeekStartDay
} from '../../types/erp';
import {
  Settings,
  Save,
  RotateCcw,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  X,
  FileText,
  LogIn,
  KeyRound,
  Mail,
  DatabaseBackup,
  FolderArchive,
  SlidersHorizontal
} from 'lucide-react';
import { CloudIntegrationsHub } from './CloudIntegrationsHub';

type SystemSettingsTab =
  | 'details'
  | 'login'
  | 'password'
  | 'email'
  | 'backups'
  | 'files'
  | 'advanced';

export const SettingsView: React.FC = () => {
  const {
    systemSettings,
    updateSystemSettings,
    resetSystemSettings,
    language,
    setLanguage,
    hasPermission,
    exportDataJSON,
    getBackupDataJSON,
    importDataJSON,
    resetToSampleData,
    startFreshSystem
  } = useErp();

  const isAr = language === 'ar';
  const canEdit = hasPermission('settings', 'edit') || hasPermission('settings', 'settings');

  const [activeSubTab, setActiveSubTab] = useState<SystemSettingsTab>('details');
  const [draft, setDraft] = useState<SystemSettings>(systemSettings);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmResetData, setConfirmResetData] = useState(false);
  const [confirmStartFresh, setConfirmStartFresh] = useState(false);

  const prevNonMetaSettingsJsonRef = React.useRef<string>('');
  useEffect(() => {
    const stripBackupMeta = (s: SystemSettings) => {
      const {
        googleDriveLastBackupAt: _a,
        googleDriveLastBackupFileName: _b,
        cloudLastBackupAt: _c,
        cloudLastBackupFileName: _d,
        cloudLastBackupProvider: _e,
        ...rest
      } = s;
      return JSON.stringify(rest);
    };
    const nextNonMetaJson = stripBackupMeta(systemSettings);
    if (prevNonMetaSettingsJsonRef.current !== nextNonMetaJson) {
      prevNonMetaSettingsJsonRef.current = nextNonMetaJson;
      setDraft(systemSettings);
    } else {
      setDraft(prev => ({
        ...prev,
        googleDriveLastBackupAt: systemSettings.googleDriveLastBackupAt,
        googleDriveLastBackupFileName: systemSettings.googleDriveLastBackupFileName,
        cloudLastBackupAt: systemSettings.cloudLastBackupAt,
        cloudLastBackupFileName: systemSettings.cloudLastBackupFileName,
        cloudLastBackupProvider: systemSettings.cloudLastBackupProvider
      }));
    }
  }, [systemSettings]);

  const setField = <K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) => {
    setDraft(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    updateSystemSettings(draft);
    setNotice(isAr ? 'تم حفظ إعدادات النظام بنجاح.' : 'System Settings saved successfully.');
    setTimeout(() => setNotice(null), 3000);
  };

  const handleResetSysDefaults = () => {
    if (!canEdit) return;
    resetSystemSettings();
    setNotice(isAr ? 'تمت استعادة الإعدادات الافتراضية للنظام.' : 'System settings reset to defaults.');
    setTimeout(() => setNotice(null), 3000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = event => {
      const content = event.target?.result as string;
      if (content) {
        const success = importDataJSON(content);
        if (success) {
          setNotice(isAr ? 'تمت استعادة النسخة الاحتياطية بنجاح.' : 'Backup restored successfully.');
          setTimeout(() => setNotice(null), 3000);
        } else {
          setErrorMsg(isAr ? 'ملف النسخة الاحتياطية غير صالح.' : 'Invalid backup file.');
        }
      }
    };
    reader.readAsText(file);
  };

  const tabs: { id: SystemSettingsTab; ar: string; en: string; icon: React.ElementType }[] = [
    { id: 'details', ar: 'الإعدادات الافتراضية', en: 'Defaults & Formats', icon: FileText },
    { id: 'login', ar: 'الدخول', en: 'Login', icon: LogIn },
    { id: 'password', ar: 'كلمة السر', en: 'Password', icon: KeyRound },
    { id: 'email', ar: 'البريد الإلكتروني', en: 'Email', icon: Mail },
    { id: 'backups', ar: 'النسخ والتكاملات', en: 'Backups & Integrations', icon: DatabaseBackup },
    { id: 'files', ar: 'الملفات', en: 'Files', icon: FolderArchive },
    { id: 'advanced', ar: 'متقدم', en: 'Advanced', icon: SlidersHorizontal }
  ];

  const inputClass =
    'w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 transition-colors';
  const labelClass = 'block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5';

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {/* ERPNext System Settings Header Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700">
              <Settings className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                {isAr ? 'إعدادات النظام' : 'System Settings'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {isAr
                  ? 'الإعدادات العامة للنظام واللغة والتنسيقات والأمان والنسخ الاحتياطي (منفصلة عن بيانات الشركات)'
                  : 'Global system configuration, formats, security & backups (independent of Companies)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={handleResetSysDefaults}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'افتراضي' : 'Defaults'}</span>
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isAr ? 'حفظ' : 'Save'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Inline Feedback */}
        {notice && (
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
            <button type="button" onClick={() => setNotice(null)} className="p-0.5 hover:opacity-75">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        {errorMsg && (
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button type="button" onClick={() => setErrorMsg(null)} className="p-0.5 hover:opacity-75">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

      </div>

      {/* System Settings Section Shortcut Tiles */}
      <ModuleSubTabsBar
        activeId={activeSubTab}
        onSelect={setActiveSubTab}
        items={tabs.map(tab => ({
          id: tab.id,
          label: isAr ? tab.ar : tab.en,
          icon: tab.icon
        }))}
      />

      {/* TAB 1: DETAILS (تفاصيل) */}
      {activeSubTab === 'details' && (
        <div className="space-y-5">
          {/* Localization & Regional Defaults */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>{isAr ? 'الدولة' : 'Country'}</label>
                <input
                  type="text"
                  value={draft.country}
                  onChange={e => setField('country', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'منطقة زمنية *' : 'Time Zone *'}</label>
                <select
                  value={draft.timeZone}
                  onChange={e => setField('timeZone', e.target.value)}
                  className={`${inputClass} font-mono`}
                >
                  <option value="Africa/Cairo">Africa/Cairo</option>
                  <option value="Asia/Riyadh">Asia/Riyadh</option>
                  <option value="Asia/Dubai">Asia/Dubai</option>
                  <option value="Asia/Kuwait">Asia/Kuwait</option>
                  <option value="Europe/London">Europe/London</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'اللغة *' : 'Language *'}</label>
                <select
                  value={language}
                  onChange={e => setLanguage(e.target.value as 'ar' | 'en')}
                  className={inputClass}
                >
                  <option value="ar">العربية (Arabic)</option>
                  <option value="en">English (الإنجليزية)</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'العملة' : 'Currency'}</label>
                <select
                  value={draft.defaultCurrency}
                  onChange={e => setField('defaultCurrency', e.target.value as CurrencyCode)}
                  className={`${inputClass} font-mono`}
                >
                  <option value="EGP">EGP - جنيه مصري</option>
                  <option value="SAR">SAR - ريال سعودي</option>
                  <option value="AED">AED - درهم إماراتي</option>
                  <option value="KWD">KWD - دينار كويتي</option>
                  <option value="QAR">QAR - ريال قطري</option>
                  <option value="USD">USD - دولار أمريكي</option>
                  <option value="EUR">EUR - يورو</option>
                </select>
                <p className="text-[11px] text-slate-400 mt-1">Default display currency</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.enableOnboarding}
                  onChange={e => setField('enableOnboarding', e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>{isAr ? 'تمكين Onboarding (مساعد البدء السريع)' : 'Enable Onboarding'}</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.disableDocumentSharing}
                  onChange={e => setField('disableDocumentSharing', e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>{isAr ? 'تعطيل مشاركة المستندات' : 'Disable Document Sharing'}</span>
              </label>
            </div>
          </div>

          {/* Date and Number Format */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white pb-2.5 border-b border-slate-100 dark:border-slate-800">
              {isAr ? 'صيغة التاريخ و الرقم' : 'Date and Number Format'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>{isAr ? 'تنسيق التاريخ *' : 'Date Format *'}</label>
                <select
                  value={draft.dateFormat}
                  onChange={e => setField('dateFormat', e.target.value as SystemDateFormat)}
                  className={`${inputClass} font-mono`}
                >
                  <option value="DD-MM-YYYY">DD-MM-YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  <option value="MM-DD-YYYY">MM-DD-YYYY</option>
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'دقة الرقم العشري' : 'Float Precision'}</label>
                <select
                  value={draft.floatPrecision}
                  onChange={e => setField('floatPrecision', Number(e.target.value))}
                  className={`${inputClass} font-mono tabular-nums`}
                >
                  <option value={0}>0</option>
                  <option value={1}>1</option>
                  <option value={2}>2</option>
                  <option value={3}>3</option>
                  <option value={4}>4</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'تنسيق الوقت *' : 'Time Format *'}</label>
                <select
                  value={draft.timeFormat}
                  onChange={e => setField('timeFormat', e.target.value as SystemTimeFormat)}
                  className={`${inputClass} font-mono`}
                >
                  <option value="HH:mm:ss">HH:MM:SS</option>
                  <option value="hh:mm A">hh:mm AM/PM</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'دقة العملة' : 'Currency Precision'}</label>
                <select
                  value={draft.currencyPrecision}
                  onChange={e =>
                    setField('currencyPrecision', e.target.value === '' ? '' : Number(e.target.value))
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                >
                  <option value="">{isAr ? '-- تلقائي (حسب الرقم العشري) --' : '-- Auto (Use Float Precision) --'}</option>
                  <option value={0}>0</option>
                  <option value={2}>2</option>
                  <option value={3}>3</option>
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  {isAr
                    ? 'إذا لم يتم تعيينها، فإن دقة العملة تعتمد على تنسيق الأرقام.'
                    : 'If not set, currency precision relies on float precision.'}
                </p>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'تنسيق الرقم *' : 'Number Format *'}</label>
                <select
                  value={draft.numberFormat}
                  onChange={e => setField('numberFormat', e.target.value as SystemNumberFormat)}
                  className={`${inputClass} font-mono`}
                >
                  <option value="#,###.##">#,###.##</option>
                  <option value="#.###,##">#.###,##</option>
                  <option value="#,##,###.##">#,##,###.##</option>
                  <option value="####.##">####.##</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'طريقة التقريب' : 'Rounding Method'}</label>
                <select
                  value={draft.roundingMethod}
                  onChange={e => setField('roundingMethod', e.target.value as SystemRoundingMethod)}
                  className={inputClass}
                >
                  <option value="banker">{isAr ? 'تقريب المصرفي (Banker’s Rounding)' : "Banker's Rounding"}</option>
                  <option value="half_up">{isAr ? 'التقريب للأعلى (Half Up)' : 'Commercial Rounding (Half Up)'}</option>
                  <option value="half_down">{isAr ? 'التقريب للأدنى (Half Down)' : 'Half Down'}</option>
                </select>
              </div>

              <div className="flex items-center pt-1">
                <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.useNumberFormatFromCurrency}
                    onChange={e => setField('useNumberFormatFromCurrency', e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>{isAr ? 'استخدام تنسيق الرقم من العملة' : 'Use Number Format from Currency'}</span>
                </label>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'أول يوم في الأسبوع' : 'First Day of the Week'}</label>
                <select
                  value={draft.firstDayOfWeek}
                  onChange={e => setField('firstDayOfWeek', e.target.value as WeekStartDay)}
                  className={inputClass}
                >
                  <option value="Saturday">{isAr ? 'السبت' : 'Saturday'}</option>
                  <option value="Sunday">{isAr ? 'الأحد' : 'Sunday'}</option>
                  <option value="Monday">{isAr ? 'الإثنين' : 'Monday'}</option>
                </select>
              </div>
            </div>
          </div>

          {/* Permissions Policy */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white pb-2.5 border-b border-slate-100 dark:border-slate-800">
              {isAr ? 'الصلاحيات' : 'Permissions'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-start gap-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.applyStrictUserPermissions}
                    onChange={e => setField('applyStrictUserPermissions', e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>{isAr ? 'تطبيق صلاحيات المستخدم المحدودة' : 'Apply Strict User Permissions'}</span>
                </label>
                <p className="text-[11px] text-slate-400 mt-1 ps-6 leading-relaxed">
                  {isAr
                    ? 'عند تفعيل الصلاحيات الصارمة، لن يتم عرض المستندات غير المصرّح بها أو ذات القيم الفارغة للمستخدم.'
                    : 'If strict permissions are enabled, documents without explicit permission match will be hidden.'}
                </p>
              </div>

              <div>
                <label className={labelClass}>{isAr ? 'إظهار تحذير الروابط الخارجية' : 'Show External Links Warning'}</label>
                <select
                  value={draft.showExternalLinksWarning}
                  onChange={e => setField('showExternalLinksWarning', e.target.value as ExternalLinksWarning)}
                  className={inputClass}
                >
                  <option value="never">{isAr ? 'أبداً' : 'Never'}</option>
                  <option value="untrusted">{isAr ? 'للروابط غير الموثوقة فقط' : 'Untrusted Domains Only'}</option>
                  <option value="always">{isAr ? 'دائماً' : 'Always'}</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LOGIN (دخول) */}
      {activeSubTab === 'login' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white pb-2.5 border-b border-slate-100 dark:border-slate-800">
            {isAr ? 'إعدادات تسجيل الدخول والجلسات' : 'Login & Session Security'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>{isAr ? 'مدة انتهاء الجلسة (بالدقائق)' : 'Session Expiry (Minutes)'}</label>
              <NumericInput
                min={5}
                max={43200}
                integerOnly
                value={draft.sessionExpiryMinutes}
                onChange={val => setField('sessionExpiryMinutes', val)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div className="space-y-2.5 pt-2">
              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.allowMultipleSessions}
                  onChange={e => setField('allowMultipleSessions', e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                />
                <span>{isAr ? 'السماح بتعدد الجلسات في نفس الوقت' : 'Allow Simultaneous Sessions'}</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.allowLoginUsingUsername}
                  onChange={e => setField('allowLoginUsingUsername', e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                />
                <span>{isAr ? 'السماح بالدخول باستخدام اسم المستخدم' : 'Allow Login Using Username'}</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.allowLoginUsingEmail}
                  onChange={e => setField('allowLoginUsingEmail', e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                />
                <span>{isAr ? 'السماح بالدخول باستخدام البريد الإلكتروني' : 'Allow Login Using Email'}</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.enableTwoFactorAuth}
                  onChange={e => setField('enableTwoFactorAuth', e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                />
                <span>{isAr ? 'تفعيل المصادقة الثنائية (2FA)' : 'Enable Two-Factor Authentication'}</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PASSWORD (كلمة السر) */}
      {activeSubTab === 'password' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white pb-2.5 border-b border-slate-100 dark:border-slate-800">
            {isAr ? 'سياسة كلمات المرور' : 'Password Policy'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>{isAr ? 'الحد الأدنى لطول كلمة المرور' : 'Minimum Password Length'}</label>
              <NumericInput
                min={4}
                max={64}
                integerOnly
                value={draft.minPasswordLength}
                onChange={val => setField('minPasswordLength', val)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className={labelClass}>{isAr ? 'مدة انتهاء كلمة المرور (أيام)' : 'Password Expiry (Days)'}</label>
              <NumericInput
                min={0}
                max={3650}
                integerOnly
                value={draft.passwordExpiryDays}
                onChange={val => setField('passwordExpiryDays', val)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.enablePasswordPolicy}
                onChange={e => setField('enablePasswordPolicy', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600"
              />
              <span>{isAr ? 'تفعيل فحص قوة كلمة المرور' : 'Enable Password Strength Policy'}</span>
            </label>

            <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.forcePasswordResetOnFirstLogin}
                onChange={e => setField('forcePasswordResetOnFirstLogin', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600"
              />
              <span>{isAr ? 'إلزام تغيير كلمة المرور عند أول تسجيل دخول' : 'Force Password Change on First Login'}</span>
            </label>
          </div>
        </div>
      )}

      {/* TAB 4: EMAIL (البريد الإلكتروني) */}
      {activeSubTab === 'email' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white pb-2.5 border-b border-slate-100 dark:border-slate-800">
            {isAr ? 'إعدادات البريد الإلكتروني الصادر' : 'System Email Settings'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>{isAr ? 'اسم المرسل الافتراضي' : 'Default Sender Name'}</label>
              <input
                type="text"
                value={draft.emailSenderName}
                onChange={e => setField('emailSenderName', e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>{isAr ? 'عنوان البريد الإلكتروني الصادر' : 'Default Outgoing Email'}</label>
              <input
                type="email"
                value={draft.defaultOutgoingEmail}
                onChange={e => setField('defaultOutgoingEmail', e.target.value)}
                className={`${inputClass} font-mono`}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>{isAr ? 'تذييل رسائل البريد الإلكتروني' : 'Email Footer Text'}</label>
              <input
                type="text"
                value={draft.emailFooterText}
                onChange={e => setField('emailFooterText', e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: BACKUPS (النسخ الاحتياطية) */}
      {activeSubTab === 'backups' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white pb-2.5 border-b border-slate-100 dark:border-slate-800">
              {isAr ? 'النسخ الاحتياطي وإدارة بيانات النظام' : 'Backups & Data Recovery'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>{isAr ? 'الحد الأقصى للنسخ المحتفظ بها' : 'Number of Backups to Retain'}</label>
                <NumericInput
                  min={1}
                  max={100}
                  integerOnly
                  value={draft.backupLimit}
                  onChange={val => setField('backupLimit', val)}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>

              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.encryptBackups}
                    onChange={e => setField('encryptBackups', e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span>{isAr ? 'تشفير ملفات النسخ الاحتياطية' : 'Encrypt Backups'}</span>
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={exportDataJSON}
                className="flex items-center gap-1.5 py-2 px-3.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>{isAr ? 'تصدير نسخة احتياطية كاملة (JSON)' : 'Export Full JSON Backup'}</span>
              </button>

              <label className="flex items-center gap-1.5 py-2 px-3.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                <span>{isAr ? 'استعادة نسخة احتياطية' : 'Restore JSON Backup'}</span>
                <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
              </label>

              <div className="ms-auto flex flex-wrap items-center gap-2">
                {confirmStartFresh ? (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs">
                    <span className="font-semibold text-rose-700 dark:text-rose-300">
                      {isAr ? 'حذف كل البيانات والبدء من الصفر؟' : 'Wipe all data & start fresh?'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmStartFresh(false);
                        startFreshSystem();
                      }}
                      className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white font-semibold"
                    >
                      {isAr ? 'تأكيد التصفير' : 'Confirm Wipe'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmStartFresh(false)}
                      className="px-2 py-1 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmStartFresh(true);
                      setConfirmResetData(false);
                    }}
                    className="flex items-center gap-1.5 py-2 px-3.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors border border-rose-200/70 dark:border-rose-900/50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isAr ? 'بدء نظام جديد (تصفير شامل)' : 'Start Fresh (Clean Slate)'}</span>
                  </button>
                )}

                {confirmResetData ? (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs">
                    <span className="font-semibold text-amber-800 dark:text-amber-300">
                      {isAr ? 'تأكيد تحميل البيانات التجريبية؟' : 'Confirm load sample data?'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        resetToSampleData();
                        setConfirmResetData(false);
                        setNotice(isAr ? 'تمت استعادة البيانات التجريبية الافتراضية.' : 'Sample data restored.');
                      }}
                      className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-semibold"
                    >
                      {isAr ? 'تأكيد' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetData(false)}
                      className="px-2 py-1 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmResetData(true);
                      setConfirmStartFresh(false);
                    }}
                    className="flex items-center gap-1.5 py-2 px-3.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إعادة تعيين البيانات التجريبية' : 'Load Sample Data'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Multi-Solution Always-On Integrations & Cloud Backup Hub */}
          <CloudIntegrationsHub
            draft={draft}
            setField={setField}
            canEdit={canEdit}
            isAr={isAr}
            setNotice={setNotice}
            setErrorMsg={setErrorMsg}
            inputClass={inputClass}
            labelClass={labelClass}
          />
        </div>
      )}

      {/* TAB: LOGIN (دخول) */}

      {/* TAB 8: FILES (الملفات) */}
      {activeSubTab === 'files' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white pb-2.5 border-b border-slate-100 dark:border-slate-800">
            {isAr ? 'إعدادات المرفقات والملفات' : 'File Upload & Storage Limits'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>{isAr ? 'الحد الأقصى لحجم الملف (ميجابايت)' : 'Max File Size (MB)'}</label>
              <NumericInput
                min={1}
                max={200}
                integerOnly
                value={draft.maxFileSizeMb}
                onChange={val => setField('maxFileSizeMb', val)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className={labelClass}>{isAr ? 'الامتدادات المسموحة' : 'Allowed Extensions'}</label>
              <input
                type="text"
                value={draft.allowedFileExtensions}
                onChange={e => setField('allowedFileExtensions', e.target.value)}
                className={`${inputClass} font-mono`}
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer sm:col-span-2">
              <input
                type="checkbox"
                checked={draft.optimizeImages}
                onChange={e => setField('optimizeImages', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600"
              />
              <span>{isAr ? 'ضغط وتحسين الصور المرفوعة تلقائياً' : 'Automatically Optimize Uploaded Images'}</span>
            </label>
          </div>
        </div>
      )}

      {/* TAB 9: ADVANCED (متقدم) */}
      {activeSubTab === 'advanced' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white pb-2.5 border-b border-slate-100 dark:border-slate-800">
            {isAr ? 'خيارات النظام المتقدمة' : 'Advanced System Controls'}
          </h3>

          <div className="space-y-3">
            <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.enableAuditLog}
                onChange={e => setField('enableAuditLog', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600"
              />
              <span>{isAr ? 'تفعيل سجل التدقيق وتتبع الحركات على النظام' : 'Enable System Activity & Audit Log'}</span>
            </label>

            <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.lockSubmittedDocuments}
                onChange={e => setField('lockSubmittedDocuments', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600"
              />
              <span>{isAr ? 'قفل تعديل المستندات المعتمدة تلقائياً' : 'Lock Submitted Documents Automatically'}</span>
            </label>

            <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.globalLowStockAlerts}
                onChange={e => setField('globalLowStockAlerts', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600"
              />
              <span>{isAr ? 'تفعيل تنبيهات نواقص المخزون في الشريط الجانبي' : 'Show Global Low Stock Alerts'}</span>
            </label>
          </div>
        </div>
      )}
    </form>
  );
};
