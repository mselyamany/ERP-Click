import React, { useEffect, useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  BuildDocTypeKey,
  BuildScriptActionType,
  BuildScriptRule,
  BuildScriptTrigger
} from '../../types/erp';
import { BUILD_DOCTYPES, BuildRuleEvalResult, DOCTYPE_MODULE_MAP } from '../../utils/buildMetadata';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Edit3,
  Play,
  Plus,
  Power,
  Save,
  Search,
  ShieldAlert,
  Trash2,
  X
} from 'lucide-react';

const TRIGGER_LABELS: { value: BuildScriptTrigger; labelAr: string; labelEn: string }[] = [
  { value: 'before_save', labelAr: 'قبل الحفظ', labelEn: 'Before Save' },
  { value: 'on_submit', labelAr: 'عند الاعتماد', labelEn: 'On Submit' },
  { value: 'before_print', labelAr: 'قبل الطباعة', labelEn: 'Before Print' }
];

const CONDITION_OPS: {
  value: NonNullable<BuildScriptRule['conditionOp']>;
  labelAr: string;
  labelEn: string;
}[] = [
  { value: 'always', labelAr: 'دائماً (بدون شرط)', labelEn: 'Always' },
  { value: 'equals', labelAr: 'يساوي (=)', labelEn: 'Equals (=)' },
  { value: 'not_equals', labelAr: 'لا يساوي (!=)', labelEn: 'Not Equals (!=)' },
  { value: 'gt', labelAr: 'أكبر من (>)', labelEn: 'Greater Than (>)' },
  { value: 'lt', labelAr: 'أقل من (<)', labelEn: 'Less Than (<)' },
  { value: 'empty', labelAr: 'فارغ', labelEn: 'Is Empty' }
];

const ACTION_TYPES: { value: BuildScriptActionType; labelAr: string; labelEn: string }[] = [
  { value: 'require_field', labelAr: 'إلزام تعبئة حقل قبل المتابعة', labelEn: 'Require Field' },
  { value: 'block_below_cost', labelAr: 'منع البيع بأقل من التكلفة', labelEn: 'Block Below Cost' },
  { value: 'min_amount_alert', labelAr: 'تنبيه عند انخفاض الإجمالي عن حد', labelEn: 'Minimum Amount Warning' },
  { value: 'set_field', labelAr: 'تعيين قيمة حقل تلقائياً', labelEn: 'Auto-Set Field' },
  { value: 'append_note', labelAr: 'إضافة ملاحظة تلقائية للمستند', labelEn: 'Append Note' }
];

const RULE_RECIPES: (Omit<BuildScriptRule, 'id' | 'companyId' | 'createdAt'> & {
  descAr: string;
  descEn: string;
})[] = [
  {
    nameAr: 'منع البيع بأقل من التكلفة',
    nameEn: 'Block Selling Below Cost',
    descAr: 'يوقف اعتماد فاتورة المبيعات إذا كان سعر بيع أي صنف أقل من تكلفته',
    descEn: 'Stops invoice submit if any item unit price is below cost',
    docType: 'sales_invoice',
    trigger: 'on_submit',
    conditionOp: 'always',
    actionType: 'block_below_cost',
    messageAr: 'لا يمكن اعتماد الفاتورة لوجود صنف سعر بيعه أقل من التكلفة.',
    messageEn: 'Cannot submit invoice with item priced below cost.',
    isActive: true
  },
  {
    nameAr: 'إلزام مركز التكلفة في المبيعات',
    nameEn: 'Require Cost Center on Invoices',
    descAr: 'يمنع حفظ فاتورة المبيعات قبل تحديد مركز التكلفة',
    descEn: 'Requires selecting a cost center before saving sales invoices',
    docType: 'sales_invoice',
    trigger: 'before_save',
    conditionOp: 'always',
    actionType: 'require_field',
    targetField: 'costCenterId',
    messageAr: 'يرجى تحديد مركز التكلفة قبل حفظ فاتورة المبيعات.',
    messageEn: 'Please select a cost center before saving the invoice.',
    isActive: true
  },
  {
    nameAr: 'تنبيه للفواتير الأقل من 500',
    nameEn: 'Low Invoice Total Alert',
    descAr: 'يعرض تحذيراً لطيفاً إذا كانت قيمة فاتورة المبيعات أقل من 500',
    descEn: 'Shows a warning when invoice grand total is under 500',
    docType: 'sales_invoice',
    trigger: 'before_save',
    conditionOp: 'always',
    actionType: 'min_amount_alert',
    actionValue: '500',
    messageAr: 'تنبيه: إجمالي الفاتورة أقل من الحد المعتاد (500).',
    messageEn: 'Notice: invoice total is below 500.',
    isActive: true
  },
  {
    nameAr: 'ملاحظة شكر تلقائية عند الطباعة',
    nameEn: 'Auto Footer Note on Print',
    descAr: 'يضيف رسالة سياسة الاسترجاع تلقائياً قبل طباعة الفاتورة',
    descEn: 'Appends return policy note automatically before printing',
    docType: 'sales_invoice',
    trigger: 'before_print',
    conditionOp: 'always',
    actionType: 'append_note',
    actionValue: 'البضاعة المباعة تُستبدل خلال 14 يوماً بشرط إبراز أصل الفاتورة.',
    messageAr: '',
    messageEn: '',
    isActive: true
  }
];

export const BackendScriptsTab: React.FC = () => {
  const {
    buildScripts,
    addBuildScript,
    updateBuildScript,
    deleteBuildScript,
    evaluateBuildRules,
    getDocTypeConfig,
    isModuleInstalled,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [search, setSearch] = useState('');
  const [filterDocType, setFilterDocType] = useState<string>('all');
  const [notice, setNotice] = useState('');

  // Simulator state
  const [simDocType, setSimDocType] = useState<BuildDocTypeKey>('sales_invoice');
  const [simTrigger, setSimTrigger] = useState<BuildScriptTrigger>('on_submit');
  const [simGrandTotal, setSimGrandTotal] = useState('450');
  const [simSalePrice, setSimSalePrice] = useState('90');
  const [simCostPrice, setSimCostPrice] = useState('100');
  const [simCostCenterId, setSimCostCenterId] = useState('');
  const [simResult, setSimResult] = useState<BuildRuleEvalResult | null>(null);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<BuildScriptRule | null>(null);
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [docType, setDocType] = useState<BuildDocTypeKey>('sales_invoice');
  const [trigger, setTrigger] = useState<BuildScriptTrigger>('before_save');
  const [conditionOp, setConditionOp] = useState<NonNullable<BuildScriptRule['conditionOp']>>('always');
  const [conditionField, setConditionField] = useState('grandTotal');
  const [conditionValue, setConditionValue] = useState('');
  const [actionType, setActionType] = useState<BuildScriptActionType>('require_field');
  const [targetField, setTargetField] = useState('costCenterId');
  const [actionValue, setActionValue] = useState('');
  const [messageAr, setMessageAr] = useState('');
  const [messageEn, setMessageEn] = useState('');
  const [isActive, setIsActive] = useState(true);

  const installedDocTypes = useMemo(
    () => BUILD_DOCTYPES.filter(d => isModuleInstalled(DOCTYPE_MODULE_MAP[d.key])),
    [isModuleInstalled]
  );

  const installedRecipes = useMemo(
    () => RULE_RECIPES.filter(r => isModuleInstalled(DOCTYPE_MODULE_MAP[r.docType])),
    [isModuleInstalled]
  );

  useEffect(() => {
    if (filterDocType !== 'all' && !installedDocTypes.some(d => d.key === filterDocType)) {
      setFilterDocType('all');
    }
  }, [filterDocType, installedDocTypes]);

  useEffect(() => {
    if (installedDocTypes.length > 0 && !installedDocTypes.some(d => d.key === simDocType)) {
      setSimDocType(installedDocTypes[0].key);
    }
  }, [installedDocTypes, simDocType]);

  const notify = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2600);
  };

  const availableFieldsForDoc = useMemo(() => {
    const meta = installedDocTypes.find(d => d.key === docType) || BUILD_DOCTYPES.find(d => d.key === docType);
    const customCfg = getDocTypeConfig(docType);
    const std = (meta?.standardFields || []).map(f => ({
      key: f.key,
      label: isAr ? f.labelAr : f.labelEn
    }));
    const custom = (customCfg?.customFields || []).map(cf => ({
      key: cf.fieldKey,
      label: `${isAr ? cf.labelAr : cf.labelEn} (${isAr ? 'مخصص' : 'Custom'})`
    }));
    return [
      ...std,
      { key: 'grandTotal', label: isAr ? 'الإجمالي النهائي' : 'Grand Total' },
      { key: 'status', label: isAr ? 'حالة المستند' : 'Status' },
      ...custom
    ];
  }, [installedDocTypes, docType, getDocTypeConfig, isAr]);

  const filteredScripts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return buildScripts.filter(rule => {
      const modKey = DOCTYPE_MODULE_MAP[rule.docType];
      if (modKey && !isModuleInstalled(modKey)) return false;
      if (filterDocType !== 'all' && rule.docType !== filterDocType) return false;
      if (!q) return true;
      return (
        (rule.nameAr || '').toLowerCase().includes(q) ||
        (rule.nameEn || '').toLowerCase().includes(q) ||
        (rule.docType || '').toLowerCase().includes(q)
      );
    });
  }, [buildScripts, filterDocType, search, isModuleInstalled]);

  const describeRule = (r: {
    docType: BuildDocTypeKey;
    trigger: BuildScriptTrigger;
    conditionOp?: BuildScriptRule['conditionOp'];
    conditionField?: string;
    conditionValue?: string;
    actionType: BuildScriptActionType;
    targetField?: string;
    actionValue?: string;
  }) => {
    const docMeta = BUILD_DOCTYPES.find(d => d.key === r.docType);
    const trigMeta = TRIGGER_LABELS.find(t => t.value === r.trigger);
    const actMeta = ACTION_TYPES.find(a => a.value === r.actionType);
    const condMeta = CONDITION_OPS.find(c => c.value === (r.conditionOp || 'always'));
    const docName = docMeta ? (isAr ? docMeta.labelAr : docMeta.labelEn) : r.docType;
    const trigName = trigMeta ? (isAr ? trigMeta.labelAr : trigMeta.labelEn) : r.trigger;
    const actName = actMeta ? (isAr ? actMeta.labelAr : actMeta.labelEn) : r.actionType;

    if (isAr) {
      const condPart =
        !r.conditionOp || r.conditionOp === 'always'
          ? ''
          : `، إذا كان ${r.conditionField || 'الحقل'} ${condMeta?.labelAr || ''} ${r.conditionValue || ''}`;
      const targetPart =
        r.actionType === 'require_field' || r.actionType === 'set_field'
          ? ` (${r.targetField || '—'}${r.actionValue ? ` = ${r.actionValue}` : ''})`
          : r.actionValue
          ? ` (${r.actionValue})`
          : '';
      return `عند ${trigName} في «${docName}»${condPart} ← ${actName}${targetPart}`;
    }
    const condPart =
      !r.conditionOp || r.conditionOp === 'always'
        ? ''
        : ` when ${r.conditionField || 'field'} ${condMeta?.labelEn || ''} ${r.conditionValue || ''}`;
    return `On ${trigName} for ${docName}${condPart} → ${actName}`;
  };

  const applyRecipe = (recipe: (typeof RULE_RECIPES)[number]) => {
    const { descAr: _da, descEn: _de, ...payload } = recipe;
    addBuildScript(payload);
    notify(isAr ? `تم تفعيل قاعدة «${recipe.nameAr}»` : `Added "${recipe.nameEn}"`);
  };

  const openNew = () => {
    setEditing(null);
    setNameAr('');
    setNameEn('');
    setDocType(installedDocTypes[0]?.key || 'sales_invoice');
    setTrigger('before_save');
    setConditionOp('always');
    setConditionField('grandTotal');
    setConditionValue('');
    setActionType('require_field');
    setTargetField('costCenterId');
    setActionValue('');
    setMessageAr('');
    setMessageEn('');
    setIsActive(true);
    setIsModalOpen(true);
  };

  const openEdit = (rule: BuildScriptRule) => {
    setEditing(rule);
    setNameAr(rule.nameAr);
    setNameEn(rule.nameEn);
    setDocType(rule.docType);
    setTrigger(rule.trigger);
    setConditionOp(rule.conditionOp || 'always');
    setConditionField(rule.conditionField || 'grandTotal');
    setConditionValue(rule.conditionValue || '');
    setActionType(rule.actionType);
    setTargetField(rule.targetField || '');
    setActionValue(rule.actionValue || '');
    setMessageAr(rule.messageAr || '');
    setMessageEn(rule.messageEn || '');
    setIsActive(rule.isActive);
    setIsModalOpen(true);
  };

  const duplicateRule = (rule: BuildScriptRule) => {
    addBuildScript({
      nameAr: `${rule.nameAr} (نسخة)`,
      nameEn: `${rule.nameEn} (Copy)`,
      docType: rule.docType,
      trigger: rule.trigger,
      conditionOp: rule.conditionOp,
      conditionField: rule.conditionField,
      conditionValue: rule.conditionValue,
      actionType: rule.actionType,
      targetField: rule.targetField,
      actionValue: rule.actionValue,
      messageAr: rule.messageAr,
      messageEn: rule.messageEn,
      isActive: false
    });
    notify(isAr ? 'تم نسخ القاعدة كمعطّلة للمراجعة' : 'Rule duplicated (disabled)');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      nameAr: nameAr.trim() || nameEn.trim() || (isAr ? 'قاعدة أتمتة جديدة' : 'New Rule'),
      nameEn: nameEn.trim() || nameAr.trim() || 'New Rule',
      docType,
      trigger,
      conditionOp,
      conditionField: conditionOp === 'always' ? undefined : conditionField.trim() || undefined,
      conditionValue:
        conditionOp === 'always' || conditionOp === 'empty'
          ? undefined
          : conditionValue.trim() || undefined,
      actionType,
      targetField:
        actionType === 'require_field' || actionType === 'set_field'
          ? targetField.trim() || undefined
          : undefined,
      actionValue:
        actionType === 'set_field' ||
        actionType === 'append_note' ||
        actionType === 'min_amount_alert'
          ? actionValue.trim() || undefined
          : undefined,
      messageAr: messageAr.trim() || undefined,
      messageEn: messageEn.trim() || undefined,
      isActive
    };

    if (editing) {
      updateBuildScript(editing.id, payload);
      notify(isAr ? 'تم تحديث القاعدة بنجاح' : 'Rule updated');
    } else {
      addBuildScript(payload);
      notify(isAr ? 'تمت إضافة القاعدة بنجاح' : 'Rule added');
    }
    setIsModalOpen(false);
  };

  const handleRunSimulation = () => {
    const sampleDoc: Record<string, unknown> = {
      grandTotal: Number(simGrandTotal || 0),
      salePrice: Number(simSalePrice || 0),
      costPrice: Number(simCostPrice || 0),
      costCenterId: simCostCenterId.trim(),
      status: 'draft',
      items: [
        {
          unitPrice: Number(simSalePrice || 0),
          costPrice: Number(simCostPrice || 0)
        }
      ]
    };
    setSimResult(evaluateBuildRules(simTrigger, simDocType, sampleDoc));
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
              placeholder={isAr ? 'بحث في القواعد...' : 'Search rules...'}
              className="w-full ps-8 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>

          <select
            value={filterDocType}
            onChange={e => setFilterDocType(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
          >
            <option value="all">{isAr ? 'كل المستندات' : 'All DocTypes'}</option>
            {installedDocTypes.map(d => (
              <option key={d.key} value={d.key}>
                {isAr ? d.labelAr : d.labelEn}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'قاعدة أتمتة جديدة' : 'New Rule'}</span>
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* One-Click Automation Recipes */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            {isAr ? 'وصفات أتمتة جاهزة (تُضاف بنقرة واحدة)' : 'One-Click Automation Recipes'}
          </h3>
          <span className="text-[11px] text-slate-400">
            {isAr ? 'يمكنك تعديلها أو إيقافها في أي وقت' : 'Edit or toggle anytime'}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {installedRecipes.map(recipe => (
            <button
              key={recipe.nameEn}
              type="button"
              onClick={() => applyRecipe(recipe)}
              className="text-start p-3 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-800/30 hover:border-indigo-400 dark:hover:border-indigo-600 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 transition-colors flex flex-col justify-between gap-1.5"
            >
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {isAr ? recipe.nameAr : recipe.nameEn}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {isAr ? recipe.descAr : recipe.descEn}
              </div>
              <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 pt-1">
                + {isAr ? 'إضافة القاعدة' : 'Add recipe'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Rules List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        <div className="px-4 py-3 bg-slate-50/60 dark:bg-slate-800/30 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
          <span>{isAr ? 'القواعد المسجلة' : 'Configured Rules'}</span>
          <span className="font-mono tabular-nums text-slate-400">{filteredScripts.length}</span>
        </div>

        {filteredScripts.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            {isAr
              ? 'لا توجد قواعد أتمتة حالياً. جرّب إضافة إحدى الوصفات الجاهزة بالأعلى أو أنشئ قاعدتك الخاصة.'
              : 'No rules configured yet. Pick a recipe above or create your own.'}
          </div>
        ) : (
          filteredScripts.map(rule => (
            <div
              key={rule.id}
              className={`p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 ${
                rule.isActive ? '' : 'opacity-65'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                  <span>{isAr ? rule.nameAr : rule.nameEn}</span>
                  <span
                    className={`text-[11px] font-semibold ${
                      rule.isActive
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-400'
                    }`}
                  >
                    · {rule.isActive ? (isAr ? 'مفعّلة' : 'Active') : isAr ? 'معطّلة' : 'Disabled'}
                  </span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  {describeRule(rule)}
                </div>
                {(rule.messageAr || rule.messageEn) && (
                  <div className="text-[11px] text-slate-400">
                    {isAr ? rule.messageAr || rule.messageEn : rule.messageEn || rule.messageAr}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => updateBuildScript(rule.id, { isActive: !rule.isActive })}
                  title={rule.isActive ? (isAr ? 'تعطيل' : 'Disable') : isAr ? 'تفعيل' : 'Enable'}
                  className={`p-1.5 rounded-lg transition-colors ${
                    rule.isActive
                      ? 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                      : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => duplicateRule(rule)}
                  title={isAr ? 'نسخ' : 'Duplicate'}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(rule)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تعديل' : 'Edit'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteBuildScript(rule.id);
                    notify(isAr ? 'تم حذف القاعدة' : 'Rule deleted');
                  }}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Friendly Rule Simulator */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {isAr ? 'تجربة القواعد المفعّلة (محاكي سريع)' : 'Quick Rule Simulator'}
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isAr
                ? 'أدخل قيماً تجريبية واضغط «تشغيل الاختبار» لتعرف ما إذا كانت قواعدك ستمنع أو تنبّه المستند'
                : 'Enter sample values to test active validation rules'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRunSimulation}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-indigo-600 text-white hover:opacity-90 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{isAr ? 'تشغيل الاختبار' : 'Run Test'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {isAr ? 'نوع المستند' : 'DocType'}
            </label>
            <select
              value={simDocType}
              onChange={e => setSimDocType(e.target.value as BuildDocTypeKey)}
              className={inputClass}
            >
              {installedDocTypes.map(d => (
                <option key={d.key} value={d.key}>
                  {isAr ? d.labelAr : d.labelEn}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {isAr ? 'التوقيت' : 'Trigger'}
            </label>
            <select
              value={simTrigger}
              onChange={e => setSimTrigger(e.target.value as BuildScriptTrigger)}
              className={inputClass}
            >
              {TRIGGER_LABELS.map(t => (
                <option key={t.value} value={t.value}>
                  {isAr ? t.labelAr : t.labelEn}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {isAr ? 'الإجمالي النهائي' : 'Grand Total'}
            </label>
            <input
              type="number"
              value={simGrandTotal}
              onChange={e => setSimGrandTotal(e.target.value)}
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {isAr ? 'سعر البيع' : 'Sale Price'}
            </label>
            <input
              type="number"
              value={simSalePrice}
              onChange={e => setSimSalePrice(e.target.value)}
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {isAr ? 'سعر التكلفة' : 'Cost Price'}
            </label>
            <input
              type="number"
              value={simCostPrice}
              onChange={e => setSimCostPrice(e.target.value)}
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {isAr ? 'مركز التكلفة' : 'Cost Center'}
            </label>
            <input
              type="text"
              value={simCostCenterId}
              onChange={e => setSimCostCenterId(e.target.value)}
              placeholder={isAr ? 'اتركه فارغاً للاختبار' : 'Empty to test'}
              className={inputClass}
            />
          </div>
        </div>

        {simResult && (
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
            {simResult.blockedError ? (
              <div className="flex items-center gap-2 font-semibold text-rose-600 dark:text-rose-400">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  {isAr ? 'تم منع العملية:' : 'Blocked:'} {simResult.blockedError}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {isAr
                    ? 'اجتاز المستند جميع القواعد المفعّلة بدون منع.'
                    : 'Passed all active rules with no blocking errors.'}
                </span>
              </div>
            )}
            {simResult.warnings.length > 0 && (
              <div className="flex items-start gap-2 text-amber-700 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{simResult.warnings.join(' · ')}</span>
              </div>
            )}
            {Object.keys(simResult.patchedFields).length > 0 && (
              <div className="text-[11px] text-indigo-700 dark:text-indigo-300">
                {isAr ? 'حقول ستُعدّل تلقائياً:' : 'Auto-set fields:'}{' '}
                <span className="font-mono">{JSON.stringify(simResult.patchedFields)}</span>
              </div>
            )}
            {simResult.appendedNote && (
              <div className="text-[11px] text-slate-600 dark:text-slate-300">
                {isAr ? 'ملاحظة ستُضاف:' : 'Note added:'} {simResult.appendedNote}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Rule Builder Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {editing
                  ? isAr
                    ? 'تعديل قاعدة الأتمتة'
                    : 'Edit Rule'
                  : isAr
                  ? 'إنشاء قاعدة أتمتة جديدة'
                  : 'New Automation Rule'}
              </h4>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4 overflow-y-auto text-xs text-slate-700 dark:text-slate-300">
              {/* Live human sentence preview */}
              <div className="p-3 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/70 text-xs font-semibold text-indigo-800 dark:text-indigo-200">
                {describeRule({
                  docType,
                  trigger,
                  conditionOp,
                  conditionField,
                  conditionValue,
                  actionType,
                  targetField,
                  actionValue
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'اسم القاعدة (عربي) *' : 'Rule Name (AR) *'}</label>
                  <input
                    type="text"
                    required
                    value={nameAr}
                    onChange={e => setNameAr(e.target.value)}
                    placeholder={isAr ? 'مثال: إلزام مركز التكلفة' : 'e.g. Require Cost Center'}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'اسم القاعدة (إنجليزي)' : 'Rule Name (EN)'}</label>
                  <input
                    type="text"
                    value={nameEn}
                    onChange={e => setNameEn(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'نوع المستند' : 'Target DocType'}</label>
                  <select
                    value={docType}
                    onChange={e => setDocType(e.target.value as BuildDocTypeKey)}
                    className={inputClass}
                  >
                    {installedDocTypes.map(d => (
                      <option key={d.key} value={d.key}>
                        {isAr ? d.labelAr : d.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isAr ? 'متى تعمل القاعدة؟' : 'Trigger'}</label>
                  <select
                    value={trigger}
                    onChange={e => setTrigger(e.target.value as BuildScriptTrigger)}
                    className={inputClass}
                  >
                    {TRIGGER_LABELS.map(t => (
                      <option key={t.value} value={t.value}>
                        {isAr ? t.labelAr : t.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Condition */}
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="font-bold text-slate-900 dark:text-slate-100">
                  {isAr ? 'إذا تحقق الشرط التالي:' : 'Condition (If):'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    value={conditionOp}
                    onChange={e =>
                      setConditionOp(e.target.value as NonNullable<BuildScriptRule['conditionOp']>)
                    }
                    className={inputClass}
                  >
                    {CONDITION_OPS.map(op => (
                      <option key={op.value} value={op.value}>
                        {isAr ? op.labelAr : op.labelEn}
                      </option>
                    ))}
                  </select>

                  {conditionOp !== 'always' && (
                    <select
                      value={conditionField}
                      onChange={e => setConditionField(e.target.value)}
                      className={inputClass}
                    >
                      {availableFieldsForDoc.map(f => (
                        <option key={f.key} value={f.key}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {conditionOp !== 'always' && conditionOp !== 'empty' && (
                    <input
                      type="text"
                      value={conditionValue}
                      onChange={e => setConditionValue(e.target.value)}
                      placeholder={isAr ? 'القيمة...' : 'Value...'}
                      className={inputClass}
                    />
                  )}
                </div>
              </div>

              {/* Action */}
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="font-bold text-slate-900 dark:text-slate-100">
                  {isAr ? 'نفّذ الإجراء التالي:' : 'Action (Then):'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={actionType}
                    onChange={e => setActionType(e.target.value as BuildScriptActionType)}
                    className={inputClass}
                  >
                    {ACTION_TYPES.map(a => (
                      <option key={a.value} value={a.value}>
                        {isAr ? a.labelAr : a.labelEn}
                      </option>
                    ))}
                  </select>

                  {(actionType === 'require_field' || actionType === 'set_field') && (
                    <select
                      value={targetField}
                      onChange={e => setTargetField(e.target.value)}
                      className={inputClass}
                    >
                      {availableFieldsForDoc.map(f => (
                        <option key={f.key} value={f.key}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {(actionType === 'set_field' ||
                    actionType === 'append_note' ||
                    actionType === 'min_amount_alert') && (
                    <input
                      type="text"
                      value={actionValue}
                      onChange={e => setActionValue(e.target.value)}
                      placeholder={
                        actionType === 'min_amount_alert'
                          ? isAr
                            ? 'الحد الأدنى للمبلغ (مثال: 500)'
                            : 'Minimum threshold (e.g. 500)'
                          : isAr
                          ? 'القيمة أو النص المضاف...'
                          : 'Value or note...'
                      }
                      className={`${inputClass} sm:col-span-2`}
                    />
                  )}
                </div>

                <input
                  type="text"
                  value={messageAr}
                  onChange={e => setMessageAr(e.target.value)}
                  placeholder={
                    isAr
                      ? 'رسالة التنبيه أو المنع التي تظهر للمستخدم (اختياري)...'
                      : 'Alert message shown to user (optional)...'
                  }
                  className={inputClass}
                />
              </div>

              <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={e => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600"
                />
                <span>{isAr ? 'تفعيل القاعدة مباشرة' : 'Rule is active'}</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isAr ? 'حفظ القاعدة' : 'Save Rule'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
