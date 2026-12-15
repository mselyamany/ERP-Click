import React from 'react';
import {
  CompanySettings,
  DocTypeCustomField,
  PrintBuilderFieldItem,
  PrintBuilderSection,
  PrintBuilderTableColumn,
  PrintFormat,
  PrintFormatDocType
} from '../../types/erp';
import { PRINT_FORMAT_ACCENT_STYLES } from '../../utils/buildMetadata';
import { getPrintDocCatalogEntry } from '../../utils/printFormatCatalog';
import { ZatcaQrImage, buildZatcaPhase1QrBase64 } from '../../utils/zatcaQr';
import { useErp } from '../../context/ErpContext';

export interface PrintableLineItem {
  id: string;
  itemCode?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  discountPercent?: number;
  taxPercent?: number;
  total: number;
  extraCells?: Record<string, string | number>;
}

export interface PrintableSummaryRow {
  labelAr: string;
  labelEn: string;
  value: number;
  isNegative?: boolean;
  isTotal?: boolean;
  isHighlight?: boolean;
}

export interface PrintableDocData {
  docType: PrintFormatDocType;
  number: string;
  issueDate: string;
  dueDate?: string;
  partyLabelAr: string;
  partyLabelEn: string;
  partyName: string;
  partyNameEn?: string;
  partyAddress?: string;
  partyPhone?: string;
  partyEmail?: string;
  partyTaxNumber?: string;
  poNumber?: string;
  status: string;
  isReturn?: boolean;
  returnAgainstNo?: string;
  warehouseName?: string;
  costCenterName?: string;
  paymentMethodLabel?: string;
  discountLevel?: 'invoice' | 'item';
  taxLevel?: 'invoice' | 'item' | 'none';
  invoiceDiscountType?: 'percent' | 'amount';
  invoiceDiscountValue?: number;
  invoiceTaxPercent?: number;
  subtotal: number;
  totalDiscount: number;
  totalTax: number;
  grandTotal: number;
  amountPaid: number;
  notes?: string;
  terms?: string;
  items: PrintableLineItem[];
  customFields?: Record<string, string | number | boolean>;
  fieldValues?: Record<string, string | number | undefined>;
  tableSummaryRows?: PrintableSummaryRow[];
  hideTaxTotals?: boolean;
  zatcaQrBase64?: string;
  zatcaUuid?: string;
  zatcaStatus?: string;
}

interface PrintableDocumentViewProps {
  doc: PrintableDocData;
  format: PrintFormat;
  settings: CompanySettings;
  isAr: boolean;
  formatCurrency: (amount: number) => string;
  customFieldDefs?: DocTypeCustomField[];
  elementId?: string;
  zatcaEnabled?: boolean;
}

const DEFAULT_TITLES: Record<PrintFormatDocType, { ar: string; en: string }> = {
  sales_invoice: { ar: 'فاتورة مبيعات', en: 'SALES INVOICE' },
  quotation: { ar: 'عرض أسعار رسمي', en: 'QUOTATION' },
  sales_order: { ar: 'طلب مبيعات', en: 'SALES ORDER' },
  purchase_invoice: { ar: 'فاتورة مشتريات', en: 'PURCHASE INVOICE' },
  purchase_order: { ar: 'أمر شراء', en: 'PURCHASE ORDER' },
  pos_receipt: { ar: 'فاتورة مبيعات مبسطة', en: 'POS RECEIPT' },
  payment_voucher: { ar: 'سند قبض / صرف مالي', en: 'PAYMENT VOUCHER' },
  journal_entry: { ar: 'قيد يومية محاسبي', en: 'JOURNAL VOUCHER' },
  expense_voucher: { ar: 'سند مصروفات تشغيلية', en: 'EXPENSE VOUCHER' },
  stock_entry: { ar: 'إذن حركة مخزنية', en: 'STOCK ENTRY' },
  stock_reconciliation: { ar: 'محضر جرد وتسوية مخزنية', en: 'STOCK RECONCILIATION' },
  salary_slip: { ar: 'قسيمة راتب شهرية', en: 'PAYSLIP' },
  project_contract: { ar: 'عقد اتفاق وتنفيذ أعمال', en: 'PROJECT CONTRACT' },
  project_certificate: { ar: 'مستخلص أعمال ومقاولات', en: 'PROGRESS CERTIFICATE' },
  work_order: { ar: 'أمر تشغيل وتصنيع', en: 'WORK ORDER' },
  bill_of_materials: { ar: 'قائمة مواد ومكونات التصنيع', en: 'BILL OF MATERIALS' },
  maintenance_visit: { ar: 'تقرير زيارة وأعمال صيانة', en: 'MAINTENANCE VISIT REPORT' },
  reception_booking: { ar: 'إيصال حجز واستقبال عيادات', en: 'CLINIC RECEPTION RECEIPT' }
};

export const PrintableDocumentView: React.FC<PrintableDocumentViewProps> = ({
  doc,
  format,
  settings,
  isAr,
  formatCurrency,
  customFieldDefs = [],
  elementId = 'printable-invoice',
  zatcaEnabled
}) => {
  const { isModuleEnabledForCompany } = useErp();
  const isZatcaEnabled = zatcaEnabled ?? isModuleEnabledForCompany('zatca');
  const palette = PRINT_FORMAT_ACCENT_STYLES[format.accentColor] || PRINT_FORMAT_ACCENT_STYLES.slate;
  const catalogEntry = getPrintDocCatalogEntry(doc.docType);
  const isThermal = format.layoutPreset === 'thermal';
  const isMinimal = format.layoutPreset === 'minimal';
  const isModern = format.layoutPreset === 'modern';
  const isZatcaBilingual = isZatcaEnabled && format.layoutPreset === 'zatca_bilingual';
  const isReturnDoc = Boolean(doc.isReturn || doc.grandTotal < 0);
  const hideTaxTotals = Boolean(doc.hideTaxTotals ?? catalogEntry.hideTaxTotals);

  const fontSizeClass =
    format.fontScale === 'sm'
      ? 'text-[11px]'
      : format.fontScale === 'lg'
      ? 'text-sm'
      : 'text-xs';

  const fontFamilyClass =
    format.fontFamily === 'mono'
      ? 'font-mono'
      : 'font-sans';

  const marginClass = isThermal
    ? 'p-4'
    : format.pageMarginsMm === 8
    ? 'p-4 sm:p-5'
    : format.pageMarginsMm === 24
    ? 'p-10 sm:p-12'
    : format.paperSize === 'A5'
    ? 'p-6'
    : 'p-8 sm:p-10';

  const paperWidthClass = isThermal
    ? `max-w-[380px] mx-auto ${marginClass}`
    : format.paperSize === 'A5'
    ? `max-w-xl mx-auto ${marginClass}`
    : marginClass;

  const normalizedOverrideAr =
    !isZatcaEnabled && doc.docType === 'sales_invoice' && format.isSystem && format.titleOverrideAr === 'فاتورة ضريبية'
      ? undefined
      : format.titleOverrideAr;
  const normalizedOverrideEn =
    !isZatcaEnabled && doc.docType === 'sales_invoice' && format.isSystem && format.titleOverrideEn === 'TAX INVOICE'
      ? undefined
      : format.titleOverrideEn;

  const resolvedTitle = isReturnDoc
    ? isAr
      ? 'إشعار دائن / فاتورة مرتجع'
      : 'CREDIT NOTE / RETURN'
    : (isAr ? normalizedOverrideAr : normalizedOverrideEn) ||
      (isAr
        ? (DEFAULT_TITLES[doc.docType]?.ar || catalogEntry.defaultTitleAr)
        : (DEFAULT_TITLES[doc.docType]?.en || catalogEntry.defaultTitleEn));

  const resolvedSubtitle = isAr ? format.subtitleAr : format.subtitleEn;

  const showDiscountCol =
    format.showDiscountColumn &&
    (doc.discountLevel === 'item' || doc.items.some(it => (it.discountPercent || 0) > 0));
  const showTaxCol =
    format.showTaxColumn && doc.taxLevel === 'item';

  const grossSubtotal = doc.subtotal + (doc.totalDiscount || 0);
  const resolvedTaxPct =
    doc.invoiceTaxPercent ??
    (Math.abs(doc.subtotal) > 0
      ? Math.round((Math.abs(doc.totalTax) / Math.abs(doc.subtotal)) * 10000) / 100
      : settings.taxRate);

  const printableCustomFields = customFieldDefs.filter(
    f =>
      f.showInPrint !== false &&
      doc.customFields &&
      doc.customFields[f.fieldKey] !== undefined &&
      String(doc.customFields[f.fieldKey]).trim() !== ''
  );

  const extraAfterHeader = (format.extraBlocks || []).filter(b => b.position === 'after_header');
  const extraAfterItems = (format.extraBlocks || []).filter(b => b.position === 'after_items');
  const extraFooter = (format.extraBlocks || []).filter(b => b.position === 'footer');

  const statusText =
    doc.status === 'paid'
      ? isAr ? 'مسددة بالكامل / معتمد' : 'Paid / Approved'
      : doc.status === 'partial'
      ? isAr ? `مسددة جزئياً (${formatCurrency(doc.amountPaid)})` : 'Partially Paid'
      : doc.status === 'cancelled'
      ? isAr ? 'ملغاة' : 'Cancelled'
      : doc.status === 'draft'
      ? isAr ? 'مسودة' : 'Draft'
      : doc.status === 'sent'
      ? isAr ? 'مؤكد / مرحّل' : 'Confirmed'
      : isAr ? 'غير مسددة' : 'Unpaid';

  const resolveFieldValue = (fieldKey: string): string => {
    if (fieldKey.startsWith('cf:')) {
      const cfKey = fieldKey.slice(3);
      const raw = doc.customFields?.[cfKey];
      if (raw === undefined || raw === null || raw === '') return '';
      if (typeof raw === 'boolean') return raw ? (isAr ? 'نعم' : 'Yes') : (isAr ? 'لا' : 'No');
      return String(raw);
    }

    if (doc.fieldValues && doc.fieldValues[fieldKey] !== undefined) {
      const val = doc.fieldValues[fieldKey];
      if (typeof val === 'number' && /cost|amount|total|salary|deductions|due|debit|credit/i.test(fieldKey)) {
        return formatCurrency(val);
      }
      return val !== undefined ? String(val) : '';
    }

    switch (fieldKey) {
      case 'number':
        return doc.number;
      case 'issueDate':
        return doc.issueDate;
      case 'dueDate':
        return doc.dueDate || '';
      case 'status':
        return statusText;
      case 'partyName':
        return doc.partyName;
      case 'partyPhone':
        return doc.partyPhone || '';
      case 'partyEmail':
        return doc.partyEmail || '';
      case 'partyTaxNumber':
        return doc.partyTaxNumber || '';
      case 'warehouseName':
        return format.showWarehouse ? (doc.warehouseName || '') : '';
      case 'costCenterName':
        return format.showCostCenter ? (doc.costCenterName || '') : '';
      case 'paymentMethodLabel':
        return format.showPaymentMethod ? (doc.paymentMethodLabel || '') : '';
      case 'subtotal':
        return formatCurrency(doc.subtotal);
      case 'totalDiscount':
        return formatCurrency(doc.totalDiscount);
      case 'totalTax':
        return formatCurrency(doc.totalTax);
      case 'grandTotal':
        return formatCurrency(doc.grandTotal);
      case 'amountPaid':
        return formatCurrency(doc.amountPaid);
      case 'notes':
        return format.showNotes ? (doc.notes || '') : '';
      case 'terms':
        return format.showTerms ? (doc.terms || '') : '';
      default:
        return '';
    }
  };

  const renderBlocks = (blocks: typeof extraAfterHeader) => {
    if (blocks.length === 0) return null;
    return (
      <div className="space-y-2">
        {blocks.map(block => {
          const title = isAr ? block.titleAr : block.titleEn || block.titleAr;
          const content = isAr ? block.contentAr : block.contentEn || block.contentAr;
          if (!title && !content) return null;
          return (
            <div
              key={block.id}
              className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 text-slate-700"
            >
              {title && <p className="font-bold text-slate-900 mb-0.5">{title}</p>}
              {content && <p className="whitespace-pre-line">{content}</p>}
            </div>
          );
        })}
      </div>
    );
  };

  const activeTableColumns: PrintBuilderTableColumn[] = React.useMemo(() => {
    const baseCols =
      format.tableColumns && format.tableColumns.length > 0
        ? format.tableColumns
        : catalogEntry.defaultTableColumns;

    return baseCols.filter(col => {
      if (!col.visible) return false;
      if (col.key === 'itemCode' && !format.showItemCode && !format.tableColumns?.some(c => c.key === 'itemCode' && c.visible)) {
        return false;
      }
      if (col.key === 'discountPercent' && (!format.showDiscountColumn || (!showDiscountCol && isThermal))) {
        return false;
      }
      if (col.key === 'taxPercent' && (!format.showTaxColumn || (!showTaxCol && doc.taxLevel === 'none'))) {
        return false;
      }
      if (isThermal && (col.key === 'itemCode' || col.key === 'discountPercent' || col.key === 'taxPercent')) {
        return false;
      }
      return true;
    });
  }, [
    format.tableColumns,
    format.showItemCode,
    format.showDiscountColumn,
    format.showTaxColumn,
    catalogEntry.defaultTableColumns,
    showDiscountCol,
    showTaxCol,
    doc.taxLevel,
    isThermal
  ]);

  const readTableCell = (item: PrintableLineItem, idx: number, colKey: string): React.ReactNode => {
    if (item.extraCells && item.extraCells[colKey] !== undefined) {
      const val = item.extraCells[colKey];
      if (typeof val === 'number' && /debit|credit|amount|discountAmount|cost|price|rate/i.test(colKey)) {
        return val === 0 && (colKey === 'debit' || colKey === 'credit') ? '—' : formatCurrency(val);
      }
      return String(val);
    }

    switch (colKey) {
      case 'index':
        return idx + 1;
      case 'itemCode':
        return item.itemCode || '—';
      case 'description':
        return item.description;
      case 'quantity':
        return item.quantity;
      case 'unitPrice':
        return item.unitPrice.toLocaleString();
      case 'discountPercent':
        return `${item.discountPercent || 0}%`;
      case 'taxPercent':
        return `${item.taxPercent || 0}%`;
      case 'total':
        return `${item.total.toLocaleString()} ${settings.currencySymbol}`;
      default:
        return '—';
    }
  };

  const renderTableSection = () => (
    <div className="overflow-hidden border border-slate-200 rounded-lg">
      <table className="w-full text-start">
        <thead>
          <tr className={`${isModern ? palette.headerBg : 'bg-slate-100 text-slate-800'} font-bold border-b border-slate-200`}>
            {activeTableColumns.map(col => (
              <th
                key={col.key}
                className={`py-2 px-2.5 ${
                  col.align === 'center' ? 'text-center' : col.align === 'end' ? 'text-end' : 'text-start'
                }`}
              >
                {isAr ? col.labelAr : col.labelEn}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {doc.items.map((item, idx) => (
            <tr key={item.id}>
              {activeTableColumns.map(col => {
                const isNum =
                  col.key === 'index' ||
                  col.key === 'quantity' ||
                  col.key === 'unitPrice' ||
                  col.key === 'discountPercent' ||
                  col.key === 'taxPercent' ||
                  col.key === 'total' ||
                  col.key === 'debit' ||
                  col.key === 'credit' ||
                  col.key === 'currentQty' ||
                  col.key === 'qtyDiff' ||
                  col.key === 'contractQty' ||
                  col.key === 'prevQty' ||
                  col.key === 'currQty';
                return (
                  <td
                    key={col.key}
                    className={`py-2 px-2.5 ${
                      col.align === 'center' ? 'text-center' : col.align === 'end' ? 'text-end' : 'text-start'
                    } ${isNum ? 'font-mono tabular-nums' : ''} ${
                      col.key === 'total' ? 'font-bold text-slate-900' : col.key === 'description' ? 'font-medium text-slate-900' : 'text-slate-600'
                    }`}
                  >
                    {readTableCell(item, idx, col.key)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderTotalsSection = () => (
    <div className={isThermal ? 'space-y-4' : 'grid grid-cols-2 gap-8 pt-1'}>
      <div className="space-y-2.5">
        {format.showBankDetails && !isThermal && (settings.bankName || settings.bankIban || settings.bankAccount) && (
          <div className="p-3 bg-slate-50 border border-slate-200 rounded">
            <h4 className="font-bold text-slate-800 mb-1">{isAr ? 'معلومات التحويل البنكي:' : 'Bank Details:'}</h4>
            {settings.bankName && <p className="text-slate-600">{settings.bankName}</p>}
            {settings.bankIban && <p className="font-mono text-slate-800 font-semibold">{settings.bankIban}</p>}
            {settings.bankAccount && (
              <p className="text-slate-500">
                {isAr ? 'رقم الحساب:' : 'Account #:'} {settings.bankAccount}
              </p>
            )}
          </div>
        )}

        {format.showNotes && doc.notes && (
          <div>
            <p className="font-bold text-slate-700">{isAr ? 'ملاحظات:' : 'Notes:'}</p>
            <p className="text-slate-600 whitespace-pre-line">{doc.notes}</p>
          </div>
        )}

        {format.showTerms && doc.terms && (
          <div>
            <p className="font-bold text-slate-700">{isAr ? 'الشروط والأحكام:' : 'Terms & Conditions:'}</p>
            <p className="text-slate-600 whitespace-pre-line">{doc.terms}</p>
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        {doc.tableSummaryRows && doc.tableSummaryRows.length > 0 ? (
          doc.tableSummaryRows.map((row, idx) => (
            <div
              key={idx}
              className={`flex justify-between ${
                row.isTotal
                  ? `pt-2 border-t-2 ${palette.border} text-sm font-bold text-slate-900`
                  : row.isHighlight
                  ? `font-bold ${palette.text}`
                  : row.isNegative
                  ? 'text-rose-600'
                  : 'text-slate-600'
              }`}
            >
              <span>{isAr ? row.labelAr : row.labelEn}:</span>
              <span className="font-mono tabular-nums font-semibold">
                {row.isNegative ? `-${formatCurrency(row.value)}` : typeof row.value === 'number' && Math.abs(row.value) < 1000 && row.labelEn.includes('Qty') ? row.value : formatCurrency(row.value)}
              </span>
            </div>
          ))
        ) : (
          <>
            {doc.totalDiscount > 0 && (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>{isAr ? 'المجموع قبل الخصم:' : 'Gross Subtotal:'}</span>
                  <span className="font-mono tabular-nums font-semibold">{formatCurrency(grossSubtotal)}</span>
                </div>
                <div className="flex justify-between text-rose-600">
                  <span>{isAr ? 'إجمالي الخصم:' : 'Discount:'}</span>
                  <span className="font-mono tabular-nums font-semibold">-{formatCurrency(doc.totalDiscount)}</span>
                </div>
              </>
            )}

            {!hideTaxTotals && (
              <div className="flex justify-between text-slate-600">
                <span>
                  {doc.taxLevel === 'none'
                    ? isAr ? 'المجموع الفرعي:' : 'Subtotal:'
                    : isAr ? 'المجموع الفرعي (قبل الضريبة):' : 'Subtotal (Excl. VAT):'}
                </span>
                <span className="font-mono tabular-nums font-semibold">{formatCurrency(doc.subtotal)}</span>
              </div>
            )}

            {!hideTaxTotals && (
              doc.taxLevel !== 'none' ? (
                <div className="flex justify-between text-slate-600">
                  <span>
                    {doc.taxLevel === 'item'
                      ? isAr ? 'ضريبة القيمة المضافة (على البنود):' : 'VAT (Per Item):'
                      : isAr ? `ضريبة القيمة المضافة (${resolvedTaxPct}%):` : `VAT (${resolvedTaxPct}%):`}
                  </span>
                  <span className="font-mono tabular-nums font-semibold">{formatCurrency(doc.totalTax)}</span>
                </div>
              ) : (
                <div className="flex justify-between text-slate-500">
                  <span>{isAr ? 'الضريبة:' : 'Tax:'}</span>
                  <span className="font-semibold font-mono tabular-nums">{formatCurrency(0)}</span>
                </div>
              )
            )}

            <div className={`pt-2 border-t-2 ${palette.border} flex justify-between text-sm font-bold text-slate-900`}>
              <span>
                {isReturnDoc
                  ? isAr ? 'إجمالي المرتجع:' : 'Total Return:'
                  : isAr ? 'الإجمالي النهائي:' : 'Grand Total:'}
              </span>
              <span className={`font-mono tabular-nums text-base ${isReturnDoc ? 'text-rose-700' : palette.text}`}>
                {formatCurrency(doc.grandTotal)}
              </span>
            </div>

            {Math.abs(doc.amountPaid) > 0 && (
              <div className="flex justify-between text-emerald-700 pt-0.5 font-semibold">
                <span>{isAr ? 'المبلغ المسدد:' : 'Amount Paid:'}</span>
                <span className="font-mono tabular-nums">{formatCurrency(doc.amountPaid)}</span>
              </div>
            )}
            {Math.abs(doc.grandTotal) - Math.abs(doc.amountPaid) > 0.01 && (
              <div className="flex justify-between text-amber-700 font-bold">
                <span>{isAr ? 'المتبقي للسداد:' : 'Balance Due:'}</span>
                <span className="font-mono tabular-nums">{formatCurrency(doc.grandTotal - doc.amountPaid)}</span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );

  const showZatcaQr = isZatcaEnabled && format.showQrCode && doc.taxLevel !== 'none';
  const resolvedZatcaTlv = React.useMemo(() => {
    if (!showZatcaQr) return '';
    if (doc.zatcaQrBase64) return doc.zatcaQrBase64;
    return buildZatcaPhase1QrBase64({
      sellerName: settings.name || settings.nameEn || 'Company',
      vatNumber: settings.taxNumber || '300000000000003',
      timestampIso: doc.issueDate,
      totalWithVat: Math.abs(doc.grandTotal || 0),
      vatTotal: Math.abs(doc.totalTax || 0)
    });
  }, [
    showZatcaQr,
    doc.zatcaQrBase64,
    settings.name,
    settings.nameEn,
    settings.taxNumber,
    doc.issueDate,
    doc.grandTotal,
    doc.totalTax
  ]);

  const renderZatcaQrBlock = (centered = false) => {
    if (!showZatcaQr || !resolvedZatcaTlv) return null;
    return (
      <div className={centered ? 'flex flex-col items-center gap-1 pt-2' : 'mt-2.5 flex flex-col items-end gap-0.5'}>
        <div className="p-1.5 border border-slate-300 rounded bg-white inline-block">
          <ZatcaQrImage
            value={resolvedZatcaTlv}
            size={isThermal || centered ? 88 : 68}
          />
        </div>
        {isZatcaEnabled && doc.zatcaUuid && (
          <span className="text-[9px] font-mono text-slate-400">
            ZATCA · {doc.zatcaUuid.slice(0, 8)}
          </span>
        )}
      </div>
    );
  };

  const renderSignaturesSection = () => (
    <div className="pt-6 border-t border-slate-200 flex flex-wrap justify-between items-end gap-4 text-[11px] text-slate-500">
      <div>
        {(isAr ? format.footerNoteAr : format.footerNoteEn) && (
          <p className="text-slate-700 font-medium mb-1">
            {isAr ? format.footerNoteAr : format.footerNoteEn}
          </p>
        )}
        {settings.slogan && <p>{settings.slogan}</p>}
        {(settings.website || settings.email) && (
          <p>{[settings.website, settings.email].filter(Boolean).join(' · ')}</p>
        )}
      </div>

      {showZatcaQr && (isThermal || format.headerStyle === 'centered' || format.headerStyle === 'banner') && (
        <div className={isThermal ? 'w-full flex justify-center' : ''}>
          {renderZatcaQrBlock(isThermal)}
        </div>
      )}

      {format.showSignature && !isThermal && (
        <div className="flex items-end gap-8">
          {(format.signatureLeftLabelAr || format.signatureLeftLabelEn) && (
            <div className="text-center">
              <div className="w-32 border-b border-slate-400 mb-1"></div>
              <p>{isAr ? format.signatureLeftLabelAr : format.signatureLeftLabelEn || format.signatureLeftLabelAr}</p>
            </div>
          )}
          <div className="text-center">
            <div className="w-36 border-b border-slate-400 mb-1"></div>
            <p>
              {(isAr ? format.signatureRightLabelAr : format.signatureRightLabelEn) ||
                (isAr ? 'الختم والتوقيع المعتمد' : 'Authorized Signature')}
            </p>
          </div>
        </div>
      )}
    </div>
  );

  const renderBuilderField = (fItem: PrintBuilderFieldItem) => {
    const alignClass =
      fItem.align === 'center' ? 'text-center' : fItem.align === 'end' ? 'text-end' : 'text-start';

    if (fItem.type === 'divider') {
      return <hr key={fItem.id} className="border-t border-slate-300 my-1.5" />;
    }
    if (fItem.type === 'spacer') {
      return <div key={fItem.id} className="h-3" />;
    }
    if (fItem.type === 'custom_html') {
      const content = isAr
        ? fItem.htmlContentAr || fItem.htmlContentEn || ''
        : fItem.htmlContentEn || fItem.htmlContentAr || '';
      const heading = isAr ? fItem.labelAr : fItem.labelEn;
      if (!content && !heading) return null;
      return (
        <div key={fItem.id} className={`p-2 rounded bg-slate-50 border border-slate-200 ${alignClass}`}>
          {heading && !fItem.hideLabel && <p className="font-bold text-slate-800 mb-0.5">{heading}</p>}
          {content && <p className="text-slate-600 whitespace-pre-line">{content}</p>}
        </div>
      );
    }

    const val = resolveFieldValue(fItem.fieldKey);
    if (!val) return null;
    const labelText = isAr
      ? fItem.labelAr || catalogEntry.availableFields.find(af => af.key === fItem.fieldKey)?.labelAr || fItem.fieldKey
      : fItem.labelEn || catalogEntry.availableFields.find(af => af.key === fItem.fieldKey)?.labelEn || fItem.fieldKey;

    return (
      <div key={fItem.id} className={`leading-snug ${alignClass}`}>
        {!fItem.hideLabel && (
          <span className="text-slate-500">{labelText}: </span>
        )}
        <span className={`${fItem.bold ? 'font-bold text-slate-950' : 'font-semibold text-slate-800'} tabular-nums`}>
          {val}
        </span>
      </div>
    );
  };

  const renderBuilderSections = (sections: PrintBuilderSection[]) => {
    return sections
      .filter(sec => !sec.hidden)
      .map(sec => {
        if (sec.kind === 'items_table') {
          return (
            <div key={sec.id} className="space-y-1.5">
              {format.showSectionHeadings && (isAr ? sec.headingAr : sec.headingEn) && (
                <h4 className={`text-[11px] font-bold uppercase tracking-wider ${palette.text}`}>
                  {isAr ? sec.headingAr : sec.headingEn}
                </h4>
              )}
              {renderTableSection()}
            </div>
          );
        }

        if (sec.kind === 'totals') {
          return <div key={sec.id}>{renderTotalsSection()}</div>;
        }

        if (sec.kind === 'signatures') {
          return <div key={sec.id}>{renderSignaturesSection()}</div>;
        }

        // Standard ERPNext Fields Grid Section (1 - 4 columns)
        const gridColsClass =
          sec.columnsCount === 1
            ? 'grid-cols-1'
            : sec.columnsCount === 3
            ? 'grid-cols-1 sm:grid-cols-3'
            : sec.columnsCount === 4
            ? 'grid-cols-2 sm:grid-cols-4'
            : 'grid-cols-1 sm:grid-cols-2';

        const renderedCols = (sec.columns || []).slice(0, sec.columnsCount).map((colFields, cIdx) => {
          const items = colFields.map(renderBuilderField).filter(Boolean);
          return (
            <div key={cIdx} className="space-y-1.5">
              {items}
            </div>
          );
        });

        const hasAnyContent = (sec.columns || []).some(col =>
          col.some(f => f.type === 'divider' || f.type === 'spacer' || f.type === 'custom_html' || Boolean(resolveFieldValue(f.fieldKey)))
        );
        if (!hasAnyContent) return null;

        return (
          <div
            key={sec.id}
            className={`${sec.compact ? 'p-2.5' : 'p-3.5'} ${
              sec.showBorder
                ? `rounded-lg border border-slate-200 ${isMinimal ? 'bg-white' : palette.softBg}`
                : ''
            }`}
          >
            {format.showSectionHeadings && (isAr ? sec.headingAr : sec.headingEn) && (
              <h3 className={`text-[11px] font-bold uppercase tracking-wider mb-2 ${palette.text}`}>
                {isAr ? sec.headingAr : sec.headingEn}
              </h3>
            )}
            <div className={`grid ${gridColsClass} gap-3 sm:gap-4`}>
              {renderedCols}
            </div>
          </div>
        );
      });
  };

  const usesBuilderLayout = Boolean(format.builderSections && format.builderSections.length > 0);

  if (isZatcaBilingual) {
    const currCode = settings.currency || 'SAR';
    const fmtMoney = (n: number) =>
      `${currCode} ${Math.abs(Number(n) || 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })}`;
    const fmtUnitMoney = (n: number) => {
      const val = Math.abs(Number(n) || 0);
      const hasMoreDecimals = Math.round(val * 100) !== Math.round(val * 1000000) / 10000;
      return `${currCode} ${val.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: hasMoreDecimals ? 6 : 2
      })}`;
    };

    const bilingualTitleEn = isReturnDoc
      ? 'CREDIT NOTE'
      : doc.docType === 'pos_receipt'
      ? 'SIMPLIFIED TAX INVOICE'
      : doc.docType === 'quotation'
      ? 'QUOTATION'
      : doc.docType === 'sales_order'
      ? 'SALES ORDER'
      : format.titleOverrideEn || 'TAX INVOICE';
    const bilingualTitleAr = isReturnDoc
      ? 'إشعار دائن'
      : doc.docType === 'pos_receipt'
      ? 'فاتورة ضريبية مبسطة'
      : doc.docType === 'quotation'
      ? 'عرض أسعار'
      : doc.docType === 'sales_order'
      ? 'أمر مبيعات'
      : format.titleOverrideAr || 'فاتورة ضريبية';

    const qrData =
      resolvedZatcaTlv ||
      buildZatcaPhase1QrBase64({
        sellerName: settings.name || settings.nameEn || 'Company',
        vatNumber: settings.taxNumber || '300000000000003',
        timestampIso: doc.issueDate,
        totalWithVat: Math.abs(doc.grandTotal || 0),
        vatTotal: Math.abs(doc.totalTax || 0)
      });

    const netAfterDiscount = Math.max(0, Math.abs(doc.subtotal));
    const displayGross =
      doc.totalDiscount > 0 ? Math.abs(doc.subtotal) + Math.abs(doc.totalDiscount) : Math.abs(doc.subtotal);

    return (
      <div
        id={elementId}
        dir="ltr"
        className="bg-white text-slate-900 font-sans text-[11px] leading-snug max-w-[820px] mx-auto flex flex-col justify-between min-h-[1040px] print:min-h-0 [print-color-adjust:exact]"
      >
        {/* Top Letterhead Ribbon */}
        <div>
          <svg viewBox="0 0 800 14" preserveAspectRatio="none" className="w-full h-3.5 block">
            <polygon points="0,0 592,0 578,14 0,14" fill="#1b2a6b" />
            <polygon points="602,0 800,0 800,14 588,14" fill="#4e8b32" />
          </svg>

          <div className="px-6 sm:px-8 pt-5 pb-6 space-y-4">
            {/* Company Logo & Dual Name */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                {format.showLogo && settings.logoUrl && (
                  <img
                    src={settings.logoUrl}
                    alt={settings.name}
                    className="h-14 max-w-[140px] object-contain shrink-0"
                  />
                )}
                <div className="min-w-0">
                  {settings.name && (
                    <h1 className="text-base font-extrabold text-[#1b2a6b] leading-tight" dir="rtl">
                      {settings.name}
                    </h1>
                  )}
                  {settings.nameEn && (
                    <p className="text-sm font-bold text-[#1b2a6b] tracking-tight leading-tight">
                      {settings.nameEn}
                    </p>
                  )}
                </div>
              </div>
              {isZatcaEnabled && doc.zatcaUuid && (
                <div className="text-end text-[10px] font-mono text-slate-500 shrink-0">
                  <div className="font-semibold text-emerald-700">
                    ZATCA {doc.zatcaStatus || 'VERIFIED'}
                  </div>
                  <div>UUID: {doc.zatcaUuid}</div>
                </div>
              )}
            </div>

            {/* Navy Title Bar */}
            <div>
              <div className="bg-[#1b2a6b] text-white px-3.5 py-2 flex items-center justify-between font-bold text-sm tracking-wide">
                <span className="uppercase">{bilingualTitleEn}</span>
                <span dir="rtl">{bilingualTitleAr}</span>
              </div>

              {/* Invoice Metadata 3-Col Table */}
              <table className="w-full border-collapse border border-t-0 border-slate-300 text-[11px]">
                <tbody>
                  <tr className="border-b border-slate-300">
                    <td className="py-1.5 px-3 font-medium text-slate-700 w-[30%]">Invoice Number</td>
                    <td className="py-1.5 px-3 text-center font-mono font-bold text-slate-900 w-[40%]">
                      {doc.number}
                    </td>
                    <td className="py-1.5 px-3 text-right font-medium text-slate-700 w-[30%]" dir="rtl">
                      رقم الفاتورة:
                    </td>
                  </tr>
                  <tr className={doc.dueDate ? 'border-b border-slate-300' : ''}>
                    <td className="py-1.5 px-3 font-medium text-slate-700">Invoice Issue Date</td>
                    <td className="py-1.5 px-3 text-center font-mono text-slate-900">{doc.issueDate}</td>
                    <td className="py-1.5 px-3 text-right font-medium text-slate-700" dir="rtl">
                      تاريخ إصدار الفاتورة:
                    </td>
                  </tr>
                  {doc.dueDate && (
                    <tr>
                      <td className="py-1.5 px-3 font-medium text-slate-700">Payment Due Date:</td>
                      <td className="py-1.5 px-3 text-center font-mono text-slate-900">{doc.dueDate}</td>
                      <td className="py-1.5 px-3 text-right font-medium text-slate-700" dir="rtl">
                        تاريخ استحقاق الدفع:
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* SELLER & BUYER Two-Column Grid */}
            <div>
              <div className="grid grid-cols-2 bg-[#1b2a6b] text-white font-bold text-xs">
                <div className="px-3 py-1.5 flex items-center justify-between border-r border-white/60">
                  <span>SELLER</span>
                  <span dir="rtl">بيانات البائع</span>
                </div>
                <div className="px-3 py-1.5 flex items-center justify-between">
                  <span>BUYER</span>
                  <span dir="rtl">بيانات المشتري</span>
                </div>
              </div>

              <div className="grid grid-cols-2 border border-t-0 border-slate-300 text-[11px]">
                {/* Seller Cell */}
                <div className="border-r border-slate-300 divide-y divide-slate-200">
                  <div className="py-1.5 px-2.5 text-center font-medium text-slate-900">
                    {settings.nameEn || settings.name}
                  </div>
                  <div className="py-1.5 px-2.5 text-center font-medium text-slate-900" dir="rtl">
                    {settings.name}
                  </div>
                  <div className="py-1.5 px-2.5 text-center text-slate-700">
                    Address: {settings.address || '—'}
                  </div>
                  <div className="grid grid-cols-12 items-center">
                    <span className="col-span-4 py-1.5 px-2 text-slate-700 border-r border-slate-200">
                      Tax Number:
                    </span>
                    <span className="col-span-5 py-1.5 px-2 text-center font-mono font-semibold text-slate-900 border-r border-slate-200">
                      {settings.taxNumber || '—'}
                    </span>
                    <span className="col-span-3 py-1.5 px-2 text-right text-slate-700" dir="rtl">
                      الرقم الضريبي:
                    </span>
                  </div>
                  <div className="grid grid-cols-12 items-center">
                    <span className="col-span-4 py-1.5 px-2 text-slate-700 border-r border-slate-200">
                      Phone:
                    </span>
                    <span className="col-span-5 py-1.5 px-2 text-center font-mono text-slate-900 border-r border-slate-200">
                      {settings.phone || '—'}
                    </span>
                    <span className="col-span-3 py-1.5 px-2 text-right text-slate-700" dir="rtl">
                      هاتف:
                    </span>
                  </div>
                  <div className="grid grid-cols-12 items-center">
                    <span className="col-span-4 py-1.5 px-2 text-slate-700 border-r border-slate-200">
                      Email:
                    </span>
                    <span className="col-span-5 py-1.5 px-2 text-center text-slate-800 border-r border-slate-200 truncate">
                      {settings.email || 'N/A'}
                    </span>
                    <span className="col-span-3 py-1.5 px-2 text-right text-slate-700" dir="rtl">
                      بريد إلكتروني:
                    </span>
                  </div>
                </div>

                {/* Buyer Cell */}
                <div className="divide-y divide-slate-200">
                  <div className="py-1.5 px-2.5 text-center font-medium text-slate-900">
                    {doc.partyNameEn || doc.partyName}
                  </div>
                  <div className="py-1.5 px-2.5 text-center font-medium text-slate-900" dir="rtl">
                    {doc.partyName}
                  </div>
                  <div className="py-1.5 px-2.5 text-center text-slate-700">
                    Address: {doc.partyAddress || '—'}
                  </div>
                  <div className="grid grid-cols-12 items-center">
                    <span className="col-span-4 py-1.5 px-2 text-slate-700 border-r border-slate-200">
                      Tax Number:
                    </span>
                    <span className="col-span-5 py-1.5 px-2 text-center font-mono font-semibold text-slate-900 border-r border-slate-200">
                      {doc.partyTaxNumber || '—'}
                    </span>
                    <span className="col-span-3 py-1.5 px-2 text-right text-slate-700" dir="rtl">
                      الرقم الضريبي:
                    </span>
                  </div>
                  <div className="grid grid-cols-12 items-center">
                    <span className="col-span-4 py-1.5 px-2 text-slate-700 border-r border-slate-200">
                      Purchase Order No:
                    </span>
                    <span className="col-span-5 py-1.5 px-2 text-center font-mono text-slate-900 border-r border-slate-200">
                      {doc.poNumber || '—'}
                    </span>
                    <span className="col-span-3 py-1.5 px-2 text-right text-slate-700" dir="rtl">
                      رقم أمر الشراء:
                    </span>
                  </div>
                  <div className="grid grid-cols-12 items-center">
                    <span className="col-span-4 py-1.5 px-2 text-slate-700 border-r border-slate-200">
                      Phone:
                    </span>
                    <span className="col-span-5 py-1.5 px-2 text-center font-mono text-slate-900 border-r border-slate-200">
                      {doc.partyPhone || '—'}
                    </span>
                    <span className="col-span-3 py-1.5 px-2 text-right text-slate-700" dir="rtl">
                      هاتف:
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bilingual Line Items Table */}
            <div className="border border-slate-300">
              <table className="w-full border-collapse text-[10.5px]">
                <thead>
                  <tr className="bg-[#1b2a6b] text-white font-bold">
                    <th className="py-2 px-2 text-left border-r border-white/25 w-[24%]">
                      <div>ITEM DESCRIPTION</div>
                      <div className="font-semibold text-[10px]" dir="rtl">وصف الصنف</div>
                    </th>
                    <th className="py-2 px-2 text-left border-r border-white/25 w-[15%]">
                      <div>UNIT PRICE</div>
                      <div className="font-semibold text-[10px]" dir="rtl">سعر الوحدة</div>
                    </th>
                    <th className="py-2 px-2 text-center border-r border-white/25 w-[10%]">
                      <div>QUANTITY</div>
                      <div className="font-semibold text-[10px]" dir="rtl">الكمية</div>
                    </th>
                    <th className="py-2 px-2 text-left border-r border-white/25 w-[17%]">
                      <div>TAXABLE AMOUNT</div>
                      <div className="font-semibold text-[10px]" dir="rtl">المبلغ الخاضع للضريبة</div>
                    </th>
                    <th className="py-2 px-2 text-center border-r border-white/25 w-[10%]">
                      <div>TAX RATE</div>
                      <div className="font-semibold text-[10px]" dir="rtl">نسبة الضريبة</div>
                    </th>
                    <th className="py-2 px-2 text-right border-r border-white/25 w-[12%]">
                      <div>TAX AMOUNT</div>
                      <div className="font-semibold text-[10px]" dir="rtl">قيمة الضريبة</div>
                    </th>
                    <th className="py-2 px-2 text-right w-[12%]">
                      <div>TOTAL</div>
                      <div className="font-semibold text-[10px]" dir="rtl">المجموع</div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {doc.items.map(item => {
                    const qty = Math.abs(Number(item.quantity) || 0);
                    const unitP = Math.abs(Number(item.unitPrice) || 0);
                    const discFactor = 1 - ((Number(item.discountPercent) || 0) / 100);
                    const taxable = Math.round(qty * unitP * discFactor * 1000000) / 1000000;
                    const rate =
                      doc.taxLevel === 'none'
                        ? 0
                        : doc.taxLevel === 'item'
                        ? Number(item.taxPercent ?? resolvedTaxPct)
                        : Number(resolvedTaxPct);
                    const taxAmt = Math.round(taxable * (rate / 100) * 100) / 100;
                    const lineInclVat = Math.round((taxable + taxAmt) * 100) / 100;
                    return (
                      <tr key={item.id} className="bg-white">
                        <td className="py-2 px-2 font-medium text-slate-900 border-r border-slate-200">
                          {item.description}
                        </td>
                        <td className="py-2 px-2 font-mono tabular-nums text-slate-800 border-r border-slate-200">
                          {fmtUnitMoney(unitP)}
                        </td>
                        <td className="py-2 px-2 text-center font-mono tabular-nums text-slate-800 border-r border-slate-200">
                          {qty.toFixed(1)}
                        </td>
                        <td className="py-2 px-2 font-mono tabular-nums text-slate-800 border-r border-slate-200">
                          {fmtUnitMoney(taxable)}
                        </td>
                        <td className="py-2 px-2 text-center font-mono tabular-nums text-slate-800 border-r border-slate-200">
                          {rate}%
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-800 border-r border-slate-200">
                          {taxAmt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {lineInclVat.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* TOTAL AMOUNTS Table (Left) + Large ZATCA QR (Right) */}
            <div className="grid grid-cols-12 gap-5 items-center pt-1">
              <div className="col-span-12 sm:col-span-8">
                <div className="bg-[#1b2a6b] text-white px-3 py-1.5 flex items-center justify-between font-bold text-xs">
                  <span>TOTAL AMOUNTS:</span>
                  <span dir="rtl">المبالغ الإجمالية:</span>
                </div>
                <table className="w-full border-collapse border border-t-0 border-slate-300 text-[11px]">
                  <tbody>
                    <tr className="border-b border-slate-200">
                      <td className="py-1.5 px-2.5 text-slate-700 w-[34%]">Total Before VAT</td>
                      <td className="py-1.5 px-2.5 text-center font-mono tabular-nums text-slate-900 w-[30%]">
                        {fmtUnitMoney(displayGross)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right text-slate-700 w-[36%]" dir="rtl">
                        المجموع قبل ضريبة القيمة المضافة
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="py-1.5 px-2.5 text-slate-700">Discount Amount</td>
                      <td className="py-1.5 px-2.5 text-center font-mono tabular-nums text-slate-900">
                        {fmtMoney(doc.totalDiscount)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right text-slate-700" dir="rtl">
                        قيمة الخصم
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="py-1.5 px-2.5 text-slate-700">Net Total After Discount</td>
                      <td className="py-1.5 px-2.5 text-center font-mono tabular-nums text-slate-900">
                        {fmtMoney(netAfterDiscount)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right text-slate-700" dir="rtl">
                        الصافي بعد الخصم
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="py-1.5 px-2.5 text-slate-700">Total VAT</td>
                      <td className="py-1.5 px-2.5 text-center font-mono tabular-nums text-slate-900">
                        {fmtUnitMoney(doc.totalTax)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right text-slate-700" dir="rtl">
                        إجمالي ضريبة القيمة المضافة:
                      </td>
                    </tr>
                    <tr className="bg-slate-50/70 font-bold text-slate-900">
                      <td className="py-2 px-2.5">Total Amount Due:</td>
                      <td className="py-2 px-2.5 text-center font-mono tabular-nums text-xs">
                        {fmtMoney(doc.grandTotal)}
                      </td>
                      <td className="py-2 px-2.5 text-right" dir="rtl">
                        إجمالي المبلغ المستحق:
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="col-span-12 sm:col-span-4 flex flex-col items-center justify-center">
                {isZatcaEnabled && (format.showQrCode || doc.taxLevel !== 'none') && (
                  <div className="p-2 bg-white border border-slate-200 inline-block">
                    <ZatcaQrImage value={qrData} size={146} />
                  </div>
                )}
              </div>
            </div>

            {/* TERMS AND CONDITIONS & Bank Details */}
            {((format.showBankDetails && Boolean(settings.bankName || settings.bankAccount || settings.bankIban)) ||
              (format.showTerms && Boolean(doc.terms)) ||
              (format.showNotes && Boolean(doc.notes))) && (
              <div className="pt-2">
                <div className="bg-[#1b2a6b] text-white px-3 py-1.5 flex items-center justify-between font-bold text-xs">
                  <span>TERMS AND CONDITIONS</span>
                  <span dir="rtl">الشروط والأحكام</span>
                </div>
                <div className="border border-t-0 border-slate-300 p-3 space-y-2 text-[11px] text-slate-800">
                  {format.showBankDetails && (settings.bankName || settings.bankAccount || settings.bankIban) && (
                    <div className="space-y-0.5">
                      <p className="font-semibold text-slate-900">Bank Details:</p>
                      {settings.bankName && <p>Name of Bank:- {settings.bankName}</p>}
                      {settings.bankAccount && <p className="font-mono">Account No:- {settings.bankAccount}</p>}
                      {settings.bankIban && <p className="font-mono">IBAN:- {settings.bankIban}</p>}
                    </div>
                  )}
                  {format.showTerms && doc.terms && (
                    <p className="whitespace-pre-line text-slate-700">{doc.terms}</p>
                  )}
                  {format.showNotes && doc.notes && (
                    <p className="whitespace-pre-line text-slate-600">{doc.notes}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Corporate Footer Ribbon */}
        <div className="mt-6">
          <div className="px-6 sm:px-8 pb-3 space-y-1 text-[10.5px] text-slate-700">
            {(settings.phone || settings.email || settings.website) && (
              <div className="flex flex-wrap items-center gap-4 text-slate-600 font-mono">
                {settings.phone && <span>{settings.phone}</span>}
                {settings.email && <span>{settings.email}</span>}
                {settings.website && <span>{settings.website}</span>}
              </div>
            )}
            {(settings.commercialRecord || settings.taxNumber) && (
              <div className="flex flex-wrap items-center gap-6 font-bold text-slate-900 pt-1">
                {settings.commercialRecord && (
                  <span>
                    CR. <span className="font-mono font-semibold">{settings.commercialRecord}</span>
                  </span>
                )}
                {settings.taxNumber && (
                  <span>
                    VAT No. <span className="font-mono font-semibold">{settings.taxNumber}</span>
                  </span>
                )}
              </div>
            )}
          </div>
          <svg viewBox="0 0 800 20" preserveAspectRatio="none" className="w-full h-5 block">
            <polygon points="0,0 190,0 212,20 0,20" fill="#1b2a6b" />
            <polygon points="198,0 236,0 258,20 220,20" fill="#4e8b32" />
            <polygon points="615,0 800,0 800,20 595,20" fill="#1b2a6b" />
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div
      id={elementId}
      dir={isAr ? 'rtl' : 'ltr'}
      className={`bg-white text-slate-900 ${fontFamilyClass} space-y-5 ${fontSizeClass} ${paperWidthClass}`}
    >
      {/* Header */}
      {format.headerStyle === 'banner' && !isThermal ? (
        <div className="rounded-xl overflow-hidden border border-slate-200">
          <div className={`px-6 py-4 flex items-center justify-between gap-4 ${palette.headerBg}`}>
            <div className="flex items-center gap-3 min-w-0">
              {format.showLogo && settings.logoUrl && (
                <img
                  src={settings.logoUrl}
                  alt={settings.name}
                  className="h-12 max-w-[120px] object-contain bg-white rounded-md p-1 shrink-0"
                />
              )}
              <div className="min-w-0">
                <h1 className="text-lg font-black truncate">{settings.name}</h1>
                {settings.nameEn && <p className="text-[11px] opacity-85 truncate">{settings.nameEn}</p>}
              </div>
            </div>
            <div className="text-end shrink-0">
              <div className="text-sm font-black uppercase tracking-wide">{resolvedTitle}</div>
              {resolvedSubtitle && <div className="text-[11px] opacity-85">{resolvedSubtitle}</div>}
            </div>
          </div>
          <div className="px-6 py-3 bg-slate-50 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-600">
            {format.showCompanyDetails && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {settings.address && <span>{settings.address}</span>}
                {settings.phone && <span>{settings.phone}</span>}
                {format.showVatCr && settings.taxNumber && (
                  <span className="font-mono">{isAr ? 'الضريبي:' : 'VAT:'} {settings.taxNumber}</span>
                )}
                {format.showVatCr && settings.commercialRecord && (
                  <span className="font-mono">{isAr ? 'السجل:' : 'CR:'} {settings.commercialRecord}</span>
                )}
              </div>
            )}
            <div className="flex items-center gap-4 font-mono">
              <span className="font-bold text-slate-900">#{doc.number}</span>
              <span>{doc.issueDate}</span>
            </div>
          </div>
        </div>
      ) : format.headerStyle === 'centered' || isThermal ? (
        <div className={`text-center pb-4 border-b-2 ${isMinimal ? 'border-slate-200' : palette.border} space-y-2`}>
          {format.showLogo && settings.logoUrl && (
            <img
              src={settings.logoUrl}
              alt={settings.name}
              className="h-14 max-w-[140px] object-contain mx-auto rounded-md"
            />
          )}
          <div>
            <h1 className="text-lg font-black text-slate-900">{settings.name}</h1>
            {settings.nameEn && <p className="text-[11px] text-slate-500">{settings.nameEn}</p>}
            {format.showCompanyDetails && settings.address && (
              <p className="text-[11px] text-slate-600 mt-0.5">{settings.address}</p>
            )}
            {format.showVatCr && (settings.taxNumber || settings.commercialRecord) && (
              <p className="text-[11px] text-slate-600 font-mono mt-0.5">
                {settings.taxNumber ? `${isAr ? 'الضريبي:' : 'VAT:'} ${settings.taxNumber}` : ''}
                {settings.taxNumber && settings.commercialRecord ? ' · ' : ''}
                {settings.commercialRecord ? `${isAr ? 'السجل:' : 'CR:'} ${settings.commercialRecord}` : ''}
              </p>
            )}
          </div>
          <div className="pt-1">
            <span className={`inline-block px-3 py-1 rounded text-xs font-bold ${isReturnDoc ? 'bg-rose-700 text-white' : palette.badgeBg}`}>
              {resolvedTitle}
            </span>
            {resolvedSubtitle && <p className="text-[11px] text-slate-500 mt-1">{resolvedSubtitle}</p>}
          </div>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] text-slate-600 font-mono">
            <span className="font-bold text-slate-900">{doc.number}</span>
            <span>{doc.issueDate}</span>
            {doc.dueDate && <span>→ {doc.dueDate}</span>}
          </div>
        </div>
      ) : (
        <div className={`flex justify-between items-start pb-5 border-b-2 ${isMinimal ? 'border-slate-200' : palette.border} gap-4`}>
          <div className="flex items-start gap-4 min-w-0">
            {format.showLogo && settings.logoUrl && (
              <img
                src={settings.logoUrl}
                alt={settings.name}
                className="h-16 max-w-[140px] object-contain shrink-0 rounded-md"
              />
            )}
            <div className="min-w-0">
              <h1 className="text-xl font-black tracking-tight text-slate-900">{settings.name}</h1>
              {settings.nameEn && <p className="text-xs text-slate-500 font-medium mt-0.5">{settings.nameEn}</p>}
              {format.showCompanyDetails && settings.address && (
                <p className="text-xs text-slate-600 mt-1.5">{settings.address}</p>
              )}
              {(format.showVatCr || format.showCompanyDetails) && (
                <div className="mt-1.5 text-xs text-slate-600 space-y-0.5">
                  {format.showVatCr && settings.taxNumber && (
                    <p>
                      <span className="font-semibold">{isAr ? 'الرقم الضريبي:' : 'VAT Registration:'}</span>{' '}
                      <span className="font-mono">{settings.taxNumber}</span>
                    </p>
                  )}
                  {format.showVatCr && settings.commercialRecord && (
                    <p>
                      <span className="font-semibold">{isAr ? 'السجل التجاري:' : 'Commercial Reg:'}</span>{' '}
                      <span className="font-mono">{settings.commercialRecord}</span>
                    </p>
                  )}
                  {format.showCompanyDetails && settings.phone && (
                    <p>
                      <span className="font-semibold">{isAr ? 'الهاتف:' : 'Phone:'}</span> {settings.phone}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="text-end flex flex-col items-end shrink-0">
            <div
              className={`px-3 py-1 text-xs font-bold uppercase tracking-wider rounded ${
                isReturnDoc ? 'bg-rose-700 text-white' : isMinimal ? 'border border-slate-300 text-slate-900 bg-slate-50' : palette.badgeBg
              }`}
            >
              {resolvedTitle}
            </div>
            {resolvedSubtitle && <p className="text-[11px] text-slate-500 mt-1">{resolvedSubtitle}</p>}
            <div className="mt-2.5 text-xs text-end space-y-0.5">
              <p>
                <span className="text-slate-500">{isAr ? 'الرقم:' : 'Number:'}</span>{' '}
                <span className="font-mono font-bold text-slate-900">{doc.number}</span>
              </p>
              {isReturnDoc && doc.returnAgainstNo && (
                <p>
                  <span className="text-slate-500">{isAr ? 'المرجع الأصلي:' : 'Original Doc:'}</span>{' '}
                  <span className="font-mono font-bold text-rose-700">{doc.returnAgainstNo}</span>
                </p>
              )}
              <p>
                <span className="text-slate-500">{isAr ? 'تاريخ الإصدار:' : 'Issue Date:'}</span>{' '}
                <span className="font-mono">{doc.issueDate}</span>
              </p>
              {doc.dueDate && (
                <p>
                  <span className="text-slate-500">{isAr ? 'تاريخ الاستحقاق:' : 'Due Date:'}</span>{' '}
                  <span className="font-mono">{doc.dueDate}</span>
                </p>
              )}
            </div>

            {renderZatcaQrBlock()}
          </div>
        </div>
      )}

      {renderBlocks(extraAfterHeader)}

      {usesBuilderLayout ? (
        <>
          {renderBuilderSections(format.builderSections!)}
          {renderBlocks(extraAfterItems)}
          {renderBlocks(extraFooter)}
        </>
      ) : (
        <>
          {/* Classic Fallback View */}
          {format.showClientDetails && (
            <div className={`p-3.5 rounded-lg border border-slate-200 ${isMinimal ? 'bg-white' : palette.softBg}`}>
              <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                {isAr ? doc.partyLabelAr : doc.partyLabelEn}
              </h3>
              <div className={isThermal ? 'space-y-1' : 'grid grid-cols-2 gap-4'}>
                <div>
                  <p className="font-bold text-sm text-slate-900">{doc.partyName}</p>
                  {doc.partyPhone && <p className="text-slate-600 mt-0.5">{doc.partyPhone}</p>}
                  {doc.partyEmail && <p className="text-slate-600">{doc.partyEmail}</p>}
                </div>
                <div className="space-y-0.5">
                  {doc.partyTaxNumber && (
                    <p>
                      <span className="text-slate-500">{isAr ? 'الرقم الضريبي:' : 'VAT No:'}</span>{' '}
                      <span className="font-mono font-bold text-slate-900">{doc.partyTaxNumber}</span>
                    </p>
                  )}
                  <p>
                    <span className="text-slate-500">{isAr ? 'الحالة:' : 'Status:'}</span>{' '}
                    <span className="font-semibold text-slate-900">{statusText}</span>
                  </p>
                  {format.showWarehouse && doc.warehouseName && (
                    <p>
                      <span className="text-slate-500">{isAr ? 'المستودع:' : 'Warehouse:'}</span>{' '}
                      <span className="font-semibold text-slate-900">{doc.warehouseName}</span>
                    </p>
                  )}
                  {format.showCostCenter && doc.costCenterName && (
                    <p>
                      <span className="text-slate-500">{isAr ? 'مركز التكلفة:' : 'Cost Center:'}</span>{' '}
                      <span className="font-semibold text-slate-900">{doc.costCenterName}</span>
                    </p>
                  )}
                  {format.showPaymentMethod && doc.paymentMethodLabel && (
                    <p>
                      <span className="text-slate-500">{isAr ? 'طريقة السداد:' : 'Payment Method:'}</span>{' '}
                      <span className="font-semibold text-slate-900">{doc.paymentMethodLabel}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {format.showCustomFields && printableCustomFields.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50/50">
              {printableCustomFields.map(cf => {
                const raw = doc.customFields?.[cf.fieldKey];
                const displayVal =
                  typeof raw === 'boolean' ? (raw ? (isAr ? 'نعم' : 'Yes') : (isAr ? 'لا' : 'No')) : String(raw);
                return (
                  <div key={cf.id}>
                    <span className="text-[11px] text-slate-500 block">{isAr ? cf.labelAr : cf.labelEn}</span>
                    <span className="font-semibold text-slate-900">{displayVal}</span>
                  </div>
                );
              })}
            </div>
          )}

          {renderTableSection()}
          {renderBlocks(extraAfterItems)}
          {renderTotalsSection()}
          {renderBlocks(extraFooter)}
          {renderSignaturesSection()}
        </>
      )}
    </div>
  );
};
