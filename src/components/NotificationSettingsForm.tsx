import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  Mail,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import {
  EmailNotificationTypeFlags,
  ErpNotificationCategory
} from '../types/erp';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  NOTIFICATION_CATEGORY_LABELS,
  OPEN_DOCUMENT_OPTIONS
} from '../utils/notificationEngine';

const EMAIL_TYPE_ITEMS: Array<{
  key: keyof EmailNotificationTypeFlags;
  labelAr: string;
  labelEn: string;
}> = [
  { key: 'alert', labelAr: 'تنبيه', labelEn: 'Alert' },
  { key: 'energyPoint', labelAr: 'نقاط الأداء', labelEn: 'Energy Point' },
  { key: 'share', labelAr: 'مشاركة', labelEn: 'Share' },
  { key: 'assignment', labelAr: 'تعيين / تكليف', labelEn: 'Assignment' },
  { key: 'mention', labelAr: 'إشارة (Mention)', labelEn: 'Mention' }
];

export const NotificationSettingsForm: React.FC = () => {
  const {
    language,
    notificationPrefs,
    updateNotificationPrefs,
    systemSettings,
    updateSystemSettings,
    isModuleEnabledForCompany,
    notifyEvent
  } = useErp();

  const isAr = language === 'ar';
  const [docSearch, setDocSearch] = useState('');
  const [docDropdownOpen, setDocDropdownOpen] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [browserPerm, setBrowserPerm] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return window.Notification.permission;
  });

  const docPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (docPickerRef.current && !docPickerRef.current.contains(e.target as Node)) {
        setDocDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  const flashSaved = () => {
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 1800);
  };

  const availableDocOptions = useMemo(() => {
    return OPEN_DOCUMENT_OPTIONS.filter(opt => {
      if (!isModuleEnabledForCompany(opt.moduleKey)) return false;
      if (!docSearch.trim()) return true;
      const q = docSearch.toLowerCase().trim();
      return (
        opt.labelAr.toLowerCase().includes(q) ||
        opt.labelEn.toLowerCase().includes(q) ||
        opt.key.toLowerCase().includes(q)
      );
    });
  }, [docSearch, isModuleEnabledForCompany]);

  const toggleOpenDocument = (docKey: string) => {
    updateNotificationPrefs(prev => {
      const exists = prev.openDocuments.includes(docKey);
      return {
        ...prev,
        openDocuments: exists
          ? prev.openDocuments.filter(k => k !== docKey)
          : [...prev.openDocuments, docKey]
      };
    });
    flashSaved();
  };

  const handleSelectAllEmailTypes = () => {
    updateNotificationPrefs({
      emailNotificationTypes: {
        alert: true,
        assignment: true,
        energyPoint: true,
        mention: true,
        share: true
      }
    });
    flashSaved();
  };

  const handleUnselectAllEmailTypes = () => {
    updateNotificationPrefs({
      emailNotificationTypes: {
        alert: false,
        assignment: false,
        energyPoint: false,
        mention: false,
        share: false
      }
    });
    flashSaved();
  };

  const handleToggleEmailNotifications = (enabled: boolean) => {
    updateNotificationPrefs({ enableEmailNotifications: enabled });
    if (systemSettings.enableEmailNotifications !== enabled) {
      updateSystemSettings({ enableEmailNotifications: enabled });
    }
    flashSaved();
  };

  const handleToggleDesktopPush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserPerm('unsupported');
      return;
    }
    if (!notificationPrefs.enableDesktopPush) {
      let perm = window.Notification.permission;
      if (perm === 'default') {
        try {
          perm = await window.Notification.requestPermission();
        } catch {
          perm = window.Notification.permission;
        }
      }
      setBrowserPerm(perm);
      updateNotificationPrefs({ enableDesktopPush: perm === 'granted' });
    } else {
      updateNotificationPrefs({ enableDesktopPush: false });
    }
    flashSaved();
  };

  const handleResetDefaults = () => {
    updateNotificationPrefs(DEFAULT_NOTIFICATION_PREFERENCES);
    updateSystemSettings({
      enableEmailNotifications: DEFAULT_NOTIFICATION_PREFERENCES.enableEmailNotifications
    });
    flashSaved();
  };

  const handleTestNotification = () => {
    notifyEvent({
      titleAr: 'اختبار إعدادات الإشعارات',
      titleEn: 'Notification Settings Test',
      messageAr: 'تم تطبيق إعدادات الإشعارات بنجاح ويعمل التنبيه الفوري الآن.',
      messageEn: 'Your notification preferences are saved and live alerts are active.',
      category: 'system',
      severity: 'success',
      targetTab: 'dashboard'
    });
  };

  const categoryEntries = Object.entries(NOTIFICATION_CATEGORY_LABELS) as Array<
    [ErpNotificationCategory, { ar: string; en: string }]
  >;

  return (
    <div className="space-y-5">
      {/* Main ERPNext-Style Notification Settings Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {/* Top Bar */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/70 dark:border-indigo-900/70 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'إعدادات الإشعارات' : 'Notification Settings'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'التحكم في إشعارات النظام والمستندات المتابعة وتنبيهات البريد الإلكتروني'
                  : 'Configure system alerts, tracked open documents, and email notifications'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {savedBanner && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'تم الحفظ تلقائياً' : 'Saved'}</span>
              </span>
            )}
            <button
              type="button"
              onClick={handleTestNotification}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
            >
              {isAr ? 'اختبار الإشعار' : 'Test Alert'}
            </button>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isAr ? 'افتراضي' : 'Reset'}</span>
            </button>
          </div>
        </div>

        {/* Section 1: Enable System Notification + Open Documents */}
        <div className="p-5 sm:p-6 space-y-5">
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={notificationPrefs.enableSystemNotification}
              onChange={e => {
                updateNotificationPrefs({ enableSystemNotification: e.target.checked });
                flashSaved();
              }}
              className="w-4 h-4 rounded accent-slate-900 dark:accent-indigo-500 border-slate-300 dark:border-slate-600"
            />
            <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100">
              {isAr ? 'تفعيل إشعارات النظام' : 'Enable System Notification'}
            </span>
          </label>

          {/* Open Documents Multi-Select */}
          <div className="space-y-2" ref={docPickerRef}>
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isAr ? 'المستندات المفتوحة (Open Documents)' : 'Open Documents'}
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {notificationPrefs.openDocuments.length} {isAr ? 'محدد' : 'selected'}
              </span>
            </div>

            <div className="relative">
              <div
                onClick={() => setDocDropdownOpen(true)}
                className="min-h-[42px] px-3 py-2 rounded-lg bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 focus-within:border-indigo-500 focus-within:bg-white dark:focus-within:bg-slate-900 flex flex-wrap items-center gap-1.5 cursor-text transition-colors"
              >
                {notificationPrefs.openDocuments.map(docKey => {
                  const meta = OPEN_DOCUMENT_OPTIONS.find(o => o.key === docKey);
                  return (
                    <span
                      key={docKey}
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-[11px] font-medium text-slate-700 dark:text-slate-200"
                    >
                      <span>{meta ? (isAr ? meta.labelAr : meta.labelEn) : docKey}</span>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          toggleOpenDocument(docKey);
                        }}
                        aria-label={isAr ? 'إزالة' : 'Remove'}
                        className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}

                <input
                  type="text"
                  value={docSearch}
                  onFocus={() => setDocDropdownOpen(true)}
                  onChange={e => {
                    setDocSearch(e.target.value);
                    setDocDropdownOpen(true);
                  }}
                  placeholder={
                    notificationPrefs.openDocuments.length === 0
                      ? isAr
                        ? 'اختر أنواع المستندات المفتوحة لمتابعة تنبيهاتها...'
                        : 'Select open document types to track...'
                      : isAr
                      ? 'إضافة مستند...'
                      : 'Add document...'
                  }
                  className="flex-1 min-w-[140px] bg-transparent text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden"
                />
              </div>

              {docDropdownOpen && (
                <div className="absolute top-full mt-1.5 w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-30 max-h-56 overflow-y-auto p-1.5 grid grid-cols-1 sm:grid-cols-2 gap-1">
                  {availableDocOptions.length === 0 ? (
                    <div className="col-span-full py-4 text-center text-xs text-slate-400">
                      {isAr ? 'لا توجد مستندات مطابقة' : 'No matching document types'}
                    </div>
                  ) : (
                    availableDocOptions.map(opt => {
                      const selected = notificationPrefs.openDocuments.includes(opt.key);
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => toggleOpenDocument(opt.key)}
                          className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs text-start transition-colors ${
                            selected
                              ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <span className="truncate">{isAr ? opt.labelAr : opt.labelEn}</span>
                          {selected ? (
                            <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                          ) : (
                            <Plus className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Section 2: Email Settings (Matching Screenshot) */}
        <div className="border-t border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              {isAr ? 'إعدادات البريد الإلكتروني' : 'Email Settings'}
            </h4>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={notificationPrefs.enableEmailNotifications}
                  onChange={e => handleToggleEmailNotifications(e.target.checked)}
                  className="w-4 h-4 rounded accent-slate-900 dark:accent-indigo-500 border-slate-300 dark:border-slate-600"
                />
                <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {isAr ? 'تفعيل إشعارات البريد الإلكتروني' : 'Enable Email Notifications'}
                </span>
              </label>

              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {isAr
                  ? 'اختر أنواع الإشعارات التي يتم إرسالها إلى بريدك الإلكتروني. الأنواع غير المحددة ستظل تظهر كإشعارات داخل التطبيق.'
                  : 'Choose which notification types are emailed to you. Unchecked types still show as in-app notifications.'}
              </p>

              {/* Select All / Unselect All */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSelectAllEmailTypes}
                  disabled={!notificationPrefs.enableEmailNotifications}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {isAr ? 'تحديد الكل' : 'Select All'}
                </button>
                <button
                  type="button"
                  onClick={handleUnselectAllEmailTypes}
                  disabled={!notificationPrefs.enableEmailNotifications}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {isAr ? 'إلغاء تحديد الكل' : 'Unselect All'}
                </button>
              </div>
            </div>

            {/* Email Notification Type Grid (Alert, Energy Point, Share, Assignment, Mention) */}
            <div
              className={`grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-3 pt-1 ps-1 ${
                !notificationPrefs.enableEmailNotifications ? 'opacity-50 pointer-events-none' : ''
              }`}
            >
              {EMAIL_TYPE_ITEMS.map(item => (
                <label
                  key={item.key}
                  className="inline-flex items-center gap-2.5 cursor-pointer select-none text-xs sm:text-sm text-slate-700 dark:text-slate-200"
                >
                  <input
                    type="checkbox"
                    checked={notificationPrefs.emailNotificationTypes[item.key]}
                    onChange={e => {
                      updateNotificationPrefs(prev => ({
                        ...prev,
                        emailNotificationTypes: {
                          ...prev.emailNotificationTypes,
                          [item.key]: e.target.checked
                        }
                      }));
                      flashSaved();
                    }}
                    className="w-4 h-4 rounded accent-slate-900 dark:accent-indigo-500 border-slate-300 dark:border-slate-600"
                  />
                  <span>{isAr ? item.labelAr : item.labelEn}</span>
                </label>
              ))}
            </div>

            {/* Email Threads on Assigned Document */}
            <div className="pt-2 space-y-1">
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={notificationPrefs.emailThreadsOnAssignedDocument}
                  onChange={e => {
                    updateNotificationPrefs({ emailThreadsOnAssignedDocument: e.target.checked });
                    flashSaved();
                  }}
                  className="w-4 h-4 rounded accent-slate-900 dark:accent-indigo-500 border-slate-300 dark:border-slate-600"
                />
                <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {isAr
                    ? 'سلاسل البريد على المستندات المكلف بها'
                    : 'Email Threads on Assigned Document'}
                </span>
              </label>
              <p className="text-xs text-slate-500 dark:text-slate-400 ps-6.5 leading-relaxed">
                {isAr
                  ? 'احصل على إشعار عند استلام بريد إلكتروني بخصوص أي من المستندات المكلف بها.'
                  : 'Get notified when an email is received on any of the documents assigned to you.'}
              </p>
            </div>

            {/* Event Reminders */}
            <div className="pt-1">
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={notificationPrefs.eventReminders}
                  onChange={e => {
                    updateNotificationPrefs({ eventReminders: e.target.checked });
                    flashSaved();
                  }}
                  className="w-4 h-4 rounded accent-slate-900 dark:accent-indigo-500 border-slate-300 dark:border-slate-600"
                />
                <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {isAr ? 'تذكيرات المواعيد والاستحقاقات' : 'Event Reminders'}
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Section 3: In-App Live Delivery & Alert Categories */}
        <div className="border-t border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5 bg-slate-50/40 dark:bg-slate-900/40">
          <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wide">
            {isAr ? 'قنوات التنبيه الفوري وأقسام النظام' : 'Live Delivery Channels & Module Alerts'}
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="flex items-start gap-2.5 p-3 rounded-lg bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={notificationPrefs.enableToasts}
                onChange={e => {
                  updateNotificationPrefs({ enableToasts: e.target.checked });
                  flashSaved();
                }}
                className="w-4 h-4 mt-0.5 rounded accent-indigo-600"
              />
              <div>
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {isAr ? 'تنبيهات منبثقة داخل الشاشة' : 'In-App Toast Banners'}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {isAr ? 'عرض إشعار مختصر أسفل الشاشة فورياً' : 'Show brief popup alert on actions'}
                </div>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-lg bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={notificationPrefs.enableSound}
                onChange={e => {
                  updateNotificationPrefs({ enableSound: e.target.checked });
                  flashSaved();
                }}
                className="w-4 h-4 mt-0.5 rounded accent-indigo-600"
              />
              <div className="flex items-start gap-1.5">
                {notificationPrefs.enableSound ? (
                  <Volume2 className="w-3.5 h-3.5 text-indigo-500 mt-0.5 shrink-0" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                )}
                <div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {isAr ? 'صوت التنبيه الهادئ' : 'Alert Chime Sound'}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {isAr ? 'تشغيل نغمة عند استلام تنبيه جديد' : 'Play subtle chime on new alerts'}
                  </div>
                </div>
              </div>
            </label>

            <label
              className={`flex items-start gap-2.5 p-3 rounded-lg bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 ${
                browserPerm === 'unsupported' || browserPerm === 'denied'
                  ? 'opacity-60 cursor-not-allowed'
                  : 'cursor-pointer'
              }`}
            >
              <input
                type="checkbox"
                disabled={browserPerm === 'unsupported' || browserPerm === 'denied'}
                checked={notificationPrefs.enableDesktopPush && browserPerm === 'granted'}
                onChange={() => void handleToggleDesktopPush()}
                className="w-4 h-4 mt-0.5 rounded accent-indigo-600"
              />
              <div>
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {isAr ? 'إشعارات المتصفح الخارجية' : 'Desktop Push Alerts'}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {browserPerm === 'unsupported'
                    ? isAr
                      ? 'غير مدعوم في هذا المتصفح'
                      : 'Not supported in this browser'
                    : browserPerm === 'denied'
                    ? isAr
                      ? 'محظور من إعدادات المتصفح'
                      : 'Blocked in browser permissions'
                    : isAr
                    ? 'إشعارات سطح المكتب حتى خارج التبويب'
                    : 'Native desktop OS alerts when active'}
                </div>
              </div>
            </label>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isAr ? 'أقسام التنبيهات المفعّلة' : 'Enabled Module Notification Categories'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {categoryEntries.map(([catKey, labels]) => (
                <label
                  key={catKey}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 cursor-pointer text-xs text-slate-700 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
                >
                  <span className="truncate">{isAr ? labels.ar : labels.en}</span>
                  <input
                    type="checkbox"
                    checked={notificationPrefs.categories[catKey] !== false}
                    onChange={e => {
                      updateNotificationPrefs(prev => ({
                        ...prev,
                        categories: {
                          ...prev.categories,
                          [catKey]: e.target.checked
                        }
                      }));
                      flashSaved();
                    }}
                    className="w-3.5 h-3.5 rounded accent-indigo-600 shrink-0"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
