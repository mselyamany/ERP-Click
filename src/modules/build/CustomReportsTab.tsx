import React, { useEffect, useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  BuildReportLocation,
  BuildReportSource,
  CustomReportColumn,
  CustomReportDefinition
} from '../../types/erp';
import {
  REPORT_LOCATIONS_META,
  REPORT_LOCATION_MODULE_MAP,
  REPORT_SOURCES_META,
  REPORT_SOURCE_MODULE_MAP
} from '../../utils/buildMetadata';
import { CustomReportsSection } from '../../components/Common/CustomReportsSection';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Edit3,
  Plus,
  Power,
  Save,
  Search,
  Trash2,
  X
} from 'lucide-react';

interface ReportStarterTemplate {
  id: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  source: BuildReportSource;
  mode: 'tabular' | 'summary';
  groupByField?: string;
  statusFilter?: string;
  locations: BuildReportLocation[];
  columnKeys: string[];
}

const STARTER_TEMPLATES: ReportStarterTemplate[] = [
  {
    id: 'sales_by_client',
    nameAr: 'ملخص المبيعات حسب العميل',
    nameEn: 'Sales Summary by Customer',
    descAr: 'إجمالي الفواتير والمسدد والمتبقي مجمّعاً لكل عميل',
    descEn: 'Invoiced, paid, and balance grouped by customer',
    source: 'sales_invoices',
    mode: 'summary',
    groupByField: 'clientName',
    locations: ['build', 'selling'],
    columnKeys: ['clientName', 'grandTotal', 'amountPaid', 'balanceDue']
  },
  {
    id: 'unpaid_invoices',
    nameAr: 'الفواتير غير المسددة',
    nameEn: 'Unpaid Sales Invoices',
    descAr: 'متابعة سريعة لكل الفواتير المعلقة وأرصدتها المتبقية',
    descEn: 'Quick list of unpaid invoices and balances due',
    source: 'sales_invoices',
    mode: 'tabular',
    statusFilter: 'unpaid',
    locations: ['build', 'selling', 'dashboard'],
    columnKeys: ['number', 'issueDate', 'clientName', 'grandTotal', 'balanceDue']
  },
  {
    id: 'inventory_valuation',
    nameAr: 'جرد وتقييم المخزون',
    nameEn: 'Inventory Valuation',
    descAr: 'أرصدة الأصناف الحالية وقيمتها بسعر التكلفة',
    descEn: 'Current stock quantities and valuation at cost',
    source: 'inventory_items',
    mode: 'tabular',
    locations: ['build', 'stock'],
    columnKeys: ['code', 'name', 'category', 'stockQuantity', 'costPrice', 'stockValue']
  },
  {
    id: 'purchases_by_supplier',
    nameAr: 'ملخص المشتريات حسب المورد',
    nameEn: 'Purchases by Supplier',
    descAr: 'إجمالي فواتير الشراء والمدفوع والمتبقي لكل مورد',
    descEn: 'Total purchased, paid, and payable grouped by supplier',
    source: 'purchase_invoices',
    mode: 'summary',
    groupByField: 'supplierName',
    locations: ['build', 'buying'],
    columnKeys: ['supplierName', 'grandTotal', 'amountPaid', 'balanceDue']
  },
  {
    id: 'client_balances',
    nameAr: 'أرصدة العملاء المستحقة',
    nameEn: 'Customer Receivable Balances',
    descAr: 'كشف موجز بكل عميل وإجمالي الفواتير والتحصيل والمتبقي',
    descEn: 'Summary of billed, collected, and due per customer',
    source: 'clients',
    mode: 'tabular',
    locations: ['build', 'accounting', 'selling'],
    columnKeys: ['name', 'phone', 'totalBilled', 'totalPaid', 'balanceDue']
  },
  {
    id: 'payments_log',
    nameAr: 'سجل سندات القبض والصرف',
    nameEn: 'Payment Entries Log',
    descAr: 'ملخص المدفوعات والمقبوضات حسب طريقة الدفع',
    descEn: 'Receipts and payments grouped by payment mode',
    source: 'payment_entries',
    mode: 'summary',
    groupByField: 'modeOfPayment',
    locations: ['build', 'accounting'],
    columnKeys: ['modeOfPayment', 'amount']
  }
];

export const CustomReportsTab: React.FC = () => {
  const {
    customReports,
    addCustomReport,
    updateCustomReport,
    deleteCustomReport,
    getDocTypeConfig,
    isModuleInstalled,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [search, setSearch] = useState('');
  const [statusView, setStatusView] = useState<'all' | 'active' | 'inactive'>('all');
  const [notice, setNotice] = useState('');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<CustomReportDefinition | null>(null);
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [descriptionAr, setDescriptionAr] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [source, setSource] = useState<BuildReportSource>('sales_invoices');
  const [mode, setMode] = useState<'tabular' | 'summary'>('tabular');
  const [groupByField, setGroupByField] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [locations, setLocations] = useState<BuildReportLocation[]>(['build']);
  const [selectedColumns, setSelectedColumns] = useState<CustomReportColumn[]>([]);
  const [isActive, setIsActive] = useState(true);

  const notify = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2600);
  };

  const installedSources = useMemo(
    () =>
      REPORT_SOURCES_META.filter(s => isModuleInstalled(REPORT_SOURCE_MODULE_MAP[s.key])),
    [isModuleInstalled]
  );

  const installedTemplates = useMemo(
    () =>
      STARTER_TEMPLATES.filter(t => isModuleInstalled(REPORT_SOURCE_MODULE_MAP[t.source])),
    [isModuleInstalled]
  );

  const installedLocations = useMemo(
    () =>
      REPORT_LOCATIONS_META.filter(loc => {
        const modKey = REPORT_LOCATION_MODULE_MAP[loc.key];
        return !modKey || isModuleInstalled(modKey);
      }),
    [isModuleInstalled]
  );

  useEffect(() => {
    if (installedSources.length > 0 && !installedSources.some(s => s.key === source)) {
      setSource(installedSources[0].key);
    }
  }, [installedSources, source]);

  const sourceMeta = useMemo(
    () => installedSources.find(s => s.key === source) || installedSources[0] || REPORT_SOURCES_META[0],
    [installedSources, source]
  );

  const availableColumns = useMemo(() => {
    const std = sourceMeta.columns.map(c => ({ ...c, isCustom: false }));
    if (!sourceMeta.linkedDocType) return std;
    const cfg = getDocTypeConfig(sourceMeta.linkedDocType);
    const cfCols = cfg.customFields.map(cf => ({
      key: `cf:${cf.fieldKey}`,
      labelAr: cf.labelAr,
      labelEn: cf.labelEn,
      format: (cf.type === 'number'
        ? 'number'
        : cf.type === 'date'
        ? 'date'
        : 'text') as CustomReportColumn['format'],
      isSummed: cf.type === 'number',
      isGroupable: cf.type === 'select' || cf.type === 'text' || cf.type === 'checkbox',
      isCustom: true
    }));
    return [...std, ...cfCols];
  }, [sourceMeta, getDocTypeConfig]);

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customReports.filter(rep => {
      const modKey = REPORT_SOURCE_MODULE_MAP[rep.source];
      if (modKey && !isModuleInstalled(modKey)) return false;
      if (statusView === 'active' && !rep.isActive) return false;
      if (statusView === 'inactive' && rep.isActive) return false;
      if (!q) return true;
      return (
        rep.nameAr.toLowerCase().includes(q) ||
        rep.nameEn.toLowerCase().includes(q) ||
        (rep.descriptionAr || '').toLowerCase().includes(q)
      );
    });
  }, [customReports, search, statusView, isModuleInstalled]);

  const createFromTemplate = (tpl: ReportStarterTemplate) => {
    const src = REPORT_SOURCES_META.find(s => s.key === tpl.source);
    if (!src) return;
    const cols: CustomReportColumn[] = tpl.columnKeys
      .map(key => src.columns.find(c => c.key === key))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .map(c => ({
        key: c.key,
        labelAr: c.labelAr,
        labelEn: c.labelEn,
        format: c.format,
        isSummed: c.isSummed
      }));

    addCustomReport({
      nameAr: tpl.nameAr,
      nameEn: tpl.nameEn,
      descriptionAr: tpl.descAr,
      descriptionEn: tpl.descEn,
      source: tpl.source,
      locations: tpl.locations,
      mode: tpl.mode,
      groupByField: tpl.groupByField,
      columns: cols,
      statusFilter: tpl.statusFilter || 'all',
      isActive: true
    });
    notify(isAr ? `تم إنشاء تقرير «${tpl.nameAr}» وتفعيل معاينته` : `Created "${tpl.nameEn}"`);
  };

  const openNew = () => {
    const defSource = installedSources[0] || REPORT_SOURCES_META[0];
    setEditing(null);
    setNameAr('');
    setNameEn('');
    setDescriptionAr('');
    setDescriptionEn('');
    setSource(defSource.key);
    setMode('tabular');
    setGroupByField('');
    setStatusFilter('all');
    setLocations(['build']);
    setSelectedColumns(
      defSource.columns.slice(0, 5).map(c => ({
        key: c.key,
        labelAr: c.labelAr,
        labelEn: c.labelEn,
        format: c.format,
        isSummed: c.isSummed
      }))
    );
    setIsActive(true);
    setIsModalOpen(true);
  };

  const openEdit = (rep: CustomReportDefinition) => {
    setEditing(rep);
    setNameAr(rep.nameAr);
    setNameEn(rep.nameEn);
    setDescriptionAr(rep.descriptionAr || '');
    setDescriptionEn(rep.descriptionEn || '');
    setSource(rep.source);
    setMode(rep.mode);
    setGroupByField(rep.groupByField || '');
    setStatusFilter(rep.statusFilter || 'all');
    setLocations(rep.locations || ['build']);
    setSelectedColumns(rep.columns.map(c => ({ ...c })));
    setIsActive(rep.isActive);
    setIsModalOpen(true);
  };

  const duplicateReport = (rep: CustomReportDefinition) => {
    addCustomReport({
      nameAr: `${rep.nameAr} (نسخة)`,
      nameEn: `${rep.nameEn} (Copy)`,
      descriptionAr: rep.descriptionAr,
      descriptionEn: rep.descriptionEn,
      source: rep.source,
      locations: [...rep.locations],
      mode: rep.mode,
      groupByField: rep.groupByField,
      columns: rep.columns.map(c => ({ ...c })),
      statusFilter: rep.statusFilter || 'all',
      isActive: true
    });
    notify(isAr ? 'تم نسخ التقرير بنجاح' : 'Report duplicated');
  };

  const handleSourceChange = (nextSource: BuildReportSource) => {
    setSource(nextSource);
    const meta = REPORT_SOURCES_META.find(s => s.key === nextSource) || REPORT_SOURCES_META[0];
    setSelectedColumns(
      meta.columns.slice(0, 5).map(c => ({
        key: c.key,
        labelAr: c.labelAr,
        labelEn: c.labelEn,
        format: c.format,
        isSummed: c.isSummed
      }))
    );
    setGroupByField('');
    setStatusFilter('all');
  };

  const toggleLocation = (loc: BuildReportLocation) => {
    setLocations(prev =>
      prev.includes(loc) ? prev.filter(l => l !== loc) : [...prev, loc]
    );
  };

  const toggleColumn = (colMeta: (typeof availableColumns)[number]) => {
    setSelectedColumns(prev => {
      if (prev.some(c => c.key === colMeta.key)) {
        return prev.filter(c => c.key !== colMeta.key);
      }
      return [
        ...prev,
        {
          key: colMeta.key,
          labelAr: colMeta.labelAr,
          labelEn: colMeta.labelEn,
          format: colMeta.format,
          isSummed: colMeta.isSummed
        }
      ];
    });
  };

  const moveSelectedCol = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= selectedColumns.length) return;
    setSelectedColumns(prev => {
      const clone = [...prev];
      const [item] = clone.splice(idx, 1);
      clone.splice(nextIdx, 0, item);
      return clone;
    });
  };

  const updateSelectedCol = (key: string, patch: Partial<CustomReportColumn>) => {
    setSelectedColumns(prev =>
      prev.map(c => (c.key === key ? { ...c, ...patch } : c))
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim()) return;
    const cols =
      selectedColumns.length > 0
        ? selectedColumns
        : sourceMeta.columns.slice(0, 4).map(c => ({
            key: c.key,
            labelAr: c.labelAr,
            labelEn: c.labelEn,
            format: c.format,
            isSummed: c.isSummed
          }));

    const payload = {
      nameAr: nameAr.trim(),
      nameEn: nameEn.trim() || nameAr.trim(),
      descriptionAr: descriptionAr.trim() || undefined,
      descriptionEn: descriptionEn.trim() || undefined,
      source,
      locations: locations.length > 0 ? locations : (['build'] as BuildReportLocation[]),
      mode,
      groupByField: mode === 'summary' ? groupByField || undefined : undefined,
      columns: cols,
      statusFilter: statusFilter || 'all',
      isActive
    };
    if (editing) {
      updateCustomReport(editing.id, payload);
      notify(isAr ? 'تم تحديث التقرير بنجاح' : 'Report updated');
    } else {
      addCustomReport(payload);
      notify(isAr ? 'تم إنشاء التقرير المخصص' : 'Custom report created');
    }
    setIsModalOpen(false);
  };

  const inputClass =
    'w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500';

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 start-3 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={isAr ? 'بحث في التقارير...' : 'Search reports...'}
              className="w-full ps-8 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
            {[
              { id: 'all' as const, ar: 'الكل', en: 'All' },
              { id: 'active' as const, ar: 'نشطة', en: 'Active' },
              { id: 'inactive' as const, ar: 'معطّلة', en: 'Inactive' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusView(tab.id)}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                  statusView === tab.id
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
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'إنشاء تقرير مخصص' : 'New Report'}</span>
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* One-Click Starter Templates */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            {isAr ? 'قوالب تقارير جاهزة (تُنشأ بنقرة واحدة)' : 'One-Click Starter Templates'}
          </h3>
          <span className="text-[11px] text-slate-400">
            {isAr ? 'اضغط على أي قالب لإنشائه فوراً ومعاينة بياناتك الحقيقية' : 'Click any template to create immediately'}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {installedTemplates.map(tpl => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => createFromTemplate(tpl)}
              className="text-start p-3 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-800/30 hover:border-indigo-400 dark:hover:border-indigo-600 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 transition-colors flex flex-col justify-between gap-1.5"
            >
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {isAr ? tpl.nameAr : tpl.nameEn}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {isAr ? tpl.descAr : tpl.descEn}
              </div>
              <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 pt-1">
                + {isAr ? 'إنشاء هذا التقرير' : 'Use template'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Reports List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        <div className="px-4 py-3 bg-slate-50/60 dark:bg-slate-800/30 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
          <span>{isAr ? 'التقارير المخصصة المحفوظة' : 'Saved Custom Reports'}</span>
          <span className="font-mono tabular-nums text-slate-400">{filteredReports.length}</span>
        </div>

        {filteredReports.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            {isAr
              ? 'لا توجد تقارير محفوظة بعد. اختر أحد القوالب الجاهزة بالأعلى أو اضغط «إنشاء تقرير مخصص».'
              : 'No reports yet. Pick a starter template above or create a new report.'}
          </div>
        ) : (
          filteredReports.map(rep => {
            const meta = REPORT_SOURCES_META.find(s => s.key === rep.source);
            const locText = rep.locations
              .map(loc => {
                const lm = REPORT_LOCATIONS_META.find(x => x.key === loc);
                return lm ? (isAr ? lm.labelAr : lm.labelEn) : loc;
              })
              .join('، ');
            return (
              <div
                key={rep.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/20"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {isAr ? rep.nameAr : rep.nameEn}
                  </div>
                  {(rep.descriptionAr || rep.descriptionEn) && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isAr ? rep.descriptionAr || rep.descriptionEn : rep.descriptionEn || rep.descriptionAr}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{meta ? (isAr ? meta.labelAr : meta.labelEn) : rep.source}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {rep.mode === 'summary'
                        ? isAr
                          ? 'ملخص تجميعي'
                          : 'Summary'
                        : isAr
                        ? 'جدول تفصيلي'
                        : 'Tabular'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {rep.columns.length} {isAr ? 'أعمدة' : 'cols'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{locText}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        rep.isActive
                          ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                          : 'text-slate-400 font-semibold'
                      }
                    >
                      {rep.isActive ? (isAr ? 'مفعّل' : 'Active') : isAr ? 'معطّل' : 'Inactive'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateCustomReport(rep.id, { isActive: !rep.isActive })}
                    title={rep.isActive ? (isAr ? 'تعطيل' : 'Disable') : isAr ? 'تفعيل' : 'Enable'}
                    className={`p-1.5 rounded-lg transition-colors ${
                      rep.isActive
                        ? 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                        : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateReport(rep)}
                    title={isAr ? 'نسخ' : 'Duplicate'}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(rep)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تعديل' : 'Edit'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteCustomReport(rep.id);
                      notify(isAr ? 'تم حذف التقرير' : 'Report deleted');
                    }}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Live Preview of Build Reports */}
      <CustomReportsSection
        location="build"
        titleAr="معاينة حية لنتائج تقاريرك"
        titleEn="Live Custom Reports Preview"
      />

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 my-auto max-h-[92vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {editing
                  ? isAr
                    ? 'تعديل التقرير المخصص'
                    : 'Edit Custom Report'
                  : isAr
                  ? 'إنشاء تقرير مخصص جديد'
                  : 'Create Custom Report'}
              </h4>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4 text-xs text-slate-700 dark:text-slate-300">
              {/* Step 1: Basics & Source */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {isAr ? '01. البيانات الأساسية ومصدر التقرير' : '01. Basics & Data Source'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">{isAr ? 'اسم التقرير (عربي) *' : 'Report Name (AR) *'}</label>
                    <input
                      required
                      type="text"
                      value={nameAr}
                      onChange={e => setNameAr(e.target.value)}
                      placeholder={isAr ? 'مثال: مبيعات الشهر الحالي' : 'e.g. Monthly Sales'}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">{isAr ? 'اسم التقرير (إنجليزي)' : 'Report Name (EN)'}</label>
                    <input
                      type="text"
                      value={nameEn}
                      onChange={e => setNameEn(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold mb-1">{isAr ? 'وصف مختصر للتقرير' : 'Short Description'}</label>
                    <input
                      type="text"
                      value={descriptionAr}
                      onChange={e => setDescriptionAr(e.target.value)}
                      placeholder={isAr ? 'اختياري: الهدف من التقرير...' : 'Optional summary...'}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">{isAr ? 'مصدر البيانات' : 'Data Source'}</label>
                    <select
                      value={source}
                      onChange={e => handleSourceChange(e.target.value as BuildReportSource)}
                      className={inputClass}
                    >
                      {installedSources.map(s => (
                        <option key={s.key} value={s.key}>
                          {isAr ? s.labelAr : s.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">{isAr ? 'طريقة العرض' : 'Mode'}</label>
                    <select
                      value={mode}
                      onChange={e => setMode(e.target.value as 'tabular' | 'summary')}
                      className={inputClass}
                    >
                      <option value="tabular">{isAr ? 'جدول تفصيلي' : 'Tabular'}</option>
                      <option value="summary">{isAr ? 'ملخص تجميعي' : 'Summary Grouped'}</option>
                    </select>
                  </div>
                  {mode === 'summary' ? (
                    <div>
                      <label className="block font-semibold mb-1">{isAr ? 'تجميع حسب' : 'Group By'}</label>
                      <select
                        value={groupByField}
                        onChange={e => setGroupByField(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">{isAr ? 'اختر الحقل...' : 'Select field...'}</option>
                        {availableColumns
                          .filter(c => c.isGroupable)
                          .map(c => (
                            <option key={c.key} value={c.key}>
                              {isAr ? c.labelAr : c.labelEn}
                            </option>
                          ))}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="block font-semibold mb-1">{isAr ? 'فلتر الحالة' : 'Status Filter'}</label>
                      <select
                        value={statusFilter}
                        onChange={e => setStatusFilter(e.target.value)}
                        className={inputClass}
                      >
                        <option value="all">{isAr ? 'الكل' : 'All'}</option>
                        {(sourceMeta.statuses || []).map(st => (
                          <option key={st.value} value={st.value}>
                            {isAr ? st.labelAr : st.labelEn}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {/* Step 2: Columns */}
              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {isAr ? '02. اختيار وترتيب الأعمدة' : '02. Choose & Order Columns'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {availableColumns.map(col => {
                    const checked = selectedColumns.some(c => c.key === col.key);
                    return (
                      <button
                        key={col.key}
                        type="button"
                        onClick={() => toggleColumn(col)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-semibold transition-colors ${
                          checked
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                        }`}
                      >
                        <span>{isAr ? col.labelAr : col.labelEn}</span>
                        {col.isCustom && <span className="text-[10px] opacity-80">({isAr ? 'مخصص' : 'CF'})</span>}
                      </button>
                    );
                  })}
                </div>

                {selectedColumns.length > 0 && (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden max-h-48 overflow-y-auto">
                    {selectedColumns.map((col, idx) => (
                      <div
                        key={col.key}
                        className="p-2 bg-slate-50/50 dark:bg-slate-800/30 flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={isAr ? col.labelAr : col.labelEn}
                          onChange={e =>
                            updateSelectedCol(
                              col.key,
                              isAr ? { labelAr: e.target.value } : { labelEn: e.target.value }
                            )
                          }
                          className="flex-1 px-2.5 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                        />
                        {(col.format === 'currency' || col.format === 'number') && (
                          <label className="inline-flex items-center gap-1 cursor-pointer text-[11px] shrink-0">
                            <input
                              type="checkbox"
                              checked={Boolean(col.isSummed)}
                              onChange={e => updateSelectedCol(col.key, { isSummed: e.target.checked })}
                              className="rounded text-indigo-600"
                            />
                            <span>{isAr ? 'جمع تلقائي' : 'Sum'}</span>
                          </label>
                        )}
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveSelectedCol(idx, -1)}
                            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === selectedColumns.length - 1}
                            onClick={() => moveSelectedCol(idx, 1)}
                            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Step 3: Publish Locations */}
              <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {isAr ? '03. أين يظهر هذا التقرير؟' : '03. Where should this report appear?'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {installedLocations.map(loc => {
                    const active = locations.includes(loc.key);
                    return (
                      <button
                        key={loc.key}
                        type="button"
                        onClick={() => toggleLocation(loc.key)}
                        className={`px-3 py-1.5 rounded-md border text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {isAr ? loc.labelAr : loc.labelEn}
                      </button>
                    );
                  })}
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={e => setIsActive(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600"
                  />
                  <span className="font-semibold">{isAr ? 'تفعيل التقرير مباشرة' : 'Active'}</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isAr ? 'حفظ التقرير' : 'Save Report'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
