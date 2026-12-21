import {
  BuildDocTypeKey,
  BuildReportLocation,
  BuildReportSource,
  BuildScriptRule,
  BuildScriptTrigger,
  Client,
  CustomReportColumn,
  CustomReportDefinition,
  DocTypeCustomization,
  InventoryItem,
  Invoice,
  JournalEntry,
  PaymentEntry,
  PrintFormatAccentColor,
  PrintFormatDocType,
  PurchaseInvoice,
  StockEntry,
  Supplier,
  Warehouse
} from '../types/erp';
import { PRINT_DOC_CATALOG, PrintDocCatalogEntry } from './printFormatCatalog';

export interface BuildStandardFieldMeta {
  key: string;
  labelAr: string;
  labelEn: string;
  type: 'text' | 'number' | 'select' | 'textarea' | 'checkbox';
  options?: { value: string; labelAr: string; labelEn: string }[];
  supportsDefault?: boolean;
  supportsRequired?: boolean;
  supportsHidden?: boolean;
}

export interface BuildDocTypeMeta {
  key: BuildDocTypeKey;
  labelAr: string;
  labelEn: string;
  supportsPrint: boolean;
  printDocType?: PrintFormatDocType;
  moduleAr: string;
  moduleEn: string;
  standardFields: BuildStandardFieldMeta[];
}

export const BUILD_DOCTYPES: BuildDocTypeMeta[] = [
  {
    key: 'sales_invoice',
    labelAr: 'فاتورة المبيعات',
    labelEn: 'Sales Invoice',
    supportsPrint: true,
    printDocType: 'sales_invoice',
    moduleAr: 'المبيعات',
    moduleEn: 'Selling',
    standardFields: [
      {
        key: 'taxLevel',
        labelAr: 'مستوى الضريبة الافتراضي',
        labelEn: 'Default Tax Level',
        type: 'select',
        options: [
          { value: 'invoice', labelAr: 'على الفاتورة', labelEn: 'On Invoice' },
          { value: 'item', labelAr: 'على كل بند', labelEn: 'Per Item' },
          { value: 'none', labelAr: 'بدون ضريبة', labelEn: 'No Tax' }
        ],
        supportsDefault: true
      },
      {
        key: 'discountLevel',
        labelAr: 'مستوى الخصم الافتراضي',
        labelEn: 'Default Discount Level',
        type: 'select',
        options: [
          { value: 'invoice', labelAr: 'على الفاتورة', labelEn: 'On Invoice' },
          { value: 'item', labelAr: 'على كل بند', labelEn: 'Per Item' }
        ],
        supportsDefault: true
      },
      { key: 'dueDays', labelAr: 'أيام الاستحقاق الافتراضية', labelEn: 'Default Due Days', type: 'number', supportsDefault: true },
      { key: 'paymentMethod', labelAr: 'طريقة الدفع الافتراضية', labelEn: 'Default Payment Method', type: 'text', supportsDefault: true, supportsRequired: true },
      { key: 'warehouseId', labelAr: 'المستودع', labelEn: 'Warehouse', type: 'text', supportsDefault: true, supportsRequired: true, supportsHidden: true },
      { key: 'costCenterId', labelAr: 'مركز التكلفة', labelEn: 'Cost Center', type: 'text', supportsDefault: true, supportsRequired: true, supportsHidden: true },
      { key: 'notes', labelAr: 'ملاحظات الفاتورة', labelEn: 'Invoice Notes', type: 'textarea', supportsDefault: true, supportsRequired: true, supportsHidden: true }
    ]
  },
  {
    key: 'quotation',
    labelAr: 'عرض السعر',
    labelEn: 'Quotation',
    supportsPrint: true,
    printDocType: 'quotation',
    moduleAr: 'المبيعات',
    moduleEn: 'Selling',
    standardFields: [
      {
        key: 'taxLevel',
        labelAr: 'مستوى الضريبة الافتراضي',
        labelEn: 'Default Tax Level',
        type: 'select',
        options: [
          { value: 'invoice', labelAr: 'على العرض', labelEn: 'On Quote' },
          { value: 'item', labelAr: 'على كل بند', labelEn: 'Per Item' },
          { value: 'none', labelAr: 'بدون ضريبة', labelEn: 'No Tax' }
        ],
        supportsDefault: true
      },
      {
        key: 'discountLevel',
        labelAr: 'مستوى الخصم الافتراضي',
        labelEn: 'Default Discount Level',
        type: 'select',
        options: [
          { value: 'invoice', labelAr: 'على العرض', labelEn: 'On Quote' },
          { value: 'item', labelAr: 'على كل بند', labelEn: 'Per Item' }
        ],
        supportsDefault: true
      },
      { key: 'dueDays', labelAr: 'صلاحية العرض (أيام)', labelEn: 'Validity Days', type: 'number', supportsDefault: true },
      { key: 'costCenterId', labelAr: 'مركز التكلفة', labelEn: 'Cost Center', type: 'text', supportsDefault: true, supportsRequired: true, supportsHidden: true },
      { key: 'notes', labelAr: 'الشروط والملاحظات الافتراضية', labelEn: 'Default Terms & Notes', type: 'textarea', supportsDefault: true, supportsRequired: true, supportsHidden: true }
    ]
  },
  {
    key: 'sales_order',
    labelAr: 'طلب المبيعات',
    labelEn: 'Sales Order',
    supportsPrint: true,
    printDocType: 'sales_order',
    moduleAr: 'المبيعات',
    moduleEn: 'Selling',
    standardFields: [
      {
        key: 'taxLevel',
        labelAr: 'مستوى الضريبة الافتراضي',
        labelEn: 'Default Tax Level',
        type: 'select',
        options: [
          { value: 'invoice', labelAr: 'على الطلب', labelEn: 'On Order' },
          { value: 'item', labelAr: 'على كل بند', labelEn: 'Per Item' },
          { value: 'none', labelAr: 'بدون ضريبة', labelEn: 'No Tax' }
        ],
        supportsDefault: true
      },
      { key: 'dueDays', labelAr: 'مدة التوريد الافتراضية (أيام)', labelEn: 'Delivery Lead Days', type: 'number', supportsDefault: true },
      { key: 'warehouseId', labelAr: 'المستودع الافتراضي', labelEn: 'Default Warehouse', type: 'text', supportsDefault: true, supportsRequired: true, supportsHidden: true },
      { key: 'costCenterId', labelAr: 'مركز التكلفة', labelEn: 'Cost Center', type: 'text', supportsDefault: true, supportsRequired: true, supportsHidden: true },
      { key: 'notes', labelAr: 'ملاحظات الطلب', labelEn: 'Order Notes', type: 'textarea', supportsDefault: true, supportsHidden: true }
    ]
  },
  {
    key: 'purchase_invoice',
    labelAr: 'فاتورة المشتريات',
    labelEn: 'Purchase Invoice',
    supportsPrint: true,
    printDocType: 'purchase_invoice',
    moduleAr: 'المشتريات',
    moduleEn: 'Buying',
    standardFields: [
      { key: 'dueDays', labelAr: 'أيام الاستحقاق الافتراضية', labelEn: 'Default Due Days', type: 'number', supportsDefault: true },
      { key: 'warehouseId', labelAr: 'المستودع الافتراضي', labelEn: 'Default Warehouse', type: 'text', supportsDefault: true, supportsRequired: true, supportsHidden: true },
      { key: 'costCenterId', labelAr: 'مركز التكلفة', labelEn: 'Cost Center', type: 'text', supportsDefault: true, supportsRequired: true, supportsHidden: true },
      { key: 'notes', labelAr: 'ملاحظات فاتورة الشراء', labelEn: 'Purchase Notes', type: 'textarea', supportsDefault: true, supportsRequired: true, supportsHidden: true }
    ]
  },
  {
    key: 'purchase_order',
    labelAr: 'أمر الشراء',
    labelEn: 'Purchase Order',
    supportsPrint: true,
    printDocType: 'purchase_order',
    moduleAr: 'المشتريات',
    moduleEn: 'Buying',
    standardFields: [
      { key: 'dueDays', labelAr: 'أيام التوريد الافتراضية', labelEn: 'Expected Delivery Days', type: 'number', supportsDefault: true },
      { key: 'warehouseId', labelAr: 'مستودع الاستلام الافتراضي', labelEn: 'Receiving Warehouse', type: 'text', supportsDefault: true, supportsRequired: true, supportsHidden: true },
      { key: 'costCenterId', labelAr: 'مركز التكلفة', labelEn: 'Cost Center', type: 'text', supportsDefault: true, supportsRequired: true, supportsHidden: true },
      { key: 'notes', labelAr: 'شروط وملاحظات الشراء', labelEn: 'PO Terms & Notes', type: 'textarea', supportsDefault: true, supportsHidden: true }
    ]
  },
  {
    key: 'item',
    labelAr: 'الأصناف والمنتجات',
    labelEn: 'Item Master',
    supportsPrint: false,
    moduleAr: 'المخزون',
    moduleEn: 'Stock',
    standardFields: [
      {
        key: 'type',
        labelAr: 'نوع الصنف الافتراضي',
        labelEn: 'Default Item Type',
        type: 'select',
        options: [
          { value: 'product', labelAr: 'منتج مخزني', labelEn: 'Stock Product' },
          { value: 'raw_material', labelAr: 'مادة خام', labelEn: 'Raw Material' },
          { value: 'service', labelAr: 'خدمة', labelEn: 'Service' }
        ],
        supportsDefault: true
      },
      { key: 'unit', labelAr: 'وحدة القياس الافتراضية', labelEn: 'Default Unit', type: 'text', supportsDefault: true, supportsRequired: true },
      { key: 'minStockAlert', labelAr: 'حد التنبيه الأدنى الافتراضي', labelEn: 'Default Min Stock Alert', type: 'number', supportsDefault: true },
      { key: 'salePrice', labelAr: 'سعر البيع', labelEn: 'Sale Price', type: 'number', supportsDefault: true, supportsRequired: true },
      { key: 'costPrice', labelAr: 'سعر التكلفة', labelEn: 'Cost Price', type: 'number', supportsDefault: true, supportsRequired: true },
      { key: 'barcode', labelAr: 'الباركود', labelEn: 'Barcode', type: 'text', supportsRequired: true, supportsHidden: true }
    ]
  },
  {
    key: 'client',
    labelAr: 'العملاء',
    labelEn: 'Customer',
    supportsPrint: false,
    moduleAr: 'المبيعات',
    moduleEn: 'Selling',
    standardFields: [
      { key: 'taxNumber', labelAr: 'الرقم الضريبي للعميل', labelEn: 'Customer VAT No.', type: 'text', supportsRequired: true, supportsHidden: true },
      { key: 'creditLimit', labelAr: 'الحد الائتماني الافتراضي', labelEn: 'Default Credit Limit', type: 'number', supportsDefault: true, supportsHidden: true },
      { key: 'paymentTerms', labelAr: 'شروط السداد الافتراضية', labelEn: 'Default Payment Terms', type: 'text', supportsDefault: true, supportsHidden: true },
      { key: 'address', labelAr: 'العنوان', labelEn: 'Address', type: 'text', supportsRequired: true, supportsHidden: true }
    ]
  },
  {
    key: 'supplier',
    labelAr: 'الموردون',
    labelEn: 'Supplier',
    supportsPrint: false,
    moduleAr: 'المشتريات',
    moduleEn: 'Buying',
    standardFields: [
      { key: 'taxNumber', labelAr: 'الرقم الضريبي للمورد', labelEn: 'Supplier VAT No.', type: 'text', supportsRequired: true, supportsHidden: true },
      { key: 'paymentTerms', labelAr: 'شروط السداد الافتراضية', labelEn: 'Default Payment Terms', type: 'text', supportsDefault: true, supportsHidden: true },
      { key: 'address', labelAr: 'العنوان', labelEn: 'Address', type: 'text', supportsRequired: true, supportsHidden: true }
    ]
  },
  {
    key: 'healthcare_service_unit',
    labelAr: 'وحدات الخدمات الطبية',
    labelEn: 'Healthcare Service Units',
    supportsPrint: false,
    moduleAr: 'الرعاية الصحية',
    moduleEn: 'Healthcare',
    standardFields: [
      {
        key: 'staffDiscountPercent',
        labelAr: 'خصم العاملين %',
        labelEn: 'Staff Discount %',
        type: 'number',
        supportsDefault: true,
        supportsRequired: true,
        supportsHidden: true
      },
      {
        key: 'staffChildrenDiscountPercent',
        labelAr: 'خصم أقارب العاملين %',
        labelEn: 'Relatives Discount %',
        type: 'number',
        supportsDefault: true,
        supportsRequired: true,
        supportsHidden: true
      },
      {
        key: 'serviceProviderDiscountPercent',
        labelAr: 'خصم مؤدي الخدمات %',
        labelEn: 'Service Provider Discount %',
        type: 'number',
        supportsDefault: true,
        supportsRequired: true,
        supportsHidden: true
      }
    ]
  }
];

export const PRINT_DOCTYPES: (PrintDocCatalogEntry & { key: PrintFormatDocType })[] = PRINT_DOC_CATALOG.map(
  entry => ({
    ...entry,
    key: entry.docType
  })
);

export interface PrintAccentPalette {
  headerBg: string;
  badgeBg: string;
  border: string;
  softBg: string;
  text: string;
  hex: string;
}

export const PRINT_FORMAT_ACCENT_STYLES: Record<PrintFormatAccentColor, PrintAccentPalette> = {
  slate: {
    headerBg: 'bg-slate-900 text-white',
    badgeBg: 'bg-slate-900 text-white',
    border: 'border-slate-900',
    softBg: 'bg-slate-50',
    text: 'text-slate-900',
    hex: '#0f172a'
  },
  indigo: {
    headerBg: 'bg-indigo-700 text-white',
    badgeBg: 'bg-indigo-700 text-white',
    border: 'border-indigo-700',
    softBg: 'bg-indigo-50/70',
    text: 'text-indigo-700',
    hex: '#4338ca'
  },
  emerald: {
    headerBg: 'bg-emerald-700 text-white',
    badgeBg: 'bg-emerald-700 text-white',
    border: 'border-emerald-700',
    softBg: 'bg-emerald-50/70',
    text: 'text-emerald-700',
    hex: '#047857'
  },
  blue: {
    headerBg: 'bg-blue-700 text-white',
    badgeBg: 'bg-blue-700 text-white',
    border: 'border-blue-700',
    softBg: 'bg-blue-50/70',
    text: 'text-blue-700',
    hex: '#1d4ed8'
  },
  amber: {
    headerBg: 'bg-amber-700 text-white',
    badgeBg: 'bg-amber-700 text-white',
    border: 'border-amber-700',
    softBg: 'bg-amber-50/70',
    text: 'text-amber-800',
    hex: '#b45309'
  },
  rose: {
    headerBg: 'bg-rose-700 text-white',
    badgeBg: 'bg-rose-700 text-white',
    border: 'border-rose-700',
    softBg: 'bg-rose-50/70',
    text: 'text-rose-700',
    hex: '#be123c'
  }
};

export interface ReportSourceColumnMeta extends CustomReportColumn {
  isGroupable?: boolean;
}

export interface ReportSourceMeta {
  key: BuildReportSource;
  labelAr: string;
  labelEn: string;
  linkedDocType?: BuildDocTypeKey;
  statuses?: { value: string; labelAr: string; labelEn: string }[];
  columns: ReportSourceColumnMeta[];
}

export const REPORT_SOURCES_META: ReportSourceMeta[] = [
  {
    key: 'sales_invoices',
    labelAr: 'فواتير المبيعات',
    labelEn: 'Sales Invoices',
    linkedDocType: 'sales_invoice',
    statuses: [
      { value: 'draft', labelAr: 'مسودة', labelEn: 'Draft' },
      { value: 'unpaid', labelAr: 'غير مسددة', labelEn: 'Unpaid' },
      { value: 'partial', labelAr: 'مسددة جزئياً', labelEn: 'Partial' },
      { value: 'paid', labelAr: 'مسددة', labelEn: 'Paid' },
      { value: 'cancelled', labelAr: 'ملغاة', labelEn: 'Cancelled' }
    ],
    columns: [
      { key: 'number', labelAr: 'رقم الفاتورة', labelEn: 'Invoice #', format: 'text' },
      { key: 'issueDate', labelAr: 'التاريخ', labelEn: 'Date', format: 'date', isGroupable: true },
      { key: 'clientName', labelAr: 'العميل', labelEn: 'Customer', format: 'text', isGroupable: true },
      { key: 'warehouseName', labelAr: 'المستودع', labelEn: 'Warehouse', format: 'text', isGroupable: true },
      { key: 'costCenterName', labelAr: 'مركز التكلفة', labelEn: 'Cost Center', format: 'text', isGroupable: true },
      { key: 'paymentMethod', labelAr: 'طريقة السداد', labelEn: 'Payment Method', format: 'text', isGroupable: true },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', format: 'status', isGroupable: true },
      { key: 'subtotal', labelAr: 'الصافي قبل الضريبة', labelEn: 'Subtotal', format: 'currency', isSummed: true },
      { key: 'totalDiscount', labelAr: 'الخصم', labelEn: 'Discount', format: 'currency', isSummed: true },
      { key: 'totalTax', labelAr: 'الضريبة', labelEn: 'VAT', format: 'currency', isSummed: true },
      { key: 'grandTotal', labelAr: 'الإجمالي', labelEn: 'Grand Total', format: 'currency', isSummed: true },
      { key: 'amountPaid', labelAr: 'المسدد', labelEn: 'Paid', format: 'currency', isSummed: true },
      { key: 'balanceDue', labelAr: 'المتبقي', labelEn: 'Balance Due', format: 'currency', isSummed: true }
    ]
  },
  {
    key: 'quotations',
    labelAr: 'عروض الأسعار',
    labelEn: 'Quotations',
    linkedDocType: 'quotation',
    statuses: [
      { value: 'draft', labelAr: 'مسودة', labelEn: 'Draft' },
      { value: 'sent', labelAr: 'مؤكد / مرسل', labelEn: 'Confirmed' },
      { value: 'converted', labelAr: 'محوّل', labelEn: 'Converted' },
      { value: 'cancelled', labelAr: 'ملغى', labelEn: 'Cancelled' }
    ],
    columns: [
      { key: 'number', labelAr: 'رقم العرض', labelEn: 'Quote #', format: 'text' },
      { key: 'issueDate', labelAr: 'التاريخ', labelEn: 'Date', format: 'date', isGroupable: true },
      { key: 'clientName', labelAr: 'العميل', labelEn: 'Customer', format: 'text', isGroupable: true },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', format: 'status', isGroupable: true },
      { key: 'subtotal', labelAr: 'الصافي', labelEn: 'Subtotal', format: 'currency', isSummed: true },
      { key: 'totalTax', labelAr: 'الضريبة', labelEn: 'Tax', format: 'currency', isSummed: true },
      { key: 'grandTotal', labelAr: 'الإجمالي', labelEn: 'Total', format: 'currency', isSummed: true }
    ]
  },
  {
    key: 'sales_orders',
    labelAr: 'طلبات المبيعات',
    labelEn: 'Sales Orders',
    linkedDocType: 'sales_order',
    columns: [
      { key: 'number', labelAr: 'رقم الطلب', labelEn: 'Order #', format: 'text' },
      { key: 'issueDate', labelAr: 'التاريخ', labelEn: 'Date', format: 'date', isGroupable: true },
      { key: 'clientName', labelAr: 'العميل', labelEn: 'Customer', format: 'text', isGroupable: true },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', format: 'status', isGroupable: true },
      { key: 'grandTotal', labelAr: 'الإجمالي', labelEn: 'Total', format: 'currency', isSummed: true }
    ]
  },
  {
    key: 'purchase_invoices',
    labelAr: 'فواتير المشتريات',
    labelEn: 'Purchase Invoices',
    linkedDocType: 'purchase_invoice',
    statuses: [
      { value: 'draft', labelAr: 'مسودة', labelEn: 'Draft' },
      { value: 'unpaid', labelAr: 'غير مسددة', labelEn: 'Unpaid' },
      { value: 'partial', labelAr: 'مسددة جزئياً', labelEn: 'Partial' },
      { value: 'paid', labelAr: 'مسددة', labelEn: 'Paid' },
      { value: 'cancelled', labelAr: 'ملغاة', labelEn: 'Cancelled' }
    ],
    columns: [
      { key: 'number', labelAr: 'رقم الفاتورة', labelEn: 'Bill #', format: 'text' },
      { key: 'issueDate', labelAr: 'التاريخ', labelEn: 'Date', format: 'date', isGroupable: true },
      { key: 'supplierName', labelAr: 'المورد', labelEn: 'Supplier', format: 'text', isGroupable: true },
      { key: 'warehouseName', labelAr: 'المستودع', labelEn: 'Warehouse', format: 'text', isGroupable: true },
      { key: 'costCenterName', labelAr: 'مركز التكلفة', labelEn: 'Cost Center', format: 'text', isGroupable: true },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', format: 'status', isGroupable: true },
      { key: 'subtotal', labelAr: 'قبل الضريبة', labelEn: 'Subtotal', format: 'currency', isSummed: true },
      { key: 'totalTax', labelAr: 'الضريبة', labelEn: 'VAT', format: 'currency', isSummed: true },
      { key: 'grandTotal', labelAr: 'الإجمالي', labelEn: 'Grand Total', format: 'currency', isSummed: true },
      { key: 'amountPaid', labelAr: 'المدفوع', labelEn: 'Paid', format: 'currency', isSummed: true },
      { key: 'balanceDue', labelAr: 'المتبقي', labelEn: 'Balance Due', format: 'currency', isSummed: true }
    ]
  },
  {
    key: 'purchase_orders',
    labelAr: 'أوامر الشراء',
    labelEn: 'Purchase Orders',
    linkedDocType: 'purchase_order',
    columns: [
      { key: 'number', labelAr: 'رقم الأمر', labelEn: 'PO #', format: 'text' },
      { key: 'issueDate', labelAr: 'التاريخ', labelEn: 'Date', format: 'date', isGroupable: true },
      { key: 'supplierName', labelAr: 'المورد', labelEn: 'Supplier', format: 'text', isGroupable: true },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', format: 'status', isGroupable: true },
      { key: 'grandTotal', labelAr: 'الإجمالي', labelEn: 'Total', format: 'currency', isSummed: true }
    ]
  },
  {
    key: 'inventory_items',
    labelAr: 'الأصناف والمخزون',
    labelEn: 'Inventory & Items',
    linkedDocType: 'item',
    columns: [
      { key: 'code', labelAr: 'كود الصنف', labelEn: 'Item Code', format: 'text' },
      { key: 'name', labelAr: 'اسم الصنف', labelEn: 'Item Name', format: 'text' },
      { key: 'category', labelAr: 'التصنيف', labelEn: 'Category', format: 'text', isGroupable: true },
      { key: 'type', labelAr: 'النوع', labelEn: 'Type', format: 'status', isGroupable: true },
      { key: 'unit', labelAr: 'الوحدة', labelEn: 'Unit', format: 'text', isGroupable: true },
      { key: 'stockQuantity', labelAr: 'الرصيد', labelEn: 'Stock Qty', format: 'number', isSummed: true },
      { key: 'costPrice', labelAr: 'سعر التكلفة', labelEn: 'Cost Price', format: 'currency' },
      { key: 'salePrice', labelAr: 'سعر البيع', labelEn: 'Sale Price', format: 'currency' },
      { key: 'stockValue', labelAr: 'قيمة المخزون', labelEn: 'Stock Value', format: 'currency', isSummed: true }
    ]
  },
  {
    key: 'clients',
    labelAr: 'العملاء وأرصدتهم',
    labelEn: 'Customers & Balances',
    linkedDocType: 'client',
    columns: [
      { key: 'name', labelAr: 'العميل', labelEn: 'Customer', format: 'text' },
      { key: 'phone', labelAr: 'الهاتف', labelEn: 'Phone', format: 'text' },
      { key: 'clientGroup', labelAr: 'المجموعة', labelEn: 'Group', format: 'text', isGroupable: true },
      { key: 'totalBilled', labelAr: 'إجمالي الفواتير', labelEn: 'Total Billed', format: 'currency', isSummed: true },
      { key: 'totalPaid', labelAr: 'إجمالي التحصيل', labelEn: 'Total Collected', format: 'currency', isSummed: true },
      { key: 'balanceDue', labelAr: 'الرصيد المستحق', labelEn: 'Balance Due', format: 'currency', isSummed: true }
    ]
  },
  {
    key: 'suppliers',
    labelAr: 'الموردون وأرصدتهم',
    labelEn: 'Suppliers & Payables',
    linkedDocType: 'supplier',
    columns: [
      { key: 'name', labelAr: 'المورد', labelEn: 'Supplier', format: 'text' },
      { key: 'phone', labelAr: 'الهاتف', labelEn: 'Phone', format: 'text' },
      { key: 'supplierGroup', labelAr: 'المجموعة', labelEn: 'Group', format: 'text', isGroupable: true },
      { key: 'totalPurchased', labelAr: 'إجمالي المشتريات', labelEn: 'Total Purchased', format: 'currency', isSummed: true },
      { key: 'totalPaid', labelAr: 'المدفوع للمورد', labelEn: 'Total Paid', format: 'currency', isSummed: true },
      { key: 'balanceDue', labelAr: 'الرصيد المستحق', labelEn: 'Payable Balance', format: 'currency', isSummed: true }
    ]
  },
  {
    key: 'payment_entries',
    labelAr: 'سندات القبض والصرف',
    labelEn: 'Payment Entries',
    statuses: [
      { value: 'draft', labelAr: 'مسودة', labelEn: 'Draft' },
      { value: 'submitted', labelAr: 'معتمد', labelEn: 'Submitted' },
      { value: 'cancelled', labelAr: 'ملغى', labelEn: 'Cancelled' }
    ],
    columns: [
      { key: 'entryNumber', labelAr: 'رقم السند', labelEn: 'Voucher #', format: 'text' },
      { key: 'date', labelAr: 'التاريخ', labelEn: 'Date', format: 'date', isGroupable: true },
      { key: 'type', labelAr: 'النوع', labelEn: 'Type', format: 'status', isGroupable: true },
      { key: 'partyName', labelAr: 'الطرف', labelEn: 'Party', format: 'text', isGroupable: true },
      { key: 'modeOfPayment', labelAr: 'طريقة الدفع', labelEn: 'Payment Mode', format: 'text', isGroupable: true },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', format: 'status', isGroupable: true },
      { key: 'amount', labelAr: 'المبلغ', labelEn: 'Amount', format: 'currency', isSummed: true }
    ]
  },
  {
    key: 'journal_entries',
    labelAr: 'قيود اليومية',
    labelEn: 'Journal Entries',
    columns: [
      { key: 'entryNumber', labelAr: 'رقم القيد', labelEn: 'Entry #', format: 'text' },
      { key: 'date', labelAr: 'التاريخ', labelEn: 'Date', format: 'date', isGroupable: true },
      { key: 'description', labelAr: 'البيان', labelEn: 'Description', format: 'text' },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', format: 'status', isGroupable: true },
      { key: 'totalDebit', labelAr: 'إجمالي المدين', labelEn: 'Total Debit', format: 'currency', isSummed: true },
      { key: 'totalCredit', labelAr: 'إجمالي الدائن', labelEn: 'Total Credit', format: 'currency', isSummed: true }
    ]
  },
  {
    key: 'stock_entries',
    labelAr: 'حركات وقيود المخزون',
    labelEn: 'Stock Entries',
    columns: [
      { key: 'entryNumber', labelAr: 'رقم الحركة', labelEn: 'Entry #', format: 'text' },
      { key: 'date', labelAr: 'التاريخ', labelEn: 'Date', format: 'date', isGroupable: true },
      { key: 'type', labelAr: 'نوع الحركة', labelEn: 'Entry Type', format: 'status', isGroupable: true },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', format: 'status', isGroupable: true },
      { key: 'itemsCount', labelAr: 'عدد البنود', labelEn: 'Lines', format: 'number', isSummed: true },
      { key: 'totalAmount', labelAr: 'إجمالي القيمة', labelEn: 'Total Value', format: 'currency', isSummed: true }
    ]
  }
];

export const REPORT_LOCATIONS_META: {
  key: BuildReportLocation;
  labelAr: string;
  labelEn: string;
}[] = [
  { key: 'selling', labelAr: 'تقارير المبيعات', labelEn: 'Selling Reports' },
  { key: 'buying', labelAr: 'تقارير المشتريات', labelEn: 'Buying Reports' },
  { key: 'stock', labelAr: 'تقارير المخزون', labelEn: 'Stock Reports' },
  { key: 'accounting', labelAr: 'تقارير المحاسبة', labelEn: 'Accounting Reports' },
  { key: 'dashboard', labelAr: 'لوحة المؤشرات الرئيسية', labelEn: 'Home Dashboard' },
  { key: 'build', labelAr: 'استوديو Build فقط', labelEn: 'Build Studio Only' }
];

export interface BuildRuleEvalResult {
  blockedError?: string;
  warnings: string[];
  patchedFields: Record<string, string | number | boolean>;
  appendedNote?: string;
}

function readRuleField(docData: Record<string, unknown>, fieldKey?: string): unknown {
  if (!fieldKey) return undefined;
  if (fieldKey in docData) return docData[fieldKey];
  const cf = docData.customFields;
  if (cf && typeof cf === 'object' && fieldKey in cf) {
    return (cf as Record<string, unknown>)[fieldKey];
  }
  return undefined;
}

export function evaluateBuildRules(
  rules: BuildScriptRule[],
  trigger: BuildScriptTrigger,
  docType: BuildDocTypeKey,
  docData: Record<string, unknown>,
  isAr = true
): BuildRuleEvalResult {
  const matching = rules.filter(
    r => r.isActive && r.docType === docType && r.trigger === trigger
  );
  const warnings: string[] = [];
  const patchedFields: Record<string, string | number | boolean> = {};
  const notes: string[] = [];
  let blockedError: string | undefined;

  for (const rule of matching) {
    const op = rule.conditionOp || 'always';
    const rawVal = readRuleField(docData, rule.conditionField);
    const strVal = rawVal === undefined || rawVal === null ? '' : String(rawVal).trim();
    const cmpVal = (rule.conditionValue || '').trim();

    let condMatched = false;
    if (op === 'always') condMatched = true;
    else if (op === 'empty') condMatched = strVal === '';
    else if (op === 'equals') condMatched = strVal.toLowerCase() === cmpVal.toLowerCase();
    else if (op === 'not_equals') condMatched = strVal.toLowerCase() !== cmpVal.toLowerCase();
    else if (op === 'gt') condMatched = Number(rawVal || 0) > Number(cmpVal || 0);
    else if (op === 'lt') condMatched = Number(rawVal || 0) < Number(cmpVal || 0);

    if (!condMatched) continue;

    if (rule.actionType === 'require_field' && rule.targetField) {
      const targetVal = readRuleField(docData, rule.targetField);
      if (targetVal === undefined || targetVal === null || String(targetVal).trim() === '') {
        blockedError =
          (isAr ? rule.messageAr : rule.messageEn) ||
          rule.messageAr ||
          rule.messageEn ||
          (isAr
            ? `الحقل (${rule.targetField}) إلزامي حسب قاعدة "${rule.nameAr}"`
            : `Field (${rule.targetField}) is required by rule "${rule.nameEn}"`);
        break;
      }
    } else if (rule.actionType === 'min_amount_alert') {
      const total = Number(docData.grandTotal ?? docData.salePrice ?? 0);
      const minThreshold = Number(rule.actionValue || 0);
      if (minThreshold > 0 && total < minThreshold) {
        warnings.push(
          (isAr ? rule.messageAr : rule.messageEn) ||
            rule.messageAr ||
            rule.messageEn ||
            (isAr
              ? `الإجمالي أقل من الحد المحدد (${minThreshold})`
              : `Amount is below minimum threshold (${minThreshold})`)
        );
      }
    } else if (rule.actionType === 'block_below_cost') {
      const lines = Array.isArray(docData.items) ? (docData.items as Record<string, unknown>[]) : [];
      const belowCost = lines.find(
        it =>
          typeof it.costPrice === 'number' &&
          it.costPrice > 0 &&
          Number(it.unitPrice || 0) < it.costPrice
      );
      const singleBelowCost =
        typeof docData.costPrice === 'number' &&
        typeof docData.salePrice === 'number' &&
        docData.costPrice > 0 &&
        docData.salePrice < docData.costPrice;

      if (belowCost || singleBelowCost) {
        blockedError =
          (isAr ? rule.messageAr : rule.messageEn) ||
          rule.messageAr ||
          rule.messageEn ||
          (isAr
            ? 'لا يمكن اعتماد السعر أقل من التكلفة حسب سياسة Build'
            : 'Selling price cannot be below cost price per Build rule');
        break;
      }
    } else if (rule.actionType === 'set_field' && rule.targetField) {
      if (rule.actionValue !== undefined) {
        patchedFields[rule.targetField] = rule.actionValue;
      }
    } else if (rule.actionType === 'append_note' && rule.actionValue) {
      notes.push(rule.actionValue);
    }
  }

  return {
    blockedError,
    warnings,
    patchedFields,
    appendedNote: notes.length > 0 ? notes.join('\n') : undefined
  };
}

export interface CustomReportDatasetContext {
  invoices: Invoice[];
  purchaseInvoices: PurchaseInvoice[];
  inventory: InventoryItem[];
  clients: Client[];
  suppliers: Supplier[];
  paymentEntries: PaymentEntry[];
  journalEntries: JournalEntry[];
  stockEntries: StockEntry[];
  warehouses?: Warehouse[];
}

export interface ExecutedCustomReport {
  columns: CustomReportColumn[];
  rows: Record<string, string | number>[];
  totals: Record<string, number>;
}

export function executeCustomReport(
  report: CustomReportDefinition,
  ctx: CustomReportDatasetContext,
  _customizations: DocTypeCustomization[],
  isAr = true
): ExecutedCustomReport {
  let rawRows: Record<string, any>[] = [];
  const resolveWarehouseName = (warehouseId?: string, fallbackBranch?: string) => {
    if (warehouseId && ctx.warehouses) {
      const found = ctx.warehouses.find(w => w.id === warehouseId);
      if (found) return found.name;
    }
    return fallbackBranch || '-';
  };

  if (report.source === 'sales_invoices') {
    rawRows = ctx.invoices
      .filter(i => i.type === 'invoice')
      .map(i => ({
        ...i,
        balanceDue: Math.max(0, Math.round((i.grandTotal - i.amountPaid) * 100) / 100),
        warehouseName: resolveWarehouseName(i.warehouseId, i.branchName),
        costCenterName: i.costCenterName || '-',
        paymentMethod: i.paymentMethod || '-'
      }));
  } else if (report.source === 'quotations') {
    rawRows = ctx.invoices.filter(i => i.type === 'quote');
  } else if (report.source === 'sales_orders') {
    rawRows = ctx.invoices.filter(i => i.type === 'sales_order');
  } else if (report.source === 'purchase_invoices') {
    rawRows = ctx.purchaseInvoices
      .filter(p => (p.docType || 'purchase_invoice') === 'purchase_invoice')
      .map(p => ({
        ...p,
        number: p.billNumber,
        issueDate: p.billDate,
        balanceDue: Math.max(0, Math.round((p.grandTotal - p.amountPaid) * 100) / 100),
        warehouseName: resolveWarehouseName(p.warehouseId, p.branchName),
        costCenterName: p.costCenterName || '-'
      }));
  } else if (report.source === 'purchase_orders') {
    rawRows = ctx.purchaseInvoices
      .filter(p => p.docType === 'purchase_order')
      .map(p => ({
        ...p,
        number: p.billNumber,
        issueDate: p.billDate
      }));
  } else if (report.source === 'inventory_items') {
    rawRows = ctx.inventory.map(it => ({
      ...it,
      code: it.sku || '-',
      stockValue: Math.round(it.stockQuantity * it.costPrice * 100) / 100
    }));
  } else if (report.source === 'clients') {
    rawRows = ctx.clients.map(c => ({ ...c, clientGroup: c.groupName || '-' }));
  } else if (report.source === 'suppliers') {
    rawRows = ctx.suppliers.map(s => ({ ...s, supplierGroup: s.groupName || s.category || '-' }));
  } else if (report.source === 'payment_entries') {
    rawRows = ctx.paymentEntries.map(pe => ({
      ...pe,
      entryNumber: pe.paymentNumber
    }));
  } else if (report.source === 'journal_entries') {
    rawRows = ctx.journalEntries.map(je => ({
      ...je,
      description: je.remarks || '-'
    }));
  } else if (report.source === 'stock_entries') {
    rawRows = ctx.stockEntries.map(se => ({
      ...se,
      itemsCount: se.items?.length || 1,
      totalAmount:
        se.items && se.items.length > 0
          ? se.items.reduce((sum, it) => sum + (it.totalCost || 0), 0)
          : se.totalCost || 0
    }));
  }

  if (report.statusFilter && report.statusFilter !== 'all') {
    rawRows = rawRows.filter(r => String(r.status || '') === report.statusFilter);
  }

  const readCell = (row: Record<string, unknown>, key: string): unknown => {
    if (key.startsWith('cf:')) {
      const cfKey = key.slice(3);
      const cf = row.customFields;
      return cf && typeof cf === 'object' ? (cf as Record<string, unknown>)[cfKey] ?? '-' : '-';
    }
    return row[key];
  };

  const columns = report.columns.length > 0
    ? report.columns
    : REPORT_SOURCES_META.find(s => s.key === report.source)?.columns.slice(0, 5) || [];

  if (report.mode === 'summary' && report.groupByField) {
    const groupKey = report.groupByField;
    const grouped = new Map<string, { count: number; sums: Record<string, number> }>();
    const numericCols = columns.filter(c => c.format === 'currency' || c.format === 'number');

    rawRows.forEach(row => {
      const rawG = readCell(row, groupKey);
      const label = rawG === undefined || rawG === null || rawG === '' ? (isAr ? 'غير محدد' : 'Unspecified') : String(rawG);
      const bucket = grouped.get(label) || { count: 0, sums: {} };
      bucket.count += 1;
      numericCols.forEach(col => {
        bucket.sums[col.key] = Math.round(((bucket.sums[col.key] || 0) + Number(readCell(row, col.key) || 0)) * 100) / 100;
      });
      grouped.set(label, bucket);
    });

    const summaryColumns: CustomReportColumn[] = [
      {
        key: '__group',
        labelAr: columns.find(c => c.key === groupKey)?.labelAr || groupKey,
        labelEn: columns.find(c => c.key === groupKey)?.labelEn || groupKey,
        format: 'text'
      },
      {
        key: '__count',
        labelAr: 'العدد',
        labelEn: 'Count',
        format: 'number',
        isSummed: true
      },
      ...numericCols.map(c => ({ ...c, isSummed: true }))
    ];

    const summaryRows: Record<string, string | number>[] = Array.from(grouped.entries()).map(
      ([groupLabel, bucket]) => {
        const rec: Record<string, string | number> = {
          __group: groupLabel,
          __count: bucket.count
        };
        numericCols.forEach(c => {
          rec[c.key] = bucket.sums[c.key] || 0;
        });
        return rec;
      }
    );

    const totals: Record<string, number> = {};
    summaryColumns.forEach(col => {
      if (col.isSummed) {
        totals[col.key] = Math.round(
          summaryRows.reduce((s, r) => s + Number(r[col.key] || 0), 0) * 100
        ) / 100;
      }
    });

    return { columns: summaryColumns, rows: summaryRows, totals };
  }

  const rows: Record<string, string | number>[] = rawRows.map(row => {
    const out: Record<string, string | number> = {};
    columns.forEach(col => {
      const v = readCell(row, col.key);
      if (col.format === 'currency' || col.format === 'number') {
        out[col.key] = Number(v || 0);
      } else if (typeof v === 'boolean') {
        out[col.key] = v ? (isAr ? 'نعم' : 'Yes') : (isAr ? 'لا' : 'No');
      } else {
        out[col.key] = v === undefined || v === null || v === '' ? '-' : String(v);
      }
    });
    return out;
  });

  const totals: Record<string, number> = {};
  columns.forEach(col => {
    if (col.isSummed && (col.format === 'currency' || col.format === 'number')) {
      totals[col.key] = Math.round(
        rows.reduce((s, r) => s + Number(r[col.key] || 0), 0) * 100
      ) / 100;
    }
  });

  return { columns, rows, totals };
}

export const DOCTYPE_MODULE_MAP: Record<BuildDocTypeKey, string> = {
  sales_invoice: 'selling',
  quotation: 'selling',
  sales_order: 'selling',
  client: 'selling',
  purchase_invoice: 'buying',
  purchase_order: 'buying',
  supplier: 'buying',
  item: 'stock',
  healthcare_service_unit: 'healthcare'
};

export const REPORT_SOURCE_MODULE_MAP: Record<BuildReportSource, string> = {
  sales_invoices: 'selling',
  quotations: 'selling',
  sales_orders: 'selling',
  clients: 'selling',
  purchase_invoices: 'buying',
  purchase_orders: 'buying',
  suppliers: 'buying',
  inventory_items: 'stock',
  stock_entries: 'stock',
  payment_entries: 'accounting',
  journal_entries: 'accounting'
};

export const REPORT_LOCATION_MODULE_MAP: Partial<Record<BuildReportLocation, string>> = {
  selling: 'selling',
  buying: 'buying',
  stock: 'stock',
  accounting: 'accounting'
};

