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

export function getLocalTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function resolveEffectiveInvoiceStatus(
  inv: Pick<Invoice, 'type' | 'status' | 'isReturn' | 'grandTotal' | 'amountPaid' | 'dueDate'>,
  todayIso: string = getLocalTodayIso()
): InvoiceStatus {
  if (inv.type !== 'invoice' || inv.status === 'draft' || inv.status === 'cancelled') {
    return inv.status;
  }
  if (inv.isReturn || inv.grandTotal < 0) {
    return inv.status;
  }
  const totalAbs = Math.abs(inv.grandTotal || 0);
  const paidAbs = Math.abs(inv.amountPaid || 0);
  if (totalAbs > 0 && paidAbs >= totalAbs - 0.01) {
    return 'paid';
  }
  const dueDateNormalized = String(inv.dueDate || '').trim().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(dueDateNormalized) && dueDateNormalized < todayIso) {
    return 'overdue';
  }
  if (paidAbs > 0.01) {
    return 'partial';
  }
  return inv.status === 'overdue' ? 'sent' : inv.status || 'sent';
}

export function determineInvoiceStatus(dueDateStr: string, grandTotal: number, amountPaid: number): InvoiceStatus {
  if (amountPaid >= grandTotal && grandTotal > 0) return 'paid';
  if (amountPaid > 0 && amountPaid < grandTotal) return 'partial';

  const today = getLocalTodayIso();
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
