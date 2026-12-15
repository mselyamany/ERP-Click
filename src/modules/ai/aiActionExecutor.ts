import { ErpContextType, NavTab } from '../../context/ErpContext';
import {
  AccountNode,
  Client,
  Employee,
  InventoryItem,
  InvoiceItem,
  PaymentMethod,
  Patient,
  Supplier,
  UserPermission,
  Warehouse,
} from '../../types/erp';
import { ALLOWED_AI_ACTION_TYPES, AiActionType, AiProposedAction } from './aiTypes';

export interface AiActionExecResult {
  ok: boolean;
  message: string;
  createdRef?: string;
  targetModule?: NavTab;
  targetSubTab?: string;
}

const ALLOWED_SET = new Set<string>(ALLOWED_AI_ACTION_TYPES);

const normalizeText = (v: unknown): string =>
  String(v ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

const str = (v: unknown, fallback = ''): string =>
  typeof v === 'string' && v.trim() ? v.trim() : fallback;

const todayIso = (): string => new Date().toISOString().split('T')[0];

const addDaysIso = (baseDate: string, days: number): string => {
  const dt = new Date(baseDate || todayIso());
  if (Number.isNaN(dt.getTime())) return todayIso();
  dt.setDate(dt.getDate() + days);
  return dt.toISOString().split('T')[0];
};

const round2 = (n: number): number => Math.round((Number(n) || 0) * 100) / 100;

const nonNegNum = (v: unknown, fallback = 0): number => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return round2(n);
};

const posNum = (v: unknown, fallback = 0): number => {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return round2(n);
};

export function getActionMeta(type: AiActionType): {
  permissionModule: string;
  permissionAction: keyof UserPermission;
  targetModule: NavTab;
  isSafeQuickAction: boolean;
} {
  switch (type) {
    case 'create_client':
    case 'create_sales_invoice':
    case 'convert_quote_to_invoice':
      return { permissionModule: 'selling', permissionAction: 'create', targetModule: 'selling', isSafeQuickAction: false };
    case 'create_supplier':
    case 'create_purchase_invoice':
      return { permissionModule: 'buying', permissionAction: 'create', targetModule: 'buying', isSafeQuickAction: false };
    case 'create_inventory_item':
    case 'create_stock_entry':
    case 'create_stock_reconciliation':
      return { permissionModule: 'stock', permissionAction: 'create', targetModule: 'stock', isSafeQuickAction: false };
    case 'create_payment_entry':
    case 'create_expense':
    case 'create_journal_entry':
      return { permissionModule: 'accounting', permissionAction: 'create', targetModule: 'accounting', isSafeQuickAction: false };
    case 'create_attendance_record':
    case 'create_leave_request':
    case 'create_expense_claim':
    case 'create_penalty_reward':
    case 'sync_biometric_attendance':
      return { permissionModule: 'hr', permissionAction: 'create', targetModule: 'hr', isSafeQuickAction: type === 'sync_biometric_attendance' };
    case 'approve_or_reject_leave':
      return { permissionModule: 'hr', permissionAction: 'edit', targetModule: 'hr', isSafeQuickAction: false };
    case 'create_project':
    case 'create_project_task':
      return { permissionModule: 'projects', permissionAction: 'create', targetModule: 'projects', isSafeQuickAction: false };
    case 'create_crm_lead':
      return { permissionModule: 'crm', permissionAction: 'create', targetModule: 'crm', isSafeQuickAction: false };
    case 'create_maintenance_issue':
      return { permissionModule: 'maintenance', permissionAction: 'create', targetModule: 'maintenance', isSafeQuickAction: false };
    case 'create_patient':
    case 'create_reception_booking':
      return { permissionModule: 'healthcare', permissionAction: 'create', targetModule: 'healthcare', isSafeQuickAction: false };
    case 'navigate_module':
    default:
      return { permissionModule: 'ai', permissionAction: 'view', targetModule: 'dashboard', isSafeQuickAction: true };
  }
}

function findClient(erp: ErpContextType, id?: string, name?: string): Client | undefined {
  if (id) {
    const byId = erp.clients.find(c => c.id === id);
    if (byId) return byId;
  }
  const n = normalizeText(name);
  if (!n) return undefined;
  return (
    erp.clients.find(c => normalizeText(c.name) === n || normalizeText(c.companyName) === n) ||
    erp.clients.find(c => normalizeText(c.name).includes(n) || n.includes(normalizeText(c.name)))
  );
}

function findSupplier(erp: ErpContextType, id?: string, name?: string): Supplier | undefined {
  if (id) {
    const byId = erp.suppliers.find(s => s.id === id);
    if (byId) return byId;
  }
  const n = normalizeText(name);
  if (!n) return undefined;
  return (
    erp.suppliers.find(s => normalizeText(s.name) === n || normalizeText(s.companyName) === n) ||
    erp.suppliers.find(s => normalizeText(s.name).includes(n) || n.includes(normalizeText(s.name)))
  );
}

function findItem(erp: ErpContextType, id?: string, sku?: string, name?: string): InventoryItem | undefined {
  if (id) {
    const byId = erp.inventory.find(i => i.id === id);
    if (byId) return byId;
  }
  const sk = normalizeText(sku);
  if (sk) {
    const bySku = erp.inventory.find(i => normalizeText(i.sku) === sk);
    if (bySku) return bySku;
  }
  const n = normalizeText(name);
  if (!n) return undefined;
  return (
    erp.inventory.find(i => normalizeText(i.name) === n || normalizeText(i.sku) === n) ||
    erp.inventory.find(i => normalizeText(i.name).includes(n) || n.includes(normalizeText(i.name)))
  );
}

function findWarehouse(erp: ErpContextType, nameOrId?: string): Warehouse | undefined {
  const n = normalizeText(nameOrId);
  if (n) {
    const exact = erp.warehouses.find(
      w => w.id === nameOrId || normalizeText(w.name) === n || normalizeText(w.code) === n
    );
    if (exact) return exact;
    const partial = erp.warehouses.find(
      w => normalizeText(w.name).includes(n) || n.includes(normalizeText(w.name))
    );
    if (partial) return partial;
  }
  return (
    erp.warehouses.find(w => w.id === erp.settings.defaultWarehouseId) ||
    erp.warehouses.find(w => w.isDefault) ||
    erp.warehouses[0]
  );
}

function findEmployee(erp: ErpContextType, id?: string, name?: string): Employee | undefined {
  if (id) {
    const byId = erp.employees.find(e => e.id === id);
    if (byId) return byId;
  }
  const n = normalizeText(name);
  if (!n) return undefined;
  return (
    erp.employees.find(e => normalizeText(e.name) === n || normalizeText(e.employeeCode) === n) ||
    erp.employees.find(e => normalizeText(e.name).includes(n) || n.includes(normalizeText(e.name)))
  );
}

function findPaymentMethod(erp: ErpContextType, hint?: string): PaymentMethod | undefined {
  const n = normalizeText(hint);
  if (n) {
    const matched = erp.paymentMethods.find(
      pm =>
        pm.id === hint ||
        normalizeText(pm.code) === n ||
        normalizeText(pm.nameAr) === n ||
        normalizeText(pm.nameEn) === n ||
        normalizeText(pm.nameAr).includes(n) ||
        normalizeText(pm.nameEn).includes(n)
    );
    if (matched) return matched;
  }
  return erp.paymentMethods.find(pm => pm.isActive) || erp.paymentMethods[0];
}

function findCashOrBankAccount(erp: ErpContextType, pm?: PaymentMethod): AccountNode | undefined {
  if (pm?.defaultAccountId) {
    const byPm = erp.chartOfAccounts.find(a => a.id === pm.defaultAccountId);
    if (byPm) return byPm;
  }
  if (pm?.type === 'bank' && erp.settings.defaultBankAccountId) {
    const bankAcc = erp.chartOfAccounts.find(a => a.id === erp.settings.defaultBankAccountId);
    if (bankAcc) return bankAcc;
  }
  if (erp.settings.defaultCashAccountId) {
    const cashAcc = erp.chartOfAccounts.find(a => a.id === erp.settings.defaultCashAccountId);
    if (cashAcc) return cashAcc;
  }
  return erp.chartOfAccounts.find(
    a => !a.isGroup && a.rootType === 'Asset' && (a.code.startsWith('111') || a.code.startsWith('112'))
  ) || erp.chartOfAccounts.find(a => !a.isGroup && a.rootType === 'Asset');
}

function findPatient(erp: ErpContextType, id?: string, name?: string, mobile?: string): Patient | undefined {
  if (id) {
    const byId = erp.patients.find(p => p.id === id || p.patientCode === id);
    if (byId) return byId;
  }
  const mob = normalizeText(mobile);
  if (mob) {
    const byMob = erp.patients.find(p => normalizeText(p.mobile) === mob);
    if (byMob) return byMob;
  }
  const n = normalizeText(name);
  if (!n) return undefined;
  return (
    erp.patients.find(p => normalizeText(p.patientName) === n) ||
    erp.patients.find(p => normalizeText(p.patientName).includes(n) || n.includes(normalizeText(p.patientName)))
  );
}

export async function executeAiProposedAction(
  action: AiProposedAction,
  erp: ErpContextType,
  isAr: boolean
): Promise<AiActionExecResult> {
  if (!ALLOWED_SET.has(action.type)) {
    return {
      ok: false,
      message: isAr ? `نوع الإجراء غير مدعوم أو غير مصرح به (${action.type}).` : `Unsupported action type: ${action.type}`,
    };
  }

  const meta = getActionMeta(action.type);
  if (!erp.hasPermission(meta.permissionModule, meta.permissionAction)) {
    return {
      ok: false,
      message: isAr
        ? `ليس لديك صلاحية تنفيذ هذا الإجراء في موديول (${meta.permissionModule}).`
        : `Permission denied for action in module "${meta.permissionModule}".`,
    };
  }

  const p = action.payload || {};

  try {
    switch (action.type) {
      case 'create_client': {
        const name = str(p.name);
        if (!name) return { ok: false, message: isAr ? 'اسم العميل مطلوب.' : 'Client name is required.' };
        const existing = findClient(erp, undefined, name);
        if (existing) {
          return {
            ok: true,
            createdRef: existing.name,
            targetModule: 'selling',
            message: isAr ? `العميل "${existing.name}" مسجل بالفعل وتم ربطه.` : `Client "${existing.name}" already exists.`,
          };
        }
        const created = erp.addClient({
          name,
          companyName: str(p.companyName, name),
          phone: str(p.phone, ''),
          email: str(p.email, ''),
          city: str(p.city, ''),
          address: str(p.address, ''),
          taxNumber: str(p.taxNumber, ''),
          creditLimit: nonNegNum(p.creditLimit, 0),
          paymentTerms: str(p.paymentTerms, '30 يوم'),
          clientType: p.clientType === 'individual' ? 'individual' : 'company',
          notes: str(p.notes, ''),
        });
        return {
          ok: true,
          createdRef: created.name,
          targetModule: 'selling',
          message: isAr ? `تم تسجيل العميل "${created.name}" بنجاح.` : `Client "${created.name}" created.`,
        };
      }

      case 'create_supplier': {
        const name = str(p.name);
        if (!name) return { ok: false, message: isAr ? 'اسم المورد مطلوب.' : 'Supplier name is required.' };
        const existing = findSupplier(erp, undefined, name);
        if (existing) {
          return {
            ok: true,
            createdRef: existing.name,
            targetModule: 'buying',
            message: isAr ? `المورد "${existing.name}" مسجل بالفعل وتم ربطه.` : `Supplier "${existing.name}" already exists.`,
          };
        }
        const created = erp.addSupplier({
          name,
          companyName: str(p.companyName, name),
          phone: str(p.phone, ''),
          email: str(p.email, ''),
          city: str(p.city, ''),
          address: str(p.address, ''),
          taxNumber: str(p.taxNumber, ''),
          category: str(p.category, 'مورد عام'),
          supplierType: p.supplierType === 'individual' ? 'individual' : 'company',
          notes: str(p.notes, ''),
        });
        return {
          ok: true,
          createdRef: created.name,
          targetModule: 'buying',
          message: isAr ? `تم تسجيل المورد "${created.name}" بنجاح.` : `Supplier "${created.name}" created.`,
        };
      }

      case 'create_inventory_item': {
        const name = str(p.name);
        if (!name) return { ok: false, message: isAr ? 'اسم الصنف مطلوب.' : 'Item name is required.' };
        const existing = findItem(erp, undefined, str(p.sku), name);
        if (existing) {
          return {
            ok: true,
            createdRef: existing.sku || existing.name,
            targetModule: 'stock',
            message: isAr ? `الصنف "${existing.name}" موجود بالفعل (${existing.sku}).` : `Item "${existing.name}" already exists.`,
          };
        }
        const wh = findWarehouse(erp, str(p.warehouseName));
        const initQty = nonNegNum(p.stockQuantity, 0);
        const sku = str(p.sku, `ITM-${Date.now().toString().slice(-4)}`);
        const created = erp.addInventoryItem({
          sku,
          name,
          type: p.type === 'raw_material' || p.type === 'service' ? p.type : 'product',
          category: str(p.category, 'عام'),
          unit: str(p.unit, 'وحدة'),
          salePrice: nonNegNum(p.salePrice, 0),
          costPrice: nonNegNum(p.costPrice, 0),
          stockQuantity: initQty,
          minStockAlert: nonNegNum(p.minStockAlert, 5),
          warehouseId: wh?.id,
          warehouseStocks: wh ? { [wh.id]: initQty } : undefined,
          description: str(p.description, ''),
          isActive: true,
        });
        return {
          ok: true,
          createdRef: created.sku,
          targetModule: 'stock',
          message: isAr ? `تم إضافة الصنف "${created.name}" (SKU: ${created.sku}) بنجاح.` : `Item "${created.name}" created.`,
        };
      }

      case 'create_sales_invoice': {
        const docType = p.docType === 'quote' || p.docType === 'sales_order' ? p.docType : 'invoice';
        const rawItems = Array.isArray(p.items) ? p.items : [];
        if (rawItems.length === 0) {
          return { ok: false, message: isAr ? 'يجب تحديد صنف واحد على الأقل.' : 'At least one line item is required.' };
        }

        const clientNameInput = str(p.clientName);
        let client = findClient(erp, str(p.clientId), clientNameInput);
        if (!client) {
          if (!clientNameInput) {
            return { ok: false, message: isAr ? 'اسم العميل مطلوب.' : 'Client name is required.' };
          }
          client = erp.addClient({
            name: clientNameInput,
            companyName: clientNameInput,
            phone: '',
            email: '',
            city: '',
            address: '',
            taxNumber: '',
            creditLimit: 0,
            paymentTerms: 'نقدي',
            clientType: 'company',
          });
        }

        const wh = findWarehouse(erp, str(p.warehouseName));
        const applyTax = p.applyTax === undefined ? Number(erp.settings.taxRate || 0) > 0 : Boolean(p.applyTax);
        const defaultTaxPct = applyTax ? Number(erp.settings.taxRate || 0) : 0;

        let subtotal = 0;
        let totalDiscount = 0;
        let totalTax = 0;

        const items: InvoiceItem[] = rawItems.map((raw, idx) => {
          const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
          const matchedItem = findItem(erp, str(obj.itemId), str(obj.sku), str(obj.itemName || obj.description));
          const qty = posNum(obj.quantity, 1);
          const rate =
            obj.unitPrice !== undefined && Number(obj.unitPrice) >= 0
              ? round2(Number(obj.unitPrice))
              : round2(matchedItem?.salePrice || 0);
          const discPct = Math.min(100, nonNegNum(obj.discountPercent, 0));
          const taxPct = obj.taxPercent !== undefined ? nonNegNum(obj.taxPercent, defaultTaxPct) : defaultTaxPct;
          const gross = round2(qty * rate);
          const discAmt = round2((gross * discPct) / 100);
          const net = round2(gross - discAmt);
          const taxAmt = round2((net * taxPct) / 100);
          const lineTotal = round2(net + taxAmt);

          subtotal = round2(subtotal + gross);
          totalDiscount = round2(totalDiscount + discAmt);
          totalTax = round2(totalTax + taxAmt);

          return {
            id: `ai-line-${Date.now()}-${idx}`,
            productId: matchedItem?.id,
            description: matchedItem?.name || str(obj.itemName || obj.description, `صنف ${idx + 1}`),
            quantity: qty,
            unitPrice: rate,
            discountPercent: discPct,
            taxPercent: taxPct,
            total: lineTotal,
            warehouseId: wh?.id,
          };
        });

        const grandTotal = round2(subtotal - totalDiscount + totalTax);
        const issueDate = str(p.issueDate, todayIso());
        const dueDate = str(p.dueDate, addDaysIso(issueDate, erp.settings.sellingSettings?.defaultDueDays ?? 14));
        const paid = Math.min(grandTotal, nonNegNum(p.amountPaid, 0));
        const defaultBranch = erp.branches.find(b => b.isDefault) || erp.branches[0];

        const created = erp.addInvoice({
          number: '',
          type: docType,
          clientId: client.id,
          clientName: client.name,
          clientTaxNumber: client.taxNumber,
          clientPhone: client.phone,
          clientEmail: client.email,
          issueDate,
          dueDate,
          items,
          subtotal,
          totalDiscount,
          totalTax,
          grandTotal,
          amountPaid: paid,
          status: p.status === 'draft' ? 'draft' : 'sent',
          warehouseId: wh?.id,
          branchId: defaultBranch?.id,
          branchName: defaultBranch?.nameAr,
          notes: str(p.notes, isAr ? 'تم الإنشاء عبر المساعد التنفيذي AI' : 'Created via Executive AI Assistant'),
          paymentMethod: findPaymentMethod(erp)?.code || 'cash',
        });

        const docLabelAr = docType === 'quote' ? 'عرض السعر' : docType === 'sales_order' ? 'أمر البيع' : 'فاتورة المبيعات';
        const docLabelEn = docType === 'quote' ? 'Quotation' : docType === 'sales_order' ? 'Sales Order' : 'Sales Invoice';
        return {
          ok: true,
          createdRef: created.number,
          targetModule: 'selling',
          message: isAr
            ? `تم إنشاء ${docLabelAr} رقم ${created.number} للعميل "${client.name}" بإجمالي ${erp.formatCurrency(created.grandTotal)}.`
            : `${docLabelEn} ${created.number} created for "${client.name}" (${erp.formatCurrency(created.grandTotal)}).`,
        };
      }

      case 'convert_quote_to_invoice': {
        const qNo = normalizeText(p.quoteNumber);
        const quote =
          erp.invoices.find(i => i.id === str(p.quoteId)) ||
          erp.invoices.find(i => i.type === 'quote' && normalizeText(i.number) === qNo);
        if (!quote) {
          return { ok: false, message: isAr ? 'لم يتم العثور على عرض السعر المطلوب تحويله.' : 'Quotation not found.' };
        }
        const converted =
          p.targetDocType === 'sales_order'
            ? erp.convertQuoteToSalesOrder(quote.id)
            : erp.convertQuoteToInvoice(quote.id);
        if (!converted) {
          return { ok: false, message: isAr ? 'تعذر تحويل عرض السعر (تأكد من حالته).' : 'Failed to convert quotation.' };
        }
        return {
          ok: true,
          createdRef: converted.number,
          targetModule: 'selling',
          message: isAr
            ? `تم تحويل عرض السعر ${quote.number} إلى ${converted.number} بنجاح.`
            : `Converted quote ${quote.number} into ${converted.number}.`,
        };
      }

      case 'create_purchase_invoice': {
        const docType = p.docType === 'purchase_order' ? 'purchase_order' : 'purchase_invoice';
        const rawItems = Array.isArray(p.items) ? p.items : [];
        if (rawItems.length === 0) {
          return { ok: false, message: isAr ? 'يجب تحديد صنف واحد على الأقل للشراء.' : 'At least one item is required.' };
        }

        const supNameInput = str(p.supplierName);
        let supplier = findSupplier(erp, str(p.supplierId), supNameInput);
        if (!supplier) {
          if (!supNameInput) {
            return { ok: false, message: isAr ? 'اسم المورد مطلوب.' : 'Supplier name is required.' };
          }
          supplier = erp.addSupplier({
            name: supNameInput,
            companyName: supNameInput,
            phone: '',
            email: '',
            city: '',
            address: '',
            taxNumber: '',
            category: 'مورد عام',
            supplierType: 'company',
          });
        }

        const wh = findWarehouse(erp, str(p.warehouseName));
        const applyTax = p.applyTax === undefined ? Number(erp.settings.taxRate || 0) > 0 : Boolean(p.applyTax);
        const defaultTaxPct = applyTax ? Number(erp.settings.taxRate || 0) : 0;

        let subtotal = 0;
        let totalDiscount = 0;
        let totalTax = 0;

        const items: InvoiceItem[] = rawItems.map((raw, idx) => {
          const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
          const matchedItem = findItem(erp, str(obj.itemId), str(obj.sku), str(obj.itemName || obj.description));
          const qty = posNum(obj.quantity, 1);
          const rate =
            obj.unitPrice !== undefined && Number(obj.unitPrice) >= 0
              ? round2(Number(obj.unitPrice))
              : round2(matchedItem?.costPrice || 0);
          const discPct = Math.min(100, nonNegNum(obj.discountPercent, 0));
          const taxPct = obj.taxPercent !== undefined ? nonNegNum(obj.taxPercent, defaultTaxPct) : defaultTaxPct;
          const gross = round2(qty * rate);
          const discAmt = round2((gross * discPct) / 100);
          const net = round2(gross - discAmt);
          const taxAmt = round2((net * taxPct) / 100);

          subtotal = round2(subtotal + gross);
          totalDiscount = round2(totalDiscount + discAmt);
          totalTax = round2(totalTax + taxAmt);

          return {
            id: `ai-pline-${Date.now()}-${idx}`,
            productId: matchedItem?.id,
            description: matchedItem?.name || str(obj.itemName || obj.description, `صنف ${idx + 1}`),
            quantity: qty,
            unitPrice: rate,
            discountPercent: discPct,
            taxPercent: taxPct,
            total: round2(net + taxAmt),
            warehouseId: wh?.id,
          };
        });

        const grandTotal = round2(subtotal - totalDiscount + totalTax);
        const billDate = str(p.billDate, todayIso());
        const dueDate = str(p.dueDate, addDaysIso(billDate, erp.settings.buyingSettings?.defaultDueDays ?? 14));
        const existingCount = erp.purchaseInvoices.filter(b => (b.docType || 'purchase_invoice') === docType).length + 1;
        const prefix = docType === 'purchase_order' ? 'PO-' : erp.settings.purchasePrefix || 'PINV-';
        const billNumber = `${prefix}${String(existingCount).padStart(3, '0')}`;
        const defaultBranch = erp.branches.find(b => b.isDefault) || erp.branches[0];

        const created = erp.addPurchaseInvoice({
          docType,
          billNumber,
          supplierId: supplier.id,
          supplierName: supplier.name,
          billDate,
          dueDate,
          items,
          subtotal,
          totalDiscount,
          totalTax,
          grandTotal,
          amountPaid: 0,
          status: p.status === 'draft' ? 'draft' : 'submitted',
          warehouseId: wh?.id,
          branchId: defaultBranch?.id,
          branchName: defaultBranch?.nameAr,
          notes: str(p.notes, isAr ? 'تم الإنشاء عبر المساعد التنفيذي AI' : 'Created via Executive AI Assistant'),
        });

        return {
          ok: true,
          createdRef: created.billNumber,
          targetModule: 'buying',
          message: isAr
            ? `تم إنشاء ${docType === 'purchase_order' ? 'أمر الشراء' : 'فاتورة المشتريات'} ${created.billNumber} للمورد "${supplier.name}" بمبلغ ${erp.formatCurrency(created.grandTotal)}.`
            : `${docType === 'purchase_order' ? 'Purchase Order' : 'Purchase Bill'} ${created.billNumber} created for "${supplier.name}".`,
        };
      }

      case 'create_payment_entry': {
        const paymentType = p.paymentType === 'receive' ? 'receive' : 'pay';
        const amount = posNum(p.amount, 0);
        if (amount <= 0) {
          return { ok: false, message: isAr ? 'مبلغ السند يجب أن يكون أكبر من صفر.' : 'Payment amount must be greater than zero.' };
        }
        const pm = findPaymentMethod(erp, str(p.modeOfPayment));
        const cashOrBank = findCashOrBankAccount(erp, pm);
        const date = str(p.date, todayIso());
        const linkedNo = normalizeText(p.linkedInvoiceNumber);

        // Try direct invoice or purchase bill allocation if linked or unambiguously matched
        if (linkedNo) {
          if (paymentType === 'receive') {
            const matchedInv = erp.invoices.find(
              i => i.type === 'invoice' && i.status !== 'cancelled' && normalizeText(i.number) === linkedNo
            );
            if (matchedInv) {
              const pe = erp.markInvoicePaid(matchedInv.id, amount, {
                modeOfPayment: pm?.code || 'cash',
                bankOrCashAccountId: cashOrBank?.id,
                remarks: str(p.remarks),
                date,
              });
              return {
                ok: true,
                createdRef: pe?.paymentNumber || matchedInv.number,
                targetModule: 'accounting',
                message: isAr
                  ? `تم تسجيل تحصيل ${erp.formatCurrency(amount)} للفاتورة ${matchedInv.number} بنجاح.`
                  : `Recorded receipt of ${erp.formatCurrency(amount)} against invoice ${matchedInv.number}.`,
              };
            }
          } else {
            const matchedBill = erp.purchaseInvoices.find(
              b => (b.docType || 'purchase_invoice') === 'purchase_invoice' && b.status !== 'cancelled' && normalizeText(b.billNumber) === linkedNo
            );
            if (matchedBill) {
              const pe = erp.markPurchaseInvoicePaid(matchedBill.id, amount, {
                modeOfPayment: pm?.code || 'cash',
                bankOrCashAccountId: cashOrBank?.id,
                remarks: str(p.remarks),
                date,
              });
              return {
                ok: true,
                createdRef: pe?.paymentNumber || matchedBill.billNumber,
                targetModule: 'accounting',
                message: isAr
                  ? `تم تسجيل سداد ${erp.formatCurrency(amount)} لفاتورة المورد ${matchedBill.billNumber} بنجاح.`
                  : `Recorded payment of ${erp.formatCurrency(amount)} against bill ${matchedBill.billNumber}.`,
              };
            }
          }
        }

        const partyType: 'client' | 'supplier' | 'employee' | 'other' =
          p.partyType === 'client' || p.partyType === 'supplier' || p.partyType === 'employee'
            ? p.partyType
            : paymentType === 'receive'
            ? 'client'
            : 'supplier';
        const partyNameInput = str(p.partyName);
        let partyId = str(p.partyId);
        let resolvedPartyName = partyNameInput;

        if (partyType === 'client') {
          const cl = findClient(erp, partyId, partyNameInput);
          if (cl) {
            partyId = cl.id;
            resolvedPartyName = cl.name;
          }
        } else if (partyType === 'supplier') {
          const sup = findSupplier(erp, partyId, partyNameInput);
          if (sup) {
            partyId = sup.id;
            resolvedPartyName = sup.name;
          }
        } else if (partyType === 'employee') {
          const emp = findEmployee(erp, partyId, partyNameInput);
          if (emp) {
            partyId = emp.id;
            resolvedPartyName = emp.name;
          }
        }

        if (!resolvedPartyName) {
          return { ok: false, message: isAr ? 'اسم الطرف المستفيد أو الدافع مطلوب.' : 'Party name is required.' };
        }

        const prefix = paymentType === 'receive' ? 'REC' : 'PAY';
        const created = erp.addPaymentEntry({
          paymentNumber: `${prefix}-${Date.now().toString().slice(-5)}`,
          type: paymentType,
          partyType,
          partyId: partyId || undefined,
          partyName: resolvedPartyName,
          amount,
          date,
          modeOfPayment: pm?.code || str(p.modeOfPayment, 'cash'),
          bankOrCashAccountId: cashOrBank?.id || '',
          remarks: str(p.remarks, isAr ? 'سند منشأ عبر المساعد التنفيذي AI' : 'Payment created via Executive AI Assistant'),
          status: 'draft',
        });
        erp.confirmPaymentEntry(created.id);

        return {
          ok: true,
          createdRef: created.paymentNumber,
          targetModule: 'accounting',
          message: isAr
            ? `تم إصدار واعتماد ${paymentType === 'receive' ? 'سند قبض' : 'سند صرف'} ${created.paymentNumber} (${resolvedPartyName}) بمبلغ ${erp.formatCurrency(amount)}.`
            : `Created and confirmed ${paymentType === 'receive' ? 'Receipt' : 'Payment'} ${created.paymentNumber} (${erp.formatCurrency(amount)}).`,
        };
      }

      case 'create_expense': {
        const title = str(p.title);
        const amount = posNum(p.amount, 0);
        if (!title || amount <= 0) {
          return { ok: false, message: isAr ? 'وصف المصروف والمبلغ مطلوبان.' : 'Expense title and positive amount are required.' };
        }
        const pm = findPaymentMethod(erp, str(p.paymentMethod));
        const defaultBranch = erp.branches.find(b => b.isDefault) || erp.branches[0];
        const created = erp.addExpense({
          title,
          category: str(p.category, 'other'),
          amount,
          date: str(p.date, todayIso()),
          paymentMethod: pm?.code || str(p.paymentMethod, 'cash'),
          payee: str(p.payee, title),
          branchId: defaultBranch?.id,
          branchName: defaultBranch?.nameAr,
          taxDeductible: Boolean(p.taxDeductible),
          notes: str(p.notes, isAr ? 'تم التسجيل عبر المساعد التنفيذي AI' : 'Recorded via Executive AI Assistant'),
        });
        return {
          ok: true,
          createdRef: created.id,
          targetModule: 'accounting',
          message: isAr
            ? `تم تسجيل المصروف "${created.title}" بمبلغ ${erp.formatCurrency(created.amount)}.`
            : `Expense "${created.title}" (${erp.formatCurrency(created.amount)}) recorded.`,
        };
      }

      case 'create_journal_entry': {
        const rawLines = Array.isArray(p.lines) ? p.lines : [];
        if (rawLines.length < 2) {
          return { ok: false, message: isAr ? 'قيد اليومية يتطلب طرفين (مدين ودائن) على الأقل.' : 'Journal entry needs at least 2 lines.' };
        }
        const lines = rawLines.map((raw, idx) => {
          const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
          const codeHint = normalizeText(obj.accountCode);
          const nameHint = normalizeText(obj.accountName);
          const matchedAcc =
            erp.chartOfAccounts.find(a => !a.isGroup && codeHint && normalizeText(a.code) === codeHint) ||
            erp.chartOfAccounts.find(
              a =>
                !a.isGroup &&
                nameHint &&
                (normalizeText(a.nameAr) === nameHint ||
                  normalizeText(a.nameEn) === nameHint ||
                  normalizeText(a.nameAr).includes(nameHint) ||
                  nameHint.includes(normalizeText(a.nameAr)))
            );
          return {
            id: `ai-jvl-${Date.now()}-${idx}`,
            accountId: matchedAcc?.id || '',
            accountCode: matchedAcc?.code || str(obj.accountCode, '0000'),
            accountName: matchedAcc ? (isAr ? matchedAcc.nameAr : matchedAcc.nameEn || matchedAcc.nameAr) : str(obj.accountName),
            debit: nonNegNum(obj.debit, 0),
            credit: nonNegNum(obj.credit, 0),
            notes: str(obj.notes, ''),
          };
        });

        const unmatched = lines.find(l => !l.accountId);
        if (unmatched) {
          return {
            ok: false,
            message: isAr
              ? `لم يتم العثور على الحساب المحاسبي "${unmatched.accountName || unmatched.accountCode}" في دليل الحسابات.`
              : `Account "${unmatched.accountName || unmatched.accountCode}" not found in Chart of Accounts.`,
          };
        }

        const totalDebit = round2(lines.reduce((s, l) => s + l.debit, 0));
        const totalCredit = round2(lines.reduce((s, l) => s + l.credit, 0));
        if (totalDebit <= 0 || Math.abs(totalDebit - totalCredit) > 0.01) {
          return {
            ok: false,
            message: isAr
              ? `القيد غير متوازن (المدين ${totalDebit} لا يساوي الدائن ${totalCredit}).`
              : `Journal entry is unbalanced (Debit ${totalDebit} != Credit ${totalCredit}).`,
          };
        }

        const date = str(p.date, todayIso());
        const count = erp.journalEntries.length + 1;
        const entryNumber = `${erp.settings.journalPrefix || 'JV-'}${String(count).padStart(3, '0')}`;
        const created = erp.addJournalEntry({
          entryNumber,
          date,
          postingDate: date,
          lines,
          totalDebit,
          totalCredit,
          status: p.status === 'draft' ? 'draft' : 'submitted',
          remarks: str(p.remarks, isAr ? 'قيد منشأ عبر المساعد التنفيذي AI' : 'Journal entry via Executive AI Assistant'),
          reference: str(p.reference, ''),
        });
        return {
          ok: true,
          createdRef: created.entryNumber,
          targetModule: 'accounting',
          message: isAr
            ? `تم تسجيل قيد اليومية ${created.entryNumber} بقيمة ${erp.formatCurrency(totalDebit)}.`
            : `Journal Entry ${created.entryNumber} posted (${erp.formatCurrency(totalDebit)}).`,
        };
      }

      case 'create_stock_entry': {
        const entryType = p.entryType === 'issue' || p.entryType === 'transfer' ? p.entryType : 'receipt';
        const rawItems = Array.isArray(p.items) ? p.items : [];
        if (rawItems.length === 0) {
          return { ok: false, message: isAr ? 'يجب تحديد صنف واحد على الأقل للحركة المخزنية.' : 'At least one item is required.' };
        }
        const resolvedLines = rawItems.map((raw, idx) => {
          const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
          const item = findItem(erp, str(obj.itemId), str(obj.sku), str(obj.itemName));
          const qty = posNum(obj.quantity, 1);
          const cost =
            obj.unitCost !== undefined && Number(obj.unitCost) >= 0
              ? round2(Number(obj.unitCost))
              : round2(item?.costPrice || 0);
          return {
            id: `ai-stl-${Date.now()}-${idx}`,
            item,
            itemId: item?.id || '',
            itemName: item?.name || str(obj.itemName),
            sku: item?.sku,
            unit: item?.unit,
            quantity: qty,
            unitCost: cost,
            totalCost: round2(qty * cost),
          };
        });

        const missingItem = resolvedLines.find(l => !l.itemId);
        if (missingItem) {
          return {
            ok: false,
            message: isAr
              ? `الصنف "${missingItem.itemName}" غير مسجل في المخزون. أنشئه أولاً أو اكتب اسمه بدقة.`
              : `Inventory item "${missingItem.itemName}" not found.`,
          };
        }

        const defaultWh = findWarehouse(erp, str(p.warehouseName));
        const sourceWh = entryType === 'receipt' ? undefined : findWarehouse(erp, str(p.sourceWarehouseName || p.warehouseName));
        const targetWh = entryType === 'issue' ? undefined : findWarehouse(erp, str(p.targetWarehouseName || p.warehouseName));

        if (entryType === 'transfer' && (!sourceWh || !targetWh || sourceWh.id === targetWh.id)) {
          return {
            ok: false,
            message: isAr ? 'يجب تحديد مستودع مصدر ومستودع وجهة مختلفين للتحويل.' : 'Transfer requires distinct source and target warehouses.',
          };
        }

        const totalQty = resolvedLines.reduce((s, l) => s + l.quantity, 0);
        const totalCost = round2(resolvedLines.reduce((s, l) => s + l.totalCost, 0));
        const first = resolvedLines[0];

        const created = erp.addStockEntry({
          type: entryType,
          date: str(p.date, todayIso()),
          sourceWarehouseId: entryType === 'receipt' ? undefined : sourceWh?.id || defaultWh?.id,
          targetWarehouseId: entryType === 'issue' ? undefined : targetWh?.id || defaultWh?.id,
          itemId: first.itemId,
          itemName: resolvedLines.length > 1 ? `${first.itemName} (+${resolvedLines.length - 1})` : first.itemName,
          quantity: first.quantity,
          unitCost: first.unitCost,
          totalCost,
          items: resolvedLines.map(({ item: _omit, ...rest }) => rest),
          notes: str(p.notes, isAr ? 'حركة مخزنية عبر المساعد التنفيذي AI' : 'Stock entry via Executive AI Assistant'),
        });

        const typeAr = entryType === 'receipt' ? 'استلام مخزني' : entryType === 'issue' ? 'صرف مخزني' : 'تحويل مخزني';
        return {
          ok: true,
          createdRef: created.entryNumber,
          targetModule: 'stock',
          message: isAr
            ? `تم تنفيذ قيد ${typeAr} رقم ${created.entryNumber} (إجمالي الكمية: ${totalQty}).`
            : `Stock ${entryType} ${created.entryNumber} recorded (total qty: ${totalQty}).`,
        };
      }

      case 'create_stock_reconciliation': {
        const purpose = p.purpose === 'opening_stock' ? 'opening_stock' : 'stock_reconciliation';
        const rawItems = Array.isArray(p.items) ? p.items : [];
        if (rawItems.length === 0) {
          return { ok: false, message: isAr ? 'يجب تحديد أصناف الجرد وكمياتها الفعلية.' : 'Stock count items are required.' };
        }
        const defaultWh = findWarehouse(erp, str(p.warehouseName));
        if (!defaultWh) {
          return { ok: false, message: isAr ? 'لا يوجد مستودع محدد للجرد.' : 'No warehouse available for stock reconciliation.' };
        }

        const recItems = rawItems.map((raw, idx) => {
          const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
          const item = findItem(erp, str(obj.itemId), str(obj.sku), str(obj.itemName));
          const wh = findWarehouse(erp, str(obj.warehouseName)) || defaultWh;
          const currentQty = item
            ? round2(
                item.warehouseStocks && item.warehouseStocks[wh.id] !== undefined
                  ? Number(item.warehouseStocks[wh.id])
                  : Number(item.stockQuantity)
              )
            : 0;
          const countedQty = nonNegNum(obj.countedQty ?? obj.qty, currentQty);
          const curRate = round2(item?.costPrice || 0);
          const nextRate = obj.valuationRate !== undefined ? nonNegNum(obj.valuationRate, curRate) : curRate;
          const qtyDiff = round2(countedQty - currentQty);
          const amtDiff = round2(countedQty * nextRate - currentQty * curRate);
          return {
            id: `ai-sr-${Date.now()}-${idx}`,
            itemId: item?.id || '',
            itemName: item?.name || str(obj.itemName),
            sku: item?.sku,
            unit: item?.unit,
            warehouseId: wh.id,
            warehouseName: wh.name,
            currentQty,
            qty: countedQty,
            currentValuationRate: curRate,
            valuationRate: nextRate,
            qtyDifference: qtyDiff,
            amountDifference: amtDiff,
          };
        });

        const missing = recItems.find(l => !l.itemId);
        if (missing) {
          return {
            ok: false,
            message: isAr ? `الصنف "${missing.itemName}" غير موجود في دليل المخزون.` : `Item "${missing.itemName}" not found.`,
          };
        }

        const totalDifferenceQty = round2(recItems.reduce((s, i) => s + i.qtyDifference, 0));
        const totalDifferenceAmount = round2(recItems.reduce((s, i) => s + i.amountDifference, 0));
        const adjAcc =
          erp.chartOfAccounts.find(a => !a.isGroup && a.rootType === 'Expense' && a.code === '5300') ||
          erp.chartOfAccounts.find(a => !a.isGroup && a.rootType === 'Expense');

        const created = erp.addStockReconciliation({
          purpose,
          postingDate: str(p.postingDate, todayIso()),
          warehouseId: defaultWh.id,
          expenseAccountId: adjAcc?.id,
          expenseAccountName: adjAcc ? (isAr ? adjAcc.nameAr : adjAcc.nameEn || adjAcc.nameAr) : undefined,
          status: p.status === 'draft' ? 'draft' : 'submitted',
          items: recItems,
          totalDifferenceQty,
          totalDifferenceAmount,
          remarks: str(p.remarks, isAr ? 'جرد وتسوية مخزون عبر المساعد التنفيذي AI' : 'Stock reconciliation via AI Assistant'),
        });

        return {
          ok: true,
          createdRef: created.reconciliationNumber,
          targetModule: 'stock',
          message: isAr
            ? `تم تسجيل وترحيل مستند الجرد ${created.reconciliationNumber} (${recItems.length} أصناف · فرق الكمية: ${totalDifferenceQty}).`
            : `Stock Reconciliation ${created.reconciliationNumber} submitted (${recItems.length} items).`,
        };
      }

      case 'create_attendance_record': {
        const emp = findEmployee(erp, str(p.employeeId), str(p.employeeName));
        if (!emp) {
          return { ok: false, message: isAr ? `لم يتم العثور على الموظف "${str(p.employeeName)}".` : 'Employee not found.' };
        }
        const validStatuses = ['present', 'absent', 'half_day', 'leave', 'remote'] as const;
        const st = validStatuses.includes(p.status as (typeof validStatuses)[number])
          ? (p.status as (typeof validStatuses)[number])
          : 'present';
        const date = str(p.date, todayIso());
        erp.upsertAttendanceRecord({
          date,
          employeeId: emp.id,
          employeeName: emp.name,
          department: emp.department,
          branchId: emp.branchId,
          status: st,
          checkIn: str(p.checkIn) || (st === 'present' || st === 'remote' ? '09:00' : undefined),
          checkOut: str(p.checkOut) || undefined,
          source: 'manual',
          notes: str(p.notes, isAr ? 'سُجّل عبر المساعد التنفيذي AI' : 'Recorded via Executive AI Assistant'),
        });
        return {
          ok: true,
          createdRef: `${emp.name} (${date})`,
          targetModule: 'hr',
          message: isAr ? `تم تسجيل حضور/حالة الموظف "${emp.name}" بتاريخ ${date}.` : `Attendance recorded for "${emp.name}" on ${date}.`,
        };
      }

      case 'create_leave_request': {
        const emp = findEmployee(erp, str(p.employeeId), str(p.employeeName));
        if (!emp) return { ok: false, message: isAr ? 'لم يتم العثور على الموظف.' : 'Employee not found.' };
        const fromDate = str(p.fromDate, todayIso());
        const toDate = str(p.toDate, fromDate);
        const days = posNum(p.days, 1);
        const lt = p.leaveType === 'sick' || p.leaveType === 'casual' || p.leaveType === 'unpaid' ? p.leaveType : 'annual';
        const created = erp.addHrLeaveRequest({
          employeeId: emp.id,
          employeeName: emp.name,
          department: emp.department,
          leaveType: lt,
          fromDate,
          toDate,
          days,
          reason: str(p.reason, isAr ? 'طلب إجازة' : 'Leave request'),
          status: 'pending',
        });
        return {
          ok: true,
          createdRef: created.id,
          targetModule: 'hr',
          message: isAr
            ? `تم تقديم طلب إجازة للموظف "${emp.name}" (${days} يوم من ${fromDate}).`
            : `Leave request submitted for "${emp.name}" (${days} days).`,
        };
      }

      case 'approve_or_reject_leave': {
        const decision = p.decision === 'rejected' ? 'rejected' : 'approved';
        const emp = findEmployee(erp, undefined, str(p.employeeName));
        const target =
          erp.hrLeaveRequests.find(l => l.id === str(p.leaveId)) ||
          erp.hrLeaveRequests.find(
            l =>
              l.status === 'pending' &&
              ((emp && l.employeeId === emp.id) ||
                normalizeText(l.employeeName).includes(normalizeText(p.employeeName)))
          );
        if (!target) {
          return { ok: false, message: isAr ? 'لم يتم العثور على طلب إجازة معلق مطابق.' : 'Pending leave request not found.' };
        }
        erp.updateHrLeaveRequest(target.id, { status: decision });
        return {
          ok: true,
          createdRef: target.employeeName,
          targetModule: 'hr',
          message: isAr
            ? `تم ${decision === 'approved' ? 'اعتماد' : 'رفض'} طلب إجازة "${target.employeeName}".`
            : `Leave request for "${target.employeeName}" marked ${decision}.`,
        };
      }

      case 'create_expense_claim': {
        const emp = findEmployee(erp, str(p.employeeId), str(p.employeeName));
        if (!emp) return { ok: false, message: isAr ? 'لم يتم العثور على الموظف.' : 'Employee not found.' };
        const amount = posNum(p.amount, 0);
        if (amount <= 0) return { ok: false, message: isAr ? 'مبلغ العهدة/المطالبة مطلوب.' : 'Claim amount must be > 0.' };
        const date = str(p.date, todayIso());
        const count = erp.employeeExpenseClaims.length + 1;
        const created = erp.addEmployeeExpenseClaim({
          claimNumber: `ECLM-${String(count).padStart(3, '0')}`,
          date,
          month: date.slice(0, 7),
          employeeId: emp.id,
          employeeName: emp.name,
          department: emp.department,
          category: str(p.category, 'other'),
          description: str(p.description, isAr ? 'مصروف موظف' : 'Employee expense'),
          amount,
          reimburseViaPayroll: p.reimburseViaPayroll !== false,
          status: 'draft',
        });
        return {
          ok: true,
          createdRef: created.claimNumber,
          targetModule: 'hr',
          message: isAr
            ? `تم تسجيل مطالبة مصروفات ${created.claimNumber} للموظف "${emp.name}" بمبلغ ${erp.formatCurrency(amount)}.`
            : `Expense claim ${created.claimNumber} created for "${emp.name}".`,
        };
      }

      case 'create_penalty_reward': {
        const emp = findEmployee(erp, str(p.employeeId), str(p.employeeName));
        if (!emp) return { ok: false, message: isAr ? 'لم يتم العثور على الموظف.' : 'Employee not found.' };
        const recordType = p.recordType === 'bonus' ? 'bonus' : 'penalty';
        const amount = posNum(p.amount, 0);
        if (amount <= 0) return { ok: false, message: isAr ? 'القيمة يجب أن تكون أكبر من صفر.' : 'Amount must be > 0.' };
        const date = str(p.date, todayIso());
        const count = erp.hrPenaltiesRewards.length + 1;
        const created = erp.addHrPenaltyReward({
          referenceNumber: `${recordType === 'bonus' ? 'BON' : 'PEN'}-${String(count).padStart(3, '0')}`,
          date,
          month: date.slice(0, 7),
          employeeId: emp.id,
          employeeName: emp.name,
          department: emp.department,
          recordType,
          category: str(p.category, recordType === 'bonus' ? 'performance' : 'other'),
          calculationMode: p.calculationMode === 'days' ? 'days' : 'fixed',
          daysCount: p.daysCount ? posNum(p.daysCount, 1) : undefined,
          amount,
          reason: str(p.reason, recordType === 'bonus' ? (isAr ? 'مكافأة' : 'Bonus') : isAr ? 'جزاء' : 'Penalty'),
          status: 'approved',
        });
        return {
          ok: true,
          createdRef: created.referenceNumber,
          targetModule: 'hr',
          message: isAr
            ? `تم تسجيل ${recordType === 'bonus' ? 'مكافأة' : 'جزاء'} ${created.referenceNumber} للموظف "${emp.name}" بقيمة ${erp.formatCurrency(amount)}.`
            : `Recorded ${recordType} ${created.referenceNumber} for "${emp.name}".`,
        };
      }

      case 'sync_biometric_attendance': {
        const devHint = normalizeText(p.deviceName);
        const device = devHint
          ? erp.biometricDevices.find(d => normalizeText(d.name).includes(devHint))
          : undefined;
        const res = await erp.syncBiometricDevicesNow({
          deviceId: device?.id,
          fromDate: str(p.fromDate) || undefined,
          toDate: str(p.toDate) || undefined,
          trigger: 'manual',
        });
        return {
          ok: res.ok,
          createdRef: `${res.punchesCount} punches`,
          targetModule: 'hr',
          message: res.message,
        };
      }

      case 'create_project': {
        const title = str(p.title);
        if (!title) return { ok: false, message: isAr ? 'اسم المشروع مطلوب.' : 'Project title is required.' };
        const client = findClient(erp, undefined, str(p.clientName));
        const startDate = str(p.startDate, todayIso());
        const deadline = str(p.deadline, addDaysIso(startDate, 30));
        const created = erp.addProject({
          title,
          clientId: client?.id,
          clientName: client?.name || str(p.clientName),
          budget: nonNegNum(p.budget, 0),
          spent: 0,
          startDate,
          deadline,
          status: 'planning',
          progressPercent: 0,
          tasks: [],
          description: str(p.description, ''),
        });
        return {
          ok: true,
          createdRef: created.title,
          targetModule: 'projects',
          message: isAr ? `تم إنشاء المشروع "${created.title}" بنجاح.` : `Project "${created.title}" created.`,
        };
      }

      case 'create_project_task': {
        const title = str(p.title);
        if (!title) return { ok: false, message: isAr ? 'عنوان المهمة مطلوب.' : 'Task title is required.' };
        const emp = findEmployee(erp, undefined, str(p.employeeName)) || erp.employees[0];
        if (!emp) return { ok: false, message: isAr ? 'لا يوجد موظف متاح لإسناد المهمة.' : 'No employee available to assign task.' };
        const projName = normalizeText(p.projectName);
        const proj = projName ? erp.projects.find(pr => normalizeText(pr.title).includes(projName)) : undefined;
        const count = erp.projectTasks.length + 1;
        const created = erp.addProjectTask({
          taskNumber: `TSK-${String(count).padStart(3, '0')}`,
          title,
          description: str(p.description, ''),
          taskType: 'office',
          projectId: proj?.id,
          projectName: proj?.title,
          employeeId: emp.id,
          employeeName: emp.name,
          priority: p.priority === 'high' || p.priority === 'low' ? p.priority : 'medium',
          status: 'pending',
          dueDate: str(p.dueDate, addDaysIso(todayIso(), 3)),
        });
        return {
          ok: true,
          createdRef: created.taskNumber,
          targetModule: 'projects',
          message: isAr
            ? `تم إنشاء المهمة ${created.taskNumber} "${created.title}" وإسنادها إلى "${emp.name}".`
            : `Task ${created.taskNumber} assigned to "${emp.name}".`,
        };
      }

      case 'create_crm_lead': {
        const leadName = str(p.leadName);
        if (!leadName) return { ok: false, message: isAr ? 'اسم العميل المحتمل مطلوب.' : 'Lead name is required.' };
        const count = erp.crmLeads.length + 1;
        const created = erp.addCrmLead({
          leadNo: `LEAD-${String(count).padStart(4, '0')}`,
          leadName,
          companyName: str(p.companyName, ''),
          phone: str(p.phone, ''),
          email: str(p.email, ''),
          source: 'other',
          status: 'lead',
          estimatedValue: nonNegNum(p.estimatedValue, 0),
          notes: str(p.notes, ''),
        });
        return {
          ok: true,
          createdRef: created.leadNo,
          targetModule: 'crm',
          message: isAr ? `تم إضافة العميل المحتمل ${created.leadNo} "${created.leadName}".` : `Lead ${created.leadNo} created.`,
        };
      }

      case 'create_maintenance_issue': {
        const subject = str(p.subject);
        const assetName = str(p.assetName, subject);
        if (!subject) return { ok: false, message: isAr ? 'عنوان بلاغ الصيانة مطلوب.' : 'Issue subject is required.' };
        const client = findClient(erp, undefined, str(p.customerName));
        const count = erp.maintenanceIssues.length + 1;
        const created = erp.addMaintenanceIssue({
          issueNo: `ISS-${String(count).padStart(4, '0')}`,
          subject,
          assetName,
          customerId: client?.id,
          customerName: client?.name || str(p.customerName),
          reportedBy: erp.currentUser.name || 'AI Assistant',
          reportedDate: todayIso(),
          priority:
            p.priority === 'critical' || p.priority === 'high' || p.priority === 'low' ? p.priority : 'medium',
          warrantyStatus: p.warrantyStatus === 'under_warranty' ? 'under_warranty' : 'out_of_warranty',
          status: 'open',
          notes: str(p.notes, ''),
        });
        return {
          ok: true,
          createdRef: created.issueNo,
          targetModule: 'maintenance',
          message: isAr ? `تم فتح بلاغ الصيانة ${created.issueNo} "${created.subject}".` : `Maintenance issue ${created.issueNo} created.`,
        };
      }

      case 'create_patient': {
        const patientName = str(p.patientName);
        const mobile = str(p.mobile, '0000000000');
        if (!patientName) return { ok: false, message: isAr ? 'اسم المريض مطلوب.' : 'Patient name is required.' };
        const res = erp.addPatient({
          patientName,
          mobile,
          sex: p.sex === 'أنثى' ? 'أنثى' : 'ذكر',
          locality: str(p.locality, ''),
          fullAddress: str(p.fullAddress, ''),
          staffCategory:
            p.staffCategory === 'من العاملين' ||
            p.staffCategory === 'من أقارب العاملين' ||
            p.staffCategory === 'مؤدي الخدمات'
              ? p.staffCategory
              : 'عادي',
          notes: str(p.notes, ''),
        });
        if (!res.ok || !res.patient) {
          return { ok: false, message: res.error || (isAr ? 'تعذر تسجيل المريض.' : 'Failed to create patient.') };
        }
        return {
          ok: true,
          createdRef: res.patient.patientCode,
          targetModule: 'healthcare',
          message: isAr
            ? `تم تسجيل المريض "${res.patient.patientName}" بكود ${res.patient.patientCode}.`
            : `Patient "${res.patient.patientName}" (${res.patient.patientCode}) created.`,
        };
      }

      case 'create_reception_booking': {
        const patientNameInput = str(p.patientName);
        if (!patientNameInput) return { ok: false, message: isAr ? 'اسم المريض مطلوب.' : 'Patient name is required.' };
        let patient = findPatient(erp, str(p.patientId), patientNameInput, str(p.patientMobile));
        if (!patient) {
          const patRes = erp.addPatient({
            patientName: patientNameInput,
            mobile: str(p.patientMobile, '0000000000'),
            sex: 'ذكر',
            locality: '',
            fullAddress: '',
            staffCategory: 'عادي',
          });
          if (!patRes.ok || !patRes.patient) {
            return { ok: false, message: patRes.error || (isAr ? 'تعذر إنشاء ملف المريض.' : 'Failed creating patient.') };
          }
          patient = patRes.patient;
        }

        const pracHint = normalizeText(p.practitionerName);
        const prac =
          erp.healthcarePractitioners.find(pr => normalizeText(pr.practitionerName).includes(pracHint)) ||
          erp.healthcarePractitioners.find(pr => pr.status === 'Active') ||
          erp.healthcarePractitioners[0];
        if (!prac) {
          return { ok: false, message: isAr ? 'لا يوجد طبيب أو ممارس صحي مسجل.' : 'No healthcare practitioner configured.' };
        }

        const srvHint = normalizeText(p.serviceName);
        const appType =
          erp.appointmentTypes.find(a => normalizeText(a.name).includes(srvHint)) || erp.appointmentTypes[0];
        if (!appType || !appType.serviceItems[0]) {
          return { ok: false, message: isAr ? 'لا توجد خدمة طبية مفعّلة للحجز.' : 'No medical appointment service found.' };
        }
        const srvItem = appType.serviceItems[0];
        const incAcc =
          srvItem.incomeAccountId ||
          erp.chartOfAccounts.find(a => !a.isGroup && a.rootType === 'Income')?.id ||
          '';
        const incAccName =
          srvItem.incomeAccountName ||
          erp.chartOfAccounts.find(a => a.id === incAcc)?.nameAr ||
          'إيراد خدمات طبية';

        const rate = round2(srvItem.rate || prac.opConsultingCharge || 0);
        const pm = findPaymentMethod(erp, str(p.modeOfPayment));
        const cashAcc = findCashOrBankAccount(erp, pm);
        const paidAmount = Math.min(rate, nonNegNum(p.paidAmount, 0));

        const res = erp.createReceptionBooking({
          createdByName: erp.currentUser.name || 'AI Assistant',
          appointmentFor: appType.allowBookingFor,
          serviceUnitId: erp.healthcareServiceUnits[0]?.id,
          serviceUnitName: erp.healthcareServiceUnits[0]?.name,
          departmentId: prac.departmentId,
          departmentName: prac.departmentName,
          practitionerId: prac.id,
          practitionerName: prac.practitionerName,
          bookingDate: str(p.bookingDate, todayIso()),
          bookingTime: str(p.bookingTime, new Date().toTimeString().slice(0, 5)),
          patientId: patient.id,
          patientName: patient.patientName,
          patientSex: patient.sex,
          patientMobile: patient.mobile,
          patientLocality: patient.locality,
          staffCategory: patient.staffCategory,
          staffDiscountPercent: 0,
          customerId: patient.customerId,
          services: [
            {
              id: `ai-hcs-${Date.now()}`,
              appointmentTypeId: appType.id,
              appointmentTypeName: appType.name,
              description: appType.name,
              serviceItemId: srvItem.billingItemId || srvItem.id,
              serviceItemName: srvItem.billingItemName || appType.name,
              qty: 1,
              rate,
              discountAmount: 0,
              amount: rate,
              incomeAccountId: incAcc,
              incomeAccountName: incAccName,
              duration: appType.defaultDuration || 15,
            },
          ],
          totalDuration: appType.defaultDuration || 15,
          modeOfPayment: paidAmount > 0 ? pm?.code || 'cash' : undefined,
          cashAccountId: paidAmount > 0 ? cashAcc?.id : undefined,
          cashAccountName: paidAmount > 0 ? cashAcc?.nameAr : undefined,
          total: rate,
          initialPaymentAmount: paidAmount,
          notes: str(p.notes, isAr ? 'حجز عبر المساعد التنفيذي AI' : 'Booked via Executive AI Assistant'),
        });

        if (!res.ok || !res.booking) {
          return { ok: false, message: res.error || (isAr ? 'تعذر إنشاء الحجز.' : 'Failed to create reception booking.') };
        }

        return {
          ok: true,
          createdRef: res.booking.bookingNumber,
          targetModule: 'healthcare',
          message: isAr
            ? `تم إنشاء حجز الاستقبال ${res.booking.bookingNumber} للمريض "${patient.patientName}" (دور #${res.booking.queueNumber}).`
            : `Reception booking ${res.booking.bookingNumber} created (Queue #${res.booking.queueNumber}).`,
        };
      }

      case 'navigate_module': {
        const target = str(p.targetTab, 'dashboard') as NavTab;
        erp.setActiveTab(target);
        return {
          ok: true,
          targetModule: target,
          message: isAr ? `تم فتح شاشة (${target}).` : `Navigated to ${target}.`,
        };
      }
    }
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : isAr ? 'حدث خطأ أثناء تنفيذ الإجراء.' : 'Error executing action.',
    };
  }
}
