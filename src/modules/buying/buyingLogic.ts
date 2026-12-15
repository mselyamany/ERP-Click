import { PurchaseInvoice, Supplier } from './types';

export function calculatePurchaseBillTotals(
  items: { quantity: number; unitPrice: number }[],
  taxRate: number
) {
  const subtotal = items.reduce((s, it) => s + (it.quantity * it.unitPrice || 0), 0);
  const totalTax = Math.round(subtotal * (taxRate / 100));
  const grandTotal = subtotal + totalTax;

  return { subtotal, totalTax, grandTotal };
}

export function calculateTotalPayables(invoices: PurchaseInvoice[]): {
  totalPurchased: number;
  totalPaid: number;
  outstandingPayables: number;
} {
  const totalPurchased = invoices.reduce((s, i) => s + i.grandTotal, 0);
  const totalPaid = invoices.reduce((s, i) => s + i.amountPaid, 0);
  const outstandingPayables = Math.max(0, totalPurchased - totalPaid);

  return { totalPurchased, totalPaid, outstandingPayables };
}
