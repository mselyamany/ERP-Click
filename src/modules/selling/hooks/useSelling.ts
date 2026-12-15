import { useErp } from '../../../context/ErpContext';
import { calculateInvoiceTotals, determineInvoiceStatus, filterInvoices } from '../sellingLogic';

export function useSelling() {
  const {
    clients,
    invoices,
    addClient,
    updateClient,
    deleteClient,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    markInvoicePaid,
    convertQuoteToInvoice,
    previewInvoice,
    setPreviewInvoice,
    invoiceModalOpen,
    setInvoiceModalOpen,
    editingInvoice,
    setEditingInvoice,
    formatCurrency,
    settings,
    language
  } = useErp();

  const salesInvoices = invoices.filter(i => i.type === 'invoice');
  const quotations = invoices.filter(i => i.type === 'quote');

  const totalSalesBilled = salesInvoices.reduce((s, i) => s + i.grandTotal, 0);
  const totalSalesCollected = salesInvoices.reduce((s, i) => s + i.amountPaid, 0);
  const totalReceivables = Math.max(0, totalSalesBilled - totalSalesCollected);

  return {
    clients,
    invoices,
    salesInvoices,
    quotations,
    totalSalesBilled,
    totalSalesCollected,
    totalReceivables,
    addClient,
    updateClient,
    deleteClient,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    markInvoicePaid,
    convertQuoteToInvoice,
    previewInvoice,
    setPreviewInvoice,
    invoiceModalOpen,
    setInvoiceModalOpen,
    editingInvoice,
    setEditingInvoice,
    calculateInvoiceTotals,
    determineInvoiceStatus,
    filterInvoices,
    formatCurrency,
    settings,
    language
  };
}
