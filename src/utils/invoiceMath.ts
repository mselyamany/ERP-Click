import { InvoiceDiscountType, InvoiceItem, TaxDiscountLevel, TaxMode } from '../types/erp';

export interface DocumentTotalsConfig {
  discountLevel: TaxDiscountLevel;
  taxLevel: TaxMode;
  invoiceDiscountType: InvoiceDiscountType;
  invoiceDiscountValue: number;
  invoiceTaxPercent: number;
}

export interface ComputedDocumentTotals {
  grossSubtotal: number;
  totalDiscount: number;
  subtotal: number; // Net after discount, before tax
  totalTax: number;
  grandTotal: number;
  computedItems: InvoiceItem[];
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function calculateDocumentTotals(
  items: InvoiceItem[],
  config: DocumentTotalsConfig
): ComputedDocumentTotals {
  const {
    discountLevel,
    taxLevel,
    invoiceDiscountType,
    invoiceDiscountValue,
    invoiceTaxPercent
  } = config;

  const grossSubtotal = round2(
    items.reduce((sum, itm) => {
      const qty = Math.max(0, Number(itm.quantity) || 0);
      const price = Math.max(0, Number(itm.unitPrice) || 0);
      return sum + qty * price;
    }, 0)
  );

  // 1. Compute Discount
  let totalDiscount = 0;
  if (discountLevel === 'item') {
    totalDiscount = round2(
      items.reduce((sum, itm) => {
        const qty = Math.max(0, Number(itm.quantity) || 0);
        const price = Math.max(0, Number(itm.unitPrice) || 0);
        const discPct = Math.min(100, Math.max(0, Number(itm.discountPercent) || 0));
        return sum + (qty * price * discPct) / 100;
      }, 0)
    );
  } else {
    const val = Math.max(0, Number(invoiceDiscountValue) || 0);
    if (invoiceDiscountType === 'percent') {
      const pct = Math.min(100, val);
      totalDiscount = round2((grossSubtotal * pct) / 100);
    } else {
      totalDiscount = round2(Math.min(grossSubtotal, val));
    }
  }

  const subtotal = round2(Math.max(0, grossSubtotal - totalDiscount));

  // Ratio for distributing invoice-level discount when tax is computed per-item
  const invoiceDiscountFactor =
    discountLevel === 'invoice' && grossSubtotal > 0 ? subtotal / grossSubtotal : 1;

  // 2. Compute Line Totals & Tax
  let totalTax = 0;
  const computedItems: InvoiceItem[] = items.map(itm => {
    const qty = Math.max(0, Number(itm.quantity) || 0);
    const price = Math.max(0, Number(itm.unitPrice) || 0);
    const lineGross = qty * price;
    const discPct = discountLevel === 'item' ? Math.min(100, Math.max(0, Number(itm.discountPercent) || 0)) : 0;
    const lineAfterDisc =
      discountLevel === 'item' ? lineGross * (1 - discPct / 100) : lineGross;

    if (taxLevel === 'item') {
      const taxPct = Math.max(0, Number(itm.taxPercent) || 0);
      const taxableBase =
        discountLevel === 'invoice' ? lineGross * invoiceDiscountFactor : lineAfterDisc;
      const lineTax = (taxableBase * taxPct) / 100;
      totalTax += lineTax;

      const lineTotal =
        discountLevel === 'item'
          ? lineAfterDisc * (1 + taxPct / 100)
          : lineGross * (1 + taxPct / 100);

      return {
        ...itm,
        discountPercent: discPct,
        taxPercent: taxPct,
        total: round2(lineTotal)
      };
    } else {
      return {
        ...itm,
        discountPercent: discPct,
        taxPercent: 0,
        total: round2(lineAfterDisc)
      };
    }
  });

  if (taxLevel === 'invoice') {
    const invTaxPct = Math.max(0, Number(invoiceTaxPercent) || 0);
    totalTax = round2((subtotal * invTaxPct) / 100);
  } else if (taxLevel === 'item') {
    totalTax = round2(totalTax);
  } else {
    totalTax = 0;
  }

  const grandTotal = round2(subtotal + totalTax);

  return {
    grossSubtotal,
    totalDiscount,
    subtotal,
    totalTax,
    grandTotal,
    computedItems
  };
}
