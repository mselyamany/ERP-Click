import React, { useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  INSTALLABLE_MODULES_CATALOG,
  InstallableModuleCatalogItem
} from '../../utils/companyDomains';
import {
  AVAILABLE_MODULE_ICONS,
  ModuleIconRenderer,
  SYSTEM_MODULES_META,
  getModuleTileAppearance
} from '../../utils/moduleIcons';
import {
  CheckCircle2,
  Download,
  PackageCheck,
  RotateCcw,
  Search,
  Trash2,
  X
} from 'lucide-react';

type CategoryFilter = 'all' | InstallableModuleCatalogItem['category'];
type InstallStateFilter = 'all' | 'installed' | 'available';

const CATEGORY_LABELS: Record<InstallableModuleCatalogItem['category'], { ar: string; en: string }> = {
  core: { ar: 'أساسي', en: 'Core' },
  operations: { ar: 'العمليات والتجارة', en: 'Operations' },
  hr_services: { ar: 'الموارد والخدمات', en: 'HR & Services' },
  integrations: { ar: 'التكامل والربط', en: 'Integrations' }
};

export const InstalledAppsTab: React.FC = () => {
  const {
    installedModules,
    isModuleInstalled,
    installAppModule,
    uninstallAppModule,
    resetInstalledAppModules,
    systemSettings,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [installFilter, setInstallFilter] = useState<InstallStateFilter>('all');
  const [statusMessage, setStatusMessage] = useState('');

  const installedCount = INSTALLABLE_MODULES_CATALOG.filter(
    item => isModuleInstalled(item.id) || installedModules.includes(item.id)
  ).length;

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return INSTALLABLE_MODULES_CATALOG.filter(item => {
      const installed = isModuleInstalled(item.id) || installedModules.includes(item.id);
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (installFilter === 'installed' && !installed) return false;
      if (installFilter === 'available' && installed) return false;
      if (!q) return true;
      return (
        item.labelAr.toLowerCase().includes(q) ||
        item.labelEn.toLowerCase().includes(q) ||
        item.descAr.toLowerCase().includes(q) ||
        item.descEn.toLowerCase().includes(q) ||
        item.featuresAr.some(f => f.toLowerCase().includes(q)) ||
        item.featuresEn.some(f => f.toLowerCase().includes(q))
      );
    });
  }, [search, categoryFilter, installFilter, installedModules, isModuleInstalled]);

  const categoryTabs: { id: CategoryFilter; ar: string; en: string; count: number }[] = [
    { id: 'all', ar: 'الكل', en: 'All', count: INSTALLABLE_MODULES_CATALOG.length },
    { id: 'core', ar: 'أساسي', en: 'Core', count: INSTALLABLE_MODULES_CATALOG.filter(i => i.category === 'core').length },
    {
      id: 'operations',
      ar: 'العمليات والتجارة',
      en: 'Operations',
      count: INSTALLABLE_MODULES_CATALOG.filter(i => i.category === 'operations').length
    },
    {
      id: 'hr_services',
      ar: 'الموارد والخدمات',
      en: 'HR & Services',
      count: INSTALLABLE_MODULES_CATALOG.filter(i => i.category === 'hr_services').length
    },
    {
      id: 'integrations',
      ar: 'التكامل والربط',
      en: 'Integrations',
      count: INSTALLABLE_MODULES_CATALOG.filter(i => i.category === 'integrations').length
    }
  ];

  const notify = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(''), 2800);
  };

  return (
    <div className="space-y-4">
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 start-3 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={isAr ? 'ابحث في التطبيقات والمزايا...' : 'Search apps...'}
                className="w-full ps-8 pe-8 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="p-0.5 text-slate-400 hover:text-slate-600 absolute top-1/2 -translate-y-1/2 end-2"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
              {[
                { id: 'all' as const, ar: `الكل (${INSTALLABLE_MODULES_CATALOG.length})`, en: `All` },
                { id: 'installed' as const, ar: `مثبّتة (${installedCount})`, en: `Installed (${installedCount})` },
                {
                  id: 'available' as const,
                  ar: `غير مثبّتة (${INSTALLABLE_MODULES_CATALOG.length - installedCount})`,
                  en: `Available`
                }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setInstallFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap tabular-nums ${
                    installFilter === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {isAr ? tab.ar : tab.en}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              resetInstalledAppModules();
              notify(isAr ? 'تمت استعادة التطبيقات الافتراضية بنجاح' : 'Default apps restored');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isAr ? 'استعادة الافتراضي' : 'Reset Defaults'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-slate-100 dark:border-slate-800 pb-1">
          {categoryTabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                categoryFilter === tab.id
                  ? 'bg-slate-900 dark:bg-indigo-600 text-white border-slate-900 dark:border-indigo-600'
                  : 'bg-slate-50/70 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
              }`}
            >
              <span>{isAr ? tab.ar : tab.en}</span>
              <span className="text-[10px] font-mono tabular-nums opacity-70">{tab.count}</span>
            </button>
          ))}
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {filteredCatalog.length === 0 ? (
        <div className="p-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-center text-xs text-slate-500 dark:text-slate-400">
          {isAr ? 'لا توجد تطبيقات مطابقة للفلتر أو البحث الحالي' : 'No matching apps found'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCatalog.map(mod => {
            const installed = isModuleInstalled(mod.id) || installedModules.includes(mod.id);
            const features = isAr ? mod.featuresAr : mod.featuresEn;
            const cat = CATEGORY_LABELS[mod.category];
            const tile = getModuleTileAppearance(
              mod.id,
              mod.tileClass,
              systemSettings.customModuleIcons
            );
            const modMeta = SYSTEM_MODULES_META.find(m => m.id === mod.id);
            const fallbackOpt = AVAILABLE_MODULE_ICONS.find(i =>
              modMeta
                ? i.key === modMeta.defaultIconKey
                : mod.id === 'wa_pilot'
                ? i.key === 'WhatsAppIcon'
                : mod.id === 'zatca'
                ? i.key === 'QrCode'
                : mod.id === 'ai'
                ? i.key === 'Bot'
                : false
            );

            return (
              <div
                key={mod.id}
                className={`p-4 bg-white dark:bg-slate-900 border rounded-xl flex flex-col justify-between gap-4 transition-colors ${
                  installed
                    ? 'border-slate-200 dark:border-slate-700'
                    : 'border-slate-200/70 dark:border-slate-800/80 opacity-85'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      style={tile.style}
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 overflow-hidden ${tile.className}`}
                    >
                      <ModuleIconRenderer
                        moduleId={mod.id}
                        fallbackIcon={fallbackOpt?.icon || PackageCheck}
                        customModuleIcons={systemSettings.customModuleIcons}
                        className="w-5 h-5"
                        imageClassName="w-full h-full object-contain p-1.5"
                      />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {isAr ? mod.labelAr : mod.labelEn}
                      </h4>
                      <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        <span>{isAr ? cat.ar : cat.en}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            installed
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : 'text-slate-400'
                          }
                        >
                          {installed ? (isAr ? 'مثبّت' : 'Installed') : isAr ? 'غير مثبّت' : 'Available'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {isAr ? mod.descAr : mod.descEn}
                  </p>

                  {features && features.length > 0 && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {features.slice(0, 4).join(' · ')}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">
                    {mod.isDefaultInstalled
                      ? isAr
                        ? 'مفعّل افتراضياً'
                        : 'Default App'
                      : isAr
                      ? 'تطبيق إضافي'
                      : 'Optional App'}
                  </span>

                  {installed ? (
                    <button
                      type="button"
                      onClick={() => {
                        uninstallAppModule(mod.id);
                        notify(isAr ? `تم إلغاء تثبيت «${mod.labelAr}»` : `Uninstalled ${mod.labelEn}`);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'إلغاء التثبيت' : 'Uninstall'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        installAppModule(mod.id);
                        notify(isAr ? `تم تثبيت «${mod.labelAr}» بنجاح` : `Installed ${mod.labelEn}`);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تثبيت وتفعيل' : 'Install'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
