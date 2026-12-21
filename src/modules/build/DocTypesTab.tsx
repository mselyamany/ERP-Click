import React, { useEffect, useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { BuildDocTypeKey, DocTypeCustomField, DocTypeCustomFieldType } from '../../types/erp';
import { BUILD_DOCTYPES, DOCTYPE_MODULE_MAP } from '../../utils/buildMetadata';
import { CustomFieldsSection } from '../../components/Common/CustomFieldsSection';
import {
  CheckCircle2,
  Edit3,
  Eye,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Trash2,
  X
} from 'lucide-react';

const FIELD_TYPE_LABELS: Record<DocTypeCustomFieldType, { ar: string; en: string }> = {
  text: { ar: 'نص قصير', en: 'Text' },
  number: { ar: 'رقم', en: 'Number' },
  date: { ar: 'تاريخ', en: 'Date' },
  select: { ar: 'قائمة اختيارات', en: 'Select' },
  checkbox: { ar: 'مربع اختيار', en: 'Checkbox' },
  textarea: { ar: 'نص طويل', en: 'Textarea' }
};

export const DocTypesTab: React.FC = () => {
  const {
    getDocTypeConfig,
    upsertDocTypeStandardOverride,
    addDocTypeCustomField,
    updateDocTypeCustomField,
    deleteDocTypeCustomField,
    updateDocTypeSectionTitle,
    openPrintFormatEditor,
    isModuleInstalled,
    language
  } = useErp();

  const isAr = language === 'ar';
  const installedDocTypes = useMemo(
    () => BUILD_DOCTYPES.filter(dt => isModuleInstalled(DOCTYPE_MODULE_MAP[dt.key])),
    [isModuleInstalled]
  );

  const [selectedDocType, setSelectedDocType] = useState<BuildDocTypeKey>(
    installedDocTypes[0]?.key || BUILD_DOCTYPES[0].key
  );
  const [fieldSearch, setFieldSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [previewValues, setPreviewValues] = useState<Record<string, string | number | boolean>>({});

  useEffect(() => {
    if (
      installedDocTypes.length > 0 &&
      !installedDocTypes.some(d => d.key === selectedDocType)
    ) {
      setSelectedDocType(installedDocTypes[0].key);
    }
  }, [installedDocTypes, selectedDocType]);

  // Add/Edit Custom Field Form
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingField, setEditingField] = useState<DocTypeCustomField | null>(null);
  const [fieldKey, setFieldKey] = useState('');
  const [labelAr, setLabelAr] = useState('');
  const [labelEn, setLabelEn] = useState('');
  const [placeholderAr, setPlaceholderAr] = useState('');
  const [placeholderEn, setPlaceholderEn] = useState('');
  const [fieldType, setFieldType] = useState<DocTypeCustomFieldType>('text');
  const [optionsText, setOptionsText] = useState('');
  const [defaultValue, setDefaultValue] = useState('');
  const [required, setRequired] = useState(false);
  const [showInList, setShowInList] = useState(false);
  const [showInPrint, setShowInPrint] = useState(true);
  const [sectionTitleArDraft, setSectionTitleArDraft] = useState('');
  const [sectionTitleEnDraft, setSectionTitleEnDraft] = useState('');
  const [modalSectionTitleAr, setModalSectionTitleAr] = useState('');
  const [modalSectionTitleEn, setModalSectionTitleEn] = useState('');

  const activeMeta = useMemo(
    () => installedDocTypes.find(d => d.key === selectedDocType) || installedDocTypes[0] || BUILD_DOCTYPES[0],
    [installedDocTypes, selectedDocType]
  );

  const docCfg = getDocTypeConfig(activeMeta.key);

  useEffect(() => {
    setSectionTitleArDraft(docCfg.customSectionTitleAr || '');
    setSectionTitleEnDraft(docCfg.customSectionTitleEn || '');
  }, [activeMeta.key, docCfg.customSectionTitleAr, docCfg.customSectionTitleEn]);

  const filteredStandardFields = useMemo(() => {
    const q = fieldSearch.trim().toLowerCase();
    if (!q) return activeMeta.standardFields;
    return activeMeta.standardFields.filter(
      f =>
        f.labelAr.toLowerCase().includes(q) ||
        f.labelEn.toLowerCase().includes(q) ||
        f.key.toLowerCase().includes(q)
    );
  }, [activeMeta, fieldSearch]);

  const modifiedStandardCount = useMemo(() => {
    return activeMeta.standardFields.filter(sf => {
      const ov = docCfg.standardOverrides[sf.key];
      if (!ov) return false;
      return Boolean(
        ov.labelAr ||
          ov.labelEn ||
          (ov.defaultValue !== undefined && ov.defaultValue !== '') ||
          ov.required ||
          ov.hidden
      );
    }).length;
  }, [activeMeta, docCfg]);

  const notify = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2500);
  };

  const openAddFieldModal = () => {
    setEditingField(null);
    setFieldKey('');
    setLabelAr('');
    setLabelEn('');
    setPlaceholderAr('');
    setPlaceholderEn('');
    setFieldType('text');
    setOptionsText('');
    setDefaultValue('');
    setRequired(false);
    setShowInList(false);
    setShowInPrint(true);
    setModalSectionTitleAr(docCfg.customSectionTitleAr || '');
    setModalSectionTitleEn(docCfg.customSectionTitleEn || '');
    setIsAddOpen(true);
  };

  const openEditFieldModal = (cf: DocTypeCustomField) => {
    setEditingField(cf);
    setFieldKey(cf.fieldKey);
    setLabelAr(cf.labelAr);
    setLabelEn(cf.labelEn);
    setPlaceholderAr(cf.placeholderAr || '');
    setPlaceholderEn(cf.placeholderEn || '');
    setFieldType(cf.type);
    setOptionsText((cf.options || []).join(', '));
    setDefaultValue(cf.defaultValue !== undefined ? String(cf.defaultValue) : '');
    setRequired(Boolean(cf.required));
    setShowInList(Boolean(cf.showInList));
    setShowInPrint(cf.showInPrint !== false);
    setModalSectionTitleAr(docCfg.customSectionTitleAr || '');
    setModalSectionTitleEn(docCfg.customSectionTitleEn || '');
    setIsAddOpen(true);
  };

  const handleResetStandardField = (key: string) => {
    upsertDocTypeStandardOverride(activeMeta.key, key, {
      fieldKey: key,
      labelAr: '',
      labelEn: '',
      defaultValue: '',
      required: false,
      hidden: false
    });
    notify(isAr ? 'تمت استعادة الإعدادات الافتراضية للحقل' : 'Standard field reset');
  };

  const handleSaveCustomField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!labelAr.trim()) return;
    const cleanKey =
      fieldKey.trim().replace(/\s+/g, '_') || `cf_${Date.now().toString(36)}`;
    const parsedOptions =
      fieldType === 'select'
        ? optionsText
            .split(',')
            .map(s => s.trim())
            .filter(Boolean)
        : undefined;

    const payload = {
      fieldKey: cleanKey,
      labelAr: labelAr.trim(),
      labelEn: labelEn.trim() || labelAr.trim(),
      placeholderAr: placeholderAr.trim() || undefined,
      placeholderEn: placeholderEn.trim() || undefined,
      type: fieldType,
      options: parsedOptions,
      defaultValue: defaultValue.trim() || undefined,
      required,
      showInList,
      showInPrint
    };

    if (editingField) {
      updateDocTypeCustomField(activeMeta.key, editingField.id, payload);
      notify(isAr ? 'تم تحديث الحقل المخصص' : 'Custom field updated');
    } else {
      addDocTypeCustomField(activeMeta.key, payload);
      notify(isAr ? 'تمت إضافة الحقل المخصص بنجاح' : 'Custom field added');
    }
    const prevAr = (docCfg.customSectionTitleAr || '').trim();
    const prevEn = (docCfg.customSectionTitleEn || '').trim();
    const nextAr = modalSectionTitleAr.trim();
    const nextEn = modalSectionTitleEn.trim();
    if (nextAr !== prevAr || nextEn !== prevEn) {
      updateDocTypeSectionTitle(activeMeta.key, nextAr, nextEn);
    }
    setIsAddOpen(false);
  };

  const handleSaveSectionTitle = () => {
    updateDocTypeSectionTitle(
      activeMeta.key,
      sectionTitleArDraft,
      sectionTitleEnDraft
    );
    notify(
      isAr
        ? 'تم حفظ عنوان قسم الحقول داخل الشاشة'
        : 'Section heading saved'
    );
  };

  const inputClass =
    'w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500';

  return (
    <div className="space-y-4">
      {/* DocType Quick Selector Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {isAr ? 'اختر الشاشة لتخصيص حقولها' : 'Select a Screen to Customize'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {isAr
                ? `${activeMeta.moduleAr} · ${activeMeta.standardFields.length} حقول قياسية · ${modifiedStandardCount} معدّل · ${docCfg.customFields.length} حقل مخصص`
                : `${activeMeta.moduleEn} · ${activeMeta.standardFields.length} standard · ${modifiedStandardCount} modified · ${docCfg.customFields.length} custom`}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeMeta.supportsPrint && activeMeta.printDocType && (
              <button
                type="button"
                onClick={() => openPrintFormatEditor(activeMeta.printDocType)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isAr ? 'قالب الطباعة' : 'Print Format'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={openAddFieldModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? 'حقل مخصص جديد' : 'Add Custom Field'}</span>
            </button>
          </div>
        </div>

        {/* Wrapped grid showing all installed DocTypes at once */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800">
          {installedDocTypes.map(dt => {
            const cfg = getDocTypeConfig(dt.key);
            const active = activeMeta.key === dt.key;
            const totalMods =
              cfg.customFields.length +
              Object.values(cfg.standardOverrides).filter(
                o =>
                  o.labelAr ||
                  o.labelEn ||
                  (o.defaultValue !== undefined && o.defaultValue !== '') ||
                  o.required ||
                  o.hidden
              ).length;
            return (
              <button
                key={dt.key}
                type="button"
                onClick={() => {
                  setSelectedDocType(dt.key);
                  setPreviewValues({});
                }}
                className={`flex flex-col items-start gap-0.5 px-3 py-2 rounded-lg border text-start transition-colors min-w-0 ${
                  active
                    ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 dark:border-indigo-600 text-indigo-800 dark:text-indigo-200 shadow-xs'
                    : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:border-indigo-300 dark:hover:border-slate-600'
                }`}
              >
                <div className="w-full flex items-center justify-between gap-1.5">
                  <span className="text-xs font-bold truncate">
                    {isAr ? dt.labelAr : dt.labelEn}
                  </span>
                  {totalMods > 0 && (
                    <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded bg-indigo-600 text-white shrink-0">
                      {totalMods}
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-slate-400 truncate w-full">
                  {isAr ? dt.moduleAr : dt.moduleEn} · {dt.standardFields.length}
                </span>
              </button>
            );
          })}
          {installedDocTypes.length === 0 && (
            <div className="col-span-full py-6 text-center text-xs text-slate-400">
              {isAr
                ? 'لا توجد شاشات متاحة للوحدات المثبتة حالياً.'
                : 'No screens available for installed modules.'}
            </div>
          )}
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Custom Fields Section (Promoted higher for instant access!) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {docCfg.customSectionTitleAr?.trim() && isAr
                ? docCfg.customSectionTitleAr
                : !isAr && (docCfg.customSectionTitleEn?.trim() || docCfg.customSectionTitleAr?.trim())
                ? docCfg.customSectionTitleEn?.trim() || docCfg.customSectionTitleAr?.trim()
                : isAr
                ? 'الحقول المخصصة الإضافية'
                : 'Custom Fields'}{' '}
              ({docCfg.customFields.length})
            </div>
            <span className="text-[11px] text-slate-400">
              {isAr ? 'تظهر في الشاشات والطباعة والتقارير' : 'Synced with forms, print & reports'}
            </span>
          </div>

          {/* Customizable Section Heading Bar */}
          <div className="flex flex-wrap items-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/70">
            <div className="flex-1 min-w-[180px]">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr
                  ? `عنوان القسم داخل «${activeMeta.labelAr}» (عربي)`
                  : `Section Heading in ${activeMeta.labelEn} (AR)`}
              </label>
              <input
                type="text"
                value={sectionTitleArDraft}
                onChange={e => setSectionTitleArDraft(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleSaveSectionTitle();
                }}
                placeholder={isAr ? 'مثال: بيانات إضافية / تفاصيل المشروع' : 'e.g. Project Details'}
                className={inputClass}
              />
            </div>
            <div className="flex-1 min-w-[160px]">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isAr ? 'عنوان القسم (EN اختياري)' : 'Section Heading (EN optional)'}
              </label>
              <input
                type="text"
                dir="ltr"
                value={sectionTitleEnDraft}
                onChange={e => setSectionTitleEnDraft(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleSaveSectionTitle();
                }}
                placeholder="e.g. Additional Details"
                className={inputClass}
              />
            </div>
            <button
              type="button"
              onClick={handleSaveSectionTitle}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-indigo-600 hover:opacity-90 text-white whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isAr ? 'حفظ العنوان' : 'Save Title'}</span>
            </button>
            {(docCfg.customSectionTitleAr || docCfg.customSectionTitleEn) && (
              <button
                type="button"
                onClick={() => {
                  setSectionTitleArDraft('');
                  setSectionTitleEnDraft('');
                  updateDocTypeSectionTitle(activeMeta.key, '', '');
                  notify(isAr ? 'تمت استعادة العنوان الافتراضي' : 'Heading reset to default');
                }}
                title={isAr ? 'استعادة العنوان الافتراضي' : 'Reset heading'}
                className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {docCfg.customFields.length === 0 ? (
          <div className="px-5 py-8 text-center space-y-2.5">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isAr
                ? `لا توجد حقول مخصصة في «${activeMeta.labelAr}» بعد. يمكنك إضافة حقول مثل رقم أمر الشراء، اسم المندوب، أو تاريخ تسليم مخصص.`
                : `No custom fields added to ${activeMeta.labelEn} yet.`}
            </p>
            <button
              type="button"
              onClick={openAddFieldModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? 'إضافة أول حقل مخصص' : 'Add First Custom Field'}</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {docCfg.customFields.map(cf => {
              const typeLabel = FIELD_TYPE_LABELS[cf.type] || { ar: cf.type, en: cf.type };
              return (
                <div
                  key={cf.id}
                  className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/20"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {isAr ? cf.labelAr : cf.labelEn}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{isAr ? typeLabel.ar : typeLabel.en}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{cf.fieldKey}</span>
                      {cf.required && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-rose-600 dark:text-rose-400 font-semibold">
                            {isAr ? 'إلزامي' : 'Required'}
                          </span>
                        </>
                      )}
                      {cf.showInList && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{isAr ? 'ظاهر بالقائمة' : 'In list'}</span>
                        </>
                      )}
                      {cf.showInPrint !== false && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{isAr ? 'ظاهر بالطباعة' : 'In print'}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditFieldModal(cf)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تعديل' : 'Edit'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteDocTypeCustomField(activeMeta.key, cf.id);
                        notify(isAr ? 'تم حذف الحقل المخصص' : 'Custom field deleted');
                      }}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Preview of Custom Fields */}
      {docCfg.customFields.length > 0 && (
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
            <Eye className="w-4 h-4 text-indigo-500" />
            <span>{isAr ? 'معاينة حية لشكل الحقول داخل الشاشة' : 'Live Form Preview'}</span>
          </div>
          <CustomFieldsSection
            fields={docCfg.customFields}
            values={previewValues}
            onChange={setPreviewValues}
            isAr={isAr}
            titleAr={sectionTitleArDraft || docCfg.customSectionTitleAr}
            titleEn={sectionTitleEnDraft || docCfg.customSectionTitleEn}
          />
        </div>
      )}

      {/* Standard Fields Overrides */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-indigo-500" />
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {isAr ? `الحقول القياسية في: ${activeMeta.labelAr}` : `Standard Fields: ${activeMeta.labelEn}`}
            </h4>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 start-2.5 text-slate-400" />
            <input
              type="text"
              value={fieldSearch}
              onChange={e => setFieldSearch(e.target.value)}
              placeholder={isAr ? 'بحث في الحقول...' : 'Filter fields...'}
              className="ps-8 pe-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'الحقل القياسي' : 'Field'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'تسمية مخصصة (عربي)' : 'Label (AR)'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'تسمية مخصصة (EN)' : 'Label (EN)'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{isAr ? 'قيمة افتراضية' : 'Default'}</th>
                <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'إلزامي' : 'Required'}</th>
                <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'إخفاء' : 'Hidden'}</th>
                <th className="py-2.5 px-3 text-center font-semibold">{isAr ? 'إعادة' : 'Reset'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filteredStandardFields.map(sf => {
                const ov = docCfg.standardOverrides[sf.key] || { fieldKey: sf.key };
                const isModified = Boolean(
                  ov.labelAr ||
                    ov.labelEn ||
                    (ov.defaultValue !== undefined && ov.defaultValue !== '') ||
                    ov.required ||
                    ov.hidden
                );
                return (
                  <tr
                    key={sf.key}
                    className={
                      isModified
                        ? 'bg-indigo-50/30 dark:bg-indigo-950/15'
                        : 'hover:bg-slate-50/50 dark:hover:bg-slate-800/20'
                    }
                  >
                    <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-slate-100">
                      <div>{isAr ? sf.labelAr : sf.labelEn}</div>
                      <div className="text-[10px] font-mono text-slate-400">{sf.key}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={ov.labelAr || ''}
                        onChange={e =>
                          upsertDocTypeStandardOverride(activeMeta.key, sf.key, {
                            ...ov,
                            labelAr: e.target.value
                          })
                        }
                        placeholder={sf.labelAr}
                        className="w-full min-w-[130px] px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={ov.labelEn || ''}
                        onChange={e =>
                          upsertDocTypeStandardOverride(activeMeta.key, sf.key, {
                            ...ov,
                            labelEn: e.target.value
                          })
                        }
                        placeholder={sf.labelEn}
                        className="w-full min-w-[130px] px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      {sf.supportsDefault ? (
                        sf.type === 'select' && sf.options ? (
                          <select
                            value={String(ov.defaultValue ?? '')}
                            onChange={e =>
                              upsertDocTypeStandardOverride(activeMeta.key, sf.key, {
                                ...ov,
                                defaultValue: e.target.value
                              })
                            }
                            className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                          >
                            <option value="">{isAr ? 'افتراضي النظام' : 'System Default'}</option>
                            {sf.options.map(opt => (
                              <option key={opt.value} value={opt.value}>
                                {isAr ? opt.labelAr : opt.labelEn}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={sf.type === 'number' ? 'number' : 'text'}
                            value={String(ov.defaultValue ?? '')}
                            onChange={e =>
                              upsertDocTypeStandardOverride(activeMeta.key, sf.key, {
                                ...ov,
                                defaultValue: e.target.value
                              })
                            }
                            placeholder={isAr ? 'اختياري...' : 'Optional...'}
                            className="w-full min-w-[120px] px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                          />
                        )
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {sf.supportsRequired ? (
                        <input
                          type="checkbox"
                          checked={Boolean(ov.required)}
                          onChange={e =>
                            upsertDocTypeStandardOverride(activeMeta.key, sf.key, {
                              ...ov,
                              required: e.target.checked
                            })
                          }
                          className="w-4 h-4 rounded text-indigo-600 cursor-pointer"
                        />
                      ) : (
                        <span className="text-slate-300 dark:text-slate-600">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {sf.supportsHidden ? (
                        <input
                          type="checkbox"
                          checked={Boolean(ov.hidden)}
                          onChange={e =>
                            upsertDocTypeStandardOverride(activeMeta.key, sf.key, {
                              ...ov,
                              hidden: e.target.checked
                            })
                          }
                          className="w-4 h-4 rounded text-rose-600 cursor-pointer"
                        />
                      ) : (
                        <span className="text-slate-300 dark:text-slate-600">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {isModified ? (
                        <button
                          type="button"
                          onClick={() => handleResetStandardField(sf.key)}
                          title={isAr ? 'استعادة الافتراضي' : 'Reset'}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="text-slate-300 dark:text-slate-600">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredStandardFields.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    {isAr ? 'لا توجد حقول مطابقة للبحث' : 'No matching fields'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto"
          onClick={() => setIsAddOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 my-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {editingField
                  ? isAr
                    ? 'تعديل الحقل المخصص'
                    : 'Edit Custom Field'
                  : isAr
                  ? `إضافة حقل مخصص في ${activeMeta.labelAr}`
                  : `New Custom Field — ${activeMeta.labelEn}`}
              </h4>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveCustomField} className="mt-4 space-y-3 text-xs text-slate-700 dark:text-slate-300">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الاسم بالعربية *' : 'Label (AR) *'}</label>
                  <input
                    required
                    type="text"
                    value={labelAr}
                    onChange={e => setLabelAr(e.target.value)}
                    placeholder={isAr ? 'مثال: رقم أمر الشراء' : 'e.g. PO Reference'}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'الاسم بالإنجليزية' : 'Label (EN)'}</label>
                  <input
                    type="text"
                    value={labelEn}
                    onChange={e => setLabelEn(e.target.value)}
                    placeholder="PO Reference"
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'نوع الحقل' : 'Field Type'}</label>
                  <select
                    value={fieldType}
                    onChange={e => setFieldType(e.target.value as DocTypeCustomFieldType)}
                    className={inputClass}
                  >
                    {(Object.keys(FIELD_TYPE_LABELS) as DocTypeCustomFieldType[]).map(t => (
                      <option key={t} value={t}>
                        {isAr ? FIELD_TYPE_LABELS[t].ar : FIELD_TYPE_LABELS[t].en}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'المعرف التقني (اختياري)' : 'Field Key (Optional)'}</label>
                  <input
                    type="text"
                    value={fieldKey}
                    onChange={e => setFieldKey(e.target.value)}
                    placeholder="po_reference"
                    dir="ltr"
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
              {fieldType === 'select' && (
                <div>
                  <label className="block font-semibold mb-1">
                    {isAr ? 'الخيارات (افصل بينها بفاصلة ,)' : 'Options (comma separated)'}
                  </label>
                  <input
                    type="text"
                    value={optionsText}
                    onChange={e => setOptionsText(e.target.value)}
                    placeholder={isAr ? 'مثال: عاجل, عادي, مؤجل' : 'e.g. Urgent, Normal, Low'}
                    className={inputClass}
                  />
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'نص إرشادي (عربي)' : 'Placeholder (AR)'}</label>
                  <input
                    type="text"
                    value={placeholderAr}
                    onChange={e => setPlaceholderAr(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'القيمة الافتراضية' : 'Default Value'}</label>
                  <input
                    type="text"
                    value={defaultValue}
                    onChange={e => setDefaultValue(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  {isAr
                    ? `عنوان القسم الذي يظهر فوق الحقول داخل «${activeMeta.labelAr}» (اختياري)`
                    : `Section heading shown above these fields in ${activeMeta.labelEn} (optional)`}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={modalSectionTitleAr}
                    onChange={e => setModalSectionTitleAr(e.target.value)}
                    placeholder={isAr ? 'مثال: بيانات الشحن / معلومات العميل' : 'e.g. Shipping Info'}
                    className={inputClass}
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={modalSectionTitleEn}
                    onChange={e => setModalSectionTitleEn(e.target.value)}
                    placeholder="English heading (optional)"
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-4 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={required}
                    onChange={e => setRequired(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600"
                  />
                  <span>{isAr ? 'حقل إلزامي' : 'Required'}</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showInList}
                    onChange={e => setShowInList(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600"
                  />
                  <span>{isAr ? 'إظهار في القائمة' : 'Show in List'}</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showInPrint}
                    onChange={e => setShowInPrint(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600"
                  />
                  <span>{isAr ? 'إظهار في الطباعة' : 'Show in Print'}</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isAr ? 'حفظ الحقل' : 'Save Field'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
