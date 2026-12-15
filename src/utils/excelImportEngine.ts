import * as XLSX from 'xlsx';

export type ExcelModuleKey =
  | 'accounting'
  | 'selling'
  | 'pos'
  | 'buying'
  | 'stock'
  | 'manufacturing'
  | 'crm'
  | 'projects'
  | 'hr'
  | 'payroll'
  | 'maintenance'
  | 'healthcare';

export type ExcelEntityKey =
  // Accounting
  | 'chart_of_accounts'
  | 'journal_entries'
  | 'payment_entries'
  | 'cost_centers'
  | 'fixed_assets'
  // Selling
  | 'clients'
  | 'quotes'
  | 'sales_orders'
  | 'sales_invoices'
  // POS
  | 'pos_profiles'
  | 'pos_invoices'
  // Buying
  | 'suppliers'
  | 'purchase_orders'
  | 'purchase_invoices'
  // Stock
  | 'inventory'
  | 'warehouses'
  | 'item_prices'
  | 'stock_entries'
  // Manufacturing
  | 'workstations'
  | 'boms'
  | 'work_orders'
  | 'job_cards'
  // CRM
  | 'crm_leads'
  | 'crm_opportunities'
  | 'crm_campaigns'
  // Projects
  | 'projects'
  | 'contracts'
  | 'project_tasks'
  // HR
  | 'employees'
  | 'hr_attendance'
  // Payroll
  | 'salary_slips'
  // Maintenance
  | 'maintenance_schedules'
  | 'maintenance_visits'
  | 'maintenance_issues'
  // Healthcare
  | 'medical_departments'
  | 'healthcare_service_units'
  | 'appointment_types'
  | 'healthcare_practitioners'
  | 'patients'
  | 'reception_bookings';

export type DuplicatePolicy = 'skip' | 'update' | 'insert';

export interface ExcelModuleDef {
  id: ExcelModuleKey;
  labelAr: string;
  labelEn: string;
}

export const EXCEL_MODULES_META: ExcelModuleDef[] = [
  { id: 'accounting', labelAr: 'المحاسبة والمالية', labelEn: 'Accounting' },
  { id: 'selling', labelAr: 'المبيعات', labelEn: 'Selling' },
  { id: 'pos', labelAr: 'نقاط البيع', labelEn: 'Point of Sale' },
  { id: 'buying', labelAr: 'المشتريات', labelEn: 'Buying' },
  { id: 'stock', labelAr: 'المخزون', labelEn: 'Stock' },
  { id: 'manufacturing', labelAr: 'التصنيع', labelEn: 'Manufacturing' },
  { id: 'crm', labelAr: 'علاقات العملاء', labelEn: 'CRM' },
  { id: 'projects', labelAr: 'المشاريع', labelEn: 'Projects' },
  { id: 'hr', labelAr: 'الموارد البشرية', labelEn: 'HR' },
  { id: 'payroll', labelAr: 'الرواتب والأجور', labelEn: 'Payroll' },
  { id: 'maintenance', labelAr: 'الصيانة', labelEn: 'Maintenance' },
  { id: 'healthcare', labelAr: 'الرعاية الصحية والاستقبال', labelEn: 'Healthcare & Reception' }
];

export interface ExcelFieldDef {
  key: string;
  labelAr: string;
  labelEn: string;
  required?: boolean;
  type: 'string' | 'number' | 'boolean' | 'date';
  aliases: string[];
  example: string | number;
}

export interface ExcelEntitySchema {
  key: ExcelEntityKey;
  moduleKey: ExcelModuleKey;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  sheetNameAr: string;
  sheetNameEn: string;
  uniqueField?: string;
  fields: ExcelFieldDef[];
}

export interface ParsedImportRow {
  rowIndex: number;
  data: Record<string, any>;
  errors: string[];
  warnings: string[];
  isDuplicate: boolean;
  duplicateId?: string;
}

export interface ExcelPublishResult {
  inserted: number;
  updated: number;
  skipped: number;
  errors: string[];
}

export const EXCEL_ENTITY_SCHEMAS: ExcelEntitySchema[] = [
  // ================= ACCOUNTING =================
  {
    key: 'chart_of_accounts',
    moduleKey: 'accounting',
    labelAr: 'الدليل المحاسبي (شجرة الحسابات)',
    labelEn: 'Chart of Accounts',
    descAr: 'استيراد وتصدير الحسابات الرئيسية والفرعية وأكوادها وأرصدتها',
    descEn: 'Import and export GL accounts, parent codes, and root types',
    sheetNameAr: 'الدليل المحاسبي',
    sheetNameEn: 'ChartOfAccounts',
    uniqueField: 'code',
    fields: [
      { key: 'code', labelAr: 'كود الحساب', labelEn: 'Account Code', required: true, type: 'string', aliases: ['كود', 'رمز الحساب', 'رقم الحساب', 'code', 'account code', 'account_code'], example: '1115' },
      { key: 'nameAr', labelAr: 'اسم الحساب بالعربي', labelEn: 'Account Name (AR)', required: true, type: 'string', aliases: ['اسم الحساب', 'الحساب', 'الاسم', 'الاسم بالعربي', 'namear', 'account name', 'name'], example: 'بنك مصر - جاري' },
      { key: 'nameEn', labelAr: 'اسم الحساب بالإنجليزي', labelEn: 'Account Name (EN)', type: 'string', aliases: ['الاسم بالانجليزي', 'nameen', 'english name'], example: 'Banque Misr Current' },
      { key: 'rootType', labelAr: 'التصنيف الرئيسي', labelEn: 'Root Type', required: true, type: 'string', aliases: ['النوع', 'التصنيف', 'طبيعة الحساب', 'roottype', 'root_type', 'type'], example: 'Asset' },
      { key: 'parentCode', labelAr: 'كود الحساب الأب', labelEn: 'Parent Account Code', type: 'string', aliases: ['الحساب الأب', 'كود الأب', 'الحساب الرئيسي', 'parentcode', 'parent_code', 'parent'], example: '1110' },
      { key: 'isGroup', labelAr: 'حساب رئيسي (نعم/لا)', labelEn: 'Is Group', type: 'boolean', aliases: ['حساب رئيسي', 'مجموعة', 'تجميعي', 'isgroup', 'is_group', 'group'], example: 'لا' },
      { key: 'balance', labelAr: 'الرصيد الافتتاحي', labelEn: 'Opening Balance', type: 'number', aliases: ['الرصيد', 'الرصيد الافتتاحي', 'balance', 'opening balance'], example: 50000 }
    ]
  },
  {
    key: 'journal_entries',
    moduleKey: 'accounting',
    labelAr: 'قيود اليومية',
    labelEn: 'Journal Entries',
    descAr: 'استيراد قيود اليومية المزدوجة (تُجمع سطور المدين والدائن حسب رقم القيد)',
    descEn: 'Import double-entry journal vouchers grouped by entry number',
    sheetNameAr: 'قيود اليومية',
    sheetNameEn: 'JournalEntries',
    uniqueField: 'entryNumber',
    fields: [
      { key: 'entryNumber', labelAr: 'رقم القيد', labelEn: 'Entry No.', required: true, type: 'string', aliases: ['رقم القيد', 'القيد', 'entrynumber', 'number'], example: 'JV-2026-901' },
      { key: 'date', labelAr: 'التاريخ', labelEn: 'Posting Date', required: true, type: 'date', aliases: ['التاريخ', 'تاريخ القيد', 'date'], example: '2026-03-15' },
      { key: 'accountCode', labelAr: 'كود الحساب', labelEn: 'Account Code', required: true, type: 'string', aliases: ['كود الحساب', 'الحساب', 'accountcode', 'code'], example: '1110' },
      { key: 'accountName', labelAr: 'اسم الحساب', labelEn: 'Account Name', type: 'string', aliases: ['اسم الحساب', 'accountname'], example: 'النقدية بالصندوق' },
      { key: 'debit', labelAr: 'مدين', labelEn: 'Debit', type: 'number', aliases: ['مدين', 'debit'], example: 10000 },
      { key: 'credit', labelAr: 'دائن', labelEn: 'Credit', type: 'number', aliases: ['دائن', 'credit'], example: 0 },
      { key: 'remarks', labelAr: 'البيان / الشرح', labelEn: 'Remarks', type: 'string', aliases: ['البيان', 'الشرح', 'ملاحظات', 'remarks', 'description'], example: 'قيد افتتاحي' }
    ]
  },
  {
    key: 'payment_entries',
    moduleKey: 'accounting',
    labelAr: 'سندات القبض والصرف',
    labelEn: 'Payment Entries',
    descAr: 'استيراد وتصدير حركات التحصيل من العملاء والسداد للموردين والمصروفات',
    descEn: 'Import and export customer receipts and supplier payments',
    sheetNameAr: 'سندات القبض والصرف',
    sheetNameEn: 'PaymentEntries',
    uniqueField: 'paymentNumber',
    fields: [
      { key: 'paymentNumber', labelAr: 'رقم السند', labelEn: 'Payment No.', required: true, type: 'string', aliases: ['رقم السند', 'السند', 'paymentnumber', 'number'], example: 'PAY-2026-801' },
      { key: 'type', labelAr: 'نوع السند (receive/pay)', labelEn: 'Type (receive/pay)', required: true, type: 'string', aliases: ['النوع', 'نوع السند', 'type'], example: 'receive' },
      { key: 'partyType', labelAr: 'نوع الطرف (client/supplier/expense)', labelEn: 'Party Type', type: 'string', aliases: ['نوع الطرف', 'partytype'], example: 'client' },
      { key: 'partyName', labelAr: 'اسم الطرف', labelEn: 'Party Name', required: true, type: 'string', aliases: ['الطرف', 'العميل', 'المورد', 'partyname', 'party'], example: 'شركة الأمل للتجارة' },
      { key: 'amount', labelAr: 'المبلغ', labelEn: 'Amount', required: true, type: 'number', aliases: ['المبلغ', 'القيمة', 'amount'], example: 15000 },
      { key: 'date', labelAr: 'التاريخ', labelEn: 'Date', required: true, type: 'date', aliases: ['التاريخ', 'date'], example: '2026-03-15' },
      { key: 'modeOfPayment', labelAr: 'طريقة الدفع', labelEn: 'Payment Mode', type: 'string', aliases: ['طريقة الدفع', 'mode', 'modeofpayment'], example: 'bank' },
      { key: 'remarks', labelAr: 'البيان', labelEn: 'Remarks', type: 'string', aliases: ['البيان', 'ملاحظات', 'remarks'], example: 'دفعة من الحساب' }
    ]
  },
  {
    key: 'cost_centers',
    moduleKey: 'accounting',
    labelAr: 'مراكز التكلفة',
    labelEn: 'Cost Centers',
    descAr: 'استيراد هيكل مراكز التكلفة والأقسام والميزانيات التقديرية',
    descEn: 'Import cost center structure and budgets',
    sheetNameAr: 'مراكز التكلفة',
    sheetNameEn: 'CostCenters',
    uniqueField: 'code',
    fields: [
      { key: 'code', labelAr: 'كود المركز', labelEn: 'Cost Center Code', required: true, type: 'string', aliases: ['كود المركز', 'الكود', 'code'], example: 'CC-400' },
      { key: 'nameAr', labelAr: 'اسم المركز بالعربي', labelEn: 'Name (AR)', required: true, type: 'string', aliases: ['اسم المركز', 'الاسم', 'namear', 'name'], example: 'قطاع الإنتاج والتصنيع' },
      { key: 'nameEn', labelAr: 'اسم المركز بالإنجليزي', labelEn: 'Name (EN)', type: 'string', aliases: ['الاسم بالانجليزي', 'nameen'], example: 'Production Department' },
      { key: 'managerName', labelAr: 'مدير المركز', labelEn: 'Manager', type: 'string', aliases: ['المدير', 'المسؤول', 'manager'], example: 'م. طارق' },
      { key: 'budget', labelAr: 'الميزانية التقديرية', labelEn: 'Budget', type: 'number', aliases: ['الميزانية', 'budget'], example: 250000 }
    ]
  },
  {
    key: 'fixed_assets',
    moduleKey: 'accounting',
    labelAr: 'الأصول الثابتة',
    labelEn: 'Fixed Assets',
    descAr: 'استيراد سجل الأصول الثابتة وتكلفة الشراء ومجمع الإهلاك',
    descEn: 'Import fixed asset register and depreciation schedule',
    sheetNameAr: 'الأصول الثابتة',
    sheetNameEn: 'FixedAssets',
    uniqueField: 'assetCode',
    fields: [
      { key: 'assetCode', labelAr: 'كود الأصل', labelEn: 'Asset Code', required: true, type: 'string', aliases: ['كود الأصل', 'الكود', 'assetcode', 'code'], example: 'FA-105' },
      { key: 'name', labelAr: 'اسم الأصل', labelEn: 'Asset Name', required: true, type: 'string', aliases: ['اسم الأصل', 'الأصل', 'الاسم', 'name'], example: 'ماكينة قص ليزر CNC' },
      { key: 'category', labelAr: 'فئة الأصل', labelEn: 'Category', type: 'string', aliases: ['الفئة', 'التصنيف', 'category'], example: 'equipment' },
      { key: 'purchaseDate', labelAr: 'تاريخ الشراء', labelEn: 'Purchase Date', type: 'date', aliases: ['تاريخ الشراء', 'التاريخ', 'purchasedate', 'date'], example: '2026-01-15' },
      { key: 'grossValue', labelAr: 'التكلفة التاريخية', labelEn: 'Gross Value', required: true, type: 'number', aliases: ['القيمة', 'التكلفة', 'قيمة الشراء', 'grossvalue', 'cost'], example: 180000 },
      { key: 'usefulLifeMonths', labelAr: 'العمر الإنتاجي (شهور)', labelEn: 'Useful Life (Months)', type: 'number', aliases: ['العمر', 'الشهور', 'usefullife'], example: 60 },
      { key: 'accumulatedDepreciation', labelAr: 'مجمع الإهلاك', labelEn: 'Accumulated Dep.', type: 'number', aliases: ['مجمع الإهلاك', 'الإهلاك', 'depreciation'], example: 0 }
    ]
  },

  // ================= SELLING =================
  {
    key: 'clients',
    moduleKey: 'selling',
    labelAr: 'العملاء',
    labelEn: 'Customers',
    descAr: 'استيراد قوائم العملاء بأرقامهم الضريبية وجهات الاتصال والأرصدة',
    descEn: 'Import customer directories, tax numbers, and contact info',
    sheetNameAr: 'العملاء',
    sheetNameEn: 'Customers',
    uniqueField: 'name',
    fields: [
      { key: 'name', labelAr: 'اسم العميل', labelEn: 'Customer Name', required: true, type: 'string', aliases: ['العميل', 'اسم العميل', 'الاسم', 'client', 'customer', 'customer name', 'name'], example: 'شركة الأمل للتجارة' },
      { key: 'groupName', labelAr: 'مجموعة العميل', labelEn: 'Customer Group', type: 'string', aliases: ['المجموعة', 'مجموعة العملاء', 'تصنيف العميل', 'group', 'category'], example: 'عملاء الجملة' },
      { key: 'contactPerson', labelAr: 'مسؤول التواصل', labelEn: 'Contact Person', type: 'string', aliases: ['الشخص المسؤول', 'جهة الاتصال', 'contact', 'contact person'], example: 'أ. أحمد علي' },
      { key: 'phone', labelAr: 'رقم الهاتف', labelEn: 'Phone', type: 'string', aliases: ['الهاتف', 'الجوال', 'الموبايل', 'تليفون', 'phone', 'mobile', 'tel'], example: '01001234567' },
      { key: 'email', labelAr: 'البريد الإلكتروني', labelEn: 'Email', type: 'string', aliases: ['البريد', 'الإيميل', 'email', 'e-mail'], example: 'sales@amal-co.com' },
      { key: 'taxNumber', labelAr: 'الرقم الضريبي', labelEn: 'Tax Number', type: 'string', aliases: ['الرقم الضريبي', 'البطاقة الضريبية', 'tax', 'vat', 'tax number', 'taxnumber'], example: '300123456700003' },
      { key: 'address', labelAr: 'العنوان', labelEn: 'Address', type: 'string', aliases: ['العنوان', 'المقر', 'address', 'location'], example: 'القاهرة - مدينة نصر' },
      { key: 'totalBilled', labelAr: 'إجمالي الفواتير', labelEn: 'Total Billed', type: 'number', aliases: ['الفواتير', 'إجمالي المبيعات', 'totalbilled'], example: 0 },
      { key: 'balanceDue', labelAr: 'الرصيد المستحق', labelEn: 'Balance Due', type: 'number', aliases: ['الرصيد', 'المستحق', 'الرصيد الافتتاحي', 'balancedue', 'balance'], example: 0 }
    ]
  },
  {
    key: 'quotes',
    moduleKey: 'selling',
    labelAr: 'عروض الأسعار',
    labelEn: 'Quotations',
    descAr: 'استيراد وتصدير عروض أسعار العملاء وبنودها',
    descEn: 'Import and export customer quotations',
    sheetNameAr: 'عروض الأسعار',
    sheetNameEn: 'Quotations',
    uniqueField: 'number',
    fields: [
      { key: 'number', labelAr: 'رقم العرض', labelEn: 'Quote No.', required: true, type: 'string', aliases: ['رقم العرض', 'number', 'quote'], example: 'QUO-2026-101' },
      { key: 'clientName', labelAr: 'اسم العميل', labelEn: 'Customer Name', required: true, type: 'string', aliases: ['العميل', 'اسم العميل', 'client', 'customer'], example: 'شركة الأمل للتجارة' },
      { key: 'issueDate', labelAr: 'تاريخ العرض', labelEn: 'Issue Date', required: true, type: 'date', aliases: ['التاريخ', 'تاريخ العرض', 'date', 'issuedate'], example: '2026-03-10' },
      { key: 'dueDate', labelAr: 'تاريخ الصلاحية', labelEn: 'Valid Until', type: 'date', aliases: ['الصلاحية', 'تاريخ الصلاحية', 'duedate'], example: '2026-03-25' },
      { key: 'itemSku', labelAr: 'كود الصنف', labelEn: 'Item SKU', type: 'string', aliases: ['كود الصنف', 'sku'], example: 'HW-SW-48P' },
      { key: 'description', labelAr: 'الصنف / البيان', labelEn: 'Description', required: true, type: 'string', aliases: ['الصنف', 'الوصف', 'description'], example: 'موزع شبكة سويتش' },
      { key: 'quantity', labelAr: 'الكمية', labelEn: 'Qty', required: true, type: 'number', aliases: ['الكمية', 'qty', 'quantity'], example: 3 },
      { key: 'unitPrice', labelAr: 'سعر الوحدة', labelEn: 'Unit Price', required: true, type: 'number', aliases: ['السعر', 'سعر الوحدة', 'unitprice', 'price'], example: 3200 },
      { key: 'taxPercent', labelAr: 'الضريبة %', labelEn: 'Tax %', type: 'number', aliases: ['الضريبة', 'tax'], example: 14 }
    ]
  },
  {
    key: 'sales_orders',
    moduleKey: 'selling',
    labelAr: 'أوامر البيع',
    labelEn: 'Sales Orders',
    descAr: 'استيراد وتصدير أوامر البيع المؤكدة',
    descEn: 'Import and export sales orders',
    sheetNameAr: 'أوامر البيع',
    sheetNameEn: 'SalesOrders',
    uniqueField: 'number',
    fields: [
      { key: 'number', labelAr: 'رقم الأمر', labelEn: 'Order No.', required: true, type: 'string', aliases: ['رقم الأمر', 'number', 'order'], example: 'SO-2026-101' },
      { key: 'clientName', labelAr: 'اسم العميل', labelEn: 'Customer Name', required: true, type: 'string', aliases: ['العميل', 'اسم العميل', 'client'], example: 'شركة الأمل للتجارة' },
      { key: 'issueDate', labelAr: 'التاريخ', labelEn: 'Date', required: true, type: 'date', aliases: ['التاريخ', 'date', 'issuedate'], example: '2026-03-11' },
      { key: 'dueDate', labelAr: 'تاريخ التسليم', labelEn: 'Delivery Date', type: 'date', aliases: ['تاريخ التسليم', 'duedate'], example: '2026-03-20' },
      { key: 'itemSku', labelAr: 'كود الصنف', labelEn: 'Item SKU', type: 'string', aliases: ['كود الصنف', 'sku'], example: 'HW-SRV-200' },
      { key: 'description', labelAr: 'الصنف / البيان', labelEn: 'Description', required: true, type: 'string', aliases: ['الصنف', 'الوصف', 'description'], example: 'جهاز خادم محلي' },
      { key: 'quantity', labelAr: 'الكمية', labelEn: 'Qty', required: true, type: 'number', aliases: ['الكمية', 'qty', 'quantity'], example: 1 },
      { key: 'unitPrice', labelAr: 'سعر الوحدة', labelEn: 'Unit Price', required: true, type: 'number', aliases: ['السعر', 'unitprice', 'price'], example: 7800 },
      { key: 'taxPercent', labelAr: 'الضريبة %', labelEn: 'Tax %', type: 'number', aliases: ['الضريبة', 'tax'], example: 14 }
    ]
  },
  {
    key: 'sales_invoices',
    moduleKey: 'selling',
    labelAr: 'فواتير المبيعات',
    labelEn: 'Sales Invoices',
    descAr: 'استيراد وتصدير فواتير المبيعات (كل سطر يمثل بنداً ويتم تجميع البنود حسب رقم الفاتورة)',
    descEn: 'Import and export sales invoices grouped automatically by invoice number',
    sheetNameAr: 'فواتير المبيعات',
    sheetNameEn: 'SalesInvoices',
    uniqueField: 'number',
    fields: [
      { key: 'number', labelAr: 'رقم الفاتورة', labelEn: 'Invoice No.', required: true, type: 'string', aliases: ['رقم الفاتورة', 'الفاتورة', 'الرقم', 'number', 'invoice', 'invoice no'], example: 'INV-2026-501' },
      { key: 'clientName', labelAr: 'اسم العميل', labelEn: 'Customer Name', required: true, type: 'string', aliases: ['العميل', 'اسم العميل', 'client', 'customer'], example: 'شركة الأمل للتجارة' },
      { key: 'issueDate', labelAr: 'تاريخ الإصدار', labelEn: 'Issue Date', required: true, type: 'date', aliases: ['التاريخ', 'تاريخ الفاتورة', 'تاريخ الإصدار', 'date', 'issuedate'], example: '2026-03-10' },
      { key: 'dueDate', labelAr: 'تاريخ الاستحقاق', labelEn: 'Due Date', type: 'date', aliases: ['تاريخ الاستحقاق', 'الاستحقاق', 'duedate'], example: '2026-04-10' },
      { key: 'itemSku', labelAr: 'كود الصنف (اختياري)', labelEn: 'Item SKU', type: 'string', aliases: ['كود الصنف', 'sku', 'item code'], example: 'HW-SRV-200' },
      { key: 'description', labelAr: 'الصنف / الوصف', labelEn: 'Item / Description', required: true, type: 'string', aliases: ['الصنف', 'الوصف', 'البيان', 'description', 'item'], example: 'جهاز خادم محلي مصغر' },
      { key: 'quantity', labelAr: 'الكمية', labelEn: 'Qty', required: true, type: 'number', aliases: ['الكمية', 'qty', 'quantity'], example: 2 },
      { key: 'unitPrice', labelAr: 'سعر الوحدة', labelEn: 'Unit Price', required: true, type: 'number', aliases: ['السعر', 'سعر الوحدة', 'unitprice', 'price'], example: 7800 },
      { key: 'discountPercent', labelAr: 'نسبة الخصم %', labelEn: 'Discount %', type: 'number', aliases: ['الخصم', 'نسبة الخصم', 'discount'], example: 0 },
      { key: 'taxPercent', labelAr: 'نسبة الضريبة %', labelEn: 'Tax %', type: 'number', aliases: ['الضريبة', 'نسبة الضريبة', 'tax', 'vat'], example: 14 },
      { key: 'amountPaid', labelAr: 'المبلغ المدفوع', labelEn: 'Paid Amount', type: 'number', aliases: ['المدفوع', 'المحصل', 'amountpaid', 'paid'], example: 0 },
      { key: 'notes', labelAr: 'ملاحظات', labelEn: 'Notes', type: 'string', aliases: ['ملاحظات', 'notes'], example: '' }
    ]
  },

  // ================= POINT OF SALE =================
  {
    key: 'pos_profiles',
    moduleKey: 'pos',
    labelAr: 'ملفات نقاط البيع',
    labelEn: 'POS Profiles',
    descAr: 'استيراد وتصدير ملفات إعداد نقاط البيع والمستودعات والسياسات المرتبطة',
    descEn: 'Import and export POS profiles, warehouses, and cashier rules',
    sheetNameAr: 'ملفات نقاط البيع',
    sheetNameEn: 'PosProfiles',
    uniqueField: 'code',
    fields: [
      { key: 'code', labelAr: 'كود نقطة البيع', labelEn: 'Profile Code', required: true, type: 'string', aliases: ['الكود', 'كود النقطة', 'code'], example: 'POS-01' },
      { key: 'nameAr', labelAr: 'اسم الملف بالعربي', labelEn: 'Profile Name (AR)', required: true, type: 'string', aliases: ['الاسم', 'اسم نقطة البيع', 'namear', 'name'], example: 'كاشير الفرع الرئيسي' },
      { key: 'nameEn', labelAr: 'اسم الملف بالإنجليزي', labelEn: 'Profile Name (EN)', type: 'string', aliases: ['nameen'], example: 'Main Branch Cashier' },
      { key: 'warehouseName', labelAr: 'المستودع الافتراضي', labelEn: 'Warehouse', required: true, type: 'string', aliases: ['المستودع', 'warehouse'], example: 'المستودع الرئيسي' },
      { key: 'defaultClientName', labelAr: 'العميل الافتراضي', labelEn: 'Default Customer', type: 'string', aliases: ['العميل', 'defaultclient'], example: 'عميل نقدي' },
      { key: 'applyTax', labelAr: 'تطبيق الضريبة (نعم/لا)', labelEn: 'Apply Tax', type: 'boolean', aliases: ['الضريبة', 'applytax'], example: 'نعم' },
      { key: 'allowDiscount', labelAr: 'السماح بالخصم (نعم/لا)', labelEn: 'Allow Discount', type: 'boolean', aliases: ['الخصم', 'allowdiscount'], example: 'نعم' },
      { key: 'maxDiscountPercent', labelAr: 'الحد الأقصى للخصم %', labelEn: 'Max Discount %', type: 'number', aliases: ['أقصى خصم', 'maxdiscountpercent'], example: 15 },
      { key: 'defaultOpeningFloat', labelAr: 'العهدة الافتتاحية', labelEn: 'Opening Float', type: 'number', aliases: ['العهدة', 'openingfloat'], example: 1000 },
      { key: 'isActive', labelAr: 'نشط (نعم/لا)', labelEn: 'Active', type: 'boolean', aliases: ['نشط', 'isactive'], example: 'نعم' }
    ]
  },
  {
    key: 'pos_invoices',
    moduleKey: 'pos',
    labelAr: 'فواتير نقاط البيع',
    labelEn: 'POS Invoices',
    descAr: 'استيراد وتصدير فواتير وإيصالات الكاشير وبنودها',
    descEn: 'Import and export POS receipts grouped by invoice number',
    sheetNameAr: 'فواتير نقاط البيع',
    sheetNameEn: 'PosInvoices',
    uniqueField: 'posInvoiceNo',
    fields: [
      { key: 'posInvoiceNo', labelAr: 'رقم الفاتورة', labelEn: 'POS Invoice No.', required: true, type: 'string', aliases: ['رقم الفاتورة', 'posinvoiceno', 'number'], example: 'POS-INV-1001' },
      { key: 'postingDate', labelAr: 'التاريخ', labelEn: 'Date', required: true, type: 'date', aliases: ['التاريخ', 'postingdate', 'date'], example: '2026-03-15' },
      { key: 'posProfileName', labelAr: 'ملف نقطة البيع', labelEn: 'POS Profile', type: 'string', aliases: ['نقطة البيع', 'posprofile'], example: 'كاشير الفرع الرئيسي' },
      { key: 'clientName', labelAr: 'اسم العميل', labelEn: 'Customer', type: 'string', aliases: ['العميل', 'client'], example: 'عميل نقدي' },
      { key: 'cashierName', labelAr: 'الكاشير', labelEn: 'Cashier', type: 'string', aliases: ['الكاشير', 'cashier'], example: 'مدير النظام' },
      { key: 'itemSku', labelAr: 'كود الصنف', labelEn: 'Item SKU', type: 'string', aliases: ['كود الصنف', 'sku'], example: 'HW-SRV-200' },
      { key: 'itemName', labelAr: 'اسم الصنف', labelEn: 'Item Name', required: true, type: 'string', aliases: ['الصنف', 'اسم الصنف', 'itemname'], example: 'جهاز خادم محلي' },
      { key: 'quantity', labelAr: 'الكمية', labelEn: 'Qty', required: true, type: 'number', aliases: ['الكمية', 'qty'], example: 1 },
      { key: 'unitPrice', labelAr: 'السعر', labelEn: 'Unit Price', required: true, type: 'number', aliases: ['السعر', 'price'], example: 500 },
      { key: 'taxPercent', labelAr: 'الضريبة %', labelEn: 'Tax %', type: 'number', aliases: ['الضريبة', 'tax'], example: 14 },
      { key: 'paidAmount', labelAr: 'المدفوع', labelEn: 'Paid Amount', type: 'number', aliases: ['المدفوع', 'paid'], example: 570 }
    ]
  },

  // ================= BUYING =================
  {
    key: 'suppliers',
    moduleKey: 'buying',
    labelAr: 'الموردون',
    labelEn: 'Suppliers',
    descAr: 'استيراد وتصدير بيانات الموردين والبيانات الضريبية وشروط الدفع',
    descEn: 'Import and export suppliers, tax registration, and terms',
    sheetNameAr: 'الموردون',
    sheetNameEn: 'Suppliers',
    uniqueField: 'name',
    fields: [
      { key: 'name', labelAr: 'اسم المورد', labelEn: 'Supplier Name', required: true, type: 'string', aliases: ['المورد', 'اسم المورد', 'الاسم', 'supplier', 'vendor', 'name'], example: 'الشركة الدولية للتوريدات' },
      { key: 'groupName', labelAr: 'مجموعة المورد', labelEn: 'Supplier Group', type: 'string', aliases: ['المجموعة', 'تصنيف المورد', 'group', 'category'], example: 'موردو خامات' },
      { key: 'contactPerson', labelAr: 'مسؤول التواصل', labelEn: 'Contact Person', type: 'string', aliases: ['الشخص المسؤول', 'جهة الاتصال', 'contact'], example: 'م. كريم حسن' },
      { key: 'phone', labelAr: 'رقم الهاتف', labelEn: 'Phone', type: 'string', aliases: ['الهاتف', 'الجوال', 'الموبايل', 'phone', 'mobile'], example: '01122334455' },
      { key: 'email', labelAr: 'البريد الإلكتروني', labelEn: 'Email', type: 'string', aliases: ['البريد', 'الإيميل', 'email'], example: 'supply@intl-co.com' },
      { key: 'taxNumber', labelAr: 'الرقم الضريبي', labelEn: 'Tax Number', type: 'string', aliases: ['الرقم الضريبي', 'tax', 'vat', 'taxnumber'], example: '310987654300003' },
      { key: 'address', labelAr: 'العنوان', labelEn: 'Address', type: 'string', aliases: ['العنوان', 'address'], example: 'العاشر من رمضان' },
      { key: 'paymentTerms', labelAr: 'شروط السداد', labelEn: 'Payment Terms', type: 'string', aliases: ['شروط السداد', 'شروط الدفع', 'terms', 'payment terms'], example: 'صافي 30 يوم' }
    ]
  },
  {
    key: 'purchase_orders',
    moduleKey: 'buying',
    labelAr: 'أوامر الشراء',
    labelEn: 'Purchase Orders',
    descAr: 'استيراد وتصدير أوامر الشراء الموجهة للموردين',
    descEn: 'Import and export supplier purchase orders',
    sheetNameAr: 'أوامر الشراء',
    sheetNameEn: 'PurchaseOrders',
    uniqueField: 'number',
    fields: [
      { key: 'number', labelAr: 'رقم أمر الشراء', labelEn: 'PO No.', required: true, type: 'string', aliases: ['رقم الأمر', 'number', 'po'], example: 'PO-2026-201' },
      { key: 'supplierName', labelAr: 'اسم المورد', labelEn: 'Supplier Name', required: true, type: 'string', aliases: ['المورد', 'اسم المورد', 'supplier'], example: 'الشركة الدولية للتوريدات' },
      { key: 'issueDate', labelAr: 'التاريخ', labelEn: 'Date', required: true, type: 'date', aliases: ['التاريخ', 'date', 'issuedate'], example: '2026-03-12' },
      { key: 'dueDate', labelAr: 'تاريخ التوريد المتوقع', labelEn: 'Expected Date', type: 'date', aliases: ['تاريخ التوريد', 'duedate'], example: '2026-03-22' },
      { key: 'itemSku', labelAr: 'كود الصنف', labelEn: 'Item SKU', type: 'string', aliases: ['كود الصنف', 'sku'], example: 'RM-1001' },
      { key: 'description', labelAr: 'الصنف / البيان', labelEn: 'Description', required: true, type: 'string', aliases: ['الصنف', 'الوصف', 'description'], example: 'صفائح ألومنيوم 2 مم' },
      { key: 'quantity', labelAr: 'الكمية', labelEn: 'Qty', required: true, type: 'number', aliases: ['الكمية', 'qty', 'quantity'], example: 50 },
      { key: 'unitPrice', labelAr: 'تكلفة الوحدة', labelEn: 'Unit Cost', required: true, type: 'number', aliases: ['السعر', 'التكلفة', 'unitprice', 'price'], example: 165 },
      { key: 'taxPercent', labelAr: 'الضريبة %', labelEn: 'Tax %', type: 'number', aliases: ['الضريبة', 'tax'], example: 14 }
    ]
  },
  {
    key: 'purchase_invoices',
    moduleKey: 'buying',
    labelAr: 'فواتير المشتريات',
    labelEn: 'Purchase Invoices',
    descAr: 'استيراد وتصدير فواتير المشتريات والموردين والبنود',
    descEn: 'Import and export supplier purchase bills',
    sheetNameAr: 'فواتير المشتريات',
    sheetNameEn: 'PurchaseInvoices',
    uniqueField: 'number',
    fields: [
      { key: 'number', labelAr: 'رقم الفاتورة', labelEn: 'Bill No.', required: true, type: 'string', aliases: ['رقم الفاتورة', 'الفاتورة', 'number', 'bill'], example: 'PINV-2026-301' },
      { key: 'supplierName', labelAr: 'اسم المورد', labelEn: 'Supplier Name', required: true, type: 'string', aliases: ['المورد', 'اسم المورد', 'supplier', 'vendor'], example: 'الشركة الدولية للتوريدات' },
      { key: 'issueDate', labelAr: 'تاريخ الفاتورة', labelEn: 'Issue Date', required: true, type: 'date', aliases: ['التاريخ', 'تاريخ الفاتورة', 'date', 'issuedate'], example: '2026-03-10' },
      { key: 'dueDate', labelAr: 'تاريخ الاستحقاق', labelEn: 'Due Date', type: 'date', aliases: ['تاريخ الاستحقاق', 'duedate'], example: '2026-04-10' },
      { key: 'itemSku', labelAr: 'كود الصنف', labelEn: 'Item SKU', type: 'string', aliases: ['كود الصنف', 'sku'], example: 'RM-1001' },
      { key: 'description', labelAr: 'الصنف / الوصف', labelEn: 'Item / Description', required: true, type: 'string', aliases: ['الصنف', 'الوصف', 'description'], example: 'صفائح ألومنيوم 2 مم' },
      { key: 'quantity', labelAr: 'الكمية', labelEn: 'Qty', required: true, type: 'number', aliases: ['الكمية', 'qty', 'quantity'], example: 100 },
      { key: 'unitPrice', labelAr: 'تكلفة الوحدة', labelEn: 'Unit Cost', required: true, type: 'number', aliases: ['السعر', 'التكلفة', 'سعر الوحدة', 'unitprice', 'price', 'cost'], example: 165 },
      { key: 'taxPercent', labelAr: 'الضريبة %', labelEn: 'Tax %', type: 'number', aliases: ['الضريبة', 'tax'], example: 14 },
      { key: 'amountPaid', labelAr: 'المبلغ المدفوع', labelEn: 'Amount Paid', type: 'number', aliases: ['المدفوع', 'amountpaid', 'paid'], example: 0 }
    ]
  },

  // ================= STOCK =================
  {
    key: 'inventory',
    moduleKey: 'stock',
    labelAr: 'الأصناف والمواد الخام والخدمات',
    labelEn: 'Inventory & Raw Materials',
    descAr: 'استيراد الأصناف المخزنية والمواد الخام والخدمات وأرصدة أول المدة والأسعار',
    descEn: 'Import products, raw materials, services, prices, and stock quantities',
    sheetNameAr: 'الأصناف والمخزون',
    sheetNameEn: 'Inventory',
    uniqueField: 'sku',
    fields: [
      { key: 'sku', labelAr: 'كود الصنف', labelEn: 'Item Code / SKU', required: true, type: 'string', aliases: ['كود الصنف', 'كود', 'رمز الصنف', 'sku', 'code', 'item code', 'item_code'], example: 'RM-1001' },
      { key: 'barcode', labelAr: 'الباركود', labelEn: 'Barcode', type: 'string', aliases: ['الباركود', 'barcode'], example: '6281001009' },
      { key: 'name', labelAr: 'اسم الصنف', labelEn: 'Item Name', required: true, type: 'string', aliases: ['الصنف', 'اسم الصنف', 'الاسم', 'name', 'item', 'item name', 'item_name'], example: 'صفائح ألومنيوم 2 مم' },
      { key: 'type', labelAr: 'النوع (منتج/مادة خام/خدمة)', labelEn: 'Type', type: 'string', aliases: ['نوع الصنف', 'النوع', 'type', 'item type'], example: 'مادة خام' },
      { key: 'category', labelAr: 'المجموعة / التصنيف', labelEn: 'Item Group', type: 'string', aliases: ['المجموعة', 'التصنيف', 'الفئة', 'category', 'group'], example: 'مواد خام' },
      { key: 'unit', labelAr: 'وحدة القياس', labelEn: 'Unit', type: 'string', aliases: ['الوحدة', 'وحدة القياس', 'unit', 'uom'], example: 'كيلو' },
      { key: 'salePrice', labelAr: 'سعر البيع', labelEn: 'Sale Price', type: 'number', aliases: ['سعر البيع', 'السعر', 'sale price', 'saleprice', 'price'], example: 220 },
      { key: 'costPrice', labelAr: 'سعر التكلفة', labelEn: 'Cost Price', type: 'number', aliases: ['التكلفة', 'سعر التكلفة', 'سعر الشراء', 'cost', 'cost price', 'costprice'], example: 165 },
      { key: 'stockQuantity', labelAr: 'الكمية بالمخزون', labelEn: 'Stock Qty', type: 'number', aliases: ['الكمية', 'الرصيد', 'الكمية المتاحة', 'stock', 'qty', 'quantity', 'stockquantity'], example: 500 },
      { key: 'minStockAlert', labelAr: 'حد الطلب الأدنى', labelEn: 'Reorder Level', type: 'number', aliases: ['حد الطلب', 'الحد الأدنى', 'min stock', 'minstockalert'], example: 50 },
      { key: 'warehouseCode', labelAr: 'كود المستودع', labelEn: 'Warehouse Code', type: 'string', aliases: ['المستودع', 'كود المستودع', 'warehouse', 'warehouse code'], example: 'WH-01' }
    ]
  },
  {
    key: 'warehouses',
    moduleKey: 'stock',
    labelAr: 'المستودعات والمخازن',
    labelEn: 'Warehouses',
    descAr: 'استيراد وتصدير المستودعات وأكوادها ومواقعها وأمناء العهدة',
    descEn: 'Import and export warehouse definitions and locations',
    sheetNameAr: 'المستودعات',
    sheetNameEn: 'Warehouses',
    uniqueField: 'code',
    fields: [
      { key: 'code', labelAr: 'كود المستودع', labelEn: 'Warehouse Code', required: true, type: 'string', aliases: ['كود المستودع', 'الكود', 'code'], example: 'WH-RAW' },
      { key: 'name', labelAr: 'اسم المستودع', labelEn: 'Warehouse Name', required: true, type: 'string', aliases: ['اسم المستودع', 'المستودع', 'الاسم', 'name'], example: 'مستودع المواد الخام' },
      { key: 'location', labelAr: 'الموقع / العنوان', labelEn: 'Location', type: 'string', aliases: ['الموقع', 'العنوان', 'location'], example: 'المنطقة الصناعية الثالثة' },
      { key: 'managerName', labelAr: 'أمين المستودع', labelEn: 'Warehouse Manager', type: 'string', aliases: ['أمين المستودع', 'المسؤول', 'manager', 'managername'], example: 'أ. خالد سمير' },
      { key: 'isDefault', labelAr: 'افتراضي (نعم/لا)', labelEn: 'Is Default', type: 'boolean', aliases: ['افتراضي', 'رئيسي', 'isdefault', 'default'], example: 'لا' }
    ]
  },
  {
    key: 'item_prices',
    moduleKey: 'stock',
    labelAr: 'أسعار الأصناف في القوائم',
    labelEn: 'Item Prices',
    descAr: 'رفع وتحديث تسعيرات الأصناف عبر قوائم أسعار البيع والشراء',
    descEn: 'Import item selling and buying rates across price lists',
    sheetNameAr: 'أسعار الأصناف',
    sheetNameEn: 'ItemPrices',
    fields: [
      { key: 'itemSku', labelAr: 'كود الصنف', labelEn: 'Item SKU', required: true, type: 'string', aliases: ['كود الصنف', 'sku', 'item code'], example: 'HW-SRV-200' },
      { key: 'itemName', labelAr: 'اسم الصنف', labelEn: 'Item Name', type: 'string', aliases: ['اسم الصنف', 'item name'], example: 'جهاز خادم محلي مصغر' },
      { key: 'listName', labelAr: 'اسم قائمة الأسعار', labelEn: 'Price List', required: true, type: 'string', aliases: ['قائمة الأسعار', 'القائمة', 'price list', 'listname'], example: 'قائمة أسعار البيع القياسية' },
      { key: 'listType', labelAr: 'نوع القائمة (بيع/شراء)', labelEn: 'List Type', type: 'string', aliases: ['نوع القائمة', 'بيع أو شراء', 'listtype', 'type'], example: 'selling' },
      { key: 'rate', labelAr: 'السعر', labelEn: 'Rate', required: true, type: 'number', aliases: ['السعر', 'القيمة', 'rate', 'price'], example: 7800 }
    ]
  },
  {
    key: 'stock_entries',
    moduleKey: 'stock',
    labelAr: 'قيود وحركات المخزون',
    labelEn: 'Stock Entries',
    descAr: 'استيراد وتصدير حركات الإضافة والصرف والتحويل بين المستودعات',
    descEn: 'Import and export stock receipts, issues, and transfers',
    sheetNameAr: 'حركات المخزون',
    sheetNameEn: 'StockEntries',
    uniqueField: 'entryNumber',
    fields: [
      { key: 'entryNumber', labelAr: 'رقم الحركة', labelEn: 'Entry No.', required: true, type: 'string', aliases: ['رقم الحركة', 'الكود', 'entrynumber'], example: 'SE-2026-101' },
      { key: 'type', labelAr: 'نوع الحركة (receipt/issue/transfer)', labelEn: 'Type', required: true, type: 'string', aliases: ['النوع', 'نوع الحركة', 'type'], example: 'receipt' },
      { key: 'date', labelAr: 'التاريخ', labelEn: 'Date', required: true, type: 'date', aliases: ['التاريخ', 'date'], example: '2026-03-15' },
      { key: 'itemSku', labelAr: 'كود الصنف', labelEn: 'Item SKU', type: 'string', aliases: ['كود الصنف', 'sku'], example: 'RM-1001' },
      { key: 'itemName', labelAr: 'اسم الصنف', labelEn: 'Item Name', required: true, type: 'string', aliases: ['الصنف', 'اسم الصنف', 'itemname'], example: 'صفائح ألومنيوم 2 مم' },
      { key: 'quantity', labelAr: 'الكمية', labelEn: 'Quantity', required: true, type: 'number', aliases: ['الكمية', 'qty'], example: 50 },
      { key: 'unitCost', labelAr: 'تكلفة الوحدة', labelEn: 'Unit Cost', type: 'number', aliases: ['التكلفة', 'سعر التكلفة', 'unitcost'], example: 165 },
      { key: 'sourceWarehouseCode', labelAr: 'كود مستودع المصدر', labelEn: 'Source Warehouse', type: 'string', aliases: ['مستودع المصدر', 'sourcewarehouse'], example: 'WH-01' },
      { key: 'targetWarehouseCode', labelAr: 'كود مستودع الوجهة', labelEn: 'Target Warehouse', type: 'string', aliases: ['مستودع الوجهة', 'targetwarehouse'], example: 'WH-02' },
      { key: 'referenceDoc', labelAr: 'المرجع', labelEn: 'Reference', type: 'string', aliases: ['المرجع', 'reference'], example: 'OPEN-STOCK' },
      { key: 'notes', labelAr: 'ملاحظات', labelEn: 'Notes', type: 'string', aliases: ['ملاحظات', 'notes'], example: '' }
    ]
  },

  // ================= MANUFACTURING =================
  {
    key: 'workstations',
    moduleKey: 'manufacturing',
    labelAr: 'محطات العمل والماكينات',
    labelEn: 'Workstations',
    descAr: 'استيراد وتصدير محطات التشغيل وتكلفة الساعة والطاقة الإنتاجية',
    descEn: 'Import and export manufacturing workstations and hourly rates',
    sheetNameAr: 'محطات العمل',
    sheetNameEn: 'Workstations',
    uniqueField: 'code',
    fields: [
      { key: 'code', labelAr: 'كود المحطة', labelEn: 'Code', required: true, type: 'string', aliases: ['كود المحطة', 'الكود', 'code'], example: 'WS-101' },
      { key: 'nameAr', labelAr: 'اسم المحطة بالعربي', labelEn: 'Name (AR)', required: true, type: 'string', aliases: ['اسم المحطة', 'الاسم', 'namear'], example: 'خط التجميع الرئيسي' },
      { key: 'workstationType', labelAr: 'نوع المحطة', labelEn: 'Type', type: 'string', aliases: ['النوع', 'type'], example: 'تجميع' },
      { key: 'hourRateLabor', labelAr: 'تكلفة العمالة/ساعة', labelEn: 'Labor Rate/hr', type: 'number', aliases: ['أجر العمالة', 'labor'], example: 60 },
      { key: 'hourRateElectricity', labelAr: 'تكلفة الكهرباء/ساعة', labelEn: 'Power Rate/hr', type: 'number', aliases: ['الكهرباء', 'electricity'], example: 25 },
      { key: 'hourRateRent', labelAr: 'تكلفة الإهلاك/ساعة', labelEn: 'Overhead Rate/hr', type: 'number', aliases: ['الإهلاك', 'rent'], example: 35 },
      { key: 'workingHoursPerDay', labelAr: 'ساعات العمل اليومية', labelEn: 'Hours/Day', type: 'number', aliases: ['ساعات العمل', 'hours'], example: 8 },
      { key: 'productionCapacity', labelAr: 'الطاقة الإنتاجية', labelEn: 'Capacity', type: 'number', aliases: ['الطاقة', 'capacity'], example: 50 }
    ]
  },
  {
    key: 'boms',
    moduleKey: 'manufacturing',
    labelAr: 'قوائم المواد (BOM)',
    labelEn: 'Bill of Materials',
    descAr: 'استيراد وتصدير قوائم المواد ومكونات المواد الخام حسب رقم القائمة',
    descEn: 'Import and export BOM recipes grouped by BOM number',
    sheetNameAr: 'قوائم المواد BOM',
    sheetNameEn: 'BOMs',
    uniqueField: 'bomNo',
    fields: [
      { key: 'bomNo', labelAr: 'رقم قائمة المواد', labelEn: 'BOM No.', required: true, type: 'string', aliases: ['رقم القائمة', 'الكود', 'bomno'], example: 'BOM-2026-01' },
      { key: 'itemName', labelAr: 'المنتج النهائي المصنع', labelEn: 'Finished Item', required: true, type: 'string', aliases: ['المنتج النهائي', 'المنتج', 'itemname'], example: 'وحدة خادم مجمعة' },
      { key: 'quantity', labelAr: 'الكمية المنتجة', labelEn: 'Output Qty', type: 'number', aliases: ['الكمية المنتجة', 'quantity'], example: 1 },
      { key: 'uom', labelAr: 'وحدة القياس', labelEn: 'UOM', type: 'string', aliases: ['الوحدة', 'uom'], example: 'قطعة' },
      { key: 'operatingCost', labelAr: 'تكلفة التشغيل', labelEn: 'Operating Cost', type: 'number', aliases: ['تكلفة التشغيل', 'operatingcost'], example: 200 },
      { key: 'rawMaterialSku', labelAr: 'كود المادة الخام', labelEn: 'Raw Material SKU', type: 'string', aliases: ['كود الخام', 'كود المادة الخام', 'rawsku'], example: 'RM-1001' },
      { key: 'rawMaterialName', labelAr: 'اسم المادة الخام', labelEn: 'Raw Material Name', required: true, type: 'string', aliases: ['المادة الخام', 'اسم الخام', 'rawname'], example: 'صفائح ألومنيوم 2 مم' },
      { key: 'rawQty', labelAr: 'كمية المادة الخام', labelEn: 'Raw Qty', required: true, type: 'number', aliases: ['كمية الخام', 'rawqty'], example: 2 },
      { key: 'rawUom', labelAr: 'وحدة الخام', labelEn: 'Raw UOM', type: 'string', aliases: ['وحدة الخام', 'rawuom'], example: 'كيلو' },
      { key: 'rawRate', labelAr: 'تكلفة وحدة الخام', labelEn: 'Raw Unit Cost', type: 'number', aliases: ['سعر الخام', 'تكلفة الخام', 'rawrate'], example: 165 }
    ]
  },
  {
    key: 'work_orders',
    moduleKey: 'manufacturing',
    labelAr: 'أوامر التصنيع',
    labelEn: 'Work Orders',
    descAr: 'استيراد وتصدير أوامر التشغيل والإنتاج وحالات التنفيذ',
    descEn: 'Import and export manufacturing work orders',
    sheetNameAr: 'أوامر التصنيع',
    sheetNameEn: 'WorkOrders',
    uniqueField: 'workOrderNo',
    fields: [
      { key: 'workOrderNo', labelAr: 'رقم أمر التصنيع', labelEn: 'Work Order No.', required: true, type: 'string', aliases: ['رقم الأمر', 'workorderno'], example: 'WO-2026-01' },
      { key: 'productionItemName', labelAr: 'اسم المنتج المراد تصنيعه', labelEn: 'Item to Manufacture', required: true, type: 'string', aliases: ['المنتج', 'اسم المنتج', 'productionitem'], example: 'وحدة خادم مجمعة' },
      { key: 'bomNo', labelAr: 'رقم قائمة المواد (BOM)', labelEn: 'BOM No.', type: 'string', aliases: ['رقم القائمة', 'bomno'], example: 'BOM-2026-01' },
      { key: 'qtyToManufacture', labelAr: 'الكمية المطلوبة', labelEn: 'Qty to Manufacture', required: true, type: 'number', aliases: ['الكمية', 'qty'], example: 10 },
      { key: 'producedQty', labelAr: 'الكمية المنتجة', labelEn: 'Produced Qty', type: 'number', aliases: ['المنتج فعليا', 'producedqty'], example: 0 },
      { key: 'plannedStartDate', labelAr: 'تاريخ البدء المخطط', labelEn: 'Start Date', type: 'date', aliases: ['تاريخ البدء', 'startdate'], example: '2026-03-15' },
      { key: 'expectedDeliveryDate', labelAr: 'تاريخ التسليم المتوقع', labelEn: 'Delivery Date', type: 'date', aliases: ['تاريخ التسليم', 'deliverydate'], example: '2026-03-20' },
      { key: 'estimatedCost', labelAr: 'التكلفة التقديرية', labelEn: 'Estimated Cost', type: 'number', aliases: ['التكلفة', 'estimatedcost'], example: 5300 },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', type: 'string', aliases: ['الحالة', 'status'], example: 'not_started' }
    ]
  },
  {
    key: 'job_cards',
    moduleKey: 'manufacturing',
    labelAr: 'بطاقات العمل التشغيلية',
    labelEn: 'Job Cards',
    descAr: 'استيراد وتصدير بطاقات عمليات التصنيع والوقت المستغرق',
    descEn: 'Import and export manufacturing job cards and time logs',
    sheetNameAr: 'بطاقات العمل',
    sheetNameEn: 'JobCards',
    uniqueField: 'jobCardNo',
    fields: [
      { key: 'jobCardNo', labelAr: 'رقم البطاقة', labelEn: 'Job Card No.', required: true, type: 'string', aliases: ['رقم البطاقة', 'jobcardno'], example: 'JC-2026-01' },
      { key: 'workOrderNo', labelAr: 'رقم أمر التصنيع', labelEn: 'Work Order No.', type: 'string', aliases: ['أمر التصنيع', 'workorderno'], example: 'WO-2026-01' },
      { key: 'operationName', labelAr: 'اسم العملية', labelEn: 'Operation', required: true, type: 'string', aliases: ['العملية', 'operation'], example: 'التجميع والفحص' },
      { key: 'workstationName', labelAr: 'محطة العمل', labelEn: 'Workstation', type: 'string', aliases: ['محطة العمل', 'workstation'], example: 'خط التجميع الرئيسي' },
      { key: 'employeeName', labelAr: 'العامل / الفني', labelEn: 'Employee', type: 'string', aliases: ['الموظف', 'الفني', 'employee'], example: 'محمد عبد الرحمن' },
      { key: 'forQuantity', labelAr: 'الكمية المستهدفة', labelEn: 'For Qty', type: 'number', aliases: ['الكمية', 'forqty'], example: 10 },
      { key: 'completedQuantity', labelAr: 'الكمية المنجزة', labelEn: 'Completed Qty', type: 'number', aliases: ['المنجز', 'completedqty'], example: 10 },
      { key: 'timeSpentMinutes', labelAr: 'الوقت المستغرق (دقائق)', labelEn: 'Time (Min)', type: 'number', aliases: ['الوقت', 'minutes'], example: 120 },
      { key: 'postingDate', labelAr: 'التاريخ', labelEn: 'Date', type: 'date', aliases: ['التاريخ', 'date'], example: '2026-03-16' },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', type: 'string', aliases: ['الحالة', 'status'], example: 'completed' }
    ]
  },

  // ================= CRM =================
  {
    key: 'crm_leads',
    moduleKey: 'crm',
    labelAr: 'العملاء المحتملون (Leads)',
    labelEn: 'CRM Leads',
    descAr: 'استيراد وتصدير العملاء المحتملين ومصادرهم وقيمهم التقديرية',
    descEn: 'Import and export sales leads and contact details',
    sheetNameAr: 'العملاء المحتملون',
    sheetNameEn: 'CrmLeads',
    uniqueField: 'leadNo',
    fields: [
      { key: 'leadNo', labelAr: 'رقم السجل', labelEn: 'Lead No.', required: true, type: 'string', aliases: ['رقم السجل', 'الكود', 'leadno'], example: 'LEAD-2026-01' },
      { key: 'leadName', labelAr: 'اسم العميل المحتمل', labelEn: 'Lead Name', required: true, type: 'string', aliases: ['الاسم', 'اسم العميل', 'leadname'], example: 'م. عمر الشريف' },
      { key: 'companyName', labelAr: 'اسم الشركة', labelEn: 'Company', type: 'string', aliases: ['الشركة', 'company'], example: 'شركة النخبة للتطوير' },
      { key: 'phone', labelAr: 'الهاتف', labelEn: 'Phone', type: 'string', aliases: ['الهاتف', 'الجوال', 'phone'], example: '01011223344' },
      { key: 'email', labelAr: 'البريد الإلكتروني', labelEn: 'Email', type: 'string', aliases: ['البريد', 'email'], example: 'omar@elite-dev.com' },
      { key: 'source', labelAr: 'المصدر', labelEn: 'Source', type: 'string', aliases: ['المصدر', 'source'], example: 'website' },
      { key: 'estimatedValue', labelAr: 'القيمة المتوقعة', labelEn: 'Est. Value', type: 'number', aliases: ['القيمة', 'estimatedvalue'], example: 75000 },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', type: 'string', aliases: ['الحالة', 'status'], example: 'open' }
    ]
  },
  {
    key: 'crm_opportunities',
    moduleKey: 'crm',
    labelAr: 'الفرص البيعية',
    labelEn: 'CRM Opportunities',
    descAr: 'استيراد وتصدير الصفقات والفرص البيعية ومراحل الإغلاق',
    descEn: 'Import and export sales pipeline opportunities',
    sheetNameAr: 'الفرص البيعية',
    sheetNameEn: 'CrmOpportunities',
    uniqueField: 'opportunityNo',
    fields: [
      { key: 'opportunityNo', labelAr: 'رقم الفرصة', labelEn: 'Opportunity No.', required: true, type: 'string', aliases: ['رقم الفرصة', 'opportunityno'], example: 'OPP-2026-01' },
      { key: 'title', labelAr: 'عنوان الفرصة', labelEn: 'Title', required: true, type: 'string', aliases: ['العنوان', 'اسم الفرصة', 'title'], example: 'توريد أجهزة شبكات وخوادم' },
      { key: 'partyName', labelAr: 'العميل / الجهة', labelEn: 'Party Name', required: true, type: 'string', aliases: ['العميل', 'الجهة', 'party'], example: 'شركة النخبة للتطوير' },
      { key: 'stage', labelAr: 'المرحلة البيعية', labelEn: 'Stage', type: 'string', aliases: ['المرحلة', 'stage'], example: 'proposal' },
      { key: 'probability', labelAr: 'نسبة الاحتمالية %', labelEn: 'Probability %', type: 'number', aliases: ['الاحتمالية', 'probability'], example: 70 },
      { key: 'opportunityAmount', labelAr: 'قيمة الفرصة', labelEn: 'Amount', type: 'number', aliases: ['القيمة', 'amount'], example: 120000 },
      { key: 'expectedClosingDate', labelAr: 'تاريخ الإغلاق المتوقع', labelEn: 'Expected Closing', type: 'date', aliases: ['تاريخ الإغلاق', 'closingdate'], example: '2026-04-15' }
    ]
  },
  {
    key: 'crm_campaigns',
    moduleKey: 'crm',
    labelAr: 'الحملات التسويقية',
    labelEn: 'CRM Campaigns',
    descAr: 'استيراد وتصدير الحملات التسويقية وميزانياتها وعوائدها',
    descEn: 'Import and export marketing campaigns and budgets',
    sheetNameAr: 'الحملات التسويقية',
    sheetNameEn: 'CrmCampaigns',
    uniqueField: 'code',
    fields: [
      { key: 'code', labelAr: 'كود الحملة', labelEn: 'Campaign Code', required: true, type: 'string', aliases: ['كود الحملة', 'الكود', 'code'], example: 'CMP-2026-Q1' },
      { key: 'name', labelAr: 'اسم الحملة', labelEn: 'Campaign Name', required: true, type: 'string', aliases: ['اسم الحملة', 'الاسم', 'name'], example: 'حملة إطلاق النظام السحابي' },
      { key: 'channel', labelAr: 'القناة التسويقية', labelEn: 'Channel', type: 'string', aliases: ['القناة', 'channel'], example: 'منصات التواصل والإعلانات الرقمية' },
      { key: 'startDate', labelAr: 'تاريخ البدء', labelEn: 'Start Date', type: 'date', aliases: ['تاريخ البدء', 'startdate'], example: '2026-01-01' },
      { key: 'budget', labelAr: 'الميزانية', labelEn: 'Budget', type: 'number', aliases: ['الميزانية', 'budget'], example: 35000 },
      { key: 'expectedRevenue', labelAr: 'العائد المتوقع', labelEn: 'Expected Revenue', type: 'number', aliases: ['العائد المتوقع', 'revenue'], example: 250000 },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', type: 'string', aliases: ['الحالة', 'status'], example: 'active' }
    ]
  },

  // ================= PROJECTS =================
  {
    key: 'projects',
    moduleKey: 'projects',
    labelAr: 'المشاريع',
    labelEn: 'Projects',
    descAr: 'استيراد وتصدير المشاريع وميزانياتها ومواعيدها والعملاء المرتبطين',
    descEn: 'Import and export project portfolios, clients, and budgets',
    sheetNameAr: 'المشاريع',
    sheetNameEn: 'Projects',
    uniqueField: 'name',
    fields: [
      { key: 'name', labelAr: 'اسم المشروع', labelEn: 'Project Name', required: true, type: 'string', aliases: ['المشروع', 'اسم المشروع', 'الاسم', 'name', 'project'], example: 'تطوير خط الإنتاج الثاني' },
      { key: 'clientName', labelAr: 'اسم العميل', labelEn: 'Client Name', type: 'string', aliases: ['العميل', 'اسم العميل', 'client', 'clientname'], example: 'مجموعة المدى للمقاولات والتطوير' },
      { key: 'startDate', labelAr: 'تاريخ البدء', labelEn: 'Start Date', type: 'date', aliases: ['تاريخ البدء', 'البداية', 'startdate'], example: '2026-02-01' },
      { key: 'deadline', labelAr: 'تاريخ الانتهاء', labelEn: 'Deadline', type: 'date', aliases: ['تاريخ الانتهاء', 'النهاية', 'deadline', 'enddate'], example: '2026-09-30' },
      { key: 'budget', labelAr: 'الميزانية', labelEn: 'Budget', type: 'number', aliases: ['الميزانية', 'القيمة', 'budget'], example: 450000 },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', type: 'string', aliases: ['الحالة', 'status'], example: 'in_progress' }
    ]
  },
  {
    key: 'contracts',
    moduleKey: 'projects',
    labelAr: 'العقود والاتفاقيات',
    labelEn: 'Contracts',
    descAr: 'استيراد وتصدير عقود المشاريع والعملاء والقيم المالية',
    descEn: 'Import and export project contracts and terms',
    sheetNameAr: 'العقود',
    sheetNameEn: 'Contracts',
    uniqueField: 'contractNumber',
    fields: [
      { key: 'contractNumber', labelAr: 'رقم العقد', labelEn: 'Contract No.', required: true, type: 'string', aliases: ['رقم العقد', 'contractnumber'], example: 'CNT-2026-01' },
      { key: 'title', labelAr: 'موضوع العقد', labelEn: 'Title', required: true, type: 'string', aliases: ['العنوان', 'موضوع العقد', 'title'], example: 'عقد تنفيذ أعمال كهروميكانيك' },
      { key: 'projectName', labelAr: 'اسم المشروع', labelEn: 'Project', type: 'string', aliases: ['المشروع', 'project'], example: 'تطوير خط الإنتاج الثاني' },
      { key: 'clientName', labelAr: 'اسم العميل', labelEn: 'Customer', required: true, type: 'string', aliases: ['العميل', 'client'], example: 'شركة الأمل للتجارة' },
      { key: 'totalAmount', labelAr: 'قيمة العقد', labelEn: 'Total Amount', required: true, type: 'number', aliases: ['القيمة', 'totalamount', 'amount'], example: 350000 },
      { key: 'startDate', labelAr: 'تاريخ البداية', labelEn: 'Start Date', type: 'date', aliases: ['تاريخ البداية', 'startdate'], example: '2026-02-01' },
      { key: 'endDate', labelAr: 'تاريخ النهاية', labelEn: 'End Date', type: 'date', aliases: ['تاريخ النهاية', 'enddate'], example: '2026-12-31' },
      { key: 'paymentTerms', labelAr: 'شروط الدفع', labelEn: 'Payment Terms', type: 'string', aliases: ['شروط الدفع', 'paymentterms'], example: 'دفعة مقدمة 30% والباقي مستخلصات' },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', type: 'string', aliases: ['الحالة', 'status'], example: 'active' }
    ]
  },
  {
    key: 'project_tasks',
    moduleKey: 'projects',
    labelAr: 'مهام المشاريع',
    labelEn: 'Project Tasks',
    descAr: 'استيراد وتصدير المهام الميدانية والإدارية للمشاريع والمكلفين بها',
    descEn: 'Import and export project tasks and assignees',
    sheetNameAr: 'مهام المشاريع',
    sheetNameEn: 'ProjectTasks',
    uniqueField: 'taskNumber',
    fields: [
      { key: 'taskNumber', labelAr: 'رقم المهمة', labelEn: 'Task No.', required: true, type: 'string', aliases: ['رقم المهمة', 'tasknumber'], example: 'TSK-2026-01' },
      { key: 'title', labelAr: 'عنوان المهمة', labelEn: 'Title', required: true, type: 'string', aliases: ['العنوان', 'المهمة', 'title'], example: 'معاينة الموقع الهندسي' },
      { key: 'projectName', labelAr: 'المشروع', labelEn: 'Project', type: 'string', aliases: ['المشروع', 'project'], example: 'تطوير خط الإنتاج الثاني' },
      { key: 'employeeName', labelAr: 'الموظف المكلف', labelEn: 'Assigned To', required: true, type: 'string', aliases: ['الموظف', 'المكلف', 'employee'], example: 'محمد عبد الرحمن' },
      { key: 'taskType', labelAr: 'نوع المهمة', labelEn: 'Task Type', type: 'string', aliases: ['النوع', 'tasktype'], example: 'site_visit' },
      { key: 'priority', labelAr: 'الأولوية', labelEn: 'Priority', type: 'string', aliases: ['الأولوية', 'priority'], example: 'high' },
      { key: 'dueDate', labelAr: 'تاريخ الاستحقاق', labelEn: 'Due Date', type: 'date', aliases: ['تاريخ الاستحقاق', 'duedate'], example: '2026-03-25' },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', type: 'string', aliases: ['الحالة', 'status'], example: 'pending' }
    ]
  },

  // ================= HR =================
  {
    key: 'employees',
    moduleKey: 'hr',
    labelAr: 'الموظفون',
    labelEn: 'Employees',
    descAr: 'استيراد بيانات الموظفين والوظائف والأقسام والرواتب الأساسية',
    descEn: 'Import employee records, departments, salaries, and contacts',
    sheetNameAr: 'الموظفون',
    sheetNameEn: 'Employees',
    uniqueField: 'name',
    fields: [
      { key: 'name', labelAr: 'اسم الموظف', labelEn: 'Employee Name', required: true, type: 'string', aliases: ['الموظف', 'اسم الموظف', 'الاسم', 'name', 'employee'], example: 'محمد عبد الرحمن' },
      { key: 'position', labelAr: 'المسمى الوظيفي', labelEn: 'Position', required: true, type: 'string', aliases: ['الوظيفة', 'المسمى', 'position', 'title'], example: 'مهندس جودة' },
      { key: 'department', labelAr: 'القسم', labelEn: 'Department', type: 'string', aliases: ['القسم', 'الإدارة', 'department'], example: 'الإنتاج والجودة' },
      { key: 'phone', labelAr: 'رقم الهاتف', labelEn: 'Phone', type: 'string', aliases: ['الهاتف', 'الجوال', 'phone'], example: '01099887766' },
      { key: 'email', labelAr: 'البريد الإلكتروني', labelEn: 'Email', type: 'string', aliases: ['البريد', 'email'], example: 'm.abdelrahman@erpclick.eg' },
      { key: 'salary', labelAr: 'الراتب الأساسي', labelEn: 'Base Salary', required: true, type: 'number', aliases: ['الراتب', 'الراتب الأساسي', 'salary'], example: 14500 },
      { key: 'joinDate', labelAr: 'تاريخ التعيين', labelEn: 'Join Date', type: 'date', aliases: ['تاريخ التعيين', 'joindate', 'date'], example: '2026-01-01' }
    ]
  },
  {
    key: 'hr_attendance',
    moduleKey: 'hr',
    labelAr: 'سجل الحضور والانصراف',
    labelEn: 'Attendance Records',
    descAr: 'استيراد وتصدير سجلات الحضور والانصراف وساعات العمل اليومية',
    descEn: 'Import and export daily employee attendance logs',
    sheetNameAr: 'الحضور والانصراف',
    sheetNameEn: 'Attendance',
    fields: [
      { key: 'date', labelAr: 'التاريخ', labelEn: 'Date', required: true, type: 'date', aliases: ['التاريخ', 'date'], example: '2026-03-15' },
      { key: 'employeeName', labelAr: 'اسم الموظف', labelEn: 'Employee Name', required: true, type: 'string', aliases: ['الموظف', 'اسم الموظف', 'employee'], example: 'محمد عبد الرحمن' },
      { key: 'department', labelAr: 'القسم', labelEn: 'Department', type: 'string', aliases: ['القسم', 'department'], example: 'الإنتاج والجودة' },
      { key: 'status', labelAr: 'الحالة (present/absent/leave/remote)', labelEn: 'Status', required: true, type: 'string', aliases: ['الحالة', 'status'], example: 'present' },
      { key: 'checkIn', labelAr: 'وقت الحضور', labelEn: 'Check In', type: 'string', aliases: ['الحضور', 'وقت الحضور', 'checkin'], example: '09:00' },
      { key: 'checkOut', labelAr: 'وقت الانصراف', labelEn: 'Check Out', type: 'string', aliases: ['الانصراف', 'وقت الانصراف', 'checkout'], example: '17:00' },
      { key: 'workingHours', labelAr: 'ساعات العمل', labelEn: 'Working Hours', type: 'number', aliases: ['ساعات العمل', 'hours'], example: 8 }
    ]
  },

  // ================= PAYROLL =================
  {
    key: 'salary_slips',
    moduleKey: 'payroll',
    labelAr: 'قسائم ومسيرات الرواتب',
    labelEn: 'Salary Slips',
    descAr: 'استيراد وتصدير قسائم رواتب الموظفين والاستحقاقات والاستقطاعات الشهرية',
    descEn: 'Import and export employee monthly salary slips',
    sheetNameAr: 'مسيرات الرواتب',
    sheetNameEn: 'SalarySlips',
    uniqueField: 'slipNumber',
    fields: [
      { key: 'slipNumber', labelAr: 'رقم القسيمة', labelEn: 'Slip No.', required: true, type: 'string', aliases: ['رقم القسيمة', 'slipnumber'], example: 'SAL-2026-03-01' },
      { key: 'employeeName', labelAr: 'اسم الموظف', labelEn: 'Employee Name', required: true, type: 'string', aliases: ['الموظف', 'اسم الموظف', 'employee'], example: 'محمد عبد الرحمن' },
      { key: 'monthKey', labelAr: 'الشهر (YYYY-MM)', labelEn: 'Month Key', required: true, type: 'string', aliases: ['الشهر', 'monthkey', 'month'], example: '2026-03' },
      { key: 'basicSalary', labelAr: 'الراتب الأساسي', labelEn: 'Basic Salary', required: true, type: 'number', aliases: ['الأساسي', 'الراتب', 'basicsalary'], example: 14500 },
      { key: 'housingAllowance', labelAr: 'بدل السكن', labelEn: 'Housing Allowance', type: 'number', aliases: ['بدل السكن', 'housing'], example: 2000 },
      { key: 'transportAllowance', labelAr: 'بدل الانتقال', labelEn: 'Transport Allowance', type: 'number', aliases: ['بدل الانتقال', 'transport'], example: 1000 },
      { key: 'bonusesAmount', labelAr: 'المكافآت', labelEn: 'Bonuses', type: 'number', aliases: ['المكافآت', 'bonuses'], example: 500 },
      { key: 'totalDeductions', labelAr: 'إجمالي الاستقطاعات', labelEn: 'Total Deductions', type: 'number', aliases: ['الاستقطاعات', 'الخصومات', 'deductions'], example: 0 },
      { key: 'netSalary', labelAr: 'صافي الراتب', labelEn: 'Net Salary', type: 'number', aliases: ['الصافي', 'صافي الراتب', 'netsalary'], example: 18000 },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', type: 'string', aliases: ['الحالة', 'status'], example: 'approved' }
    ]
  },

  // ================= MAINTENANCE =================
  {
    key: 'maintenance_schedules',
    moduleKey: 'maintenance',
    labelAr: 'جداول الصيانة الوقائية',
    labelEn: 'Maintenance Schedules',
    descAr: 'استيراد وتصدير خطط وجداول الصيانة الدورية للأصول والعملاء',
    descEn: 'Import and export preventive maintenance schedules',
    sheetNameAr: 'جداول الصيانة',
    sheetNameEn: 'MaintenanceSchedules',
    uniqueField: 'scheduleNo',
    fields: [
      { key: 'scheduleNo', labelAr: 'رقم الجدول', labelEn: 'Schedule No.', required: true, type: 'string', aliases: ['رقم الجدول', 'scheduleno'], example: 'MSCH-2026-01' },
      { key: 'title', labelAr: 'عنوان الصيانة', labelEn: 'Title', required: true, type: 'string', aliases: ['العنوان', 'title'], example: 'صيانة دورية لخط الإنتاج' },
      { key: 'assetName', labelAr: 'الأصل / الجهاز', labelEn: 'Asset / Equipment', required: true, type: 'string', aliases: ['الأصل', 'الجهاز', 'asset'], example: 'ماكينة قص ليزر CNC' },
      { key: 'maintenanceType', labelAr: 'نوع الصيانة', labelEn: 'Type', type: 'string', aliases: ['النوع', 'type'], example: 'preventive' },
      { key: 'periodicity', labelAr: 'الدورية', labelEn: 'Periodicity', type: 'string', aliases: ['الدورية', 'periodicity'], example: 'monthly' },
      { key: 'startDate', labelAr: 'تاريخ البدء', labelEn: 'Start Date', type: 'date', aliases: ['تاريخ البدء', 'startdate'], example: '2026-03-01' },
      { key: 'nextDueDate', labelAr: 'الموعد القادم', labelEn: 'Next Due Date', type: 'date', aliases: ['الموعد القادم', 'nextduedate'], example: '2026-04-01' },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', type: 'string', aliases: ['الحالة', 'status'], example: 'active' }
    ]
  },
  {
    key: 'maintenance_visits',
    moduleKey: 'maintenance',
    labelAr: 'زيارات الصيانة الميدانية',
    labelEn: 'Maintenance Visits',
    descAr: 'استيراد وتصدير زيارات الفنيين وتكلفة قطع الغيار والعمل',
    descEn: 'Import and export technician maintenance visits and costs',
    sheetNameAr: 'زيارات الصيانة',
    sheetNameEn: 'MaintenanceVisits',
    uniqueField: 'visitNo',
    fields: [
      { key: 'visitNo', labelAr: 'رقم الزيارة', labelEn: 'Visit No.', required: true, type: 'string', aliases: ['رقم الزيارة', 'visitno'], example: 'MVST-2026-01' },
      { key: 'assetName', labelAr: 'الأصل / الجهاز', labelEn: 'Asset', required: true, type: 'string', aliases: ['الأصل', 'الجهاز', 'asset'], example: 'ماكينة قص ليزر CNC' },
      { key: 'visitDate', labelAr: 'تاريخ الزيارة', labelEn: 'Visit Date', required: true, type: 'date', aliases: ['التاريخ', 'تاريخ الزيارة', 'visitdate'], example: '2026-03-15' },
      { key: 'technicianName', labelAr: 'الفني المسؤول', labelEn: 'Technician', type: 'string', aliases: ['الفني', 'technician'], example: 'م. سامي علي' },
      { key: 'workPerformed', labelAr: 'الأعمال المنفذة', labelEn: 'Work Performed', type: 'string', aliases: ['الأعمال', 'workperformed'], example: 'فحص وضبط العدسات والتبريد' },
      { key: 'sparePartsCost', labelAr: 'تكلفة قطع الغيار', labelEn: 'Parts Cost', type: 'number', aliases: ['قطع الغيار', 'spareparts'], example: 850 },
      { key: 'laborCost', labelAr: 'تكلفة العمالة', labelEn: 'Labor Cost', type: 'number', aliases: ['العمالة', 'laborcost'], example: 350 },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', type: 'string', aliases: ['الحالة', 'status'], example: 'completed' }
    ]
  },
  {
    key: 'maintenance_issues',
    moduleKey: 'maintenance',
    labelAr: 'بلاغات الأعطال والضمان',
    labelEn: 'Issue Tickets',
    descAr: 'استيراد وتصدير تذاكر الأعطال وحالة الضمان والإصلاح',
    descEn: 'Import and export maintenance issue tickets and warranty status',
    sheetNameAr: 'بلاغات الأعطال',
    sheetNameEn: 'MaintenanceIssues',
    uniqueField: 'issueNo',
    fields: [
      { key: 'issueNo', labelAr: 'رقم البلاغ', labelEn: 'Ticket No.', required: true, type: 'string', aliases: ['رقم البلاغ', 'issueno'], example: 'ISS-2026-01' },
      { key: 'subject', labelAr: 'عنوان العطل', labelEn: 'Subject', required: true, type: 'string', aliases: ['العنوان', 'الوصف', 'subject'], example: 'انخفاض ضغط وحدة التبريد' },
      { key: 'assetName', labelAr: 'الأصل / المعدة', labelEn: 'Asset', required: true, type: 'string', aliases: ['الأصل', 'asset'], example: 'ماكينة قص ليزر CNC' },
      { key: 'reportedBy', labelAr: 'المبلّغ', labelEn: 'Reported By', type: 'string', aliases: ['المبلغ', 'reportedby'], example: 'مشرف الصالة' },
      { key: 'reportedDate', labelAr: 'تاريخ البلاغ', labelEn: 'Reported Date', type: 'date', aliases: ['التاريخ', 'reporteddate'], example: '2026-03-14' },
      { key: 'priority', labelAr: 'الأولوية', labelEn: 'Priority', type: 'string', aliases: ['الأولوية', 'priority'], example: 'high' },
      { key: 'warrantyStatus', labelAr: 'حالة الضمان', labelEn: 'Warranty', type: 'string', aliases: ['الضمان', 'warranty'], example: 'under_warranty' },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', type: 'string', aliases: ['الحالة', 'status'], example: 'open' }
    ]
  },

  // ================= HEALTHCARE & RECEPTION =================
  {
    key: 'medical_departments',
    moduleKey: 'healthcare',
    labelAr: 'الأقسام الطبية والتخصصات',
    labelEn: 'Medical Departments',
    descAr: 'استيراد وتصدير الأقسام الطبية بالمركز أو المستشفى',
    descEn: 'Import and export clinical medical departments',
    sheetNameAr: 'الأقسام الطبية',
    sheetNameEn: 'MedicalDepartments',
    uniqueField: 'name',
    fields: [
      { key: 'name', labelAr: 'اسم القسم الطبي', labelEn: 'Department Name', required: true, type: 'string', aliases: ['القسم', 'اسم القسم', 'name'], example: 'الباطنة والقلب' },
      { key: 'nameEn', labelAr: 'الاسم بالإنجليزي', labelEn: 'Name (EN)', type: 'string', aliases: ['nameen'], example: 'Internal Medicine & Cardiology' },
      { key: 'description', labelAr: 'الوصف', labelEn: 'Description', type: 'string', aliases: ['الوصف', 'description'], example: 'عيادات الباطنة ومتابعة أمراض القلب' },
      { key: 'isActive', labelAr: 'نشط (نعم/لا)', labelEn: 'Active', type: 'boolean', aliases: ['نشط', 'isactive'], example: 'نعم' }
    ]
  },
  {
    key: 'healthcare_service_units',
    moduleKey: 'healthcare',
    labelAr: 'العيادات ووحدات الخدمة الطبية',
    labelEn: 'Healthcare Service Units',
    descAr: 'استيراد وتصدير العيادات والمعامل وغرف الفحص ونسب خصومات العاملين',
    descEn: 'Import and export clinics, labs, service units, and staff discounts',
    sheetNameAr: 'وحدات الخدمة الطبية',
    sheetNameEn: 'HealthcareUnits',
    uniqueField: 'name',
    fields: [
      { key: 'name', labelAr: 'اسم الوحدة / العيادة', labelEn: 'Unit Name', required: true, type: 'string', aliases: ['الوحدة', 'العيادة', 'اسم الوحدة', 'name'], example: 'عيادة الباطنة 1' },
      { key: 'departmentName', labelAr: 'القسم الطبي', labelEn: 'Department', type: 'string', aliases: ['القسم', 'department'], example: 'الباطنة والقلب' },
      { key: 'allowAppointments', labelAr: 'تسمح بالحجز (نعم/لا)', labelEn: 'Allow Appointments', type: 'boolean', aliases: ['حجز', 'allowappointments'], example: 'نعم' },
      { key: 'staffDiscountPercent', labelAr: 'خصم العاملين %', labelEn: 'Staff Discount %', type: 'number', aliases: ['خصم العاملين', 'staffdiscount'], example: 25 },
      { key: 'staffChildrenDiscountPercent', labelAr: 'خصم أقارب العاملين %', labelEn: 'Relatives Discount %', type: 'number', aliases: ['خصم الأقارب', 'relativesdiscount'], example: 15 },
      { key: 'isActive', labelAr: 'نشط (نعم/لا)', labelEn: 'Active', type: 'boolean', aliases: ['نشط', 'isactive'], example: 'نعم' }
    ]
  },
  {
    key: 'appointment_types',
    moduleKey: 'healthcare',
    labelAr: 'الخدمات الطبية وأنواع المواعيد',
    labelEn: 'Appointment Types & Services',
    descAr: 'استيراد وتصدير الكشوفات والخدمات الطبية وأسعارها ومدتها',
    descEn: 'Import and export medical consultation types and rates',
    sheetNameAr: 'الخدمات الطبية',
    sheetNameEn: 'MedicalServices',
    uniqueField: 'name',
    fields: [
      { key: 'name', labelAr: 'اسم الخدمة / نوع الكشف', labelEn: 'Service / Appointment Type', required: true, type: 'string', aliases: ['الخدمة', 'اسم الخدمة', 'الاسم', 'name'], example: 'كشف استشاري باطنة' },
      { key: 'allowBookingFor', labelAr: 'الحجز على (Service Unit/Department/Practitioner)', labelEn: 'Book For', type: 'string', aliases: ['نطاق الحجز', 'allowbookingfor'], example: 'Practitioner' },
      { key: 'defaultDuration', labelAr: 'المدة الافتراضية (دقائق)', labelEn: 'Duration (Min)', type: 'number', aliases: ['المدة', 'duration'], example: 20 },
      { key: 'rate', labelAr: 'سعر الخدمة', labelEn: 'Service Rate', required: true, type: 'number', aliases: ['السعر', 'التعريفة', 'rate', 'price'], example: 350 },
      { key: 'isActive', labelAr: 'نشط (نعم/لا)', labelEn: 'Active', type: 'boolean', aliases: ['نشط', 'isactive'], example: 'نعم' }
    ]
  },
  {
    key: 'healthcare_practitioners',
    moduleKey: 'healthcare',
    labelAr: 'الأطباء والممارسون',
    labelEn: 'Healthcare Practitioners',
    descAr: 'استيراد وتصدير قائمة الأطباء والتخصصات ورسوم الكشف وأرقام التواصل',
    descEn: 'Import and export doctors, departments, and consultation fees',
    sheetNameAr: 'الأطباء',
    sheetNameEn: 'Practitioners',
    uniqueField: 'practitionerName',
    fields: [
      { key: 'practitionerName', labelAr: 'اسم الطبيب', labelEn: 'Doctor Name', required: true, type: 'string', aliases: ['الطبيب', 'اسم الطبيب', 'الاسم', 'practitionername', 'name'], example: 'د. أحمد محمود الشاذلي' },
      { key: 'departmentName', labelAr: 'القسم الطبي', labelEn: 'Department', type: 'string', aliases: ['القسم', 'التخصص', 'department'], example: 'الباطنة والقلب' },
      { key: 'mobile', labelAr: 'رقم الموبايل', labelEn: 'Mobile', type: 'string', aliases: ['الموبايل', 'الهاتف', 'mobile', 'phone'], example: '01005544332' },
      { key: 'opConsultingCharge', labelAr: 'رسوم الكشف', labelEn: 'Consultation Fee', type: 'number', aliases: ['الكشف', 'رسوم الكشف', 'charge', 'fee'], example: 350 },
      { key: 'status', labelAr: 'الحالة (Active/Inactive)', labelEn: 'Status', type: 'string', aliases: ['الحالة', 'status'], example: 'Active' }
    ]
  },
  {
    key: 'patients',
    moduleKey: 'healthcare',
    labelAr: 'سجل المرضى',
    labelEn: 'Patients',
    descAr: 'استيراد وتصدير ملفات المرضى وأرقام الموبايل والعناوين والفئة',
    descEn: 'Import and export patient profiles, contacts, and categories',
    sheetNameAr: 'المرضى',
    sheetNameEn: 'Patients',
    uniqueField: 'mobile',
    fields: [
      { key: 'patientName', labelAr: 'اسم المريض', labelEn: 'Patient Name', required: true, type: 'string', aliases: ['المريض', 'اسم المريض', 'الاسم', 'patientname', 'name'], example: 'سارة محمد إبراهيم' },
      { key: 'mobile', labelAr: 'رقم الموبايل', labelEn: 'Mobile', required: true, type: 'string', aliases: ['الموبايل', 'الهاتف', 'الجوال', 'mobile', 'phone'], example: '01012345678' },
      { key: 'sex', labelAr: 'النوع (ذكر/أنثى)', labelEn: 'Gender', type: 'string', aliases: ['النوع', 'الجنس', 'sex', 'gender'], example: 'أنثى' },
      { key: 'staffCategory', labelAr: 'الفئة', labelEn: 'Category', type: 'string', aliases: ['الفئة', 'التصنيف', 'staffcategory'], example: 'عادي' },
      { key: 'locality', labelAr: 'المنطقة / المدينة', labelEn: 'Locality', type: 'string', aliases: ['المنطقة', 'المدينة', 'locality'], example: 'مدينة نصر' },
      { key: 'fullAddress', labelAr: 'العنوان الكامل', labelEn: 'Address', type: 'string', aliases: ['العنوان', 'fulladdress', 'address'], example: 'شارع عباس العقاد' },
      { key: 'dateOfBirth', labelAr: 'تاريخ الميلاد', labelEn: 'Date of Birth', type: 'date', aliases: ['تاريخ الميلاد', 'dob'], example: '1992-05-14' }
    ]
  },
  {
    key: 'reception_bookings',
    moduleKey: 'healthcare',
    labelAr: 'حجوزات الاستقبال والعيادات',
    labelEn: 'Reception Bookings',
    descAr: 'استيراد وتصدير حجوزات الاستقبال والمرضى والأطباء والخدمات والمبالغ',
    descEn: 'Import and export patient reception appointments and billing',
    sheetNameAr: 'حجوزات الاستقبال',
    sheetNameEn: 'ReceptionBookings',
    uniqueField: 'bookingNumber',
    fields: [
      { key: 'bookingNumber', labelAr: 'رقم الحجز', labelEn: 'Booking No.', required: true, type: 'string', aliases: ['رقم الحجز', 'bookingnumber'], example: 'BK-2026-0001' },
      { key: 'patientName', labelAr: 'اسم المريض', labelEn: 'Patient Name', required: true, type: 'string', aliases: ['المريض', 'اسم المريض', 'patientname'], example: 'سارة محمد إبراهيم' },
      { key: 'patientMobile', labelAr: 'موبايل المريض', labelEn: 'Patient Mobile', required: true, type: 'string', aliases: ['الموبايل', 'patientmobile', 'mobile'], example: '01012345678' },
      { key: 'practitionerName', labelAr: 'اسم الطبيب', labelEn: 'Doctor Name', required: true, type: 'string', aliases: ['الطبيب', 'اسم الطبيب', 'practitioner'], example: 'د. أحمد محمود الشاذلي' },
      { key: 'serviceName', labelAr: 'الخدمة الطبية', labelEn: 'Medical Service', type: 'string', aliases: ['الخدمة', 'الكشف', 'service'], example: 'كشف استشاري باطنة' },
      { key: 'bookingDate', labelAr: 'تاريخ الحجز', labelEn: 'Booking Date', required: true, type: 'date', aliases: ['التاريخ', 'تاريخ الحجز', 'bookingdate'], example: '2026-03-16' },
      { key: 'bookingTime', labelAr: 'الوقت', labelEn: 'Time', type: 'string', aliases: ['الوقت', 'bookingtime'], example: '10:30' },
      { key: 'total', labelAr: 'الإجمالي', labelEn: 'Total', required: true, type: 'number', aliases: ['الإجمالي', 'المبلغ', 'total'], example: 350 },
      { key: 'paidAmount', labelAr: 'المدفوع', labelEn: 'Paid Amount', type: 'number', aliases: ['المدفوع', 'paidamount'], example: 350 },
      { key: 'status', labelAr: 'الحالة', labelEn: 'Status', type: 'string', aliases: ['الحالة', 'status'], example: 'Paid' }
    ]
  }
];

export function getSchemaByKey(key: ExcelEntityKey): ExcelEntitySchema {
  return EXCEL_ENTITY_SCHEMAS.find(s => s.key === key) || EXCEL_ENTITY_SCHEMAS[0];
}

function normalizeToken(v: string): string {
  return String(v || '')
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

export function normalizeItemTypeValue(raw: unknown): 'product' | 'raw_material' | 'service' {
  const s = normalizeToken(String(raw || ''));
  if (!s) return 'product';
  if (s.includes('خدم') || s.includes('service')) return 'service';
  if (s.includes('خام') || s.includes('raw') || s.includes('material')) return 'raw_material';
  return 'product';
}

export function normalizeBooleanValue(raw: unknown): boolean {
  if (typeof raw === 'boolean') return raw;
  const s = normalizeToken(String(raw || ''));
  return ['1', 'true', 'yes', 'نعم', 'صحيح', 'مفعل', 'افتراضي'].includes(s);
}

export function normalizeDateValue(raw: unknown): string {
  if (raw === undefined || raw === null || raw === '') {
    return new Date().toISOString().split('T')[0];
  }
  if (typeof raw === 'number' && raw > 25000 && raw < 80000) {
    const utcDays = Math.floor(raw - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().split('T')[0];
    }
  }
  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }
  return new Date().toISOString().split('T')[0];
}

export function buildSheetFromRecords(
  schema: ExcelEntitySchema,
  records: Record<string, any>[],
  isAr: boolean
): XLSX.WorkSheet {
  const headers = schema.fields.map(f => (isAr ? f.labelAr : f.labelEn));
  const dataRows = records.map(rec =>
    schema.fields.map(f => {
      const val = rec[f.key];
      if (val === undefined || val === null) return '';
      if (typeof val === 'boolean') return val ? (isAr ? 'نعم' : 'Yes') : (isAr ? 'لا' : 'No');
      return val;
    })
  );
  const aoa = [headers, ...dataRows];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!views'] = [{ rightToLeft: Boolean(isAr) }];
  ws['!cols'] = schema.fields.map((f, idx) => {
    let maxLen = (isAr ? f.labelAr : f.labelEn).length;
    for (const r of dataRows) {
      const l = String(r[idx] ?? '').length;
      if (l > maxLen) maxLen = l;
    }
    return { wch: Math.min(44, Math.max(14, maxLen + 4)) };
  });
  return ws;
}

export function exportEntityExcelWorkbook(
  schema: ExcelEntitySchema,
  records: Record<string, any>[],
  isAr: boolean
): void {
  const ws = buildSheetFromRecords(schema, records, isAr);
  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: Boolean(isAr) }] };
  const sheetTitle = (isAr ? schema.sheetNameAr : schema.sheetNameEn).replace(/[\\/?*[\]]/g, '').slice(0, 31) || 'Data';
  XLSX.utils.book_append_sheet(wb, ws, sheetTitle);
  const dateStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `${schema.key}-${dateStr}.xlsx`);
}

export function downloadEntityTemplateWorkbook(
  schema: ExcelEntitySchema,
  isAr: boolean
): void {
  const sampleRow: Record<string, any> = {};
  schema.fields.forEach(f => {
    sampleRow[f.key] = f.example;
  });
  const ws = buildSheetFromRecords(schema, [sampleRow], isAr);
  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: Boolean(isAr) }] };
  const sheetTitle = (isAr ? schema.sheetNameAr : schema.sheetNameEn).replace(/[\\/?*[\]]/g, '').slice(0, 31) || 'Template';
  XLSX.utils.book_append_sheet(wb, ws, sheetTitle);
  XLSX.writeFile(wb, `template-${schema.key}.xlsx`);
}

function appendSchemasToWorkbook(
  wb: XLSX.WorkBook,
  schemas: ExcelEntitySchema[],
  datasets: Record<ExcelEntityKey, Record<string, any>[]>,
  isAr: boolean
): void {
  const usedNames = new Set<string>();
  schemas.forEach(schema => {
    const records = datasets[schema.key] || [];
    const ws = buildSheetFromRecords(schema, records, isAr);
    const baseName = (isAr ? schema.sheetNameAr : schema.sheetNameEn).replace(/[\\/?*[\]]/g, '').slice(0, 28) || schema.key;
    let finalName = baseName;
    let suffix = 2;
    while (usedNames.has(finalName)) {
      finalName = `${baseName.slice(0, 26)}_${suffix++}`;
    }
    usedNames.add(finalName);
    XLSX.utils.book_append_sheet(wb, ws, finalName);
  });
}

export function exportModuleEntitiesWorkbook(
  moduleKey: ExcelModuleKey,
  datasets: Record<ExcelEntityKey, Record<string, any>[]>,
  companyName: string,
  isAr: boolean
): void {
  const schemas = EXCEL_ENTITY_SCHEMAS.filter(s => s.moduleKey === moduleKey);
  if (schemas.length === 0) return;
  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: Boolean(isAr) }] };
  appendSchemasToWorkbook(wb, schemas, datasets, isAr);
  const dateStr = new Date().toISOString().split('T')[0];
  const safeComp = (companyName || 'ERP').replace(/[\\/?*[\]:<>|"]/g, '').slice(0, 20).trim() || 'ERP';
  XLSX.writeFile(wb, `${safeComp}-${moduleKey}-${dateStr}.xlsx`);
}

export function exportAllEntitiesWorkbook(
  datasets: Record<ExcelEntityKey, Record<string, any>[]>,
  companyName: string,
  isAr: boolean
): void {
  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: Boolean(isAr) }] };
  appendSchemasToWorkbook(wb, EXCEL_ENTITY_SCHEMAS, datasets, isAr);
  const dateStr = new Date().toISOString().split('T')[0];
  const safeComp = (companyName || 'ERP').replace(/[\\/?*[\]:<>|"]/g, '').slice(0, 24).trim() || 'ERP';
  XLSX.writeFile(wb, `${safeComp}-Full-System-Export-${dateStr}.xlsx`);
}

export async function parseExcelUpload(file: File): Promise<{
  sheetNames: string[];
  workbook: XLSX.WorkBook;
}> {
  const buf = await file.arrayBuffer();
  const workbook = XLSX.read(buf, { type: 'array' });
  return {
    sheetNames: workbook.SheetNames || [],
    workbook
  };
}

export function extractSheetRows(
  workbook: XLSX.WorkBook,
  sheetName: string
): { headers: string[]; rawRows: unknown[][] } {
  const ws = workbook.Sheets[sheetName];
  if (!ws) return { headers: [], rawRows: [] };
  const aoa = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
  if (!aoa || aoa.length === 0) return { headers: [], rawRows: [] };
  const firstNonEmptyIdx = aoa.findIndex(row => Array.isArray(row) && row.some(c => String(c ?? '').trim() !== ''));
  if (firstNonEmptyIdx === -1) return { headers: [], rawRows: [] };
  const headerRow = aoa[firstNonEmptyIdx].map((h, i) => String(h ?? '').trim() || `Column ${i + 1}`);
  const dataRows = aoa
    .slice(firstNonEmptyIdx + 1)
    .filter(row => Array.isArray(row) && row.some(c => String(c ?? '').trim() !== ''));
  return { headers: headerRow, rawRows: dataRows };
}

export function suggestColumnMapping(
  headers: string[],
  schema: ExcelEntitySchema
): Record<string, number | null> {
  const mapping: Record<string, number | null> = {};
  const normalizedHeaders = headers.map(h => normalizeToken(h));

  schema.fields.forEach(field => {
    const candidateTokens = [
      field.key,
      field.labelAr,
      field.labelEn,
      ...field.aliases
    ].map(normalizeToken);

    let matchedIdx: number | null = null;
    for (let i = 0; i < normalizedHeaders.length; i++) {
      const h = normalizedHeaders[i];
      if (!h) continue;
      if (candidateTokens.includes(h)) {
        matchedIdx = i;
        break;
      }
    }
    if (matchedIdx === null) {
      for (let i = 0; i < normalizedHeaders.length; i++) {
        const h = normalizedHeaders[i];
        if (!h) continue;
        if (candidateTokens.some(tok => tok.length >= 3 && (h.includes(tok) || tok.includes(h)))) {
          matchedIdx = i;
          break;
        }
      }
    }
    mapping[field.key] = matchedIdx;
  });

  return mapping;
}

const MULTI_ROW_DOCUMENT_KEYS: readonly ExcelEntityKey[] = [
  'sales_invoices',
  'quotes',
  'sales_orders',
  'purchase_invoices',
  'purchase_orders',
  'journal_entries',
  'boms',
  'pos_invoices'
];

export function validateAndNormalizeImportRows(
  rawRows: unknown[][],
  mapping: Record<string, number | null>,
  schema: ExcelEntitySchema,
  existingKeys: Map<string, string>,
  isAr: boolean
): ParsedImportRow[] {
  const seenKeysInFile = new Set<string>();

  return rawRows.map((raw, idx) => {
    const data: Record<string, any> = {};
    const errors: string[] = [];
    const warnings: string[] = [];

    schema.fields.forEach(field => {
      const colIdx = mapping[field.key];
      const cellVal = colIdx !== null && colIdx !== undefined ? raw[colIdx] : undefined;

      if (field.type === 'number') {
        if (cellVal === undefined || cellVal === null || String(cellVal).trim() === '') {
          data[field.key] = 0;
        } else {
          const cleaned = String(cellVal).replace(/[,،\s]/g, '');
          const num = Number(cleaned);
          if (Number.isNaN(num)) {
            errors.push(
              isAr
                ? `قيمة رقمية غير صالحة في "${field.labelAr}"`
                : `Invalid number in "${field.labelEn}"`
            );
            data[field.key] = 0;
          } else {
            data[field.key] = num;
          }
        }
      } else if (field.type === 'boolean') {
        data[field.key] = normalizeBooleanValue(cellVal);
      } else if (field.type === 'date') {
        data[field.key] = normalizeDateValue(cellVal);
      } else {
        data[field.key] = cellVal !== undefined && cellVal !== null ? String(cellVal).trim() : '';
      }

      if (field.required) {
        const val = data[field.key];
        const isEmpty =
          val === undefined ||
          val === null ||
          (typeof val === 'string' && val.trim() === '');
        if (isEmpty) {
          errors.push(
            isAr
              ? `الحقل "${field.labelAr}" مطلوب`
              : `"${field.labelEn}" is required`
          );
        }
      }
    });

    let isDuplicate = false;
    let duplicateId: string | undefined;
    if (schema.uniqueField && data[schema.uniqueField]) {
      const keyVal = normalizeToken(String(data[schema.uniqueField]));
      if (existingKeys.has(keyVal)) {
        isDuplicate = true;
        duplicateId = existingKeys.get(keyVal);
        warnings.push(
          isAr
            ? `السجل موجود مسبقاً (${data[schema.uniqueField]})`
            : `Already exists (${data[schema.uniqueField]})`
        );
      } else if (seenKeysInFile.has(keyVal) && !MULTI_ROW_DOCUMENT_KEYS.includes(schema.key)) {
        warnings.push(isAr ? 'مكرر داخل نفس ملف الإكسيل' : 'Duplicate within uploaded sheet');
      }
      seenKeysInFile.add(keyVal);
    }

    return {
      rowIndex: idx + 1,
      data,
      errors,
      warnings,
      isDuplicate,
      duplicateId
    };
  });
}
