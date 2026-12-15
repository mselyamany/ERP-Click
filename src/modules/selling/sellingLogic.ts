import { Invoice, InvoiceItem, Client, InvoiceStatus } from './types';

export function calculateInvoiceTotals(
  items: { quantity: number; unitPrice: number; discountPercent?: number; taxPercent?: number }[],
  taxRate: number
) {
  let subtotal = 0;
  let totalDiscount = 0;

  items.forEach(item => {
    const rawTotal = item.quantity * item.unitPrice;
    const discount = (rawTotal * (item.discountPercent || 0)) / 100;
    subtotal += rawTotal;
    totalDiscount += discount;
  });

  const netSubtotal = Math.max(0, subtotal - totalDiscount);
  const totalTax = Math.round(netSubtotal * (taxRate / 100));
  const grandTotal = netSubtotal + totalTax;

  return { subtotal, totalDiscount, netSubtotal, totalTax, grandTotal };
}

export function determineInvoiceStatus(dueDateStr: string, grandTotal: number, amountPaid: number): InvoiceStatus {
  if (amountPaid >= grandTotal && grandTotal > 0) return 'paid';
  if (amountPaid > 0 && amountPaid < grandTotal) return 'partial';

  const today = new Date().toISOString().split('T')[0];
  if (dueDateStr < today) return 'overdue';

  return 'submitted';
}

export function filterInvoices(
  invoices: Invoice[],
  searchTerm: string,
  filter: 'all' | 'quotes' | InvoiceStatus
): Invoice[] {
  const term = searchTerm.toLowerCase();
  return invoices.filter(inv => {
    const matchesSearch =
      inv.number.toLowerCase().includes(term) ||
      inv.clientName.toLowerCase().includes(term) ||
      (inv.clientPhone && inv.clientPhone.includes(term));

    if (!matchesSearch) return false;
    if (filter === 'all') return true;
    if (filter === 'quotes') return inv.type === 'quote';
    return inv.type === 'invoice' && inv.status === filter;
  });
}
