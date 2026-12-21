import { Client, Expense, InventoryItem, Invoice, PaymentEntry, PurchaseInvoice } from '../../types/erp';

export type DashboardTimeframe = '3m' | '6m' | '12m';

export interface MonthlyCashFlowPoint {
  ym: string;
  labelAr: string;
  labelEn: string;
  shortLabelAr: string;
  shortLabelEn: string;
  revenue: number;
  collected: number;
  purchases: number;
  expenses: number;
  netCash: number;
  invoiceCount: number;
}

export interface DonutSlice {
  id: string;
  labelAr: string;
  labelEn: string;
  value: number;
  count: number;
  color: string;
  targetTab: 'selling' | 'buying' | 'accounting' | 'stock';
}

export interface ClientCollectionBar {
  id: string;
  name: string;
  totalBilled: number;
  totalPaid: number;
  balanceDue: number;
  collectionPct: number;
}

export interface StockAlertBar {
  id: string;
  name: string;
  sku: string;
  stockQuantity: number;
  minStockAlert: number;
  valuation: number;
  ratioPct: number;
}

const AR_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر'
];

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function extractYearMonth(rawDate?: string): string | null {
  if (!rawDate) return null;
  const match = String(rawDate).trim().match(/^(\d{4})-(\d{2})/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 2000 || year > 2100 || month < 1 || month > 12) return null;
  return `${match[1]}-${match[2]}`;
}

function shiftYearMonth(ym: string, deltaMonths: number): string {
  const [yStr, mStr] = ym.split('-');
  const totalMonths = Number(yStr) * 12 + (Number(mStr) - 1) + deltaMonths;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12 + 1;
  return `${targetYear}-${String(targetMonth).padStart(2, '0')}`;
}

function formatMonthLabels(ym: string) {
  const [yStr, mStr] = ym.split('-');
  const mIdx = Math.max(0, Math.min(11, Number(mStr) - 1));
  return {
    labelAr: `${AR_MONTHS[mIdx]} ${yStr}`,
    labelEn: `${EN_MONTHS[mIdx]} ${yStr}`,
    shortLabelAr: AR_MONTHS[mIdx],
    shortLabelEn: EN_MONTHS[mIdx]
  };
}

export function buildMonthlyCashFlowSeries(params: {
  invoices: Invoice[];
  purchaseInvoices: PurchaseInvoice[];
  paymentEntries: PaymentEntry[];
  expenses: Expense[];
  timeframe: DashboardTimeframe;
}): MonthlyCashFlowPoint[] {
  const count = params.timeframe === '3m' ? 3 : params.timeframe === '12m' ? 12 : 6;
  const validInvoices = params.invoices.filter(i => i.type === 'invoice');
  const validPurchases = params.purchaseInvoices.filter(
    b => (b.docType || 'purchase_invoice') === 'purchase_invoice'
  );
  const validPayEntries = params.paymentEntries.filter(
    p => p.type === 'pay' && p.status !== 'draft' && p.status !== 'cancelled' && p.partyType !== 'supplier'
  );

  // Anchor timeline to the most recent transaction month (or current month if empty)
  // so both live current-month entries and historical/sample months stay immediately visible.
  const now = new Date();
  const currentYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const allYms: string[] = [];

  for (const inv of validInvoices) {
    const ym = extractYearMonth(inv.issueDate);
    if (ym) allYms.push(ym);
  }
  for (const bill of validPurchases) {
    const ym = extractYearMonth(bill.billDate);
    if (ym) allYms.push(ym);
  }
  for (const pe of validPayEntries) {
    const ym = extractYearMonth(pe.date);
    if (ym) allYms.push(ym);
  }
  if (validPayEntries.length === 0) {
    for (const exp of params.expenses) {
      const ym = extractYearMonth(exp.date);
      if (ym) allYms.push(ym);
    }
  }

  const latestDataYm = allYms.sort().pop();
  const anchorYm = latestDataYm && !allYms.includes(currentYm) ? latestDataYm : latestDataYm && latestDataYm > currentYm ? latestDataYm : currentYm;

  const months: string[] = [];
  for (let offset = count - 1; offset >= 0; offset--) {
    months.push(shiftYearMonth(anchorYm, -offset));
  }

  const bucketMap = new Map<string, MonthlyCashFlowPoint>();
  for (const ym of months) {
    const labels = formatMonthLabels(ym);
    bucketMap.set(ym, {
      ym,
      ...labels,
      revenue: 0,
      collected: 0,
      purchases: 0,
      expenses: 0,
      netCash: 0,
      invoiceCount: 0
    });
  }

  for (const inv of validInvoices) {
    const ym = extractYearMonth(inv.issueDate);
    if (!ym) continue;
    const bucket = bucketMap.get(ym);
    if (!bucket) continue;
    bucket.revenue += Number(inv.grandTotal) || 0;
    bucket.collected += Number(inv.amountPaid) || 0;
    bucket.invoiceCount += 1;
  }

  for (const bill of validPurchases) {
    const ym = extractYearMonth(bill.billDate);
    if (!ym) continue;
    const bucket = bucketMap.get(ym);
    if (!bucket) continue;
    bucket.purchases += Number(bill.grandTotal) || 0;
  }

  if (validPayEntries.length > 0) {
    for (const pe of validPayEntries) {
      const ym = extractYearMonth(pe.date);
      if (!ym) continue;
      const bucket = bucketMap.get(ym);
      if (!bucket) continue;
      bucket.expenses += Number(pe.amount) || 0;
    }
  } else {
    for (const exp of params.expenses) {
      const ym = extractYearMonth(exp.date);
      if (!ym) continue;
      const bucket = bucketMap.get(ym);
      if (!bucket) continue;
      bucket.expenses += Number(exp.amount) || 0;
    }
  }

  return Array.from(bucketMap.values()).map(b => ({
    ...b,
    netCash: b.collected - (b.purchases + b.expenses)
  }));
}

export function buildInvoiceStatusDonut(invoices: Invoice[]): DonutSlice[] {
  const valid = invoices.filter(i => i.type === 'invoice');
  const groups = {
    paid: { value: 0, count: 0 },
    partial: { value: 0, count: 0 },
    pending: { value: 0, count: 0 },
    overdue: { value: 0, count: 0 }
  };

  for (const inv of valid) {
    if (inv.status === 'paid') {
      groups.paid.value += inv.grandTotal;
      groups.paid.count += 1;
    } else if (inv.status === 'partial') {
      groups.partial.value += inv.grandTotal;
      groups.partial.count += 1;
    } else if (inv.status === 'overdue') {
      groups.overdue.value += inv.grandTotal;
      groups.overdue.count += 1;
    } else {
      groups.pending.value += inv.grandTotal;
      groups.pending.count += 1;
    }
  }

  const result: DonutSlice[] = [
    {
      id: 'paid',
      labelAr: 'مسددة بالكامل',
      labelEn: 'Paid',
      value: groups.paid.value,
      count: groups.paid.count,
      color: '#16a34a',
      targetTab: 'selling'
    },
    {
      id: 'partial',
      labelAr: 'مسددة جزئياً',
      labelEn: 'Partially Paid',
      value: groups.partial.value,
      count: groups.partial.count,
      color: '#0284c7',
      targetTab: 'selling'
    },
    {
      id: 'pending',
      labelAr: 'معلقة السداد',
      labelEn: 'Pending',
      value: groups.pending.value,
      count: groups.pending.count,
      color: '#d97706',
      targetTab: 'selling'
    },
    {
      id: 'overdue',
      labelAr: 'متأخرة السداد',
      labelEn: 'Overdue',
      value: groups.overdue.value,
      count: groups.overdue.count,
      color: '#dc2626',
      targetTab: 'selling'
    }
  ];

  return result.filter(s => s.value > 0 || s.count > 0);
}

const PALETTE = ['#4f46e5', '#0284c7', '#16a34a', '#d97706', '#dc2626', '#64748b'];

export function buildExpenseCategoryDonut(
  expenses: Expense[],
  paymentEntries: PaymentEntry[]
): DonutSlice[] {
  const catTotals = new Map<string, { value: number; count: number }>();

  for (const exp of expenses) {
    const key = (exp.category || '').trim() || 'عام';
    const prev = catTotals.get(key) || { value: 0, count: 0 };
    catTotals.set(key, { value: prev.value + (Number(exp.amount) || 0), count: prev.count + 1 });
  }

  if (catTotals.size === 0) {
    for (const pe of paymentEntries) {
      if (pe.type !== 'pay' || pe.status === 'draft' || pe.status === 'cancelled' || pe.partyType === 'supplier') {
        continue;
      }
      const key = (pe.category || pe.modeOfPayment || 'مدفوعات').trim();
      const prev = catTotals.get(key) || { value: 0, count: 0 };
      catTotals.set(key, { value: prev.value + (Number(pe.amount) || 0), count: prev.count + 1 });
    }
  }

  const sorted = Array.from(catTotals.entries()).sort((a, b) => b[1].value - a[1].value);
  const top = sorted.slice(0, 5);
  const rest = sorted.slice(5);
  if (rest.length > 0) {
    const restSum = rest.reduce(
      (acc, [, v]) => ({ value: acc.value + v.value, count: acc.count + v.count }),
      { value: 0, count: 0 }
    );
    top.push(['أخرى', restSum]);
  }

  return top
    .filter(([, data]) => data.value > 0)
    .map(([name, data], idx) => ({
      id: `exp-${idx}`,
      labelAr: name === 'أخرى' ? 'تصنيفات أخرى' : name,
      labelEn: name === 'أخرى' ? 'Other Categories' : name,
      value: data.value,
      count: data.count,
      color: PALETTE[idx % PALETTE.length],
      targetTab: 'accounting'
    }));
}

export function buildInventoryCategoryDonut(inventory: InventoryItem[]): DonutSlice[] {
  const catTotals = new Map<string, { value: number; count: number }>();
  for (const item of inventory) {
    if (item.type === 'service') continue;
    const val = Math.max(0, (Number(item.stockQuantity) || 0) * (Number(item.costPrice) || 0));
    const key = (item.category || '').trim() || 'عام';
    const prev = catTotals.get(key) || { value: 0, count: 0 };
    catTotals.set(key, { value: prev.value + val, count: prev.count + 1 });
  }

  return Array.from(catTotals.entries())
    .sort((a, b) => b[1].value - a[1].value)
    .slice(0, 6)
    .filter(([, data]) => data.value > 0)
    .map(([name, data], idx) => ({
      id: `inv-${idx}`,
      labelAr: name,
      labelEn: name,
      value: data.value,
      count: data.count,
      color: PALETTE[idx % PALETTE.length],
      targetTab: 'stock'
    }));
}

export function buildTopClientBars(clients: Client[], invoices: Invoice[]): ClientCollectionBar[] {
  const byClient = new Map<string, { name: string; billed: number; paid: number }>();

  for (const c of clients) {
    if ((c.totalBilled || 0) > 0 || (c.balanceDue || 0) > 0) {
      byClient.set(c.id, {
        name: c.name,
        billed: Number(c.totalBilled) || 0,
        paid: Number(c.totalPaid) || 0
      });
    }
  }

  // Ensure recent invoice clients also reflect if client rollups are zero
  if (byClient.size === 0) {
    for (const inv of invoices) {
      if (inv.type !== 'invoice') continue;
      const key = inv.clientId || inv.clientName;
      const prev = byClient.get(key) || { name: inv.clientName, billed: 0, paid: 0 };
      byClient.set(key, {
        name: inv.clientName,
        billed: prev.billed + (Number(inv.grandTotal) || 0),
        paid: prev.paid + (Number(inv.amountPaid) || 0)
      });
    }
  }

  return Array.from(byClient.entries())
    .map(([id, data]) => {
      const due = Math.max(0, data.billed - data.paid);
      const pct = data.billed > 0 ? Math.min(100, Math.round((data.paid / data.billed) * 100)) : 0;
      return {
        id,
        name: data.name,
        totalBilled: data.billed,
        totalPaid: data.paid,
        balanceDue: due,
        collectionPct: pct
      };
    })
    .filter(c => c.totalBilled > 0)
    .sort((a, b) => b.totalBilled - a.totalBilled)
    .slice(0, 5);
}

export function buildStockAlertBars(inventory: InventoryItem[]): StockAlertBar[] {
  return inventory
    .filter(i => i.type !== 'service')
    .map(i => {
      const qty = Math.max(0, Number(i.stockQuantity) || 0);
      const minAlert = Math.max(1, Number(i.minStockAlert) || 1);
      return {
        id: i.id,
        name: i.name,
        sku: i.sku,
        stockQuantity: qty,
        minStockAlert: Number(i.minStockAlert) || 0,
        valuation: qty * (Number(i.costPrice) || 0),
        ratioPct: Math.min(100, Math.round((qty / (minAlert * 2)) * 100))
      };
    })
    .sort((a, b) => a.stockQuantity - a.minStockAlert - (b.stockQuantity - b.minStockAlert))
    .slice(0, 5);
}

export interface BankBalancePoint {
  key: string;
  labelAr: string;
  labelEn: string;
  shortLabelAr: string;
  shortLabelEn: string;
  inflow: number;
  outflow: number;
  netChange: number;
  closingBalance: number;
}

export function isCashOrBankAccount(acc: {
  isGroup: boolean;
  rootType: string;
  code: string;
  nameAr: string;
  nameEn: string;
}): boolean {
  if (acc.isGroup || acc.rootType !== 'asset') return false;
  const code = (acc.code || '').trim();
  const en = (acc.nameEn || '').toLowerCase();
  const ar = acc.nameAr || '';
  return (
    code.startsWith('111') ||
    code.startsWith('112') ||
    en.includes('bank') ||
    en.includes('cash') ||
    en.includes('treasury') ||
    ar.includes('بنك') ||
    ar.includes('مصرف') ||
    ar.includes('صندوق') ||
    ar.includes('خزينة') ||
    ar.includes('نقد')
  );
}

export function buildBankBalanceSeries(params: {
  paymentEntries: PaymentEntry[];
  invoices: Invoice[];
  purchaseInvoices: PurchaseInvoice[];
  expenses: Expense[];
  chartOfAccounts: {
    id: string;
    isGroup: boolean;
    rootType: string;
    code: string;
    nameAr: string;
    nameEn: string;
    balance: number;
  }[];
  timeframe: DashboardTimeframe;
  interval: 'monthly' | 'quarterly';
}): { points: BankBalancePoint[]; currentCashBankBalance: number; cashAccountCount: number } {
  const cashAccounts = params.chartOfAccounts.filter(isCashOrBankAccount);
  const currentCashBankBalance = cashAccounts.reduce((s, a) => s + (Number(a.balance) || 0), 0);

  const submittedPayments = params.paymentEntries.filter(
    p => p.status !== 'draft' && p.status !== 'cancelled'
  );

  const count = params.timeframe === '3m' ? 3 : params.timeframe === '12m' ? 12 : 6;
  const now = new Date();
  const currentYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const allYms: string[] = [];
  for (const p of submittedPayments) {
    const ym = extractYearMonth(p.date);
    if (ym) allYms.push(ym);
  }
  if (allYms.length === 0) {
    for (const inv of params.invoices) {
      if (inv.type === 'invoice' && inv.amountPaid > 0) {
        const ym = extractYearMonth(inv.issueDate);
        if (ym) allYms.push(ym);
      }
    }
  }
  const latestYm = allYms.sort().pop();
  const anchorYm =
    latestYm && !allYms.includes(currentYm)
      ? latestYm
      : latestYm && latestYm > currentYm
      ? latestYm
      : currentYm;

  const months: string[] = [];
  for (let offset = count - 1; offset >= 0; offset--) {
    months.push(shiftYearMonth(anchorYm, -offset));
  }

  const monthFlow = new Map<string, { inflow: number; outflow: number }>();
  for (const ym of months) {
    monthFlow.set(ym, { inflow: 0, outflow: 0 });
  }

  if (submittedPayments.length > 0) {
    for (const pe of submittedPayments) {
      const ym = extractYearMonth(pe.date);
      if (!ym) continue;
      const bucket = monthFlow.get(ym);
      if (!bucket) continue;
      const amt = Number(pe.amount) || 0;
      if (pe.type === 'receive') bucket.inflow += amt;
      else if (pe.type === 'pay') bucket.outflow += amt;
    }
  } else {
    for (const inv of params.invoices) {
      if (inv.type !== 'invoice') continue;
      const ym = extractYearMonth(inv.issueDate);
      const bucket = ym ? monthFlow.get(ym) : undefined;
      if (bucket) bucket.inflow += Number(inv.amountPaid) || 0;
    }
    for (const bill of params.purchaseInvoices) {
      if ((bill.docType || 'purchase_invoice') !== 'purchase_invoice') continue;
      const ym = extractYearMonth(bill.billDate);
      const bucket = ym ? monthFlow.get(ym) : undefined;
      if (bucket) bucket.outflow += Number(bill.amountPaid) || 0;
    }
    for (const exp of params.expenses) {
      const ym = extractYearMonth(exp.date);
      const bucket = ym ? monthFlow.get(ym) : undefined;
      if (bucket) bucket.outflow += Number(exp.amount) || 0;
    }
  }

  const totalPeriodNet = Array.from(monthFlow.values()).reduce(
    (sum, f) => sum + (f.inflow - f.outflow),
    0
  );
  let runningBalance = currentCashBankBalance - totalPeriodNet;

  const monthlyPoints: BankBalancePoint[] = months.map(ym => {
    const f = monthFlow.get(ym) || { inflow: 0, outflow: 0 };
    const netChange = f.inflow - f.outflow;
    runningBalance += netChange;
    const labels = formatMonthLabels(ym);
    return {
      key: ym,
      ...labels,
      inflow: f.inflow,
      outflow: f.outflow,
      netChange,
      closingBalance: runningBalance
    };
  });

  if (params.interval === 'quarterly' && monthlyPoints.length >= 3) {
    const grouped: BankBalancePoint[] = [];
    for (let i = 0; i < monthlyPoints.length; i += 3) {
      const chunk = monthlyPoints.slice(i, i + 3);
      const first = chunk[0];
      const last = chunk[chunk.length - 1];
      const inflow = chunk.reduce((s, p) => s + p.inflow, 0);
      const outflow = chunk.reduce((s, p) => s + p.outflow, 0);
      grouped.push({
        key: `${first.key}..${last.key}`,
        labelAr: `${first.shortLabelAr} - ${last.labelAr}`,
        labelEn: `${first.shortLabelEn} - ${last.labelEn}`,
        shortLabelAr: `${first.shortLabelAr}–${last.shortLabelAr}`,
        shortLabelEn: `${first.shortLabelEn}–${last.shortLabelEn}`,
        inflow,
        outflow,
        netChange: inflow - outflow,
        closingBalance: last.closingBalance
      });
    }
    return {
      points: grouped,
      currentCashBankBalance,
      cashAccountCount: cashAccounts.length
    };
  }

  return {
    points: monthlyPoints,
    currentCashBankBalance,
    cashAccountCount: cashAccounts.length
  };
}
