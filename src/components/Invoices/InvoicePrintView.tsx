import React, { useMemo } from 'react';
import { useErp } from '../../context/ErpContext';
import { PrintFormatDocType } from '../../types/erp';
import { mapSalesInvoiceToPrintable } from '../../utils/printableDocMappers';
import { DocumentPrintModal } from '../Common/DocumentPrintModal';

export const InvoicePrintView: React.FC = () => {
  const {
    previewInvoice,
    setPreviewInvoice,
    language,
    getPaymentMethodLabel,
    getDocTypeConfig,
    warehouses,
    clients
  } = useErp();

  const isAr = language === 'ar';

  const printDocType: PrintFormatDocType = useMemo(() => {
    if (!previewInvoice) return 'sales_invoice';
    if (previewInvoice.type === 'quote') return 'quotation';
    if (previewInvoice.type === 'sales_order') return 'sales_order';
    return 'sales_invoice';
  }, [previewInvoice]);

  if (!previewInvoice) return null;

  const isReturnDoc = Boolean(previewInvoice.isReturn || previewInvoice.grandTotal < 0);
  const docData = mapSalesInvoiceToPrintable(previewInvoice, warehouses, getPaymentMethodLabel, clients);
  const customFieldDefs = getDocTypeConfig(printDocType).customFields;

  const titleAr = isReturnDoc
    ? `معاينة إشعار دائن: ${previewInvoice.number}`
    : previewInvoice.type === 'invoice'
    ? `معاينة الفاتورة: ${previewInvoice.number}`
    : previewInvoice.type === 'sales_order'
    ? `معاينة طلب المبيعات: ${previewInvoice.number}`
    : `معاينة عرض السعر: ${previewInvoice.number}`;

  const titleEn = isReturnDoc
    ? `Credit Note: ${previewInvoice.number}`
    : previewInvoice.type === 'invoice'
    ? `Invoice: ${previewInvoice.number}`
    : previewInvoice.type === 'sales_order'
    ? `Sales Order: ${previewInvoice.number}`
    : `Quotation: ${previewInvoice.number}`;

  return (
    <DocumentPrintModal
      doc={docData}
      onClose={() => setPreviewInvoice(null)}
      titleAr={isAr ? titleAr : undefined}
      titleEn={!isAr ? titleEn : undefined}
      initialFormatId={previewInvoice.printFormatId}
      customFieldDefs={customFieldDefs}
      elementId="printable-invoice"
    />
  );
};
