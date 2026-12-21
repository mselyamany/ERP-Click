import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { CustomTranslationEntry } from '../../types/erp';
import {
  mergeBuiltInAndCustomTranslations,
  TRANSLATION_MODULES
} from '../../utils/systemTranslations';
import {
  CheckCheck,
  CheckCircle2,
  Download,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Upload,
  X
} from 'lucide-react';

type TranslationViewFilter = 'all' | 'modified' | 'dirty';

export const TranslationsTab: React.FC = () => {
  const {
    customTranslations,
    upsertCustomTranslation,
    addManualTranslation,
    deleteCustomTranslation,
    resetCustomTranslation,
    resetAllCustomTranslations,
    importCustomTranslations,
    isModuleInstalled,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [search, setSearch] = useState('');
  const [selectedModule, setSelectedModule] = useState('all');
  const [viewFilter, setViewFilter] = useState<TranslationViewFilter>('all');
  const [draftEdits, setDraftEdits] = useState<
    Record<string, { targetAr: string; targetEn: string; matchMode: 'exact' | 'contains' }>
  >({});
  const [notice, setNotice] = useState('');

  // Manual entry modal
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newModule, setNewModule] = useState('custom');
  const [newSourceAr, setNewSourceAr] = useState('');
  const [newSourceEn, setNewSourceEn] = useState('');
  const [newTargetAr, setNewTargetAr] = useState('');
  const [newTargetEn, setNewTargetEn] = useState('');
  const [newMatchMode, setNewMatchMode] = useState<'exact' | 'contains'>('exact');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const notify = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2600);
  };

  const SYSTEM_TRANSLATION_KEYS = useMemo(
    () => new Set(['all', 'common', 'navigation', 'dashboard', 'users', 'settings', 'build', 'custom']),
    []
  );

  const isTranslationModuleAllowed = (modKey: string) =>
    SYSTEM_TRANSLATION_KEYS.has(modKey) || isModuleInstalled(modKey);

  const installedTranslationModules = useMemo(
    () => TRANSLATION_MODULES.filter(m => isTranslationModuleAllowed(m.key)),
    [SYSTEM_TRANSLATION_KEYS, isModuleInstalled]
  );

  useEffect(() => {
    if (selectedModule !== 'all' && !isTranslationModuleAllowed(selectedModule)) {
      setSelectedModule('all');
    }
  }, [selectedModule, isModuleInstalled]);

  const mergedRows = useMemo(
    () =>
      mergeBuiltInAndCustomTranslations(customTranslations).filter(r =>
        isTranslationModuleAllowed(r.module)
      ),
    [customTranslations, SYSTEM_TRANSLATION_KEYS, isModuleInstalled]
  );

  const moduleCounts = useMemo(() => {
    const counts: Record<string, number> = { all: mergedRows.length };
    mergedRows.forEach(r => {
      counts[r.module] = (counts[r.module] || 0) + 1;
    });
    return counts;
  }, [mergedRows]);

  const isRowDirty = (row: CustomTranslationEntry) => {
    const d = draftEdits[row.id];
    if (!d) return false;
    return (
      d.targetAr !== (row.targetAr || '') ||
      d.targetEn !== (row.targetEn || '') ||
      d.matchMode !== (row.matchMode || 'exact')
    );
  };

  const dirtyRows = useMemo(
    () => mergedRows.filter(row => isRowDirty(row)),
    [mergedRows, draftEdits]
  );

  const modifiedCount = useMemo(
    () =>
      customTranslations.filter(
        t => Boolean((t.targetAr || '').trim() || (t.targetEn || '').trim()) || t.isCustom
      ).length,
    [customTranslations]
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mergedRows.filter(row => {
      if (selectedModule !== 'all' && row.module !== selectedModule) return false;
      const hasOverride = Boolean((row.targetAr || '').trim() || (row.targetEn || '').trim());
      if (viewFilter === 'modified' && !hasOverride && !row.isCustom) return false;
      if (viewFilter === 'dirty' && !isRowDirty(row)) return false;
      if (!q) return true;
      return (
        row.sourceAr.toLowerCase().includes(q) ||
        row.sourceEn.toLowerCase().includes(q) ||
        (row.targetAr || '').toLowerCase().includes(q) ||
        (row.targetEn || '').toLowerCase().includes(q)
      );
    });
  }, [mergedRows, selectedModule, viewFilter, search, draftEdits]);

  const getDraft = (row: CustomTranslationEntry) => {
    return (
      draftEdits[row.id] || {
        targetAr: row.targetAr || '',
        targetEn: row.targetEn || '',
        matchMode: row.matchMode || 'exact'
      }
    );
  };

  const updateDraft = (
    row: CustomTranslationEntry,
    patch: Partial<{ targetAr: string; targetEn: string; matchMode: 'exact' | 'contains' }>
  ) => {
    const curr = getDraft(row);
    setDraftEdits(prev => ({
      ...prev,
      [row.id]: { ...curr, ...patch }
    }));
  };

  const saveRow = (row: CustomTranslationEntry) => {
    const draft = getDraft(row);
    upsertCustomTranslation({
      ...row,
      targetAr: draft.targetAr.trim(),
      targetEn: draft.targetEn.trim(),
      matchMode: draft.matchMode
    });
    setDraftEdits(prev => {
      const next = { ...prev };
      delete next[row.id];
      return next;
    });
    notify(isAr ? 'تم حفظ المصطلح وتطبيقه فوراً' : 'Translation saved');
  };

  const saveAllDirty = () => {
    if (dirtyRows.length === 0) return;
    dirtyRows.forEach(row => {
      const draft = getDraft(row);
      upsertCustomTranslation({
        ...row,
        targetAr: draft.targetAr.trim(),
        targetEn: draft.targetEn.trim(),
        matchMode: draft.matchMode
      });
    });
    const count = dirtyRows.length;
    setDraftEdits({});
    notify(
      isAr
        ? `تم حفظ ${count} تعديل ترجمة وتطبيقه على النظام`
        : `Saved ${count} changes`
    );
  };

  const handleExport = () => {
    const json = JSON.stringify(customTranslations, null, 2);
    const uri = 'data:text/json;charset=utf-8,' + encodeURIComponent(json);
    const link = document.createElement('a');
    link.href = uri;
    link.download = `erp_translations_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '[]'));
        if (Array.isArray(parsed)) {
          importCustomTranslations(parsed);
          setDraftEdits({});
          notify(isAr ? `تم استيراد ${parsed.length} بند ترجمة` : `Imported ${parsed.length} entries`);
        }
      } catch {
        notify(isAr ? 'ملف JSON غير صالح' : 'Invalid JSON file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSourceAr.trim() && !newSourceEn.trim()) return;
    addManualTranslation({
      module: newModule,
      sourceAr: newSourceAr.trim() || newSourceEn.trim(),
      sourceEn: newSourceEn.trim() || newSourceAr.trim(),
      targetAr: newTargetAr.trim(),
      targetEn: newTargetEn.trim(),
      matchMode: newMatchMode
    });
    setNewSourceAr('');
    setNewSourceEn('');
    setNewTargetAr('');
    setNewTargetEn('');
    setIsAddOpen(false);
    notify(isAr ? 'تمت إضافة المصطلح المخصص' : 'Custom term added');
  };

  const inputClass =
    'w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500';

  return (
    <div className="space-y-4">
      {/* Toolbar & Module Filter Bar */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 start-3 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={isAr ? 'ابحث في المصطلح الأصلي أو البديل...' : 'Search source or override...'}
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
                { id: 'all' as const, ar: `الكل (${mergedRows.length})`, en: `All (${mergedRows.length})` },
                { id: 'modified' as const, ar: `المعدّلة (${modifiedCount})`, en: `Modified (${modifiedCount})` },
                ...(dirtyRows.length > 0
                  ? [{ id: 'dirty' as const, ar: `غير محفوظة (${dirtyRows.length})`, en: `Unsaved (${dirtyRows.length})` }]
                  : [])
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap tabular-nums ${
                    viewFilter === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {isAr ? tab.ar : tab.en}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isAr ? 'تصدير' : 'Export'}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isAr ? 'استيراد' : 'Import'}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            {modifiedCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  resetAllCustomTranslations();
                  setDraftEdits({});
                  notify(isAr ? 'تمت استعادة جميع الترجمات الافتراضية' : 'All translations reset');
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-semibold rounded-lg whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isAr ? 'إعادة الكل' : 'Reset All'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? 'مصطلح يدوي' : 'Add Term'}</span>
            </button>
          </div>
        </div>

        {/* Wrapped Category Chips (all visible at once) */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-slate-100 dark:border-slate-800">
          {installedTranslationModules.map(m => {
            const active = selectedModule === m.key;
            const cnt = moduleCounts[m.key] || 0;
            if (m.key !== 'all' && cnt === 0) return null;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setSelectedModule(m.key)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-slate-900 dark:bg-indigo-600 text-white border-slate-900 dark:border-indigo-600'
                    : 'bg-slate-50/70 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                <span>{isAr ? m.labelAr : m.labelEn}</span>
                <span className="text-[10px] font-mono tabular-nums opacity-70">{cnt}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sticky Pending Changes Bar */}
      {dirtyRows.length > 0 && (
        <div className="sticky top-2 z-20 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-indigo-950 border border-slate-800 dark:border-indigo-700 text-white shadow-lg flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold tabular-nums">
            {isAr
              ? `لديك ${dirtyRows.length} تعديلات بانتظار الحفظ (يمكنك أيضاً الضغط على Enter داخل أي حقل)`
              : `${dirtyRows.length} unsaved changes (press Enter in any input to save a row)`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDraftEdits({})}
              className="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white font-semibold"
            >
              {isAr ? 'تجاهل' : 'Discard'}
            </button>
            <button
              type="button"
              onClick={saveAllDirty}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-600 text-white font-semibold"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>
                {isAr ? `حفظ الكل (${dirtyRows.length})` : `Save All (${dirtyRows.length})`}
              </span>
            </button>
          </div>
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Clean High-Density Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-2.5 text-start font-semibold">{isAr ? 'المصطلح الأصلي' : 'Source Term'}</th>
                <th className="px-3 py-2.5 text-start font-semibold">{isAr ? 'البديل العربي' : 'Override (AR)'}</th>
                <th className="px-3 py-2.5 text-start font-semibold">{isAr ? 'البديل الإنجليزي' : 'Override (EN)'}</th>
                <th className="px-3 py-2.5 text-start font-semibold">{isAr ? 'المطابقة' : 'Match'}</th>
                <th className="px-3 py-2.5 text-center font-semibold">{isAr ? 'إجراء' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filteredRows.map(row => {
                const draft = getDraft(row);
                const isModified = Boolean(
                  (row.targetAr || '').trim() || (row.targetEn || '').trim()
                );
                const dirty = isRowDirty(row);
                return (
                  <tr
                    key={row.id}
                    className={
                      dirty
                        ? 'bg-amber-50/50 dark:bg-amber-950/20'
                        : isModified
                        ? 'bg-indigo-50/25 dark:bg-indigo-950/15'
                        : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/20'
                    }
                  >
                    <td className="px-4 py-2.5 min-w-[200px]">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {row.sourceAr}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <span dir="ltr">{row.sourceEn}</span>
                        {dirty ? (
                          <span className="text-amber-600 dark:text-amber-400 font-semibold">
                            · {isAr ? 'غير محفوظ' : 'unsaved'}
                          </span>
                        ) : row.isCustom ? (
                          <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                            · {isAr ? 'يدوي' : 'custom'}
                          </span>
                        ) : isModified ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                            · {isAr ? 'معدّل' : 'modified'}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={draft.targetAr}
                        onChange={e => updateDraft(row, { targetAr: e.target.value })}
                        onKeyDown={e => {
                          if (e.key === 'Enter') saveRow(row);
                        }}
                        placeholder={row.sourceAr}
                        className="w-full min-w-[150px] px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        dir="ltr"
                        value={draft.targetEn}
                        onChange={e => updateDraft(row, { targetEn: e.target.value })}
                        onKeyDown={e => {
                          if (e.key === 'Enter') saveRow(row);
                        }}
                        placeholder={row.sourceEn}
                        className="w-full min-w-[150px] px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={draft.matchMode}
                        onChange={e =>
                          updateDraft(row, { matchMode: e.target.value as 'exact' | 'contains' })
                        }
                        className="px-2 py-1.5 text-[11px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200"
                      >
                        <option value="exact">{isAr ? 'تطابق تام' : 'Exact'}</option>
                        <option value="contains">{isAr ? 'يحتوي على' : 'Contains'}</option>
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => saveRow(row)}
                          title={isAr ? 'حفظ' : 'Save'}
                          className={`p-1.5 rounded-lg transition-colors ${
                            dirty
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
                          }`}
                        >
                          <Save className="w-3.5 h-3.5" />
                        </button>
                        {row.isCustom ? (
                          <button
                            type="button"
                            onClick={() => {
                              deleteCustomTranslation(row.id);
                              notify(isAr ? 'تم حذف المصطلح' : 'Term deleted');
                            }}
                            title={isAr ? 'حذف' : 'Delete'}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : isModified ? (
                          <button
                            type="button"
                            onClick={() => {
                              resetCustomTranslation(row.id);
                              setDraftEdits(prev => {
                                const next = { ...prev };
                                delete next[row.id];
                                return next;
                              });
                              notify(isAr ? 'تمت استعادة المصطلح الأصلي' : 'Reset to default');
                            }}
                            title={isAr ? 'استعادة الافتراضي' : 'Reset'}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center space-y-2.5">
                    <div className="text-slate-500 dark:text-slate-400">
                      {isAr ? 'لا توجد مصطلحات مطابقة لخيارات البحث' : 'No matching terms found'}
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsAddOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isAr ? 'إضافة كمصطلح يدوي جديد' : 'Add Custom Term'}</span>
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsAddOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isAr ? 'إضافة مصطلح ترجمة يدوي' : 'Add Manual Translation Entry'}
              </h4>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddManual} className="p-5 space-y-3 text-xs text-slate-700 dark:text-slate-300">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'النص الأصلي (عربي) *' : 'Source (AR) *'}</label>
                  <input
                    type="text"
                    required
                    value={newSourceAr}
                    onChange={e => setNewSourceAr(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'النص الأصلي (إنجليزي)' : 'Source (EN)'}</label>
                  <input
                    type="text"
                    value={newSourceEn}
                    onChange={e => setNewSourceEn(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'النص البديل (عربي)' : 'Target (AR)'}</label>
                  <input
                    type="text"
                    value={newTargetAr}
                    onChange={e => setNewTargetAr(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'النص البديل (إنجليزي)' : 'Target (EN)'}</label>
                  <input
                    type="text"
                    value={newTargetEn}
                    onChange={e => setNewTargetEn(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'القسم' : 'Module'}</label>
                  <select
                    value={newModule}
                    onChange={e => setNewModule(e.target.value)}
                    className={inputClass}
                  >
                    {installedTranslationModules.filter(m => m.key !== 'all').map(m => (
                      <option key={m.key} value={m.key}>
                        {isAr ? m.labelAr : m.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'نوع المطابقة' : 'Match Mode'}</label>
                  <select
                    value={newMatchMode}
                    onChange={e => setNewMatchMode(e.target.value as 'exact' | 'contains')}
                    className={inputClass}
                  >
                    <option value="exact">{isAr ? 'تطابق تام' : 'Exact'}</option>
                    <option value="contains">{isAr ? 'يحتوي على' : 'Contains'}</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg"
                >
                  {isAr ? 'حفظ المصطلح' : 'Save Term'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
