import React, { useMemo, useRef, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { defaultSystemSettings } from '../../data/mockData';
import {
  AVAILABLE_MODULE_ICONS,
  BACKGROUND_COLOR_PRESETS,
  BACKGROUND_GRADIENT_PRESETS,
  ModuleIconRenderer,
  SYSTEM_MODULES_META,
  TILE_COLOR_PRESETS,
  getModuleTileAppearance
} from '../../utils/moduleIcons';
import {
  CheckCircle2,
  Image as ImageIcon,
  LayoutGrid,
  Monitor,
  Palette,
  PanelLeft,
  RotateCcw,
  Search,
  Sparkles,
  Table2,
  Trash2,
  Upload
} from 'lucide-react';

type DisplaySection = 'navigation' | 'branding' | 'background' | 'icons';

export const DisplayFormattingTab: React.FC = () => {
  const {
    systemSettings,
    updateSystemSettings,
    layoutMode,
    setLayoutMode,
    isModuleInstalled,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [activeSection, setActiveSection] = useState<DisplaySection>('navigation');
  const [notice, setNotice] = useState('');
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [moduleSearch, setModuleSearch] = useState('');
  const logoInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const modIconInputRef = useRef<HTMLInputElement>(null);

  const notify = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2500);
  };

  const handleImageUpload = (
    file: File | undefined,
    onLoaded: (dataUrl: string) => void
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const updateModuleAppearance = (
    moduleId: string,
    patch: {
      iconKey?: string;
      customImageUrl?: string;
      tileColor?: string;
      customColorHex?: string;
    }
  ) => {
    const current = systemSettings.customModuleIcons || {};
    const prevMod = current[moduleId] || {};
    updateSystemSettings({
      customModuleIcons: {
        ...current,
        [moduleId]: { ...prevMod, ...patch }
      }
    });
  };

  const resetModuleAppearance = (moduleId: string) => {
    const current = { ...(systemSettings.customModuleIcons || {}) };
    delete current[moduleId];
    updateSystemSettings({ customModuleIcons: current });
    notify(isAr ? 'تمت استعادة أيقونة ولون الموديول الافتراضي' : 'Module icon reset');
  };

  const resetAllModuleIcons = () => {
    updateSystemSettings({ customModuleIcons: {} });
    setEditingModuleId(null);
    notify(isAr ? 'تمت استعادة جميع أيقونات وألوان الموديولات' : 'All module icons reset');
  };

  const installedModulesMeta = useMemo(
    () => SYSTEM_MODULES_META.filter(m => isModuleInstalled(m.id)),
    [isModuleInstalled]
  );

  const customizedIconsCount = useMemo(
    () =>
      installedModulesMeta.filter(m => Boolean(systemSettings.customModuleIcons?.[m.id])).length,
    [installedModulesMeta, systemSettings.customModuleIcons]
  );

  const filteredModules = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    if (!q) return installedModulesMeta;
    return installedModulesMeta.filter(
      m =>
        m.labelAr.toLowerCase().includes(q) ||
        m.labelEn.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q)
    );
  }, [installedModulesMeta, moduleSearch]);

  const activeBgType = systemSettings.systemBackgroundType || 'default';

  const resetDisplayDefaults = () => {
    updateSystemSettings({
      defaultListView: defaultSystemSettings.defaultListView,
      hideQuickHelp: defaultSystemSettings.hideQuickHelp,
      enableAwesomeBar: defaultSystemSettings.enableAwesomeBar,
      appName: defaultSystemSettings.appName,
      appSubtitleAr: defaultSystemSettings.appSubtitleAr,
      appSubtitleEn: defaultSystemSettings.appSubtitleEn,
      systemBackgroundType: defaultSystemSettings.systemBackgroundType,
      systemBackgroundColor: defaultSystemSettings.systemBackgroundColor,
      systemBackgroundGradient: defaultSystemSettings.systemBackgroundGradient,
      systemBackgroundImageUrl: defaultSystemSettings.systemBackgroundImageUrl,
      systemBackgroundOverlayOpacity: defaultSystemSettings.systemBackgroundOverlayOpacity,
      applyBackgroundToLogin: defaultSystemSettings.applyBackgroundToLogin,
      systemLogoUrl: defaultSystemSettings.systemLogoUrl,
      systemLogoSize: defaultSystemSettings.systemLogoSize,
      systemLogoRounded: defaultSystemSettings.systemLogoRounded,
      systemLogoFit: defaultSystemSettings.systemLogoFit,
      showLogoInSidebar: defaultSystemSettings.showLogoInSidebar,
      showLogoInLogin: defaultSystemSettings.showLogoInLogin,
      customModuleIcons: {}
    });
    setEditingModuleId(null);
    notify(isAr ? 'تمت استعادة إعدادات العرض والمظهر الافتراضية' : 'Display defaults restored');
  };

  const previewBgStyle: React.CSSProperties =
    activeBgType === 'color' && systemSettings.systemBackgroundColor
      ? { backgroundColor: systemSettings.systemBackgroundColor }
      : activeBgType === 'gradient' && systemSettings.systemBackgroundGradient
      ? { backgroundImage: systemSettings.systemBackgroundGradient }
      : activeBgType === 'image' && systemSettings.systemBackgroundImageUrl
      ? {
          backgroundImage: `url(${systemSettings.systemBackgroundImageUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }
      : {};

  const inputClass =
    'w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500';

  const sectionTabs: { id: DisplaySection; icon: React.ElementType; ar: string; en: string; count?: number }[] = [
    { id: 'navigation', icon: Monitor, ar: 'القائمة الجانبية والأيقونات', en: 'Navigation Mode' },
    { id: 'branding', icon: Sparkles, ar: 'الهوية والشعار', en: 'Branding & Logo' },
    { id: 'background', icon: Palette, ar: 'خلفية النظام', en: 'Background' },
    {
      id: 'icons',
      icon: LayoutGrid,
      ar: 'أيقونات وألوان الموديولات',
      en: 'Module Icons',
      count: customizedIconsCount > 0 ? customizedIconsCount : undefined
    }
  ];

  return (
    <div className="space-y-4">
      {/* Section Switcher Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto max-w-full">
          {sectionTabs.map(t => {
            const Icon = t.icon;
            const active = activeSection === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveSection(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{isAr ? t.ar : t.en}</span>
                {t.count !== undefined && (
                  <span className={`text-[10px] font-mono tabular-nums ${active ? 'text-indigo-100' : 'text-slate-400'}`}>
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={resetDisplayDefaults}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{isAr ? 'استعادة الافتراضي' : 'Reset Theme'}</span>
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* 1. NAVIGATION MODE (Sidebar vs App Icons) */}
      {activeSection === 'navigation' && (
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-5">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {isAr ? 'اختر طريقة عرض والتنقل داخل النظام' : 'Choose System Navigation Mode'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isAr
                ? 'يمكنك التبديل في أي لحظة بين القائمة الجانبية الثابتة أو شاشة الأيقونات الكاملة'
                : 'Switch anytime between docked Sidebar navigation and centered App Launcher icons'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Sidebar Card with mini wireframe */}
            <button
              type="button"
              onClick={() => {
                setLayoutMode('sidebar', { navigate: false });
                notify(isAr ? 'تم التبديل إلى وضع القائمة الجانبية' : 'Switched to Sidebar layout');
              }}
              className={`p-4 rounded-xl border text-start transition-colors space-y-3 ${
                layoutMode === 'sidebar'
                  ? 'border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/25'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {/* Visual mini wireframe */}
              <div className="h-24 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2 flex gap-2">
                <div className="w-16 rounded bg-slate-800 dark:bg-slate-950 p-1.5 space-y-1.5 shrink-0">
                  <div className="h-2 w-8 rounded bg-indigo-400" />
                  <div className="h-1.5 w-full rounded bg-slate-600" />
                  <div className="h-1.5 w-10 rounded bg-slate-600" />
                  <div className="h-1.5 w-11 rounded bg-slate-600" />
                </div>
                <div className="flex-1 flex flex-col gap-1.5">
                  <div className="h-4 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                  <div className="flex-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2 grid grid-cols-3 gap-1.5">
                    <div className="rounded bg-slate-100 dark:bg-slate-800" />
                    <div className="rounded bg-slate-100 dark:bg-slate-800" />
                    <div className="rounded bg-slate-100 dark:bg-slate-800" />
                  </div>
                </div>
              </div>

              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      layoutMode === 'sidebar'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <PanelLeft className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {isAr ? 'القائمة الجانبية (Sidebar)' : 'Sidebar Navigation'}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isAr ? 'كل الوحدات ظاهرة باستمرار بجانب الشاشة' : 'Modules always visible on the side'}
                    </div>
                  </div>
                </div>
                {layoutMode === 'sidebar' && (
                  <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
                    {isAr ? 'مفعّل' : 'Active'}
                  </span>
                )}
              </div>
            </button>

            {/* Icons Grid Card with mini wireframe */}
            <button
              type="button"
              onClick={() => {
                setLayoutMode('icons', { navigate: false });
                notify(isAr ? 'تم التبديل إلى وضع أيقونات التطبيقات' : 'Switched to App Icons layout');
              }}
              className={`p-4 rounded-xl border text-start transition-colors space-y-3 ${
                layoutMode === 'icons'
                  ? 'border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/25'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {/* Visual mini wireframe */}
              <div className="h-24 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2 flex flex-col gap-1.5">
                <div className="h-4 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                <div className="flex-1 flex items-center justify-center">
                  <div className="grid grid-cols-5 gap-2">
                    {Array.from({ length: 10 }).map((_, i) => (
                      <div
                        key={i}
                        className={`w-5 h-5 rounded-md ${
                          i === 0 ? 'bg-indigo-500' : i === 2 ? 'bg-emerald-500' : i === 4 ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      layoutMode === 'icons'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {isAr ? 'شاشة الأيقونات (App Icons)' : 'App Launcher Icons'}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isAr ? 'مساحة عمل أوسع مع شبكة أيقونات التطبيقات' : 'Full-width workspace with app icon grid'}
                    </div>
                  </div>
                </div>
                {layoutMode === 'icons' && (
                  <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
                    {isAr ? 'مفعّل' : 'Active'}
                  </span>
                )}
              </div>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                {isAr ? 'العرض الافتراضي للقوائم:' : 'Default List View:'}
              </span>
              <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => {
                    updateSystemSettings({ defaultListView: 'table' });
                    notify(isAr ? 'تم تعيين عرض الجداول (Table) كافتراضي' : 'Table view set as default');
                  }}
                  aria-pressed={systemSettings.defaultListView !== 'cards'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    systemSettings.defaultListView !== 'cards'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700/60'
                  }`}
                >
                  <Table2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{isAr ? 'Table (جدول)' : 'Table'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateSystemSettings({ defaultListView: 'cards' });
                    notify(isAr ? 'تم تعيين عرض الأيقونات (Icon) كافتراضي' : 'Icon view set as default');
                  }}
                  aria-pressed={systemSettings.defaultListView === 'cards'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    systemSettings.defaultListView === 'cards'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700/60'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                  <span>{isAr ? 'Icon (أيقونات)' : 'Icons'}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={systemSettings.enableAwesomeBar}
                onChange={e => updateSystemSettings({ enableAwesomeBar: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600"
              />
              <span className="font-semibold">
                {isAr ? 'شريط البحث السريع (Ctrl+K)' : 'Awesome Bar (Ctrl+K)'}
              </span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={Boolean(systemSettings.hideQuickHelp)}
                onChange={e => updateSystemSettings({ hideQuickHelp: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600"
              />
              <span className="font-semibold">
                {isAr ? 'إخفاء تلميحات المساعدة' : 'Hide Quick Help'}
              </span>
            </label>
            </div>
          </div>
        </div>
      )}

      {/* 2. BRANDING & LOGO */}
      {activeSection === 'branding' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {isAr ? 'اسم النظام والشعار الرسمي' : 'System Branding & Logo'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'اسم التطبيق' : 'App Name'}
                </label>
                <input
                  type="text"
                  value={systemSettings.appName || ''}
                  onChange={e => updateSystemSettings({ appName: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'العنوان الفرعي (عربي)' : 'Subtitle (AR)'}
                </label>
                <input
                  type="text"
                  value={systemSettings.appSubtitleAr || ''}
                  onChange={e => updateSystemSettings({ appSubtitleAr: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'العنوان الفرعي (EN)' : 'Subtitle (EN)'}
                </label>
                <input
                  type="text"
                  value={systemSettings.appSubtitleEn || ''}
                  onChange={e => updateSystemSettings({ appSubtitleEn: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isAr ? 'رفع شعار النظام' : 'Upload Logo'}</span>
                </button>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={e => {
                    handleImageUpload(e.target.files?.[0], dataUrl => {
                      updateSystemSettings({ systemLogoUrl: dataUrl });
                      notify(isAr ? 'تم تحديث شعار النظام' : 'Logo updated');
                    });
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                <input
                  type="url"
                  dir="ltr"
                  value={
                    systemSettings.systemLogoUrl?.startsWith('data:')
                      ? ''
                      : systemSettings.systemLogoUrl || ''
                  }
                  onChange={e => updateSystemSettings({ systemLogoUrl: e.target.value })}
                  placeholder={isAr ? 'أو رابط الشعار (URL)...' : 'Or paste logo URL...'}
                  className="flex-1 min-w-[200px] px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />

                {systemSettings.systemLogoUrl && (
                  <button
                    type="button"
                    onClick={() => updateSystemSettings({ systemLogoUrl: '' })}
                    className="inline-flex items-center gap-1 px-2.5 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg text-xs font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إزالة' : 'Remove'}</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
                <select
                  value={systemSettings.systemLogoSize || 'md'}
                  onChange={e =>
                    updateSystemSettings({ systemLogoSize: e.target.value as 'sm' | 'md' | 'lg' })
                  }
                  className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  <option value="sm">{isAr ? 'الحجم: صغير' : 'Size: Small'}</option>
                  <option value="md">{isAr ? 'الحجم: متوسط' : 'Size: Medium'}</option>
                  <option value="lg">{isAr ? 'الحجم: كبير' : 'Size: Large'}</option>
                </select>

                <select
                  value={systemSettings.systemLogoFit || 'contain'}
                  onChange={e =>
                    updateSystemSettings({ systemLogoFit: e.target.value as 'contain' | 'cover' })
                  }
                  className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  <option value="contain">{isAr ? 'الاحتواء: كامل' : 'Fit: Contain'}</option>
                  <option value="cover">{isAr ? 'الاحتواء: ملء الإطار' : 'Fit: Cover'}</option>
                </select>

                <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={Boolean(systemSettings.systemLogoRounded)}
                    onChange={e => updateSystemSettings({ systemLogoRounded: e.target.checked })}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>{isAr ? 'شعار دائري' : 'Rounded'}</span>
                </label>

                <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={systemSettings.showLogoInSidebar !== false}
                    onChange={e => updateSystemSettings({ showLogoInSidebar: e.target.checked })}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>{isAr ? 'بالقائمة الجانبية' : 'Sidebar'}</span>
                </label>

                <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={systemSettings.showLogoInLogin !== false}
                    onChange={e => updateSystemSettings({ showLogoInLogin: e.target.checked })}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>{isAr ? 'بشاشة الدخول' : 'Login'}</span>
                </label>
              </div>
            </div>
          </div>

          {/* Live Brand Preview */}
          <div className="lg:col-span-4 p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {isAr ? 'معاينة فورية للهوية' : 'Live Brand Preview'}
            </div>
            <div className="p-4 rounded-xl bg-slate-900 text-white flex items-center gap-3">
              {systemSettings.systemLogoUrl ? (
                <div
                  className={`bg-white flex items-center justify-center overflow-hidden p-1 shrink-0 ${
                    systemSettings.systemLogoSize === 'sm'
                      ? 'w-9 h-9'
                      : systemSettings.systemLogoSize === 'lg'
                      ? 'w-14 h-14'
                      : 'w-11 h-11'
                  } ${systemSettings.systemLogoRounded ? 'rounded-full' : 'rounded-lg'}`}
                >
                  <img
                    src={systemSettings.systemLogoUrl}
                    alt="System Logo Preview"
                    className={`w-full h-full ${
                      systemSettings.systemLogoFit === 'cover' ? 'object-cover' : 'object-contain'
                    }`}
                  />
                </div>
              ) : (
                <div className="w-11 h-11 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                  <ImageIcon className="w-5 h-5 text-slate-400" />
                </div>
              )}
              <div className="min-w-0">
                <div className="text-sm font-bold truncate">
                  {systemSettings.appName || 'ERP System'}
                </div>
                <div className="text-[11px] text-slate-300 truncate">
                  {(isAr ? systemSettings.appSubtitleAr : systemSettings.appSubtitleEn) ||
                    (isAr ? 'نظام إدارة موارد المؤسسات' : 'Enterprise Resource Planning')}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. BACKGROUND */}
      {activeSection === 'background' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {isAr ? 'خلفية مساحة العمل وشاشة الدخول' : 'Workspace & Login Background'}
            </h3>

            <div className="flex flex-wrap gap-2">
              {[
                { id: 'default' as const, labelAr: 'الافتراضية النظيفة', labelEn: 'Default Clean' },
                { id: 'color' as const, labelAr: 'لون مخصص', labelEn: 'Solid Color' },
                { id: 'gradient' as const, labelAr: 'تدرج لوني', labelEn: 'Gradient' },
                { id: 'image' as const, labelAr: 'صورة خلفية', labelEn: 'Background Image' }
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateSystemSettings({ systemBackgroundType: opt.id })}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                    activeBgType === opt.id
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {isAr ? opt.labelAr : opt.labelEn}
                </button>
              ))}
            </div>

            {activeBgType === 'color' && (
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {BACKGROUND_COLOR_PRESETS.map(p => (
                  <button
                    key={p.hex}
                    type="button"
                    onClick={() => updateSystemSettings({ systemBackgroundColor: p.hex })}
                    title={isAr ? p.nameAr : p.nameEn}
                    className={`w-9 h-9 rounded-lg border-2 transition-transform hover:scale-105 ${
                      systemSettings.systemBackgroundColor === p.hex
                        ? 'border-indigo-600 ring-2 ring-indigo-300'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                    style={{ backgroundColor: p.hex }}
                  />
                ))}
                <input
                  type="color"
                  value={systemSettings.systemBackgroundColor || '#f8fafc'}
                  onChange={e => updateSystemSettings({ systemBackgroundColor: e.target.value })}
                  className="w-10 h-9 rounded cursor-pointer border border-slate-200 dark:border-slate-700"
                />
              </div>
            )}

            {activeBgType === 'gradient' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                {BACKGROUND_GRADIENT_PRESETS.map(g => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => updateSystemSettings({ systemBackgroundGradient: g.css })}
                    className={`p-2 rounded-xl border text-center transition-colors ${
                      systemSettings.systemBackgroundGradient === g.css
                        ? 'border-indigo-600 ring-2 ring-indigo-300'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div
                      className="h-11 rounded-lg mb-1.5 border border-black/5"
                      style={{ backgroundImage: g.css }}
                    />
                    <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      {isAr ? g.nameAr : g.nameEn}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {activeBgType === 'image' && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => bgInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isAr ? 'رفع صورة خلفية' : 'Upload Image'}</span>
                </button>
                <input
                  ref={bgInputRef}
                  type="file"
                  accept="image/*"
                  onChange={e => {
                    handleImageUpload(e.target.files?.[0], dataUrl => {
                      updateSystemSettings({ systemBackgroundImageUrl: dataUrl });
                      notify(isAr ? 'تم تعيين صورة الخلفية' : 'Background updated');
                    });
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <input
                  type="url"
                  dir="ltr"
                  value={
                    systemSettings.systemBackgroundImageUrl?.startsWith('data:')
                      ? ''
                      : systemSettings.systemBackgroundImageUrl || ''
                  }
                  onChange={e => updateSystemSettings({ systemBackgroundImageUrl: e.target.value })}
                  placeholder={isAr ? 'أو رابط الصورة (URL)...' : 'Or image URL...'}
                  className="flex-1 min-w-[200px] px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
                {systemSettings.systemBackgroundImageUrl && (
                  <button
                    type="button"
                    onClick={() => updateSystemSettings({ systemBackgroundImageUrl: '' })}
                    className="inline-flex items-center gap-1 px-2.5 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg text-xs font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إزالة' : 'Clear'}</span>
                  </button>
                )}
                <div className="w-full flex items-center gap-3 text-xs text-slate-700 dark:text-slate-300 pt-1">
                  <span>{isAr ? 'شفافية الطبقة العلوية:' : 'Overlay Opacity:'}</span>
                  <input
                    type="range"
                    min={0}
                    max={85}
                    value={systemSettings.systemBackgroundOverlayOpacity ?? 35}
                    onChange={e =>
                      updateSystemSettings({ systemBackgroundOverlayOpacity: Number(e.target.value) })
                    }
                    className="flex-1 max-w-xs"
                  />
                  <span className="font-mono tabular-nums">
                    {systemSettings.systemBackgroundOverlayOpacity ?? 35}%
                  </span>
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={systemSettings.applyBackgroundToLogin !== false}
                  onChange={e => updateSystemSettings({ applyBackgroundToLogin: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                />
                <span className="font-semibold">
                  {isAr ? 'تطبيق نفس الخلفية على شاشة تسجيل الدخول' : 'Apply same background to Login Screen'}
                </span>
              </label>
            </div>
          </div>

          {/* Live Background Preview */}
          <div className="lg:col-span-4 p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {isAr ? 'معاينة الخلفية' : 'Background Preview'}
            </div>
            <div
              style={previewBgStyle}
              className="relative h-40 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 overflow-hidden flex items-center justify-center p-4"
            >
              {activeBgType === 'image' && systemSettings.systemBackgroundImageUrl && (
                <div
                  className="absolute inset-0 bg-white dark:bg-slate-950"
                  style={{ opacity: (systemSettings.systemBackgroundOverlayOpacity ?? 35) / 100 }}
                />
              )}
              <div className="relative z-10 px-4 py-3 rounded-lg bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700 shadow-sm text-center">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {systemSettings.appName || 'ERP System'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {isAr ? 'بطاقة نموذجية فوق الخلفية' : 'Sample card preview'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. MODULE ICONS & COLORS */}
      {activeSection === 'icons' && (
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isAr ? 'تخصيص أيقونات وألوان الموديولات' : 'Module Icons & Colors'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {isAr
                  ? `${customizedIconsCount} موديول بأيقونة أو لون مخصص · تظهر التعديلات فوراً في شاشة الأيقونات والتطبيقات`
                  : `${customizedIconsCount} customized · changes reflect immediately`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 start-2.5 text-slate-400" />
                <input
                  type="text"
                  value={moduleSearch}
                  onChange={e => setModuleSearch(e.target.value)}
                  placeholder={isAr ? 'بحث في الموديولات...' : 'Filter modules...'}
                  className="ps-8 pe-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              {customizedIconsCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllModuleIcons}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'استعادة الكل' : 'Reset All'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredModules.map(mod => {
              const tile = getModuleTileAppearance(
                mod.id,
                mod.defaultTileClass,
                systemSettings.customModuleIcons
              );
              const fallbackOpt =
                AVAILABLE_MODULE_ICONS.find(i => i.key === mod.defaultIconKey) || AVAILABLE_MODULE_ICONS[0];
              const isEditing = editingModuleId === mod.id;
              const override = systemSettings.customModuleIcons?.[mod.id];
              const hasOverride = Boolean(override);

              return (
                <div
                  key={mod.id}
                  className={`p-3 rounded-xl border space-y-2.5 ${
                    hasOverride
                      ? 'border-indigo-300 dark:border-indigo-800 bg-indigo-50/25 dark:bg-indigo-950/15'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        style={tile.style}
                        className={`w-10 h-10 rounded-xl ${tile.className} flex items-center justify-center shrink-0 overflow-hidden`}
                      >
                        <ModuleIconRenderer
                          moduleId={mod.id}
                          fallbackIcon={fallbackOpt.icon}
                          customModuleIcons={systemSettings.customModuleIcons}
                          className="w-5 h-5"
                          imageClassName="w-full h-full object-contain p-1.5"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                          {isAr ? mod.labelAr : mod.labelEn}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {hasOverride ? (isAr ? 'مخصص' : 'Customized') : isAr ? 'الافتراضي' : 'Default'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingModuleId(isEditing ? null : mod.id)}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400"
                      >
                        {isEditing ? (isAr ? 'إغلاق' : 'Close') : isAr ? 'تخصيص' : 'Edit'}
                      </button>
                      {hasOverride && (
                        <button
                          type="button"
                          onClick={() => resetModuleAppearance(mod.id)}
                          title={isAr ? 'استعادة الافتراضي' : 'Reset'}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 space-y-2.5">
                      <div>
                        <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isAr ? 'لون البطاقة' : 'Tile Color'}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {TILE_COLOR_PRESETS.map(c => (
                            <button
                              key={c.key}
                              type="button"
                              onClick={() => updateModuleAppearance(mod.id, { tileColor: c.key })}
                              title={isAr ? c.labelAr : c.labelEn}
                              className={`w-6 h-6 rounded-md border ${
                                override?.tileColor === c.key
                                  ? 'border-slate-900 dark:border-white ring-2 ring-indigo-400'
                                  : 'border-transparent'
                              }`}
                              style={{ backgroundColor: c.hex }}
                            />
                          ))}
                          <label
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[10px] font-semibold cursor-pointer ${
                              override?.tileColor === 'custom'
                                ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <input
                              type="color"
                              value={override?.customColorHex || '#4f46e5'}
                              onChange={e =>
                                updateModuleAppearance(mod.id, {
                                  tileColor: 'custom',
                                  customColorHex: e.target.value
                                })
                              }
                              className="w-4 h-4 rounded border-0 p-0 bg-transparent cursor-pointer"
                            />
                            <span>{isAr ? 'مخصص' : 'Hex'}</span>
                          </label>
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isAr ? 'الأيقونة' : 'Icon'}
                        </div>
                        <div className="grid grid-cols-7 gap-1 max-h-28 overflow-y-auto p-1.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                          {AVAILABLE_MODULE_ICONS.map(ic => {
                            const Ic = ic.icon;
                            const selected =
                              override?.iconKey === ic.key && !override?.customImageUrl;
                            return (
                              <button
                                key={ic.key}
                                type="button"
                                onClick={() =>
                                  updateModuleAppearance(mod.id, {
                                    iconKey: ic.key,
                                    customImageUrl: undefined
                                  })
                                }
                                title={isAr ? ic.labelAr : ic.labelEn}
                                className={`p-1.5 rounded flex items-center justify-center ${
                                  selected
                                    ? 'bg-indigo-600 text-white'
                                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                              >
                                <Ic className="w-3.5 h-3.5" />
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => modIconInputRef.current?.click()}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                        >
                          <Upload className="w-3 h-3" />
                          <span>{isAr ? 'رفع صورة مخصصة' : 'Upload image'}</span>
                        </button>
                        {override?.customImageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              updateModuleAppearance(mod.id, { customImageUrl: undefined })
                            }
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>{isAr ? 'إزالة الصورة' : 'Clear'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <input
            ref={modIconInputRef}
            type="file"
            accept="image/*"
            onChange={e => {
              const targetModId = editingModuleId;
              handleImageUpload(e.target.files?.[0], dataUrl => {
                if (targetModId) {
                  updateModuleAppearance(targetModId, { customImageUrl: dataUrl });
                  notify(isAr ? 'تم رفع أيقونة الموديول' : 'Custom icon uploaded');
                }
              });
              e.target.value = '';
            }}
            className="hidden"
          />
        </div>
      )}
    </div>
  );
};
