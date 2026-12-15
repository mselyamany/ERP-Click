import {
  BuildDocTypeKey,
  DocTypeCustomField,
  PrintBuilderFieldItem,
  PrintBuilderSection,
  PrintBuilderTableColumn,
  PrintFormatAccentColor,
  PrintFormatDocType,
  PrintFormatHeaderStyle,
  PrintFormatLayoutPreset,
  PrintFormatPaperSize
} from '../types/erp';

export interface PrintFieldPaletteOption {
  key: string;
  labelAr: string;
  labelEn: string;
  category: 'doc' | 'party' | 'amounts' | 'extra';
  boldDefault?: boolean;
}

export interface PrintModuleGroupMeta {
  key: string;
  labelAr: string;
  labelEn: string;
}

export interface PrintDocCatalogEntry {
  docType: PrintFormatDocType;
  labelAr: string;
  labelEn: string;
  moduleKey: string;
  moduleAr: string;
  moduleEn: string;
  linkedBuildDocTypeKey?: BuildDocTypeKey;
  defaultTitleAr: string;
  defaultTitleEn: string;
  defaultPreset: PrintFormatLayoutPreset;
  defaultPaperSize: PrintFormatPaperSize;
  defaultHeaderStyle: PrintFormatHeaderStyle;
  defaultAccentColor: PrintFormatAccentColor;
  showWarehouse: boolean;
  showPaymentMethod: boolean;
  showBankDetails: boolean;
  showQrCode: boolean;
  hideTaxTotals?: boolean;
  availableFields: PrintFieldPaletteOption[];
  defaultTableColumns: PrintBuilderTableColumn[];
}

export const PRINT_DOCTYPE_MODULES: PrintModuleGroupMeta[] = [
  { key: 'selling', labelAr: 'المبيعات', labelEn: 'Selling' },
  { key: 'buying', labelAr: 'المشتريات', labelEn: 'Buying' },
  { key: 'pos', labelAr: 'نقاط البيع', labelEn: 'POS' },
  { key: 'accounting', labelAr: 'المحاسبة والمالية', labelEn: 'Accounting' },
  { key: 'stock', labelAr: 'المخزون', labelEn: 'Stock' },
  { key: 'payroll', labelAr: 'الموارد البشرية والرواتب', labelEn: 'HR & Payroll' },
  { key: 'projects', labelAr: 'المشاريع والمقاولات', labelEn: 'Projects' },
  { key: 'manufacturing', labelAr: 'التصنيع', labelEn: 'Manufacturing' },
  { key: 'maintenance', labelAr: 'الصيانة', labelEn: 'Maintenance' },
  { key: 'healthcare', labelAr: 'الرعاية الصحية', labelEn: 'Healthcare' }
];

const STANDARD_LINE_TABLE_COLS: PrintBuilderTableColumn[] = [
  { key: 'index', labelAr: '#', labelEn: '#', visible: true, align: 'center', widthPercent: 6 },
  { key: 'itemCode', labelAr: 'الكود', labelEn: 'Code', visible: false, align: 'start', widthPercent: 14 },
  { key: 'description', labelAr: 'البيان / الصنف', labelEn: 'Description', visible: true, align: 'start' },
  { key: 'quantity', labelAr: 'الكمية', labelEn: 'Qty', visible: true, align: 'center', widthPercent: 10 },
  { key: 'unitPrice', labelAr: 'السعر', labelEn: 'Rate', visible: true, align: 'end', widthPercent: 14 },
  { key: 'discountPercent', labelAr: 'خصم %', labelEn: 'Disc %', visible: true, align: 'center', widthPercent: 10 },
  { key: 'taxPercent', labelAr: 'ضريبة %', labelEn: 'Tax %', visible: true, align: 'center', widthPercent: 10 },
  { key: 'total', labelAr: 'الإجمالي', labelEn: 'Amount', visible: true, align: 'end', widthPercent: 16 }
];

const COMMERCIAL_FIELDS: PrintFieldPaletteOption[] = [
  { key: 'partyName', labelAr: 'اسم العميل / المورد', labelEn: 'Party Name', category: 'party', boldDefault: true },
  { key: 'partyPhone', labelAr: 'رقم الهاتف', labelEn: 'Phone', category: 'party' },
  { key: 'partyEmail', labelAr: 'البريد الإلكتروني', labelEn: 'Email', category: 'party' },
  { key: 'partyTaxNumber', labelAr: 'الرقم الضريبي للطرف', labelEn: 'Party VAT No.', category: 'party' },
  { key: 'number', labelAr: 'رقم المستند', labelEn: 'Document No.', category: 'doc', boldDefault: true },
  { key: 'issueDate', labelAr: 'تاريخ الإصدار', labelEn: 'Issue Date', category: 'doc' },
  { key: 'dueDate', labelAr: 'تاريخ الاستحقاق', labelEn: 'Due Date', category: 'doc' },
  { key: 'status', labelAr: 'حالة المستند', labelEn: 'Status', category: 'doc' },
  { key: 'warehouseName', labelAr: 'المستودع / الفرع', labelEn: 'Warehouse / Branch', category: 'doc' },
  { key: 'costCenterName', labelAr: 'مركز التكلفة', labelEn: 'Cost Center', category: 'doc' },
  { key: 'paymentMethodLabel', labelAr: 'طريقة السداد', labelEn: 'Payment Method', category: 'doc' },
  { key: 'subtotal', labelAr: 'المجموع الفرعي', labelEn: 'Subtotal', category: 'amounts' },
  { key: 'totalDiscount', labelAr: 'إجمالي الخصم', labelEn: 'Discount', category: 'amounts' },
  { key: 'totalTax', labelAr: 'ضريبة القيمة المضافة', labelEn: 'VAT Amount', category: 'amounts' },
  { key: 'grandTotal', labelAr: 'الإجمالي النهائي', labelEn: 'Grand Total', category: 'amounts', boldDefault: true },
  { key: 'amountPaid', labelAr: 'المبلغ المسدد', labelEn: 'Paid Amount', category: 'amounts' },
  { key: 'notes', labelAr: 'ملاحظات', labelEn: 'Notes', category: 'extra' },
  { key: 'terms', labelAr: 'الشروط والأحكام', labelEn: 'Terms & Conditions', category: 'extra' }
];

export const PRINT_DOC_CATALOG: PrintDocCatalogEntry[] = [
  {
    docType: 'sales_invoice',
    labelAr: 'فاتورة المبيعات',
    labelEn: 'Sales Invoice',
    moduleKey: 'selling',
    moduleAr: 'المبيعات',
    moduleEn: 'Selling',
    linkedBuildDocTypeKey: 'sales_invoice',
    defaultTitleAr: 'فاتورة ضريبية',
    defaultTitleEn: 'TAX INVOICE',
    defaultPreset: 'zatca_bilingual',
    defaultPaperSize: 'A4',
    defaultHeaderStyle: 'split',
    defaultAccentColor: 'indigo',
    showWarehouse: true,
    showPaymentMethod: true,
    showBankDetails: true,
    showQrCode: true,
    availableFields: COMMERCIAL_FIELDS,
    defaultTableColumns: STANDARD_LINE_TABLE_COLS
  },
  {
    docType: 'quotation',
    labelAr: 'عرض السعر',
    labelEn: 'Quotation',
    moduleKey: 'selling',
    moduleAr: 'المبيعات',
    moduleEn: 'Selling',
    linkedBuildDocTypeKey: 'quotation',
    defaultTitleAr: 'عرض أسعار رسمي',
    defaultTitleEn: 'QUOTATION',
    defaultPreset: 'modern',
    defaultPaperSize: 'A4',
    defaultHeaderStyle: 'split',
    defaultAccentColor: 'indigo',
    showWarehouse: false,
    showPaymentMethod: false,
    showBankDetails: true,
    showQrCode: false,
    availableFields: COMMERCIAL_FIELDS,
    defaultTableColumns: STANDARD_LINE_TABLE_COLS
  },
  {
    docType: 'sales_order',
    labelAr: 'طلب المبيعات',
    labelEn: 'Sales Order',
    moduleKey: 'selling',
    moduleAr: 'المبيعات',
    moduleEn: 'Selling',
    linkedBuildDocTypeKey: 'sales_order',
    defaultTitleAr: 'طلب مبيعات',
    defaultTitleEn: 'SALES ORDER',
    defaultPreset: 'classic',
    defaultPaperSize: 'A4',
    defaultHeaderStyle: 'split',
    defaultAccentColor: 'blue',
    showWarehouse: true,
    showPaymentMethod: true,
    showBankDetails: false,
    showQrCode: false,
    availableFields: COMMERCIAL_FIELDS,
    defaultTableColumns: STANDARD_LINE_TABLE_COLS
  },
  {
    docType: 'purchase_invoice',
    labelAr: 'فاتورة المشتريات',
    labelEn: 'Purchase Invoice',
    moduleKey: 'buying',
    moduleAr: 'المشتريات',
    moduleEn: 'Buying',
    linkedBuildDocTypeKey: 'purchase_invoice',
    defaultTitleAr: 'فاتورة مشتريات',
    defaultTitleEn: 'PURCHASE INVOICE',
    defaultPreset: 'classic',
    defaultPaperSize: 'A4',
    defaultHeaderStyle: 'split',
    defaultAccentColor: 'amber',
    showWarehouse: true,
    showPaymentMethod: true,
    showBankDetails: false,
    showQrCode: false,
    availableFields: COMMERCIAL_FIELDS,
    defaultTableColumns: STANDARD_LINE_TABLE_COLS
  },
  {
    docType: 'purchase_order',
    labelAr: 'أمر الشراء',
    labelEn: 'Purchase Order',
    moduleKey: 'buying',
    moduleAr: 'المشتريات',
    moduleEn: 'Buying',
    linkedBuildDocTypeKey: 'purchase_order',
    defaultTitleAr: 'أمر شراء',
    defaultTitleEn: 'PURCHASE ORDER',
    defaultPreset: 'classic',
    defaultPaperSize: 'A4',
    defaultHeaderStyle: 'split',
    defaultAccentColor: 'emerald',
    showWarehouse: true,
    showPaymentMethod: false,
    showBankDetails: false,
    showQrCode: false,
    availableFields: COMMERCIAL_FIELDS,
    defaultTableColumns: STANDARD_LINE_TABLE_COLS
  },
  {
    docType: 'pos_receipt',
    labelAr: 'إيصال نقطة البيع (POS)',
    labelEn: 'POS Receipt',
    moduleKey: 'pos',
    moduleAr: 'نقاط البيع',
    moduleEn: 'POS',
    defaultTitleAr: 'فاتورة مبيعات مبسطة',
    defaultTitleEn: 'POS RECEIPT',
    defaultPreset: 'thermal',
    defaultPaperSize: 'A5',
    defaultHeaderStyle: 'centered',
    defaultAccentColor: 'slate',
    showWarehouse: true,
    showPaymentMethod: true,
    showBankDetails: false,
    showQrCode: true,
    availableFields: [
      { key: 'number', labelAr: 'رقم الفاتورة', labelEn: 'Receipt #', category: 'doc', boldDefault: true },
      { key: 'issueDate', labelAr: 'التاريخ والوقت', labelEn: 'Date & Time', category: 'doc' },
      { key: 'posProfileName', labelAr: 'نقطة البيع', labelEn: 'POS Terminal', category: 'doc' },
      { key: 'cashierName', labelAr: 'الكاشير', labelEn: 'Cashier', category: 'doc' },
      { key: 'partyName', labelAr: 'العميل', labelEn: 'Customer', category: 'party', boldDefault: true },
      { key: 'partyPhone', labelAr: 'جوال العميل', labelEn: 'Customer Phone', category: 'party' },
      { key: 'paymentMethodLabel', labelAr: 'طريقة الدفع', labelEn: 'Payment Mode', category: 'doc' },
      { key: 'changeDue', labelAr: 'الباقي للعميل', labelEn: 'Change Due', category: 'amounts' },
      { key: 'grandTotal', labelAr: 'الإجمالي النهائي', labelEn: 'Grand Total', category: 'amounts', boldDefault: true },
      { key: 'notes', labelAr: 'ملاحظات', labelEn: 'Notes', category: 'extra' }
    ],
    defaultTableColumns: [
      { key: 'index', labelAr: '#', labelEn: '#', visible: true, align: 'center', widthPercent: 8 },
      { key: 'description', labelAr: 'الصنف', labelEn: 'Item', visible: true, align: 'start' },
      { key: 'quantity', labelAr: 'ك', labelEn: 'Qty', visible: true, align: 'center', widthPercent: 14 },
      { key: 'unitPrice', labelAr: 'السعر', labelEn: 'Rate', visible: true, align: 'end', widthPercent: 20 },
      { key: 'total', labelAr: 'الإجمالي', labelEn: 'Total', visible: true, align: 'end', widthPercent: 22 }
    ]
  },
  {
    docType: 'payment_voucher',
    labelAr: 'سند قبض / صرف مالي',
    labelEn: 'Payment Voucher',
    moduleKey: 'accounting',
    moduleAr: 'المحاسبة والمالية',
    moduleEn: 'Accounting',
    defaultTitleAr: 'سند قبض / صرف مالي',
    defaultTitleEn: 'PAYMENT VOUCHER',
    defaultPreset: 'modern',
    defaultPaperSize: 'A5',
    defaultHeaderStyle: 'split',
    defaultAccentColor: 'emerald',
    showWarehouse: false,
    showPaymentMethod: true,
    showBankDetails: false,
    showQrCode: false,
    hideTaxTotals: true,
    availableFields: [
      { key: 'number', labelAr: 'رقم السند', labelEn: 'Voucher #', category: 'doc', boldDefault: true },
      { key: 'voucherTypeLabel', labelAr: 'نوع السند', labelEn: 'Voucher Type', category: 'doc', boldDefault: true },
      { key: 'issueDate', labelAr: 'التاريخ', labelEn: 'Date', category: 'doc' },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', category: 'doc' },
      { key: 'partyName', labelAr: 'المستفيد / المستلم منه', labelEn: 'Party Name', category: 'party', boldDefault: true },
      { key: 'paymentMethodLabel', labelAr: 'طريقة الدفع', labelEn: 'Payment Mode', category: 'doc' },
      { key: 'referenceNumber', labelAr: 'رقم المرجع / الحوالة', labelEn: 'Reference #', category: 'doc' },
      { key: 'linkedInvoiceNumber', labelAr: 'عن الفاتورة', labelEn: 'Linked Invoice', category: 'doc' },
      { key: 'costCenterName', labelAr: 'مركز التكلفة', labelEn: 'Cost Center', category: 'doc' },
      { key: 'grandTotal', labelAr: 'المبلغ الإجمالي', labelEn: 'Amount', category: 'amounts', boldDefault: true },
      { key: 'notes', labelAr: 'البيان / الملاحظات', labelEn: 'Remarks', category: 'extra' }
    ],
    defaultTableColumns: [
      { key: 'index', labelAr: '#', labelEn: '#', visible: true, align: 'center', widthPercent: 8 },
      { key: 'description', labelAr: 'بيان السند / التوجيه', labelEn: 'Particulars', visible: true, align: 'start' },
      { key: 'refDoc', labelAr: 'المرجع', labelEn: 'Reference', visible: true, align: 'center', widthPercent: 22 },
      { key: 'total', labelAr: 'المبلغ', labelEn: 'Amount', visible: true, align: 'end', widthPercent: 22 }
    ]
  },
  {
    docType: 'journal_entry',
    labelAr: 'قيد يومية محاسبي',
    labelEn: 'Journal Entry',
    moduleKey: 'accounting',
    moduleAr: 'المحاسبة والمالية',
    moduleEn: 'Accounting',
    defaultTitleAr: 'قيد يومية محاسبي',
    defaultTitleEn: 'JOURNAL VOUCHER',
    defaultPreset: 'classic',
    defaultPaperSize: 'A4',
    defaultHeaderStyle: 'split',
    defaultAccentColor: 'slate',
    showWarehouse: false,
    showPaymentMethod: false,
    showBankDetails: false,
    showQrCode: false,
    hideTaxTotals: true,
    availableFields: [
      { key: 'number', labelAr: 'رقم القيد', labelEn: 'Entry #', category: 'doc', boldDefault: true },
      { key: 'issueDate', labelAr: 'تاريخ القيد', labelEn: 'Posting Date', category: 'doc' },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', category: 'doc' },
      { key: 'referenceNumber', labelAr: 'المرجع', labelEn: 'Reference', category: 'doc' },
      { key: 'totalDebit', labelAr: 'إجمالي المدين', labelEn: 'Total Debit', category: 'amounts', boldDefault: true },
      { key: 'totalCredit', labelAr: 'إجمالي الدائن', labelEn: 'Total Credit', category: 'amounts', boldDefault: true },
      { key: 'notes', labelAr: 'البيان العام للقيد', labelEn: 'Journal Remarks', category: 'extra' }
    ],
    defaultTableColumns: [
      { key: 'index', labelAr: '#', labelEn: '#', visible: true, align: 'center', widthPercent: 6 },
      { key: 'accountCode', labelAr: 'كود الحساب', labelEn: 'Code', visible: true, align: 'start', widthPercent: 14 },
      { key: 'description', labelAr: 'الحساب', labelEn: 'Account', visible: true, align: 'start' },
      { key: 'costCenter', labelAr: 'مركز التكلفة', labelEn: 'Cost Center', visible: true, align: 'start', widthPercent: 18 },
      { key: 'lineNotes', labelAr: 'البيان', labelEn: 'Notes', visible: true, align: 'start', widthPercent: 20 },
      { key: 'debit', labelAr: 'مدين', labelEn: 'Debit', visible: true, align: 'end', widthPercent: 14 },
      { key: 'credit', labelAr: 'دائن', labelEn: 'Credit', visible: true, align: 'end', widthPercent: 14 }
    ]
  },
  {
    docType: 'expense_voucher',
    labelAr: 'إذن / سند مصروفات',
    labelEn: 'Expense Voucher',
    moduleKey: 'accounting',
    moduleAr: 'المحاسبة والمالية',
    moduleEn: 'Accounting',
    defaultTitleAr: 'سند مصروفات تشغيلية',
    defaultTitleEn: 'EXPENSE VOUCHER',
    defaultPreset: 'classic',
    defaultPaperSize: 'A5',
    defaultHeaderStyle: 'split',
    defaultAccentColor: 'rose',
    showWarehouse: false,
    showPaymentMethod: true,
    showBankDetails: false,
    showQrCode: false,
    hideTaxTotals: true,
    availableFields: [
      { key: 'number', labelAr: 'رقم المصروف', labelEn: 'Expense #', category: 'doc', boldDefault: true },
      { key: 'issueDate', labelAr: 'التاريخ', labelEn: 'Date', category: 'doc' },
      { key: 'partyName', labelAr: 'المستفيد / الجهة', labelEn: 'Payee', category: 'party', boldDefault: true },
      { key: 'categoryLabel', labelAr: 'تصنيف المصروف', labelEn: 'Category', category: 'doc' },
      { key: 'paymentMethodLabel', labelAr: 'طريقة الدفع', labelEn: 'Payment Method', category: 'doc' },
      { key: 'referenceNumber', labelAr: 'رقم المرجع', labelEn: 'Reference #', category: 'doc' },
      { key: 'warehouseName', labelAr: 'الفرع', labelEn: 'Branch', category: 'doc' },
      { key: 'grandTotal', labelAr: 'قيمة المصروف', labelEn: 'Amount', category: 'amounts', boldDefault: true },
      { key: 'notes', labelAr: 'ملاحظات', labelEn: 'Notes', category: 'extra' }
    ],
    defaultTableColumns: [
      { key: 'index', labelAr: '#', labelEn: '#', visible: true, align: 'center', widthPercent: 8 },
      { key: 'description', labelAr: 'بيان المصروف', labelEn: 'Expense Item', visible: true, align: 'start' },
      { key: 'category', labelAr: 'البند / الحساب', labelEn: 'Category', visible: true, align: 'start', widthPercent: 25 },
      { key: 'total', labelAr: 'المبلغ', labelEn: 'Amount', visible: true, align: 'end', widthPercent: 20 }
    ]
  },
  {
    docType: 'stock_entry',
    labelAr: 'إذن حركة مخزون (صرف/إضافة/نقل)',
    labelEn: 'Stock Entry',
    moduleKey: 'stock',
    moduleAr: 'المخزون',
    moduleEn: 'Stock',
    defaultTitleAr: 'إذن حركة مخزنية',
    defaultTitleEn: 'STOCK ENTRY',
    defaultPreset: 'classic',
    defaultPaperSize: 'A4',
    defaultHeaderStyle: 'split',
    defaultAccentColor: 'blue',
    showWarehouse: true,
    showPaymentMethod: false,
    showBankDetails: false,
    showQrCode: false,
    hideTaxTotals: true,
    availableFields: [
      { key: 'number', labelAr: 'رقم الإذن', labelEn: 'Entry #', category: 'doc', boldDefault: true },
      { key: 'entryTypeLabel', labelAr: 'نوع الحركة', labelEn: 'Movement Type', category: 'doc', boldDefault: true },
      { key: 'issueDate', labelAr: 'التاريخ', labelEn: 'Posting Date', category: 'doc' },
      { key: 'sourceWarehouseName', labelAr: 'من مستودع', labelEn: 'Source Warehouse', category: 'party' },
      { key: 'targetWarehouseName', labelAr: 'إلى مستودع', labelEn: 'Target Warehouse', category: 'party' },
      { key: 'referenceDoc', labelAr: 'المستند المرجعي', labelEn: 'Reference Doc', category: 'doc' },
      { key: 'grandTotal', labelAr: 'إجمالي التكلفة', labelEn: 'Total Cost', category: 'amounts', boldDefault: true },
      { key: 'notes', labelAr: 'ملاحظات الحركة', labelEn: 'Notes', category: 'extra' }
    ],
    defaultTableColumns: [
      { key: 'index', labelAr: '#', labelEn: '#', visible: true, align: 'center', widthPercent: 6 },
      { key: 'itemCode', labelAr: 'الكود', labelEn: 'Code', visible: true, align: 'start', widthPercent: 14 },
      { key: 'description', labelAr: 'الصنف', labelEn: 'Item', visible: true, align: 'start' },
      { key: 'unit', labelAr: 'الوحدة', labelEn: 'UOM', visible: true, align: 'center', widthPercent: 12 },
      { key: 'quantity', labelAr: 'الكمية', labelEn: 'Qty', visible: true, align: 'center', widthPercent: 12 },
      { key: 'unitPrice', labelAr: 'سعر التكلفة', labelEn: 'Rate', visible: true, align: 'end', widthPercent: 15 },
      { key: 'total', labelAr: 'إجمالي التكلفة', labelEn: 'Total Cost', visible: true, align: 'end', widthPercent: 17 }
    ]
  },
  {
    docType: 'stock_reconciliation',
    labelAr: 'محضر جرد وتسوية مخزون',
    labelEn: 'Stock Reconciliation',
    moduleKey: 'stock',
    moduleAr: 'المخزون',
    moduleEn: 'Stock',
    defaultTitleAr: 'محضر جرد وتسوية مخزنية',
    defaultTitleEn: 'STOCK RECONCILIATION',
    defaultPreset: 'classic',
    defaultPaperSize: 'A4',
    defaultHeaderStyle: 'split',
    defaultAccentColor: 'indigo',
    showWarehouse: true,
    showPaymentMethod: false,
    showBankDetails: false,
    showQrCode: false,
    hideTaxTotals: true,
    availableFields: [
      { key: 'number', labelAr: 'رقم المستند', labelEn: 'Reconciliation #', category: 'doc', boldDefault: true },
      { key: 'purposeLabel', labelAr: 'الغرض', labelEn: 'Purpose', category: 'doc', boldDefault: true },
      { key: 'issueDate', labelAr: 'تاريخ الترحيل', labelEn: 'Posting Date', category: 'doc' },
      { key: 'warehouseName', labelAr: 'المستودع', labelEn: 'Warehouse', category: 'party' },
      { key: 'costCenterName', labelAr: 'مركز التكلفة', labelEn: 'Cost Center', category: 'doc' },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', category: 'doc' },
      { key: 'totalDifferenceQty', labelAr: 'صافي فرق الكمية', labelEn: 'Qty Variance', category: 'amounts' },
      { key: 'grandTotal', labelAr: 'صافي فرق القيمة', labelEn: 'Valuation Variance', category: 'amounts', boldDefault: true },
      { key: 'notes', labelAr: 'ملاحظات الجرد', labelEn: 'Remarks', category: 'extra' }
    ],
    defaultTableColumns: [
      { key: 'index', labelAr: '#', labelEn: '#', visible: true, align: 'center', widthPercent: 6 },
      { key: 'itemCode', labelAr: 'الكود', labelEn: 'SKU', visible: true, align: 'start', widthPercent: 12 },
      { key: 'description', labelAr: 'الصنف', labelEn: 'Item', visible: true, align: 'start' },
      { key: 'currentQty', labelAr: 'الرصيد الدفتري', labelEn: 'System Qty', visible: true, align: 'center', widthPercent: 13 },
      { key: 'quantity', labelAr: 'الجرد الفعلي', labelEn: 'Counted Qty', visible: true, align: 'center', widthPercent: 13 },
      { key: 'qtyDiff', labelAr: 'الفرق', labelEn: 'Diff', visible: true, align: 'center', widthPercent: 11 },
      { key: 'unitPrice', labelAr: 'سعر التقييم', labelEn: 'Rate', visible: true, align: 'end', widthPercent: 13 },
      { key: 'total', labelAr: 'قيمة الفرق', labelEn: 'Amt Diff', visible: true, align: 'end', widthPercent: 15 }
    ]
  },
  {
    docType: 'salary_slip',
    labelAr: 'قسيمة راتب موظف',
    labelEn: 'Salary Slip',
    moduleKey: 'payroll',
    moduleAr: 'الموارد البشرية والرواتب',
    moduleEn: 'HR & Payroll',
    defaultTitleAr: 'قسيمة راتب شهرية',
    defaultTitleEn: 'PAYSLIP',
    defaultPreset: 'modern',
    defaultPaperSize: 'A4',
    defaultHeaderStyle: 'split',
    defaultAccentColor: 'indigo',
    showWarehouse: false,
    showPaymentMethod: true,
    showBankDetails: false,
    showQrCode: false,
    hideTaxTotals: true,
    availableFields: [
      { key: 'number', labelAr: 'رقم القسيمة', labelEn: 'Slip #', category: 'doc', boldDefault: true },
      { key: 'monthYear', labelAr: 'شهر الراتب', labelEn: 'Pay Period', category: 'doc', boldDefault: true },
      { key: 'issueDate', labelAr: 'تاريخ الصرف', labelEn: 'Payment Date', category: 'doc' },
      { key: 'partyName', labelAr: 'اسم الموظف', labelEn: 'Employee Name', category: 'party', boldDefault: true },
      { key: 'department', labelAr: 'القسم', labelEn: 'Department', category: 'party' },
      { key: 'position', labelAr: 'المسمى الوظيفي', labelEn: 'Designation', category: 'party' },
      { key: 'presentDays', labelAr: 'أيام الحضور', labelEn: 'Present Days', category: 'doc' },
      { key: 'absentDays', labelAr: 'أيام الغياب', labelEn: 'Absent Days', category: 'doc' },
      { key: 'overtimeHours', labelAr: 'ساعات إضافية', labelEn: 'OT Hours', category: 'doc' },
      { key: 'grossSalary', labelAr: 'إجمالي المستحقات', labelEn: 'Gross Pay', category: 'amounts' },
      { key: 'totalDeductions', labelAr: 'إجمالي الاستقطاعات', labelEn: 'Total Deductions', category: 'amounts' },
      { key: 'grandTotal', labelAr: 'صافي الراتب المستحق', labelEn: 'Net Salary', category: 'amounts', boldDefault: true },
      { key: 'notes', labelAr: 'ملاحظات', labelEn: 'Notes', category: 'extra' }
    ],
    defaultTableColumns: [
      { key: 'index', labelAr: '#', labelEn: '#', visible: true, align: 'center', widthPercent: 8 },
      { key: 'description', labelAr: 'البند (استحقاق / استقطاع)', labelEn: 'Salary Component', visible: true, align: 'start' },
      { key: 'componentType', labelAr: 'النوع', labelEn: 'Type', visible: true, align: 'center', widthPercent: 20 },
      { key: 'total', labelAr: 'المبلغ', labelEn: 'Amount', visible: true, align: 'end', widthPercent: 22 }
    ]
  },
  {
    docType: 'project_contract',
    labelAr: 'عقد مشروع / مقاولات',
    labelEn: 'Project Contract',
    moduleKey: 'projects',
    moduleAr: 'المشاريع والمقاولات',
    moduleEn: 'Projects',
    defaultTitleAr: 'عقد اتفاق وتنفيذ أعمال',
    defaultTitleEn: 'PROJECT CONTRACT',
    defaultPreset: 'classic',
    defaultPaperSize: 'A4',
    defaultHeaderStyle: 'centered',
    defaultAccentColor: 'slate',
    showWarehouse: false,
    showPaymentMethod: false,
    showBankDetails: true,
    showQrCode: false,
    availableFields: [
      { key: 'number', labelAr: 'رقم العقد', labelEn: 'Contract #', category: 'doc', boldDefault: true },
      { key: 'contractTitle', labelAr: 'عنوان العقد', labelEn: 'Contract Title', category: 'doc', boldDefault: true },
      { key: 'issueDate', labelAr: 'تاريخ التحرير', labelEn: 'Date', category: 'doc' },
      { key: 'startDate', labelAr: 'تاريخ البدء', labelEn: 'Start Date', category: 'doc' },
      { key: 'dueDate', labelAr: 'تاريخ الانتهاء', labelEn: 'End Date', category: 'doc' },
      { key: 'partyName', labelAr: 'الطرف الثاني (العميل/المقاول)', labelEn: 'Second Party', category: 'party', boldDefault: true },
      { key: 'projectName', labelAr: 'المشروع', labelEn: 'Project', category: 'party' },
      { key: 'retentionPercent', labelAr: 'نسبة ضمان الأعمال %', labelEn: 'Retention %', category: 'amounts' },
      { key: 'grandTotal', labelAr: 'إجمالي قيمة العقد', labelEn: 'Contract Value', category: 'amounts', boldDefault: true },
      { key: 'notes', labelAr: 'بنود وملاحظات العقد', labelEn: 'Contract Notes', category: 'extra' }
    ],
    defaultTableColumns: [
      { key: 'index', labelAr: '#', labelEn: '#', visible: true, align: 'center', widthPercent: 8 },
      { key: 'description', labelAr: 'البند / الالتزام التعاقدي', labelEn: 'Scope / Clause', visible: true, align: 'start' },
      { key: 'quantity', labelAr: 'الكمية', labelEn: 'Qty', visible: true, align: 'center', widthPercent: 12 },
      { key: 'unitPrice', labelAr: 'القيمة', labelEn: 'Rate', visible: true, align: 'end', widthPercent: 18 },
      { key: 'total', labelAr: 'الإجمالي', labelEn: 'Total', visible: true, align: 'end', widthPercent: 20 }
    ]
  },
  {
    docType: 'project_certificate',
    labelAr: 'مستخلص أعمال ومقاولات',
    labelEn: 'Project Certificate',
    moduleKey: 'projects',
    moduleAr: 'المشاريع والمقاولات',
    moduleEn: 'Projects',
    defaultTitleAr: 'مستخلص أعمال ومقاولات',
    defaultTitleEn: 'PROGRESS CERTIFICATE',
    defaultPreset: 'classic',
    defaultPaperSize: 'A4',
    defaultHeaderStyle: 'split',
    defaultAccentColor: 'indigo',
    showWarehouse: false,
    showPaymentMethod: false,
    showBankDetails: true,
    showQrCode: false,
    availableFields: [
      { key: 'number', labelAr: 'رقم المستخلص', labelEn: 'Certificate #', category: 'doc', boldDefault: true },
      { key: 'certificateTypeLabel', labelAr: 'نوع المستخلص', labelEn: 'Type', category: 'doc', boldDefault: true },
      { key: 'issueDate', labelAr: 'التاريخ', labelEn: 'Date', category: 'doc' },
      { key: 'periodRange', labelAr: 'فترة الأعمال', labelEn: 'Work Period', category: 'doc' },
      { key: 'projectName', labelAr: 'اسم المشروع', labelEn: 'Project', category: 'party', boldDefault: true },
      { key: 'contractNumber', labelAr: 'رقم العقد', labelEn: 'Contract #', category: 'party' },
      { key: 'partyName', labelAr: 'الجهة المالكة / المقاول', labelEn: 'Party Name', category: 'party', boldDefault: true },
      { key: 'costCenterName', labelAr: 'مركز التكلفة', labelEn: 'Cost Center', category: 'doc' },
      { key: 'grandTotal', labelAr: 'صافي المستخلص المستحق', labelEn: 'Net Payable', category: 'amounts', boldDefault: true },
      { key: 'amountPaid', labelAr: 'المدفوع', labelEn: 'Paid', category: 'amounts' },
      { key: 'notes', labelAr: 'ملاحظات المستخلص', labelEn: 'Notes', category: 'extra' }
    ],
    defaultTableColumns: [
      { key: 'itemCode', labelAr: 'البند', labelEn: 'Code', visible: true, align: 'center', widthPercent: 8 },
      { key: 'description', labelAr: 'بيان الأعمال', labelEn: 'Description', visible: true, align: 'start' },
      { key: 'unit', labelAr: 'الوحدة', labelEn: 'Unit', visible: true, align: 'center', widthPercent: 8 },
      { key: 'contractQty', labelAr: 'كمية العقد', labelEn: 'Contract', visible: true, align: 'center', widthPercent: 10 },
      { key: 'unitPrice', labelAr: 'الفئة', labelEn: 'Rate', visible: true, align: 'end', widthPercent: 10 },
      { key: 'prevQty', labelAr: 'السابق', labelEn: 'Prev', visible: true, align: 'center', widthPercent: 9 },
      { key: 'currQty', labelAr: 'الحالي', labelEn: 'Curr', visible: true, align: 'center', widthPercent: 9 },
      { key: 'total', labelAr: 'قيمة الحالي', labelEn: 'Curr Amt', visible: true, align: 'end', widthPercent: 14 }
    ]
  },
  {
    docType: 'work_order',
    labelAr: 'أمر تشغيل وتصنيع',
    labelEn: 'Work Order',
    moduleKey: 'manufacturing',
    moduleAr: 'التصنيع',
    moduleEn: 'Manufacturing',
    defaultTitleAr: 'أمر تشغيل وتصنيع',
    defaultTitleEn: 'WORK ORDER',
    defaultPreset: 'classic',
    defaultPaperSize: 'A4',
    defaultHeaderStyle: 'split',
    defaultAccentColor: 'amber',
    showWarehouse: true,
    showPaymentMethod: false,
    showBankDetails: false,
    showQrCode: false,
    hideTaxTotals: true,
    availableFields: [
      { key: 'number', labelAr: 'رقم أمر التشغيل', labelEn: 'Work Order #', category: 'doc', boldDefault: true },
      { key: 'productionItemName', labelAr: 'المنتج النهائي', labelEn: 'Production Item', category: 'party', boldDefault: true },
      { key: 'bomNo', labelAr: 'قائمة المواد (BOM)', labelEn: 'BOM #', category: 'doc' },
      { key: 'qtyToManufacture', labelAr: 'الكمية المطلوب تصنيعها', labelEn: 'Qty to Manufacture', category: 'doc', boldDefault: true },
      { key: 'producedQty', labelAr: 'الكمية المنتجة فعلياً', labelEn: 'Produced Qty', category: 'doc' },
      { key: 'sourceWarehouseName', labelAr: 'مستودع المواد الخام', labelEn: 'Source Warehouse', category: 'party' },
      { key: 'targetWarehouseName', labelAr: 'مستودع المنتج التام', labelEn: 'Target Warehouse', category: 'party' },
      { key: 'issueDate', labelAr: 'تاريخ البدء المخطط', labelEn: 'Planned Start', category: 'doc' },
      { key: 'dueDate', labelAr: 'تاريخ التسليم المتوقع', labelEn: 'Expected Delivery', category: 'doc' },
      { key: 'estimatedCost', labelAr: 'التكلفة التقديرية', labelEn: 'Estimated Cost', category: 'amounts' },
      { key: 'grandTotal', labelAr: 'إجمالي التكلفة', labelEn: 'Total Cost', category: 'amounts', boldDefault: true },
      { key: 'notes', labelAr: 'ملاحظات التشغيل', labelEn: 'Production Notes', category: 'extra' }
    ],
    defaultTableColumns: [
      { key: 'index', labelAr: '#', labelEn: '#', visible: true, align: 'center', widthPercent: 6 },
      { key: 'itemCode', labelAr: 'الكود', labelEn: 'Code', visible: true, align: 'start', widthPercent: 14 },
      { key: 'description', labelAr: 'المادة الخام / المكون', labelEn: 'Raw Material', visible: true, align: 'start' },
      { key: 'unit', labelAr: 'الوحدة', labelEn: 'UOM', visible: true, align: 'center', widthPercent: 12 },
      { key: 'quantity', labelAr: 'الكمية المطلوبة', labelEn: 'Required Qty', visible: true, align: 'center', widthPercent: 14 },
      { key: 'unitPrice', labelAr: 'سعر التكلفة', labelEn: 'Unit Cost', visible: true, align: 'end', widthPercent: 14 },
      { key: 'total', labelAr: 'إجمالي التكلفة', labelEn: 'Total Cost', visible: true, align: 'end', widthPercent: 16 }
    ]
  },
  {
    docType: 'bill_of_materials',
    labelAr: 'قائمة مواد التصنيع (BOM)',
    labelEn: 'Bill of Materials',
    moduleKey: 'manufacturing',
    moduleAr: 'التصنيع',
    moduleEn: 'Manufacturing',
    defaultTitleAr: 'قائمة مواد ومكونات التصنيع',
    defaultTitleEn: 'BILL OF MATERIALS',
    defaultPreset: 'modern',
    defaultPaperSize: 'A4',
    defaultHeaderStyle: 'split',
    defaultAccentColor: 'indigo',
    showWarehouse: false,
    showPaymentMethod: false,
    showBankDetails: false,
    showQrCode: false,
    hideTaxTotals: true,
    availableFields: [
      { key: 'number', labelAr: 'رقم القائمة (BOM)', labelEn: 'BOM #', category: 'doc', boldDefault: true },
      { key: 'partyName', labelAr: 'المنتج النهائي', labelEn: 'Finished Item', category: 'party', boldDefault: true },
      { key: 'bomQty', labelAr: 'كمية الإنتاج المعيارية', labelEn: 'Batch Qty', category: 'doc' },
      { key: 'rawMaterialCost', labelAr: 'تكلفة المواد الخام', labelEn: 'Raw Material Cost', category: 'amounts' },
      { key: 'operatingCost', labelAr: 'التكلفة التشغيلية', labelEn: 'Operating Cost', category: 'amounts' },
      { key: 'grandTotal', labelAr: 'التكلفة الإجمالية', labelEn: 'Total Cost', category: 'amounts', boldDefault: true },
      { key: 'unitCost', labelAr: 'تكلفة الوحدة الواحدة', labelEn: 'Unit Cost', category: 'amounts', boldDefault: true },
      { key: 'notes', labelAr: 'ملاحظات التصنيع', labelEn: 'Notes', category: 'extra' }
    ],
    defaultTableColumns: [
      { key: 'index', labelAr: '#', labelEn: '#', visible: true, align: 'center', widthPercent: 6 },
      { key: 'itemCode', labelAr: 'الكود', labelEn: 'Code', visible: true, align: 'start', widthPercent: 14 },
      { key: 'description', labelAr: 'المكون / المادة الخام', labelEn: 'Component', visible: true, align: 'start' },
      { key: 'unit', labelAr: 'الوحدة', labelEn: 'UOM', visible: true, align: 'center', widthPercent: 12 },
      { key: 'quantity', labelAr: 'الكمية', labelEn: 'Qty', visible: true, align: 'center', widthPercent: 12 },
      { key: 'unitPrice', labelAr: 'سعر الوحدة', labelEn: 'Rate', visible: true, align: 'end', widthPercent: 14 },
      { key: 'total', labelAr: 'التكلفة', labelEn: 'Amount', visible: true, align: 'end', widthPercent: 16 }
    ]
  },
  {
    docType: 'maintenance_visit',
    labelAr: 'تقرير زيارة وصيانة',
    labelEn: 'Maintenance Visit',
    moduleKey: 'maintenance',
    moduleAr: 'الصيانة',
    moduleEn: 'Maintenance',
    defaultTitleAr: 'تقرير زيارة وأعمال صيانة',
    defaultTitleEn: 'MAINTENANCE VISIT REPORT',
    defaultPreset: 'classic',
    defaultPaperSize: 'A4',
    defaultHeaderStyle: 'split',
    defaultAccentColor: 'blue',
    showWarehouse: false,
    showPaymentMethod: false,
    showBankDetails: false,
    showQrCode: false,
    hideTaxTotals: true,
    availableFields: [
      { key: 'number', labelAr: 'رقم الزيارة', labelEn: 'Visit #', category: 'doc', boldDefault: true },
      { key: 'scheduleNo', labelAr: 'رقم الجدول', labelEn: 'Schedule #', category: 'doc' },
      { key: 'maintenanceTypeLabel', labelAr: 'نوع الصيانة', labelEn: 'Type', category: 'doc' },
      { key: 'issueDate', labelAr: 'تاريخ الزيارة', labelEn: 'Visit Date', category: 'doc' },
      { key: 'dueDate', labelAr: 'تاريخ الإتمام', labelEn: 'Completion Date', category: 'doc' },
      { key: 'assetName', labelAr: 'الأصل / المعدة', labelEn: 'Asset / Equipment', category: 'party', boldDefault: true },
      { key: 'partyName', labelAr: 'العميل / الجهة', labelEn: 'Customer', category: 'party' },
      { key: 'technicianName', labelAr: 'الفني المسؤول', labelEn: 'Technician', category: 'party' },
      { key: 'sparePartsCost', labelAr: 'تكلفة قطع الغيار', labelEn: 'Spare Parts Cost', category: 'amounts' },
      { key: 'laborCost', labelAr: 'تكلفة أجور الفنيين', labelEn: 'Labor Cost', category: 'amounts' },
      { key: 'grandTotal', labelAr: 'إجمالي تكلفة الصيانة', labelEn: 'Total Cost', category: 'amounts', boldDefault: true },
      { key: 'notes', labelAr: 'الأعمال المنفذة والملاحظات', labelEn: 'Work Performed', category: 'extra' }
    ],
    defaultTableColumns: [
      { key: 'index', labelAr: '#', labelEn: '#', visible: true, align: 'center', widthPercent: 8 },
      { key: 'description', labelAr: 'الأعمال المنفذة / قطع الغيار', labelEn: 'Work / Spare Part', visible: true, align: 'start' },
      { key: 'quantity', labelAr: 'الكمية', labelEn: 'Qty', visible: true, align: 'center', widthPercent: 12 },
      { key: 'unitPrice', labelAr: 'التكلفة', labelEn: 'Rate', visible: true, align: 'end', widthPercent: 18 },
      { key: 'total', labelAr: 'الإجمالي', labelEn: 'Total', visible: true, align: 'end', widthPercent: 20 }
    ]
  },
  {
    docType: 'reception_booking',
    labelAr: 'إيصال حجز واستقبال عيادات',
    labelEn: 'Reception Booking Receipt',
    moduleKey: 'healthcare',
    moduleAr: 'الرعاية الصحية',
    moduleEn: 'Healthcare',
    defaultTitleAr: 'إيصال حجز واستقبال عيادات',
    defaultTitleEn: 'CLINIC RECEPTION RECEIPT',
    defaultPreset: 'thermal',
    defaultPaperSize: 'Thermal80',
    defaultHeaderStyle: 'centered',
    defaultAccentColor: 'emerald',
    showWarehouse: false,
    showPaymentMethod: true,
    showBankDetails: false,
    showQrCode: false,
    hideTaxTotals: true,
    availableFields: [
      { key: 'number', labelAr: 'رقم الزيارة / الحجز', labelEn: 'Booking #', category: 'doc', boldDefault: true },
      { key: 'queueNumber', labelAr: 'رقم الدور', labelEn: 'Queue #', category: 'doc', boldDefault: true },
      { key: 'issueDate', labelAr: 'التاريخ والوقت', labelEn: 'Date & Time', category: 'doc' },
      { key: 'partyName', labelAr: 'اسم المريض', labelEn: 'Patient Name', category: 'party', boldDefault: true },
      { key: 'partyPhone', labelAr: 'جوال المريض', labelEn: 'Patient Mobile', category: 'party' },
      { key: 'serviceUnitName', labelAr: 'وحدة الخدمات / القسم', labelEn: 'Service Unit', category: 'party' },
      { key: 'practitionerName', labelAr: 'الطبيب المعالج', labelEn: 'Practitioner', category: 'party', boldDefault: true },
      { key: 'paymentMethodLabel', labelAr: 'طريقة السداد', labelEn: 'Payment Mode', category: 'doc' },
      { key: 'grandTotal', labelAr: 'الإجمالي', labelEn: 'Total', category: 'amounts', boldDefault: true },
      { key: 'amountPaid', labelAr: 'المدفوع', labelEn: 'Paid Amount', category: 'amounts' },
      { key: 'notes', labelAr: 'ملاحظات', labelEn: 'Notes', category: 'extra' }
    ],
    defaultTableColumns: [
      { key: 'index', labelAr: '#', labelEn: '#', visible: true, align: 'center', widthPercent: 8 },
      { key: 'description', labelAr: 'الخدمة الطبية', labelEn: 'Service', visible: true, align: 'start' },
      { key: 'unitPrice', labelAr: 'السعر', labelEn: 'Rate', visible: true, align: 'end', widthPercent: 20 },
      { key: 'discountAmount', labelAr: 'خصم', labelEn: 'Disc', visible: true, align: 'end', widthPercent: 16 },
      { key: 'total', labelAr: 'الصافي', labelEn: 'Net', visible: true, align: 'end', widthPercent: 20 }
    ]
  }
];

export function getPrintDocCatalogEntry(docType: PrintFormatDocType): PrintDocCatalogEntry {
  return PRINT_DOC_CATALOG.find(c => c.docType === docType) || PRINT_DOC_CATALOG[0];
}

export function createDefaultBuilderSections(
  docType: PrintFormatDocType,
  customFields: DocTypeCustomField[] = []
): PrintBuilderSection[] {
  const entry = getPrintDocCatalogEntry(docType);
  const partyFields = entry.availableFields.filter(f => f.category === 'party');
  const docFields = entry.availableFields.filter(f => f.category === 'doc');

  const toItem = (f: PrintFieldPaletteOption, idx: number): PrintBuilderFieldItem => ({
    id: `pbf-${docType}-${f.key}-${idx}`,
    type: 'field',
    fieldKey: f.key,
    labelAr: f.labelAr,
    labelEn: f.labelEn,
    bold: Boolean(f.boldDefault),
    align: 'start'
  });

  const col1 = partyFields.slice(0, 4).map((f, i) => toItem(f, i));
  const col2 = docFields.slice(0, 5).map((f, i) => toItem(f, i + 20));

  const sections: PrintBuilderSection[] = [
    {
      id: `sec-${docType}-info`,
      kind: 'fields',
      headingAr: 'بيانات المستند والطرف',
      headingEn: 'Document & Party Details',
      columnsCount: entry.defaultPreset === 'thermal' ? 1 : 2,
      columns:
        entry.defaultPreset === 'thermal'
          ? [[...col1, ...col2]]
          : [col1, col2],
      showBorder: true,
      compact: entry.defaultPreset === 'thermal'
    }
  ];

  const printableCustomFields = customFields.filter(cf => cf.showInPrint !== false);
  if (printableCustomFields.length > 0) {
    const cfItems: PrintBuilderFieldItem[] = printableCustomFields.map((cf, i) => ({
      id: `pbf-cf-${cf.id}-${i}`,
      type: 'custom_field',
      fieldKey: `cf:${cf.fieldKey}`,
      labelAr: cf.labelAr,
      labelEn: cf.labelEn,
      align: 'start'
    }));
    const cols: PrintBuilderFieldItem[][] = [[], []];
    cfItems.forEach((item, idx) => cols[idx % 2].push(item));
    sections.push({
      id: `sec-${docType}-custom`,
      kind: 'fields',
      headingAr: 'الحقول الإضافية',
      headingEn: 'Additional Fields',
      columnsCount: 2,
      columns: cols,
      showBorder: true
    });
  }

  sections.push({
    id: `sec-${docType}-items`,
    kind: 'items_table',
    headingAr: 'جدول البنود والتفاصيل',
    headingEn: 'Line Items Table',
    columnsCount: 1,
    columns: [[]],
    showBorder: true
  });

  sections.push({
    id: `sec-${docType}-totals`,
    kind: 'totals',
    headingAr: 'الملخص المالي والملاحظات',
    headingEn: 'Totals & Notes',
    columnsCount: 2,
    columns: [[], []],
    showBorder: false
  });

  sections.push({
    id: `sec-${docType}-signatures`,
    kind: 'signatures',
    headingAr: 'التذييل والتوقيعات',
    headingEn: 'Footer & Signatures',
    columnsCount: 2,
    columns: [[], []],
    showBorder: false
  });

  return sections;
}
