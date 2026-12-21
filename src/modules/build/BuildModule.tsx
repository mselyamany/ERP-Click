import React, { useMemo, useRef, useState } from 'react';
import { useErp, BuildSubTab } from '../../context/ErpContext';
import { ModuleSubTabsBar } from '../../components/Common/ModuleSubTabsBar';
import {
  BUILD_DOCTYPES,
  DOCTYPE_MODULE_MAP,
  PRINT_DOCTYPES,
  REPORT_SOURCE_MODULE_MAP
} from '../../utils/buildMetadata';
import { InstalledAppsTab } from './InstalledAppsTab';
import { PrintFormatsTab } from './PrintFormatsTab';
import { DocTypesTab } from './DocTypesTab';
import { CustomReportsTab } from './CustomReportsTab';
import { BackendScriptsTab } from './BackendScriptsTab';
import { TranslationsTab } from './TranslationsTab';
import { DisplayFormattingTab } from './DisplayFormattingTab';
import { DataImportExportModule } from '../data-import';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Code2,
  Download,
  FileSpreadsheet,
  Languages,
  Layers,
  LayoutGrid,
  Monitor,
  Printer,
  Upload
} from 'lucide-react';

export const BuildModule: React.FC = () => {
  const {
    buildSubTab,
    setBuildSubTab,
    exportBuildBundleJSON,
    importBuildBundleJSON,
    installedModules,
    isModuleInstalled,
    printFormats,
    doctypeCustomizations,
    customReports,
    buildScripts,
    customTranslations,
    language
  } = useErp();

  const isAr = language === 'ar';
  const bundleFileRef = useRef<HTMLInputElement>(null);
  const [bundleNotice, setBundleNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const installedPrintFormatsCount = useMemo(() => {
    const allowedDocTypes = new Set(
      PRINT_DOCTYPES.filter(d => isModuleInstalled(d.moduleKey)).map(d => d.docType)
    );
    return printFormats.filter(pf => allowedDocTypes.has(pf.docType)).length;
  }, [printFormats, isModuleInstalled]);

  const installedCustomFieldsCount = useMemo(() => {
    const allowedKeys = new Set(
      BUILD_DOCTYPES.filter(d => isModuleInstalled(DOCTYPE_MODULE_MAP[d.key])).map(d => d.key)
    );
    return doctypeCustomizations
      .filter(doc => allowedKeys.has(doc.docType))
      .reduce((acc, doc) => acc + doc.customFields.length, 0);
  }, [doctypeCustomizations, isModuleInstalled]);

  const installedReportsCount = useMemo(
    () =>
      customReports.filter(rep => {
        const modKey = REPORT_SOURCE_MODULE_MAP[rep.source];
        return !modKey || isModuleInstalled(modKey);
      }).length,
    [customReports, isModuleInstalled]
  );

  const installedActiveScriptsCount = useMemo(
    () =>
      buildScripts.filter(s => {
        if (!s.isActive) return false;
        const modKey = DOCTYPE_MODULE_MAP[s.docType];
        return !modKey || isModuleInstalled(modKey);
      }).length,
    [buildScripts, isModuleInstalled]
  );

  const customizedTranslationsCount = useMemo(
    () =>
      customTranslations.filter(
        t => Boolean((t.targetAr || '').trim() || (t.targetEn || '').trim()) || t.isCustom
      ).length,
    [customTranslations]
  );

  const handleImportBundle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importBuildBundleJSON(String(reader.result || ''));
      setBundleNotice({
        ok,
        text: ok
          ? isAr
            ? 'تم استيراد حزمة التخصيصات بنجاح'
            : 'Customization bundle imported'
          : isAr
          ? 'تعذر قراءة ملف الحزمة — تأكد أنه ملف JSON صحيح'
          : 'Invalid bundle JSON file'
      });
      setTimeout(() => setBundleNotice(null), 3500);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* Standard Module Icon Tabs Bar (matching all other ERP modules) */}
      <ModuleSubTabsBar<BuildSubTab>
        activeId={buildSubTab}
        onSelect={setBuildSubTab}
        items={[
          {
            id: 'installed_apps',
            label: isAr ? 'التطبيقات المثبتة' : 'Installed Apps',
            icon: LayoutGrid,
            count: installedModules.length
          },
          {
            id: 'print_formats',
            label: isAr ? 'نماذج الطباعة' : 'Print Formats',
            icon: Printer,
            count: installedPrintFormatsCount
          },
          {
            id: 'doctypes',
            label: isAr ? 'الحقول والنماذج' : 'DocTypes & Fields',
            icon: Layers,
            count: installedCustomFieldsCount > 0 ? installedCustomFieldsCount : undefined
          },
          {
            id: 'reports',
            label: isAr ? 'منشئ التقارير' : 'Report Builder',
            icon: BarChart3,
            count: installedReportsCount > 0 ? installedReportsCount : undefined
          },
          {
            id: 'scripts',
            label: isAr ? 'قواعد الخلفية' : 'Backend Scripts',
            icon: Code2,
            count: installedActiveScriptsCount > 0 ? installedActiveScriptsCount : undefined
          },
          {
            id: 'translations',
            label: isAr ? 'الترجمة والمصطلحات' : 'Translations',
            icon: Languages,
            count: customizedTranslationsCount > 0 ? customizedTranslationsCount : undefined
          },
          {
            id: 'display_formatting',
            label: isAr ? 'العرض والتنسيق' : 'Display & Formatting',
            icon: Monitor
          },
          {
            id: 'data_transfer',
            label: isAr ? 'نقل البيانات' : 'Data Transfer',
            icon: FileSpreadsheet
          }
        ]}
        actions={
          <>
            <button
              type="button"
              onClick={exportBuildBundleJSON}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isAr ? 'تصدير التخصيصات' : 'Export Bundle'}</span>
            </button>

            <button
              type="button"
              onClick={() => bundleFileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200/80 dark:border-indigo-800/70 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isAr ? 'استيراد حزمة' : 'Import'}</span>
            </button>
            <input
              ref={bundleFileRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportBundle}
              className="hidden"
            />
          </>
        }
      />

      {bundleNotice && (
        <div
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-xs font-semibold ${
            bundleNotice.ok
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
          }`}
        >
          {bundleNotice.ok ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{bundleNotice.text}</span>
        </div>
      )}

      {/* Active Workspace */}
      <div>
        {buildSubTab === 'installed_apps' && <InstalledAppsTab />}
        {buildSubTab === 'print_formats' && <PrintFormatsTab />}
        {buildSubTab === 'doctypes' && <DocTypesTab />}
        {buildSubTab === 'reports' && <CustomReportsTab />}
        {buildSubTab === 'scripts' && <BackendScriptsTab />}
        {buildSubTab === 'translations' && <TranslationsTab />}
        {buildSubTab === 'display_formatting' && <DisplayFormattingTab />}
        {buildSubTab === 'data_transfer' && <DataImportExportModule />}
      </div>
    </div>
  );
};
