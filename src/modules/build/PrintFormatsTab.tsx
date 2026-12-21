import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  DocTypeCustomField,
  PrintBuilderFieldItem,
  PrintBuilderSection,
  PrintBuilderSectionKind,
  PrintBuilderTableColumn,
  PrintFormat,
  PrintFormatAccentColor,
  PrintFormatDocType,
  PrintFormatExtraBlock,
  PrintFormatFontScale,
  PrintFormatHeaderStyle,
  PrintFormatLayoutPreset,
  PrintFormatPaperSize
} from '../../types/erp';
import {
  PRINT_DOCTYPES,
  PRINT_FORMAT_ACCENT_STYLES
} from '../../utils/buildMetadata';
import {
  PRINT_DOCTYPE_MODULES,
  PrintFieldPaletteOption,
  createDefaultBuilderSections,
  getPrintDocCatalogEntry
} from '../../utils/printFormatCatalog';
import { PrintableDocData, PrintableDocumentView } from '../../components/Common/PrintableDocumentView';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Columns,
  Copy,
  Eye,
  EyeOff,
  LayoutTemplate,
  Maximize2,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings2,
  Star,
  Table2,
  Trash2,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';

type EditorPaneTab = 'style' | 'sections' | 'table';

const ACCENT_LABELS: Record<PrintFormatAccentColor, { ar: string; en: string }> = {
  slate: { ar: 'أردوازي داكن', en: 'Slate' },
  indigo: { ar: 'نيلي احترافي', en: 'Indigo' },
  blue: { ar: 'أزرق رسمي', en: 'Blue' },
  emerald: { ar: 'زمردي', en: 'Emerald' },
  amber: { ar: 'كهرماني', en: 'Amber' },
  rose: { ar: 'قرمزي', en: 'Rose' }
};

const LAYOUT_PRESETS: { id: PrintFormatLayoutPreset; ar: string; en: string }[] = [
  { id: 'classic', ar: 'كلاسيكي', en: 'Classic' },
  { id: 'modern', ar: 'حديث', en: 'Modern' },
  { id: 'minimal', ar: 'بسيط', en: 'Minimal' },
  { id: 'thermal', ar: 'حراري', en: 'Thermal' },
  { id: 'zatca_bilingual', ar: 'ضريبي', en: 'Tax Bilingual' }
];

function buildSampleDocForPreview(
  docType: PrintFormatDocType,
  customFields: DocTypeCustomField[],
  isAr: boolean
): PrintableDocData {
  const entry = getPrintDocCatalogEntry(docType);
  const sampleCustomValues: Record<string, string | number | boolean> = {};
  customFields.forEach((cf, idx) => {
    sampleCustomValues[cf.fieldKey] =
      cf.defaultValue !== undefined && cf.defaultValue !== ''
        ? cf.defaultValue
        : cf.type === 'number'
        ? (idx + 1) * 10
        : cf.type === 'checkbox'
        ? true
        : cf.type === 'date'
        ? '2026-04-15'
        : isAr
        ? `قيمة تجريبية (${cf.labelAr})`
        : `Sample (${cf.labelEn || cf.labelAr})`;
  });

  const sampleItems = entry.hideTaxTotals
    ? [
        {
          id: 'sm-1',
          itemCode: 'ITM-101',
          description: isAr ? 'بند تشغيلي / خدمة نموذجية أولى' : 'Sample Operational Line Item #1',
          quantity: 2,
          unitPrice: 450,
          discountPercent: 0,
          taxPercent: 0,
          total: 900,
          extraCells: {
            accountCode: '4101',
            costCenter: isAr ? 'المركز الرئيسي' : 'Main Center',
            lineNotes: isAr ? 'إثبات قيد تجريبي' : 'Sample posting line',
            debit: 900,
            credit: 0,
            refDoc: 'INV-2026-0041',
            category: isAr ? 'مصروفات تشغيلية' : 'Operating Expense',
            unit: isAr ? 'وحدة' : 'Unit',
            currentQty: 12,
            qtyDiff: 2,
            componentType: isAr ? 'استحقاق' : 'Earning',
            discountAmount: 25
          }
        },
        {
          id: 'sm-2',
          itemCode: 'ITM-102',
          description: isAr ? 'بند تفصيلي / مستحق إضافي' : 'Sample Detailed Line Item #2',
          quantity: 1,
          unitPrice: 350,
          discountPercent: 0,
          taxPercent: 0,
          total: 350,
          extraCells: {
            accountCode: '1102',
            costCenter: isAr ? 'المركز الرئيسي' : 'Main Center',
            lineNotes: isAr ? 'مقابل التوريد' : 'Counterpart credit',
            debit: 0,
            credit: 900,
            refDoc: 'PAY-2026-0018',
            category: isAr ? 'مصروفات إدارية' : 'Admin Expense',
            unit: isAr ? 'وحدة' : 'Unit',
            currentQty: 8,
            qtyDiff: -1,
            componentType: isAr ? 'استقطاع' : 'Deduction',
            discountAmount: 0
          }
        }
      ]
    : [
        {
          id: 'sm-1',
          itemCode: 'PRD-001',
          description: isAr ? 'خدمة استشارية وتطوير أنظمة مؤسسية' : 'Enterprise Systems Consulting Service',
          quantity: 2,
          unitPrice: 1200,
          discountPercent: 5,
          taxPercent: 15,
          total: 2280
        },
        {
          id: 'sm-2',
          itemCode: 'PRD-002',
          description: isAr ? 'باقة دعم فني وصيانة سنوية' : 'Annual Support & Maintenance Plan',
          quantity: 1,
          unitPrice: 800,
          discountPercent: 0,
          taxPercent: 15,
          total: 800
        }
      ];

  const subtotal = entry.hideTaxTotals ? 1250 : 3080;
  const totalDiscount = entry.hideTaxTotals ? 0 : 120;
  const totalTax = entry.hideTaxTotals ? 0 : 462;
  const grandTotal = subtotal + totalTax;

  return {
    docType,
    number:
      docType === 'quotation'
        ? 'QUO-2026-014'
        : docType === 'payment_voucher'
        ? 'PAY-2026-089'
        : 'DOC-2026-0042',
    issueDate: '2026-04-15',
    dueDate: '2026-05-15',
    partyLabelAr:
      docType === 'purchase_invoice' || docType === 'purchase_order'
        ? 'بيانات المورد'
        : 'بيانات الطرف / العميل',
    partyLabelEn:
      docType === 'purchase_invoice' || docType === 'purchase_order'
        ? 'Supplier Details'
        : 'Party / Customer Details',
    partyName: isAr ? 'مؤسسة الأفق الحديث للتجارة' : 'Modern Horizon Trading Co.',
    partyNameEn: 'Modern Horizon Trading Co.',
    partyAddress: isAr ? 'الرياض - طريق الملك فهد' : 'King Fahd Rd, Riyadh',
    partyPhone: '+966 50 123 4567',
    partyEmail: 'accounts@horizon-demo.sa',
    partyTaxNumber: '310123456700003',
    status: 'sent',
    warehouseName: isAr ? 'المستودع الرئيسي' : 'Main Warehouse',
    costCenterName: isAr ? 'المركز الرئيسي - 01' : 'Head Office - 01',
    paymentMethodLabel: isAr ? 'تحويل بنكي' : 'Bank Transfer',
    discountLevel: 'item',
    taxLevel: entry.hideTaxTotals ? 'none' : 'invoice',
    subtotal,
    totalDiscount,
    totalTax,
    grandTotal,
    amountPaid: entry.hideTaxTotals ? grandTotal : 1000,
    notes: isAr
      ? 'مستند معاينة تجريبي لاختبار شكل وتوزيع نموذج الطباعة.'
      : 'Sample preview document to inspect print format layout and columns.',
    terms: isAr
      ? 'يسدد المستحق خلال 30 يوماً من تاريخ الإصدار.'
      : 'Payable within 30 days from issue date.',
    items: sampleItems,
    customFields: sampleCustomValues,
    fieldValues: {
      voucherTypeLabel: isAr ? 'سند قبض عميل' : 'Customer Receipt',
      entryTypeLabel: isAr ? 'تحويل مخزني' : 'Stock Transfer',
      purposeLabel: isAr ? 'جرد دوري' : 'Cycle Count',
      sourceWarehouseName: isAr ? 'المستودع الرئيسي' : 'Main Warehouse',
      targetWarehouseName: isAr ? 'مستودع الفرع 2' : 'Branch 2 Warehouse',
      referenceNumber: 'REF-99210',
      linkedInvoiceNumber: 'INV-2026-0041',
      totalDebit: 900,
      totalCredit: 900,
      monthYear: '2026-04',
      department: isAr ? 'التقنية والعمليات' : 'Technology & Ops',
      position: isAr ? 'محلل نظم أول' : 'Senior Systems Analyst',
      presentDays: 22,
      absentDays: 0,
      overtimeHours: 6,
      grossSalary: 1400,
      totalDeductions: 150,
      queueNumber: 'A-14',
      serviceUnitName: isAr ? 'عيادة الباطنية - 1' : 'Internal Medicine - 1',
      practitionerName: isAr ? 'د. سارة العبدالله' : 'Dr. Sarah Al-Abdullah',
      posProfileName: isAr ? 'نقطة بيع الفرع الرئيسي' : 'Main POS Terminal',
      cashierName: isAr ? 'أحمد محمود' : 'Ahmed Mahmoud',
      changeDue: 50
    },
    hideTaxTotals: entry.hideTaxTotals
  };
}

export const PrintFormatsTab: React.FC = () => {
  const {
    printFormats,
    addPrintFormat,
    updatePrintFormat,
    duplicatePrintFormat,
    deletePrintFormat,
    setDefaultPrintFormat,
    resetSystemPrintFormat,
    focusedPrintFormatId,
    setFocusedPrintFormatId,
    getDocTypeConfig,
    settings,
    formatCurrency,
    isModuleEnabledForCompany,
    isModuleInstalled,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [moduleFilter, setModuleFilter] = useState<string>('all');
  const [activeDocType, setActiveDocType] = useState<PrintFormatDocType>('sales_invoice');
  const [selectedId, setSelectedId] = useState<string>('');
  const [draft, setDraft] = useState<PrintFormat | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [editorTab, setEditorTab] = useState<EditorPaneTab>('style');
  const [previewIsAr, setPreviewIsAr] = useState<boolean>(isAr);
  const [previewZoom, setPreviewZoom] = useState<number>(75);
  const [isFullscreenPreview, setIsFullscreenPreview] = useState(false);
  const [paletteSearch, setPaletteSearch] = useState('');
  const [targetSecId, setTargetSecId] = useState<string>('');
  const [targetColIdx, setTargetColIdx] = useState<number>(0);
  const [saveNotice, setSaveNotice] = useState('');
  const pendingResetIdRef = useRef<string | null>(null);

  const showNotice = (msg: string) => {
    setSaveNotice(msg);
    setTimeout(() => setSaveNotice(''), 2800);
  };

  const installedPrintModules = useMemo(
    () => PRINT_DOCTYPE_MODULES.filter(m => isModuleInstalled(m.key)),
    [isModuleInstalled]
  );

  const installedPrintDocTypes = useMemo(
    () => PRINT_DOCTYPES.filter(d => isModuleInstalled(d.moduleKey)),
    [isModuleInstalled]
  );

  const installedPrintFormats = useMemo(() => {
    const allowed = new Set(installedPrintDocTypes.map(d => d.docType));
    return printFormats.filter(pf => allowed.has(pf.docType));
  }, [printFormats, installedPrintDocTypes]);

  const docTypeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    installedPrintFormats.forEach(pf => {
      counts[pf.docType] = (counts[pf.docType] || 0) + 1;
    });
    return counts;
  }, [installedPrintFormats]);

  const moduleDocCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    installedPrintDocTypes.forEach(d => {
      counts[d.moduleKey] = (counts[d.moduleKey] || 0) + 1;
    });
    return counts;
  }, [installedPrintDocTypes]);

  const visibleDocTypes = useMemo(
    () =>
      installedPrintDocTypes.filter(
        d => moduleFilter === 'all' || d.moduleKey === moduleFilter
      ),
    [installedPrintDocTypes, moduleFilter]
  );

  useEffect(() => {
    if (
      moduleFilter !== 'all' &&
      !installedPrintModules.some(m => m.key === moduleFilter)
    ) {
      setModuleFilter('all');
    }
  }, [moduleFilter, installedPrintModules]);

  const formatsForDocType = useMemo(
    () => installedPrintFormats.filter(pf => pf.docType === activeDocType),
    [installedPrintFormats, activeDocType]
  );

  // Sync draft selection cleanly
  useEffect(() => {
    if (focusedPrintFormatId) {
      const target = installedPrintFormats.find(p => p.id === focusedPrintFormatId);
      if (target) {
        setActiveDocType(target.docType);
        setSelectedId(target.id);
        setDraft({ ...target });
        setIsDirty(false);
      }
      setFocusedPrintFormatId(null);
      return;
    }

    if (pendingResetIdRef.current && pendingResetIdRef.current === selectedId) {
      const refreshed = installedPrintFormats.find(p => p.id === selectedId);
      if (refreshed) {
        setDraft({ ...refreshed });
        setIsDirty(false);
        pendingResetIdRef.current = null;
        return;
      }
    }

    if (formatsForDocType.length > 0) {
      if (!selectedId || !formatsForDocType.some(p => p.id === selectedId)) {
        const def = formatsForDocType.find(p => p.isDefault) || formatsForDocType[0];
        setSelectedId(def.id);
        setDraft({ ...def });
        setIsDirty(false);
      }
    } else if (installedPrintFormats.length > 0) {
      setSelectedId('');
      setDraft(null);
    } else {
      setSelectedId('');
      setDraft(null);
    }
  }, [focusedPrintFormatId, installedPrintFormats, formatsForDocType, selectedId, setFocusedPrintFormatId]);

  // Keep activeDocType inside installed filtered module
  useEffect(() => {
    if (visibleDocTypes.length > 0 && !visibleDocTypes.some(d => d.docType === activeDocType)) {
      setActiveDocType(visibleDocTypes[0].docType);
      setSelectedId('');
    }
  }, [visibleDocTypes, activeDocType]);

  const patchDraft = (patch: Partial<PrintFormat>) => {
    setDraft(prev => (prev ? { ...prev, ...patch } : null));
    setIsDirty(true);
  };

  const activeCatalogEntry = useMemo(
    () => (draft ? getPrintDocCatalogEntry(draft.docType) : PRINT_DOCTYPES[0]),
    [draft]
  );

  const linkedCustomFields = useMemo(() => {
    if (!activeCatalogEntry.linkedBuildDocTypeKey) return [];
    return getDocTypeConfig(activeCatalogEntry.linkedBuildDocTypeKey).customFields;
  }, [activeCatalogEntry, getDocTypeConfig]);

  const currentSections: PrintBuilderSection[] = useMemo(() => {
    if (!draft) return [];
    if (draft.builderSections && draft.builderSections.length > 0) return draft.builderSections;
    return createDefaultBuilderSections(draft.docType, linkedCustomFields);
  }, [draft, linkedCustomFields]);

  const firstFieldsSection = useMemo(
    () => currentSections.find(s => s.kind === 'fields'),
    [currentSections]
  );

  useEffect(() => {
    if (
      firstFieldsSection &&
      (!targetSecId || !currentSections.some(s => s.id === targetSecId && s.kind === 'fields'))
    ) {
      setTargetSecId(firstFieldsSection.id);
      setTargetColIdx(0);
    }
  }, [firstFieldsSection, targetSecId, currentSections]);

  const currentTableColumns: PrintBuilderTableColumn[] = useMemo(() => {
    if (!draft) return [];
    if (draft.tableColumns && draft.tableColumns.length > 0) return draft.tableColumns;
    return activeCatalogEntry.defaultTableColumns.map(c => ({ ...c }));
  }, [draft, activeCatalogEntry]);

  const filteredPaletteFields = useMemo(() => {
    const q = paletteSearch.trim().toLowerCase();
    if (!q) return activeCatalogEntry.availableFields;
    return activeCatalogEntry.availableFields.filter(
      f =>
        f.labelAr.toLowerCase().includes(q) ||
        f.labelEn.toLowerCase().includes(q) ||
        f.key.toLowerCase().includes(q)
    );
  }, [activeCatalogEntry, paletteSearch]);

  const sampleDoc = useMemo(() => {
    if (!draft) return null;
    return buildSampleDocForPreview(draft.docType, linkedCustomFields, previewIsAr);
  }, [draft, linkedCustomFields, previewIsAr]);

  const handleSelectFormatId = (id: string) => {
    const pf = formatsForDocType.find(f => f.id === id);
    if (!pf) return;
    setSelectedId(pf.id);
    setDraft({ ...pf });
    setIsDirty(false);
    setSaveNotice('');
  };

  const handleCreateCustom = () => {
    const meta = getPrintDocCatalogEntry(activeDocType);
    const customFields = meta.linkedBuildDocTypeKey
      ? getDocTypeConfig(meta.linkedBuildDocTypeKey).customFields
      : [];
    const zatcaInstalled = isModuleEnabledForCompany('zatca');
    const created = addPrintFormat({
      docType: activeDocType,
      nameAr: `${meta.labelAr} (مخصص)`,
      nameEn: `${meta.labelEn} (Custom)`,
      isSystem: false,
      isDefault: false,
      layoutPreset:
        !zatcaInstalled && meta.defaultPreset === 'zatca_bilingual' ? 'classic' : meta.defaultPreset,
      paperSize: meta.defaultPaperSize,
      accentColor: meta.defaultAccentColor,
      fontScale: 'md',
      fontFamily: 'sans',
      pageMarginsMm: 15,
      headerStyle: meta.defaultHeaderStyle,
      titleOverrideAr: meta.defaultTitleAr,
      titleOverrideEn: meta.defaultTitleEn,
      showLogo: true,
      showCompanyDetails: true,
      showVatCr: true,
      showQrCode: zatcaInstalled ? meta.showQrCode : false,
      showClientDetails: true,
      showCostCenter: true,
      showWarehouse: meta.showWarehouse,
      showPaymentMethod: meta.showPaymentMethod,
      showItemCode: false,
      showDiscountColumn: true,
      showTaxColumn: !meta.hideTaxTotals,
      showBankDetails: meta.showBankDetails,
      showNotes: true,
      showTerms: true,
      showCustomFields: true,
      showSignature: true,
      showSectionHeadings: true,
      signatureLeftLabelAr: 'توقيع المستلم',
      signatureLeftLabelEn: 'Received By',
      signatureRightLabelAr: 'الختم والتوقيع المعتمد',
      signatureRightLabelEn: 'Authorized Signature',
      builderSections: createDefaultBuilderSections(activeDocType, customFields),
      tableColumns: meta.defaultTableColumns.map(c => ({ ...c })),
      extraBlocks: []
    });
    setSelectedId(created.id);
    setDraft({ ...created });
    setIsDirty(false);
    showNotice(isAr ? 'تم إنشاء قالب طباعة جديد' : 'New print format created');
  };

  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!draft) return;
    updatePrintFormat(draft.id, draft);
    setIsDirty(false);
    showNotice(isAr ? 'تم حفظ نموذج الطباعة بنجاح' : 'Print format saved');
  };

  // --- Sections mutators ---
  const setSections = (updater: (prev: PrintBuilderSection[]) => PrintBuilderSection[]) => {
    if (!draft) return;
    const base =
      draft.builderSections && draft.builderSections.length > 0
        ? draft.builderSections
        : createDefaultBuilderSections(draft.docType, linkedCustomFields);
    patchDraft({ builderSections: updater(base) });
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    setSections(prev => {
      const nextIdx = idx + dir;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const clone = [...prev];
      const [item] = clone.splice(idx, 1);
      clone.splice(nextIdx, 0, item);
      return clone;
    });
  };

  const addSection = (kind: PrintBuilderSectionKind) => {
    const newSec: PrintBuilderSection = {
      id: `sec-${Date.now().toString(36)}`,
      kind,
      headingAr:
        kind === 'fields'
          ? 'قسم بيانات إضافي'
          : kind === 'items_table'
          ? 'جدول البنود'
          : kind === 'totals'
          ? 'الملخص المالي'
          : 'التوقيعات',
      headingEn:
        kind === 'fields'
          ? 'Additional Section'
          : kind === 'items_table'
          ? 'Line Items Table'
          : kind === 'totals'
          ? 'Financial Totals'
          : 'Signatures',
      columnsCount: kind === 'fields' ? 2 : 1,
      columns: kind === 'fields' ? [[], []] : [[]],
      showBorder: kind === 'fields' || kind === 'items_table'
    };
    setSections(prev => [...prev, newSec]);
    if (kind === 'fields') {
      setTargetSecId(newSec.id);
      setTargetColIdx(0);
    }
  };

  const updateSection = (secId: string, patch: Partial<PrintBuilderSection>) => {
    setSections(prev =>
      prev.map(s => {
        if (s.id !== secId) return s;
        const next: PrintBuilderSection = { ...s, ...patch };
        if (patch.columnsCount && patch.columnsCount !== s.columnsCount) {
          const targetCols = patch.columnsCount;
          const cols: PrintBuilderFieldItem[][] = Array.from({ length: targetCols }, (_, i) =>
            s.columns[i] ? [...s.columns[i]] : []
          );
          if (s.columns.length > targetCols) {
            for (let i = targetCols; i < s.columns.length; i++) {
              cols[targetCols - 1].push(...(s.columns[i] || []));
            }
          }
          next.columns = cols;
        }
        return next;
      })
    );
  };

  const removeSection = (secId: string) => {
    setSections(prev => prev.filter(s => s.id !== secId));
  };

  const addPaletteItemToSection = (
    opt:
      | { kind: 'std'; opt: PrintFieldPaletteOption }
      | { kind: 'cf'; cf: DocTypeCustomField }
      | { kind: 'special'; type: 'custom_html' | 'divider' | 'spacer' }
  ) => {
    const destSec =
      currentSections.find(s => s.id === targetSecId && s.kind === 'fields') || firstFieldsSection;
    if (!destSec) return;
    const safeCol = Math.min(targetColIdx, destSec.columnsCount - 1);

    let newItem: PrintBuilderFieldItem;
    if (opt.kind === 'std') {
      newItem = {
        id: `pbf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'field',
        fieldKey: opt.opt.key,
        labelAr: opt.opt.labelAr,
        labelEn: opt.opt.labelEn,
        bold: Boolean(opt.opt.boldDefault),
        align: 'start'
      };
    } else if (opt.kind === 'cf') {
      newItem = {
        id: `pbf-cf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'custom_field',
        fieldKey: `cf:${opt.cf.fieldKey}`,
        labelAr: opt.cf.labelAr,
        labelEn: opt.cf.labelEn,
        align: 'start'
      };
    } else {
      newItem = {
        id: `pbf-${opt.type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: opt.type,
        fieldKey: opt.type,
        labelAr: opt.type === 'custom_html' ? 'نص مخصص' : opt.type === 'divider' ? 'خط فاصل' : 'مسافة',
        labelEn: opt.type === 'custom_html' ? 'Custom Text' : opt.type === 'divider' ? 'Divider' : 'Spacer',
        htmlContentAr: opt.type === 'custom_html' ? 'نص أو ملاحظة مخصصة...' : undefined,
        htmlContentEn: opt.type === 'custom_html' ? 'Custom text block...' : undefined
      };
    }

    setSections(prev =>
      prev.map(s => {
        if (s.id !== destSec.id) return s;
        const cols = s.columns.map((c, idx) => (idx === safeCol ? [...c, newItem] : c));
        return { ...s, columns: cols };
      })
    );
  };

  const mutateFieldInSection = (
    secId: string,
    colIdx: number,
    itemId: string,
    action: 'up' | 'down' | 'left' | 'right' | 'remove' | { patch: Partial<PrintBuilderFieldItem> }
  ) => {
    setSections(prev =>
      prev.map(s => {
        if (s.id !== secId) return s;
        const cols = s.columns.map(c => [...c]);
        const list = cols[colIdx] || [];
        const idx = list.findIndex(f => f.id === itemId);
        if (idx === -1) return s;

        if (action === 'remove') {
          list.splice(idx, 1);
        } else if (action === 'up' && idx > 0) {
          const [m] = list.splice(idx, 1);
          list.splice(idx - 1, 0, m);
        } else if (action === 'down' && idx < list.length - 1) {
          const [m] = list.splice(idx, 1);
          list.splice(idx + 1, 0, m);
        } else if (action === 'left' && colIdx > 0) {
          const [m] = list.splice(idx, 1);
          cols[colIdx - 1].push(m);
        } else if (action === 'right' && colIdx < cols.length - 1) {
          const [m] = list.splice(idx, 1);
          cols[colIdx + 1].push(m);
        } else if (typeof action === 'object') {
          list[idx] = { ...list[idx], ...action.patch };
        }
        return { ...s, columns: cols };
      })
    );
  };

  const setTableColumns = (updater: (prev: PrintBuilderTableColumn[]) => PrintBuilderTableColumn[]) => {
    if (!draft) return;
    patchDraft({ tableColumns: updater(currentTableColumns) });
  };

  const moveTableCol = (idx: number, dir: -1 | 1) => {
    setTableColumns(prev => {
      const next = idx + dir;
      if (next < 0 || next >= prev.length) return prev;
      const clone = [...prev];
      const [item] = clone.splice(idx, 1);
      clone.splice(next, 0, item);
      return clone;
    });
  };

  const addExtraBlock = () => {
    if (!draft) return;
    const newBlock: PrintFormatExtraBlock = {
      id: `blk-${Date.now().toString(36)}`,
      titleAr: 'إقرار / ملاحظة إضافية',
      titleEn: 'Extra Block',
      contentAr: 'اكتب المحتوى الإضافي هنا...',
      contentEn: 'Enter additional content here...',
      position: 'after_items'
    };
    patchDraft({ extraBlocks: [...(draft.extraBlocks || []), newBlock] });
  };

  const updateExtraBlock = (id: string, patch: Partial<PrintFormatExtraBlock>) => {
    if (!draft) return;
    patchDraft({
      extraBlocks: (draft.extraBlocks || []).map(b => (b.id === id ? { ...b, ...patch } : b))
    });
  };

  const removeExtraBlock = (id: string) => {
    if (!draft) return;
    patchDraft({
      extraBlocks: (draft.extraBlocks || []).filter(b => b.id !== id)
    });
  };

  const visibilityGroups: {
    titleAr: string;
    titleEn: string;
    items: [keyof PrintFormat, string][];
  }[] = [
    {
      titleAr: 'الترويسة والهوية',
      titleEn: 'Header & Identity',
      items: [
        ['showLogo', isAr ? 'الشعار' : 'Logo'],
        ['showCompanyDetails', isAr ? 'بيانات الشركة' : 'Company Info'],
        ['showVatCr', isAr ? 'الضريبي / السجل' : 'VAT & CR'],
        ['showQrCode', isAr ? 'رمز QR' : 'QR Code']
      ]
    },
    {
      titleAr: 'المستند والطرف',
      titleEn: 'Document & Party',
      items: [
        ['showClientDetails', isAr ? 'بيانات الطرف' : 'Party Details'],
        ['showWarehouse', isAr ? 'المستودع' : 'Warehouse'],
        ['showCostCenter', isAr ? 'مركز التكلفة' : 'Cost Center'],
        ['showPaymentMethod', isAr ? 'طريقة السداد' : 'Payment Mode'],
        ['showSectionHeadings', isAr ? 'عناوين الأقسام' : 'Section Headings']
      ]
    },
    {
      titleAr: 'الجدول والتذييل',
      titleEn: 'Table & Footer',
      items: [
        ['showItemCode', isAr ? 'كود الصنف' : 'Item Code'],
        ['showDiscountColumn', isAr ? 'عمود الخصم' : 'Discount'],
        ['showTaxColumn', isAr ? 'عمود الضريبة' : 'Tax'],
        ['showBankDetails', isAr ? 'بيانات البنك' : 'Bank Details'],
        ['showNotes', isAr ? 'الملاحظات' : 'Notes'],
        ['showTerms', isAr ? 'الشروط' : 'Terms'],
        ['showCustomFields', isAr ? 'الحقول المخصصة' : 'Custom Fields'],
        ['showSignature', isAr ? 'التوقيعات' : 'Signatures']
      ]
    }
  ];

  const inputClass =
    'w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500';

  return (
    <div className="space-y-4">
      {/* Document Type Selector Panel (All visible, wrapped — no horizontal scroll) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setModuleFilter('all')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                moduleFilter === 'all'
                  ? 'bg-slate-900 dark:bg-indigo-600 text-white'
                  : 'bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {isAr ? 'الكل' : 'All'} ({installedPrintDocTypes.length})
            </button>
            {installedPrintModules.map(m => (
              <button
                key={m.key}
                type="button"
                onClick={() => setModuleFilter(m.key)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  moduleFilter === m.key
                    ? 'bg-slate-900 dark:bg-indigo-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {isAr ? m.labelAr : m.labelEn} ({moduleDocCounts[m.key] || 0})
              </button>
            ))}
          </div>

          <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
            {isAr
              ? `${installedPrintFormats.length} قالب للوحدات المثبتة`
              : `${installedPrintFormats.length} formats`}
          </span>
        </div>

        {/* Full wrapped grid of installed DocTypes — all visible at once */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800">
          {visibleDocTypes.map(d => {
            const active = activeDocType === d.docType;
            const cnt = docTypeCounts[d.docType] || 0;
            return (
              <button
                key={d.docType}
                type="button"
                onClick={() => {
                  setActiveDocType(d.docType);
                  setSelectedId('');
                }}
                className={`flex flex-col items-start gap-0.5 px-3 py-2 rounded-lg border text-start transition-colors min-w-0 ${
                  active
                    ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 dark:border-indigo-600 text-indigo-800 dark:text-indigo-200 shadow-xs'
                    : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:border-indigo-300 dark:hover:border-slate-600'
                }`}
              >
                <div className="w-full flex items-center justify-between gap-1.5">
                  <span className="text-xs font-bold leading-snug truncate">
                    {isAr ? d.labelAr : d.labelEn}
                  </span>
                  <span
                    className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded shrink-0 ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {cnt}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 truncate w-full">
                  {isAr ? d.moduleAr : d.moduleEn} · {d.defaultPaperSize}
                </span>
              </button>
            );
          })}
          {visibleDocTypes.length === 0 && (
            <div className="col-span-full py-6 text-center text-xs text-slate-400">
              {isAr
                ? 'لا توجد نماذج طباعة للوحدات المثبتة حالياً.'
                : 'No print formats available for installed modules.'}
            </div>
          )}
        </div>

        {/* Active Format Action Toolbar */}
        {draft && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                {isAr ? 'النموذج:' : 'Format:'}
              </label>
              <select
                value={selectedId}
                onChange={e => handleSelectFormatId(e.target.value)}
                className="px-2.5 py-1.5 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 max-w-xs min-w-[200px]"
              >
                {formatsForDocType.map(pf => (
                  <option key={pf.id} value={pf.id}>
                    {(isAr ? pf.nameAr : pf.nameEn) + (pf.isDefault ? (isAr ? ' — افتراضي' : ' — Default') : '')}
                  </option>
                ))}
              </select>

              {draft.isDefault ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'الافتراضي لهذا المستند' : 'Default'}</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDefaultPrintFormat(draft.id);
                    setDraft(prev => (prev ? { ...prev, isDefault: true } : null));
                    showNotice(isAr ? 'تم تعيين القالب كافتراضي' : 'Set as default');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 whitespace-nowrap shrink-0"
                >
                  <Star className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تعيين كافتراضي' : 'Set Default'}</span>
                </button>
              )}

              {isDirty && (
                <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                  · {isAr ? 'تعديلات غير محفوظة' : 'Unsaved changes'}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const copy = duplicatePrintFormat(draft.id);
                  if (copy) {
                    setSelectedId(copy.id);
                    setDraft({ ...copy });
                    setIsDirty(false);
                    showNotice(isAr ? 'تم نسخ القالب للتخصيص' : 'Format duplicated');
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{isAr ? 'نسخ وتخصيص' : 'Duplicate'}</span>
              </button>

              {draft.isSystem ? (
                <button
                  type="button"
                  onClick={() => {
                    pendingResetIdRef.current = draft.id;
                    resetSystemPrintFormat(draft.docType);
                    showNotice(isAr ? 'تمت استعادة القالب القياسي' : 'System default restored');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'استعادة القياسي' : 'Reset'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (deletePrintFormat(draft.id)) {
                      showNotice(isAr ? 'تم حذف القالب المخصص' : 'Custom format deleted');
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'حذف' : 'Delete'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCreateCustom}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'قالب جديد' : 'New'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSave()}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors ${
                  isDirty
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isAr ? 'حفظ التعديلات' : 'Save'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {saveNotice && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{saveNotice}</span>
        </div>
      )}

      {/* Main Split-Pane Visual Studio: Controls + Live Sticky Paper Preview */}
      {!draft ? (
        <div className="p-10 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-400">
          {isAr ? 'اختر نوع مستند لبدء تعديل قالب الطباعة' : 'Select a document type to customize'}
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* EDITOR SIDEBAR */}
          <form
            onSubmit={handleSave}
            className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
          >
            {/* Editor Inner Tabs */}
            <div className="grid grid-cols-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
              {[
                { id: 'style' as const, icon: Settings2, ar: 'المظهر والترويسة', en: 'Style' },
                { id: 'sections' as const, icon: Columns, ar: 'الأقسام والحقول', en: 'Sections' },
                { id: 'table' as const, icon: Table2, ar: 'الجدول والكتل', en: 'Table' }
              ].map(t => {
                const Icon = t.icon;
                const active = editorTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setEditorTab(t.id)}
                    className={`flex items-center justify-center gap-1.5 px-2 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                      active
                        ? 'border-indigo-600 text-indigo-700 dark:text-indigo-300 bg-white dark:bg-slate-900'
                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? t.ar : t.en}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-4 space-y-4 max-h-[calc(100vh-220px)] overflow-y-auto">
              {/* TAB 1: STYLE & HEADER */}
              {editorTab === 'style' && (
                <>
                  {/* Quick Layout Preset Selector */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      {isAr ? 'نمط التصميم الجاهز' : 'Layout Preset'}
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {LAYOUT_PRESETS.map(p => {
                        const active = draft.layoutPreset === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => patchDraft({ layoutPreset: p.id })}
                            className={`px-2 py-2 rounded-lg border text-[11px] font-semibold text-center transition-colors ${
                              active
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                            }`}
                          >
                            {isAr ? p.ar : p.en}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Accent Color Swatches with Arabic names */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      {isAr ? 'اللون المميز للنموذج' : 'Accent Color'}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(Object.keys(PRINT_FORMAT_ACCENT_STYLES) as PrintFormatAccentColor[]).map(key => {
                        const style = PRINT_FORMAT_ACCENT_STYLES[key];
                        const active = draft.accentColor === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => patchDraft({ accentColor: key })}
                            className={`inline-flex items-center gap-2 px-2.5 py-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                              active
                                ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded shrink-0"
                              style={{ backgroundColor: style.hex }}
                            />
                            <span className="truncate">{isAr ? ACCENT_LABELS[key].ar : ACCENT_LABELS[key].en}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Names & Titles */}
                  <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'اسم القالب (عربي)' : 'Name (AR)'}
                      </label>
                      <input
                        type="text"
                        value={draft.nameAr}
                        onChange={e => patchDraft({ nameAr: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'اسم القالب (EN)' : 'Name (EN)'}
                      </label>
                      <input
                        type="text"
                        value={draft.nameEn}
                        onChange={e => patchDraft({ nameEn: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'عنوان المستند (عربي)' : 'Doc Title (AR)'}
                      </label>
                      <input
                        type="text"
                        value={draft.titleOverrideAr || ''}
                        onChange={e => patchDraft({ titleOverrideAr: e.target.value })}
                        placeholder={activeCatalogEntry.defaultTitleAr}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'عنوان المستند (EN)' : 'Doc Title (EN)'}
                      </label>
                      <input
                        type="text"
                        value={draft.titleOverrideEn || ''}
                        onChange={e => patchDraft({ titleOverrideEn: e.target.value })}
                        placeholder={activeCatalogEntry.defaultTitleEn}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'عنوان فرعي (عربي)' : 'Subtitle (AR)'}
                      </label>
                      <input
                        type="text"
                        value={draft.subtitleAr || ''}
                        onChange={e => patchDraft({ subtitleAr: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'عنوان فرعي (EN)' : 'Subtitle (EN)'}
                      </label>
                      <input
                        type="text"
                        value={draft.subtitleEn || ''}
                        onChange={e => patchDraft({ subtitleEn: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {/* Page & Typography Settings */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'مقاس الورق' : 'Paper Size'}
                      </label>
                      <select
                        value={draft.paperSize}
                        onChange={e => patchDraft({ paperSize: e.target.value as PrintFormatPaperSize })}
                        className={inputClass}
                      >
                        <option value="A4">A4</option>
                        <option value="A5">A5</option>
                        <option value="Letter">Letter</option>
                        <option value="Thermal80">Thermal 80mm</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'نمط الترويسة' : 'Header Style'}
                      </label>
                      <select
                        value={draft.headerStyle}
                        onChange={e => patchDraft({ headerStyle: e.target.value as PrintFormatHeaderStyle })}
                        className={inputClass}
                      >
                        <option value="split">{isAr ? 'متقابل' : 'Split'}</option>
                        <option value="centered">{isAr ? 'متوسط' : 'Centered'}</option>
                        <option value="banner">{isAr ? 'شريط ملون' : 'Banner'}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'حجم الخط' : 'Font Size'}
                      </label>
                      <select
                        value={draft.fontScale}
                        onChange={e => patchDraft({ fontScale: e.target.value as PrintFormatFontScale })}
                        className={inputClass}
                      >
                        <option value="sm">{isAr ? 'صغير' : 'Small'}</option>
                        <option value="md">{isAr ? 'متوسط' : 'Medium'}</option>
                        <option value="lg">{isAr ? 'كبير' : 'Large'}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'نوع الخط' : 'Font Family'}
                      </label>
                      <select
                        value={draft.fontFamily || 'sans'}
                        onChange={e =>
                          patchDraft({ fontFamily: e.target.value as 'sans' | 'cairo' | 'mono' })
                        }
                        className={inputClass}
                      >
                        <option value="sans">{isAr ? 'قياسي (Sans)' : 'Sans'}</option>
                        <option value="cairo">{isAr ? 'خط القاهرة' : 'Cairo'}</option>
                        <option value="mono">{isAr ? 'رقمي (Mono)' : 'Mono'}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'الهوامش' : 'Margins'}
                      </label>
                      <select
                        value={draft.pageMarginsMm ?? 15}
                        onChange={e => patchDraft({ pageMarginsMm: Number(e.target.value) })}
                        className={inputClass}
                      >
                        <option value={8}>{isAr ? 'ضيقة (8مم)' : '8mm'}</option>
                        <option value={15}>{isAr ? 'قياسية (15مم)' : '15mm'}</option>
                        <option value={24}>{isAr ? 'واسعة (24مم)' : '24mm'}</option>
                      </select>
                    </div>
                  </div>

                  {/* Grouped Visibility Toggles */}
                  <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    {visibilityGroups.map(group => (
                      <div key={group.titleAr} className="space-y-1.5">
                        <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          {isAr ? group.titleAr : group.titleEn}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {group.items.map(([field, label]) => {
                            const on = Boolean(draft[field]);
                            return (
                              <button
                                key={field}
                                type="button"
                                onClick={() => patchDraft({ [field]: !on } as Partial<PrintFormat>)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors ${
                                  on
                                    ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300'
                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-300'
                                }`}
                              >
                                {on ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 opacity-60" />}
                                <span>{label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Signatures & Footer */}
                  <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'توقيع المستلم (عربي)' : 'Left Sig (AR)'}
                      </label>
                      <input
                        type="text"
                        value={draft.signatureLeftLabelAr || ''}
                        onChange={e => patchDraft({ signatureLeftLabelAr: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'التوقيع المعتمد (عربي)' : 'Right Sig (AR)'}
                      </label>
                      <input
                        type="text"
                        value={draft.signatureRightLabelAr || ''}
                        onChange={e => patchDraft({ signatureRightLabelAr: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'ملاحظة التذييل (عربي)' : 'Footer Note (AR)'}
                      </label>
                      <input
                        type="text"
                        value={draft.footerNoteAr || ''}
                        onChange={e => patchDraft({ footerNoteAr: e.target.value })}
                        placeholder={isAr ? 'شكراً لتعاملكم معنا...' : 'Thank you for your business...'}
                        className={inputClass}
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'ملاحظة التذييل (EN)' : 'Footer Note (EN)'}
                      </label>
                      <input
                        type="text"
                        value={draft.footerNoteEn || ''}
                        onChange={e => patchDraft({ footerNoteEn: e.target.value })}
                        placeholder="Thank you for your business..."
                        className={inputClass}
                      />
                    </div>
                  </div>
                </>
              )}

              {/* TAB 2: SECTIONS & FIELDS BUILDER */}
              {editorTab === 'sections' && (
                <div className="space-y-4">
                  {/* Searchable Field Palette */}
                  <div className="space-y-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {isAr ? 'الحقول والعناصر الجاهزة' : 'Fields & Elements Palette'}
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {activeCatalogEntry.availableFields.length + linkedCustomFields.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={targetSecId}
                        onChange={e => {
                          setTargetSecId(e.target.value);
                          setTargetColIdx(0);
                        }}
                        className={inputClass}
                      >
                        {currentSections
                          .filter(s => s.kind === 'fields')
                          .map((s, i) => (
                            <option key={s.id} value={s.id}>
                              {isAr ? s.headingAr || `قسم ${i + 1}` : s.headingEn || `Section ${i + 1}`}
                            </option>
                          ))}
                      </select>
                      <select
                        value={targetColIdx}
                        onChange={e => setTargetColIdx(Number(e.target.value))}
                        className={inputClass}
                      >
                        {Array.from(
                          {
                            length:
                              currentSections.find(s => s.id === targetSecId)?.columnsCount || 2
                          },
                          (_, i) => (
                            <option key={i} value={i}>
                              {isAr ? `العمود ${i + 1}` : `Column ${i + 1}`}
                            </option>
                          )
                        )}
                      </select>
                    </div>

                    {/* Quick layout buttons */}
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => addSection('fields')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold border border-indigo-200/80 dark:border-indigo-800/70"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{isAr ? 'قسم حقول جديد' : 'Section Break'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => addPaletteItemToSection({ kind: 'special', type: 'custom_html' })}
                        className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold"
                      >
                        + {isAr ? 'نص مخصص' : 'Custom Text'}
                      </button>
                      <button
                        type="button"
                        onClick={() => addPaletteItemToSection({ kind: 'special', type: 'divider' })}
                        className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold"
                      >
                        + {isAr ? 'فاصل أفقي' : 'Divider'}
                      </button>
                      <button
                        type="button"
                        onClick={() => addPaletteItemToSection({ kind: 'special', type: 'spacer' })}
                        className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold"
                      >
                        + {isAr ? 'مسافة فارغة' : 'Spacer'}
                      </button>
                    </div>

                    {/* Search palette */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 start-2.5 text-slate-400" />
                      <input
                        type="text"
                        value={paletteSearch}
                        onChange={e => setPaletteSearch(e.target.value)}
                        placeholder={isAr ? 'ابحث في حقول المستند...' : 'Search fields...'}
                        className="w-full ps-8 pe-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                      {filteredPaletteFields.map(af => (
                        <button
                          key={af.key}
                          type="button"
                          onClick={() => addPaletteItemToSection({ kind: 'std', opt: af })}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-medium hover:border-indigo-400 text-slate-700 dark:text-slate-200"
                        >
                          <Plus className="w-3 h-3 text-indigo-500" />
                          <span>{isAr ? af.labelAr : af.labelEn}</span>
                        </button>
                      ))}
                      {linkedCustomFields.map(cf => (
                        <button
                          key={cf.id}
                          type="button"
                          onClick={() => addPaletteItemToSection({ kind: 'cf', cf })}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] font-medium text-amber-800 dark:text-amber-300"
                        >
                          <Plus className="w-3 h-3" />
                          <span>{isAr ? cf.labelAr : cf.labelEn}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Sections Stack */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {isAr ? 'ترتيب أقسام الصفحة' : 'Page Sections'} ({currentSections.length})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSections(() =>
                            createDefaultBuilderSections(draft.docType, linkedCustomFields)
                          )
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{isAr ? 'استعادة التخطيط' : 'Reset'}</span>
                      </button>
                    </div>

                    {currentSections.map((sec, sIdx) => (
                      <div
                        key={sec.id}
                        className={`p-3 rounded-lg border space-y-2 ${
                          sec.hidden
                            ? 'border-dashed border-slate-300 dark:border-slate-700 opacity-60 bg-slate-50/40 dark:bg-slate-800/20'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50/40 dark:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            <LayoutTemplate className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                            <input
                              type="text"
                              value={isAr ? sec.headingAr || '' : sec.headingEn || ''}
                              onChange={e =>
                                updateSection(
                                  sec.id,
                                  isAr ? { headingAr: e.target.value } : { headingEn: e.target.value }
                                )
                              }
                              className="px-2 py-1 text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 min-w-0 flex-1"
                            />
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {sec.kind === 'fields' && (
                              <select
                                value={sec.columnsCount}
                                onChange={e =>
                                  updateSection(sec.id, {
                                    columnsCount: Number(e.target.value) as 1 | 2 | 3 | 4
                                  })
                                }
                                className="px-1.5 py-1 text-[11px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-700 dark:text-slate-200"
                              >
                                <option value={1}>1 {isAr ? 'عمود' : 'Col'}</option>
                                <option value={2}>2 {isAr ? 'عمود' : 'Col'}</option>
                                <option value={3}>3 {isAr ? 'أعمدة' : 'Cols'}</option>
                                <option value={4}>4 {isAr ? 'أعمدة' : 'Cols'}</option>
                              </select>
                            )}
                            <button
                              type="button"
                              onClick={() => updateSection(sec.id, { hidden: !sec.hidden })}
                              className="p-1 rounded hover:bg-white dark:hover:bg-slate-800 text-slate-500"
                              title={sec.hidden ? (isAr ? 'إظهار' : 'Show') : isAr ? 'إخفاء' : 'Hide'}
                            >
                              {sec.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              disabled={sIdx === 0}
                              onClick={() => moveSection(sIdx, -1)}
                              className="p-1 rounded hover:bg-white dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={sIdx === currentSections.length - 1}
                              onClick={() => moveSection(sIdx, 1)}
                              className="p-1 rounded hover:bg-white dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            {sec.kind === 'fields' && (
                              <button
                                type="button"
                                onClick={() => removeSection(sec.id)}
                                className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {sec.kind === 'fields' && (
                          <div className="space-y-1.5">
                            {sec.columns.slice(0, sec.columnsCount).map((colFields, cIdx) => (
                              <div
                                key={cIdx}
                                className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/70 space-y-1"
                              >
                                <div className="text-[10px] font-semibold text-slate-400">
                                  {isAr ? `العمود ${cIdx + 1}` : `Col ${cIdx + 1}`} · {colFields.length}
                                </div>
                                {colFields.map((item, fIdx) => (
                                  <div
                                    key={item.id}
                                    className="px-2 py-1 rounded bg-slate-50 dark:bg-slate-800/70 text-[11px] space-y-1"
                                  >
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                                        {isAr ? item.labelAr || item.fieldKey : item.labelEn || item.fieldKey}
                                      </span>
                                      <div className="flex items-center gap-0.5 shrink-0">
                                        {cIdx > 0 && (
                                          <button
                                            type="button"
                                            onClick={() => mutateFieldInSection(sec.id, cIdx, item.id, 'left')}
                                            className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-300"
                                          >
                                            <ArrowRight className="w-3 h-3" />
                                          </button>
                                        )}
                                        {cIdx < sec.columnsCount - 1 && (
                                          <button
                                            type="button"
                                            onClick={() => mutateFieldInSection(sec.id, cIdx, item.id, 'right')}
                                            className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-300"
                                          >
                                            <ArrowLeft className="w-3 h-3" />
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          disabled={fIdx === 0}
                                          onClick={() => mutateFieldInSection(sec.id, cIdx, item.id, 'up')}
                                          className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-300 disabled:opacity-30"
                                        >
                                          <ArrowUp className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          disabled={fIdx === colFields.length - 1}
                                          onClick={() => mutateFieldInSection(sec.id, cIdx, item.id, 'down')}
                                          className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-300 disabled:opacity-30"
                                        >
                                          <ArrowDown className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => mutateFieldInSection(sec.id, cIdx, item.id, 'remove')}
                                          className="p-0.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      </div>
                                    </div>
                                    {item.type !== 'divider' && item.type !== 'spacer' && (
                                      <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-600 dark:text-slate-400">
                                        <label className="inline-flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="checkbox"
                                            checked={Boolean(item.bold)}
                                            onChange={e =>
                                              mutateFieldInSection(sec.id, cIdx, item.id, {
                                                patch: { bold: e.target.checked }
                                              })
                                            }
                                          />
                                          <span>{isAr ? 'عريض' : 'Bold'}</span>
                                        </label>
                                        <label className="inline-flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="checkbox"
                                            checked={Boolean(item.hideLabel)}
                                            onChange={e =>
                                              mutateFieldInSection(sec.id, cIdx, item.id, {
                                                patch: { hideLabel: e.target.checked }
                                              })
                                            }
                                          />
                                          <span>{isAr ? 'بدون عنوان' : 'No label'}</span>
                                        </label>
                                        {item.type === 'custom_html' && (
                                          <input
                                            type="text"
                                            value={isAr ? item.htmlContentAr || '' : item.htmlContentEn || ''}
                                            onChange={e =>
                                              mutateFieldInSection(sec.id, cIdx, item.id, {
                                                patch: isAr
                                                  ? { htmlContentAr: e.target.value }
                                                  : { htmlContentEn: e.target.value }
                                              })
                                            }
                                            className="w-full px-1.5 py-0.5 text-[10px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                                          />
                                        )}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: TABLE COLUMNS & EXTRA BLOCKS */}
              {editorTab === 'table' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {isAr ? 'أعمدة جدول البنود' : 'Line Items Columns'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setTableColumns(() =>
                            activeCatalogEntry.defaultTableColumns.map(c => ({ ...c }))
                          )
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{isAr ? 'استعادة الأعمدة' : 'Reset'}</span>
                      </button>
                    </div>

                    <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                      {currentTableColumns.map((col, idx) => (
                        <div
                          key={col.key}
                          className="p-2 bg-white dark:bg-slate-900 flex items-center gap-2 text-xs"
                        >
                          <input
                            type="checkbox"
                            checked={col.visible}
                            onChange={e =>
                              setTableColumns(prev =>
                                prev.map((c, i) => (i === idx ? { ...c, visible: e.target.checked } : c))
                              )
                            }
                            className="w-3.5 h-3.5 rounded text-indigo-600 shrink-0"
                          />
                          <input
                            type="text"
                            value={isAr ? col.labelAr : col.labelEn}
                            onChange={e =>
                              setTableColumns(prev =>
                                prev.map((c, i) =>
                                  i === idx
                                    ? isAr
                                      ? { ...c, labelAr: e.target.value }
                                      : { ...c, labelEn: e.target.value }
                                    : c
                                )
                              )
                            }
                            className="flex-1 min-w-0 px-2 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                          />
                          <select
                            value={col.align || 'start'}
                            onChange={e =>
                              setTableColumns(prev =>
                                prev.map((c, i) =>
                                  i === idx
                                    ? { ...c, align: e.target.value as 'start' | 'center' | 'end' }
                                    : c
                                )
                              )
                            }
                            className="px-1.5 py-1 text-[11px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-700 dark:text-slate-200 shrink-0"
                          >
                            <option value="start">{isAr ? 'بداية' : 'Start'}</option>
                            <option value="center">{isAr ? 'وسط' : 'Center'}</option>
                            <option value="end">{isAr ? 'نهاية' : 'End'}</option>
                          </select>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveTableCol(idx, -1)}
                              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === currentTableColumns.length - 1}
                              onClick={() => moveTableCol(idx, 1)}
                              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Extra Content Blocks */}
                  <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {isAr ? 'كتل نصية إضافية' : 'Extra Blocks'} ({(draft.extraBlocks || []).length})
                      </span>
                      <button
                        type="button"
                        onClick={addExtraBlock}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{isAr ? 'إضافة كتلة' : 'Add Block'}</span>
                      </button>
                    </div>

                    {(draft.extraBlocks || []).length === 0 ? (
                      <div className="p-4 rounded-lg border border-dashed border-slate-200 dark:border-slate-700 text-center text-[11px] text-slate-400">
                        {isAr
                          ? 'يمكنك إضافة إقرارات قانونية أو بيانات تحويل بنكي تظهر فوق أو أسفل الجدول'
                          : 'Add legal notices or bank instructions above/below the table'}
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {(draft.extraBlocks || []).map(blk => (
                          <div
                            key={blk.id}
                            className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <select
                                value={blk.position}
                                onChange={e =>
                                  updateExtraBlock(blk.id, {
                                    position: e.target.value as PrintFormatExtraBlock['position']
                                  })
                                }
                                className="px-2 py-1 text-[11px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                              >
                                <option value="after_header">{isAr ? 'بعد الترويسة' : 'After Header'}</option>
                                <option value="after_items">{isAr ? 'بعد الجدول' : 'After Table'}</option>
                                <option value="footer">{isAr ? 'في التذييل' : 'Footer'}</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => removeExtraBlock(blk.id)}
                                className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <input
                              type="text"
                              value={isAr ? blk.titleAr : blk.titleEn}
                              onChange={e =>
                                updateExtraBlock(
                                  blk.id,
                                  isAr ? { titleAr: e.target.value } : { titleEn: e.target.value }
                                )
                              }
                              placeholder={isAr ? 'عنوان الكتلة...' : 'Block title...'}
                              className={inputClass}
                            />
                            <textarea
                              rows={2}
                              value={isAr ? blk.contentAr : blk.contentEn}
                              onChange={e =>
                                updateExtraBlock(
                                  blk.id,
                                  isAr ? { contentAr: e.target.value } : { contentEn: e.target.value }
                                )
                              }
                              placeholder={isAr ? 'النص...' : 'Content...'}
                              className={inputClass}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </form>

          {/* ALWAYS-VISIBLE LIVE PAPER PREVIEW */}
          <div className="xl:col-span-7 xl:sticky xl:top-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/40">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Eye className="w-3.5 h-3.5 text-indigo-600" />
                <span>{isAr ? 'معاينة حية فورية' : 'Live Preview'}</span>
                <span className="text-[11px] font-mono text-slate-400 font-normal">
                  {draft.paperSize}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="inline-flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPreviewIsAr(true)}
                    className={`px-2 py-1 font-semibold transition-colors ${
                      previewIsAr
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    عربي
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewIsAr(false)}
                    className={`px-2 py-1 font-semibold transition-colors ${
                      !previewIsAr
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    EN
                  </button>
                </div>

                <div className="inline-flex items-center gap-0.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-1 py-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPreviewZoom(z => Math.max(50, z - 15))}
                    className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    title={isAr ? 'تصغير' : 'Zoom out'}
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-1 font-mono tabular-nums text-slate-600 dark:text-slate-300 w-9 text-center">
                    {previewZoom}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewZoom(z => Math.min(105, z + 15))}
                    className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    title={isAr ? 'تكبير' : 'Zoom in'}
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsFullscreenPreview(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400"
                  title={isAr ? 'تكبير المعاينة' : 'Full Preview'}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-4 bg-slate-200/70 dark:bg-slate-950 overflow-auto max-h-[calc(100vh-220px)] flex justify-center">
              {sampleDoc && (
                <div
                  className="origin-top transition-transform duration-150 shrink-0"
                  style={{
                    transform: `scale(${previewZoom / 100})`,
                    marginBottom: draft.paperSize === 'Thermal80' ? '0px' : undefined
                  }}
                >
                  <div
                    className={`shadow-xl rounded-md overflow-hidden bg-white ${
                      draft.paperSize === 'Thermal80'
                        ? 'w-[340px]'
                        : draft.paperSize === 'A5'
                        ? 'w-[560px]'
                        : 'w-[794px]'
                    }`}
                  >
                    <PrintableDocumentView
                      doc={sampleDoc}
                      format={draft}
                      settings={settings}
                      isAr={previewIsAr}
                      formatCurrency={formatCurrency}
                      customFieldDefs={linkedCustomFields}
                      elementId="print-format-studio-preview"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Live Preview Modal */}
      {isFullscreenPreview && draft && sampleDoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex flex-col p-4"
          onClick={() => setIsFullscreenPreview(false)}
        >
          <div
            className="w-full max-w-5xl mx-auto bg-white dark:bg-slate-900 rounded-xl overflow-hidden flex flex-col max-h-full shadow-2xl border border-slate-200 dark:border-slate-800"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {isAr ? draft.nameAr : draft.nameEn}
                </span>
                <span className="text-xs text-slate-400">· {draft.paperSize}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewIsAr(v => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  <span>{previewIsAr ? 'Switch to EN' : 'التبديل للعربية'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsFullscreenPreview(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-6 bg-slate-200/80 dark:bg-slate-950 overflow-auto flex justify-center">
              <div className="shadow-2xl rounded-md overflow-hidden bg-white">
                <PrintableDocumentView
                  doc={sampleDoc}
                  format={draft}
                  settings={settings}
                  isAr={previewIsAr}
                  formatCurrency={formatCurrency}
                  customFieldDefs={linkedCustomFields}
                  elementId="print-format-studio-full-preview"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
