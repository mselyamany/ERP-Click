import React, { useMemo, useState, useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { DocTypeCustomField, PrintFormat, PrintFormatDocType, WaPilotDocType } from '../../types/erp';
import { getPrintDocCatalogEntry } from '../../utils/printFormatCatalog';
import { PrintableDocData, PrintableDocumentView } from './PrintableDocumentView';
import { SendActionMenu } from './SendActionMenu';

interface DocumentPrintModalProps {
  doc: PrintableDocData;
  onClose: () => void;
  titleAr?: string;
  titleEn?: string;
  initialFormatId?: string;
  customFieldDefs?: DocTypeCustomField[];
  extraHeaderActions?: React.ReactNode;
  extraTopBanner?: React.ReactNode;
  elementId?: string;
}

export const DocumentPrintModal: React.FC<DocumentPrintModalProps> = ({
  doc,
  onClose,
  titleAr,
  titleEn,
  initialFormatId,
  customFieldDefs,
  extraHeaderActions,
  extraTopBanner,
  elementId = 'printable-invoice'
}) => {
  const {
    printFormats,
    getDefaultPrintFormat,
    getDocTypeConfig,
    settings,
    formatCurrency,
    isModuleEnabledForCompany,
    language
  } = useErp();

  const isAr = language === 'ar';
  const isZatcaEnabled = isModuleEnabledForCompany('zatca');

  const mapPrintDocTypeToWaPilot = (dt: PrintFormatDocType): WaPilotDocType | undefined => {
    switch (dt) {
      case 'sales_invoice':
        return 'sales_invoice';
      case 'pos_receipt':
        return 'pos_invoice';
      case 'quotation':
      case 'sales_order':
      case 'purchase_invoice':
      case 'purchase_order':
      case 'work_order':
      case 'maintenance_visit':
      case 'reception_booking':
        return dt;
      case 'payment_voucher':
        return 'payment_entry';
      default:
        return undefined;
    }
  };
  const catalogEntry = useMemo(() => getPrintDocCatalogEntry(doc.docType), [doc.docType]);

  const availableFormats = useMemo(
    () => printFormats.filter(pf => pf.docType === doc.docType),
    [printFormats, doc.docType]
  );

  const [selectedFormatId, setSelectedFormatId] = useState<string>(initialFormatId || '');
  useEffect(() => {
    setSelectedFormatId(initialFormatId || '');
  }, [initialFormatId, doc.docType]);

  const activeFormat: PrintFormat = useMemo(() => {
    const found =
      (selectedFormatId && availableFormats.find(f => f.id === selectedFormatId)) ||
      (initialFormatId && availableFormats.find(f => f.id === initialFormatId)) ||
      getDefaultPrintFormat(doc.docType) ||
      availableFormats[0];
    if (found) return found;
    return {
      id: `fallback-${doc.docType}`,
      docType: doc.docType,
      nameAr: 'النموذج القياسي',
      nameEn: 'Standard Format',
      isDefault: true,
      layoutPreset:
        !isZatcaEnabled && catalogEntry.defaultPreset === 'zatca_bilingual'
          ? 'classic'
          : catalogEntry.defaultPreset,
      paperSize: catalogEntry.defaultPaperSize,
      accentColor: catalogEntry.defaultAccentColor,
      fontScale: 'md',
      headerStyle: 'split',
      showLogo: true,
      showCompanyDetails: true,
      showVatCr: true,
      showQrCode: isZatcaEnabled && catalogEntry.defaultPreset === 'thermal',
      showClientDetails: true,
      showCostCenter: true,
      showWarehouse: true,
      showPaymentMethod: true,
      showItemCode: false,
      showDiscountColumn: true,
      showTaxColumn: !catalogEntry.hideTaxTotals,
      showBankDetails: false,
      showNotes: true,
      showTerms: false,
      showCustomFields: true,
      showSignature: catalogEntry.defaultPreset !== 'thermal',
      createdAt: ''
    };
  }, [initialFormatId, availableFormats, getDefaultPrintFormat, doc.docType, catalogEntry, isZatcaEnabled]);

  const resolvedCustomFields = useMemo(() => {
    if (customFieldDefs) return customFieldDefs;
    if (catalogEntry.linkedBuildDocTypeKey) {
      return getDocTypeConfig(catalogEntry.linkedBuildDocTypeKey).customFields;
    }
    return [];
  }, [customFieldDefs, catalogEntry.linkedBuildDocTypeKey, getDocTypeConfig]);

  const headerTitle = isAr
    ? titleAr || `${catalogEntry.labelAr}: ${doc.number}`
    : titleEn || `${catalogEntry.labelEn}: ${doc.number}`;

  const mappedDocType = mapPrintDocTypeToWaPilot(doc.docType);

  return (
    <div className="fixed inset-0 z-[96] flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white">
      <div className="relative w-full max-w-4xl bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[95vh] flex flex-col print:shadow-none print:border-none print:max-h-none print:my-0">
        {/* Top Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-slate-800 text-white shrink-0 no-print">
          <div className="flex items-center gap-2 text-xs font-semibold min-w-0">
            <Printer className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className="truncate">{headerTitle}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {availableFormats.length > 1 && (
              <select
                value={activeFormat.id}
                onChange={e => setSelectedFormatId(e.target.value)}
                aria-label={isAr ? 'نموذج الطباعة' : 'Print Format'}
                className="px-2.5 py-1.5 rounded-lg bg-slate-700 border border-slate-600 text-white text-xs focus:outline-none"
              >
                {availableFormats.map(pf => (
                  <option key={pf.id} value={pf.id}>
                    {isAr ? pf.nameAr : pf.nameEn || pf.nameAr}
                  </option>
                ))}
              </select>
            )}
            {extraHeaderActions}

            <SendActionMenu
              docType={mappedDocType}
              variant="dark"
              getPayload={() => {
                const totalRow = doc.tableSummaryRows?.find(r => r.isTotal);
                return {
                  referenceName: doc.number,
                  defaultPhone: doc.partyPhone || '',
                  defaultEmail: doc.partyEmail || '',
                  defaultRecipientName: doc.partyName || '',
                  docData: {
                    number: doc.number,
                    issueDate: doc.issueDate,
                    dueDate: doc.dueDate,
                    partyName: doc.partyName,
                    partyPhone: doc.partyPhone,
                    partyEmail: doc.partyEmail,
                    status: doc.status,
                    grandTotal: totalRow?.value ?? doc.grandTotal
                  },
                  printableDoc: doc,
                  printFormatId: activeFormat.id,
                  customFieldDefs: resolvedCustomFields,
                  printableElementId: elementId
                };
              }}
            />

            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isAr ? 'طباعة / حفظ PDF' : 'Print / Save PDF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {extraTopBanner && <div className="no-print shrink-0">{extraTopBanner}</div>}

        {/* Printable Document Canvas */}
        <div className="flex-1 overflow-y-auto bg-white">
          <PrintableDocumentView
            doc={doc}
            format={activeFormat}
            settings={settings}
            isAr={isAr}
            formatCurrency={formatCurrency}
            customFieldDefs={resolvedCustomFields}
            elementId={elementId}
            zatcaEnabled={isZatcaEnabled}
          />
        </div>
      </div>
    </div>
  );
};
