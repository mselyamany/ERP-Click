import {
  BillOfMaterials,
  Client,
  Expense,
  InventoryItem,
  Invoice,
  JournalEntry,
  MaintenanceVisit,
  PaymentEntry,
  PosInvoice,
  PrintFormatDocType,
  ProjectCertificate,
  ProjectContract,
  PurchaseInvoice,
  ReceptionBooking,
  SalarySlipRecord,
  StockEntry,
  StockReconciliation,
  Supplier,
  Warehouse,
  WorkOrder
} from '../types/erp';
import { PrintableDocData } from '../components/Common/PrintableDocumentView';
import { getStockEntryLines } from '../modules/stock/stockLogic';

export function mapSalesInvoiceToPrintable(
  inv: Invoice,
  warehouses: Warehouse[],
  getPaymentMethodLabel: (id: string) => string,
  clients: Client[] = []
): PrintableDocData {
  const docType: PrintFormatDocType =
    inv.type === 'quote'
      ? 'quotation'
      : inv.type === 'sales_order'
      ? 'sales_order'
      : 'sales_invoice';

  const discountLevel =
    inv.discountLevel ||
    (inv.items.some(it => (it.discountPercent || 0) > 0) ? 'item' : 'invoice');

  const clientObj = clients.find(c => c.id === inv.clientId);
  const fullClientAddress = clientObj
    ? [
        clientObj.buildingNo,
        clientObj.streetName,
        clientObj.district,
        clientObj.city,
        clientObj.postalCode,
        clientObj.address
      ]
        .filter(Boolean)
        .filter((v, i, arr) => arr.indexOf(v) === i)
        .join(', ')
    : undefined;

  return {
    docType,
    number: inv.number,
    issueDate: inv.issueDate,
    dueDate: inv.dueDate,
    partyLabelAr: 'معلومات العميل:',
    partyLabelEn: 'Customer Details:',
    partyName: inv.clientName,
    partyNameEn: clientObj?.companyName || undefined,
    partyAddress: fullClientAddress || undefined,
    partyPhone: inv.clientPhone || clientObj?.phone,
    partyEmail: inv.clientEmail || clientObj?.email,
    partyTaxNumber: inv.clientTaxNumber || clientObj?.taxNumber,
    poNumber: inv.sourceOrderNumber || inv.returnAgainstNo || undefined,
    status: inv.status,
    isReturn: inv.isReturn,
    returnAgainstNo: inv.returnAgainstNo,
    warehouseName: inv.warehouseId
      ? warehouses.find(w => w.id === inv.warehouseId)?.name
      : inv.branchName,
    costCenterName: inv.costCenterName,
    paymentMethodLabel: inv.paymentMethod ? getPaymentMethodLabel(inv.paymentMethod) : undefined,
    discountLevel,
    taxLevel: inv.taxLevel,
    invoiceDiscountType: inv.invoiceDiscountType,
    invoiceDiscountValue: inv.invoiceDiscountValue,
    invoiceTaxPercent: inv.invoiceTaxPercent,
    subtotal: inv.subtotal,
    totalDiscount: inv.totalDiscount,
    totalTax: inv.totalTax,
    grandTotal: inv.grandTotal,
    amountPaid: inv.amountPaid,
    notes: inv.notes,
    terms: inv.terms,
    items: inv.items.map(it => ({
      id: it.id,
      itemCode: it.productId,
      description: it.description,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      discountPercent: it.discountPercent,
      taxPercent: it.taxPercent,
      total: it.total
    })),
    customFields: inv.customFields,
    zatcaQrBase64: inv.zatcaQrBase64,
    zatcaUuid: inv.zatcaUuid,
    zatcaStatus: inv.zatcaStatus
  };
}

export function mapPurchaseBillToPrintable(
  bill: PurchaseInvoice,
  warehouses: Warehouse[],
  suppliers: Supplier[] = []
): PrintableDocData {
  const docType: PrintFormatDocType =
    bill.docType === 'purchase_order' ? 'purchase_order' : 'purchase_invoice';
  const supObj = suppliers.find(s => s.id === bill.supplierId);
  const whName = bill.warehouseId
    ? warehouses.find(w => w.id === bill.warehouseId)?.name
    : bill.branchName;

  return {
    docType,
    number: bill.billNumber,
    issueDate: bill.billDate,
    dueDate: bill.dueDate,
    partyLabelAr: 'معلومات المورد:',
    partyLabelEn: 'Supplier Details:',
    partyName: bill.supplierName,
    partyPhone: supObj?.phone,
    partyEmail: supObj?.email,
    partyTaxNumber: supObj?.taxNumber,
    status: bill.status,
    isReturn: bill.isReturn,
    returnAgainstNo: bill.returnAgainstNo,
    warehouseName: whName,
    costCenterName: bill.costCenterName,
    discountLevel:
      bill.discountLevel || (bill.items.some(i => (i.discountPercent || 0) > 0) ? 'item' : 'invoice'),
    taxLevel:
      bill.taxLevel ||
      (bill.totalTax === 0 && Math.abs(bill.subtotal) > 0 ? 'none' : 'invoice'),
    invoiceDiscountType: bill.invoiceDiscountType,
    invoiceDiscountValue: bill.invoiceDiscountValue,
    invoiceTaxPercent: bill.invoiceTaxPercent,
    subtotal: bill.subtotal,
    totalDiscount: bill.totalDiscount || 0,
    totalTax: bill.totalTax,
    grandTotal: bill.grandTotal,
    amountPaid: bill.amountPaid,
    notes: bill.notes,
    items: bill.items.map(it => ({
      id: it.id,
      itemCode: it.productId,
      description: it.description,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      discountPercent: it.discountPercent,
      taxPercent: it.taxPercent,
      total: it.total
    })),
    customFields: bill.customFields
  };
}

export function mapPosInvoiceToPrintable(
  posInv: PosInvoice,
  isAr: boolean
): PrintableDocData {
  return {
    docType: 'pos_receipt',
    number: posInv.posInvoiceNo,
    issueDate: `${posInv.postingDate} ${posInv.postingTime}`,
    partyLabelAr: 'بيانات العميل ونقطة البيع:',
    partyLabelEn: 'Customer & POS Terminal:',
    partyName: posInv.clientName,
    partyPhone: posInv.clientPhone,
    status: posInv.status === 'return' ? 'cancelled' : 'paid',
    isReturn: posInv.status === 'return',
    returnAgainstNo: posInv.returnAgainstNo,
    warehouseName: posInv.posProfileName,
    paymentMethodLabel: posInv.payments.map(p => p.paymentMethodName).join(' + '),
    taxLevel: posInv.taxPercent > 0 ? 'invoice' : 'none',
    invoiceTaxPercent: posInv.taxPercent,
    subtotal: posInv.subtotal,
    totalDiscount: posInv.totalDiscount,
    totalTax: posInv.totalTax,
    grandTotal: posInv.grandTotal,
    amountPaid: posInv.paidAmount,
    notes: posInv.notes,
    items: posInv.items.map(it => ({
      id: it.id,
      itemCode: it.sku || it.productId,
      description: it.name,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      discountPercent: it.discountPercent,
      taxPercent: posInv.taxPercent,
      total: it.lineTotal
    })),
    fieldValues: {
      posProfileName: posInv.posProfileName,
      cashierName: posInv.cashierName,
      changeDue: posInv.changeDue
    },
    zatcaQrBase64: posInv.zatcaQrBase64,
    zatcaUuid: posInv.zatcaUuid,
    zatcaStatus: posInv.zatcaStatus
  };
}

export function mapPaymentVoucherToPrintable(
  voucher: PaymentEntry,
  getPaymentMethodLabel: (id: string) => string,
  getExpenseCategoryLabel: (cat: string) => string,
  isAr: boolean
): PrintableDocData {
  const isReceive = voucher.type === 'receive';
  const isTransfer = voucher.type === 'transfer';
  const typeLabel = isReceive
    ? isAr ? 'سند قبض مالي' : 'Receipt Voucher'
    : isTransfer
    ? isAr ? 'سند نقل داخلي بين الحسابات' : 'Internal Transfer Voucher'
    : isAr ? 'سند صرف مالي' : 'Payment Voucher';

  return {
    docType: 'payment_voucher',
    number: voucher.paymentNumber,
    issueDate: voucher.date,
    partyLabelAr: isReceive ? 'استلمنا من السادة:' : isTransfer ? 'تفاصيل النقل الداخلي:' : 'يصرف للسادة / المستفيد:',
    partyLabelEn: isReceive ? 'Received From:' : isTransfer ? 'Internal Transfer:' : 'Paid To:',
    partyName: voucher.partyName,
    status: voucher.status === 'draft' ? 'draft' : voucher.status === 'cancelled' ? 'cancelled' : 'paid',
    costCenterName: voucher.costCenterName,
    paymentMethodLabel: getPaymentMethodLabel(voucher.modeOfPayment) || voucher.modeOfPayment,
    taxLevel: 'none',
    hideTaxTotals: true,
    subtotal: voucher.amount,
    totalDiscount: 0,
    totalTax: 0,
    grandTotal: voucher.amount,
    amountPaid: voucher.amount,
    notes: voucher.remarks,
    items: [
      {
        id: voucher.id,
        description:
          voucher.remarks ||
          (voucher.category
            ? getExpenseCategoryLabel(voucher.category)
            : typeLabel),
        quantity: 1,
        unitPrice: voucher.amount,
        total: voucher.amount,
        extraCells: {
          refDoc: voucher.linkedInvoiceNumber || voucher.referenceNumber || '—'
        }
      }
    ],
    fieldValues: {
      voucherTypeLabel: typeLabel,
      referenceNumber: voucher.referenceNumber || '—',
      linkedInvoiceNumber: voucher.linkedInvoiceNumber || '—'
    }
  };
}

export function mapJournalEntryToPrintable(
  je: JournalEntry,
  isAr: boolean
): PrintableDocData {
  return {
    docType: 'journal_entry',
    number: je.entryNumber,
    issueDate: je.date,
    partyLabelAr: 'معلومات القيد المحاسبي:',
    partyLabelEn: 'Journal Details:',
    partyName: je.remarks || (isAr ? 'قيد يومية عام' : 'General Journal Entry'),
    status: je.status === 'draft' ? 'draft' : 'sent',
    taxLevel: 'none',
    hideTaxTotals: true,
    subtotal: je.totalDebit,
    totalDiscount: 0,
    totalTax: 0,
    grandTotal: je.totalDebit,
    amountPaid: je.totalCredit,
    notes: je.remarks,
    items: je.lines.map((line, i) => ({
      id: `${je.id}-ln-${i}`,
      itemCode: line.accountCode,
      description: line.accountName,
      quantity: 1,
      unitPrice: line.debit || line.credit,
      total: line.debit || line.credit,
      extraCells: {
        accountCode: line.accountCode,
        costCenter: line.costCenterName || '—',
        lineNotes: line.notes || '—',
        debit: line.debit,
        credit: line.credit
      }
    })),
    fieldValues: {
      referenceNumber: je.reference || '—',
      totalDebit: je.totalDebit,
      totalCredit: je.totalCredit
    },
    tableSummaryRows: [
      { labelAr: 'إجمالي المدين', labelEn: 'Total Debit', value: je.totalDebit, isTotal: true },
      { labelAr: 'إجمالي الدائن', labelEn: 'Total Credit', value: je.totalCredit, isTotal: true }
    ]
  };
}

export function mapExpenseToPrintable(
  exp: Expense,
  getPaymentMethodLabel: (id: string) => string,
  getExpenseCategoryLabel: (cat: string) => string,
  isAr: boolean
): PrintableDocData {
  const catLabel = getExpenseCategoryLabel(exp.category);
  return {
    docType: 'expense_voucher',
    number: exp.referenceNumber || exp.id.slice(-6).toUpperCase(),
    issueDate: exp.date,
    partyLabelAr: 'المستفيد / الجهة:',
    partyLabelEn: 'Payee:',
    partyName: exp.payee || (isAr ? 'مصروف تشغيلي' : 'Operating Expense'),
    status: 'paid',
    warehouseName: exp.branchName,
    paymentMethodLabel: getPaymentMethodLabel(exp.paymentMethod) || exp.paymentMethod,
    taxLevel: 'none',
    hideTaxTotals: true,
    subtotal: exp.amount,
    totalDiscount: 0,
    totalTax: 0,
    grandTotal: exp.amount,
    amountPaid: exp.amount,
    notes: exp.notes,
    items: [
      {
        id: exp.id,
        description: exp.title,
        quantity: 1,
        unitPrice: exp.amount,
        total: exp.amount,
        extraCells: {
          category: catLabel
        }
      }
    ],
    fieldValues: {
      categoryLabel: catLabel,
      referenceNumber: exp.referenceNumber || '—'
    }
  };
}

export function mapStockEntryToPrintable(
  entry: StockEntry,
  warehouses: Warehouse[],
  isAr: boolean
): PrintableDocData {
  const srcName = warehouses.find(w => w.id === entry.sourceWarehouseId)?.name || entry.sourceWarehouseId || '—';
  const tgtName = warehouses.find(w => w.id === entry.targetWarehouseId)?.name || entry.targetWarehouseId || '—';
  const entryTypeLabel =
    entry.type === 'transfer'
      ? isAr ? 'تحويل بين مستودعات' : 'Material Transfer'
      : entry.type === 'receipt'
      ? isAr ? 'إذن إضافة / استلام مخزني' : 'Material Receipt'
      : isAr ? 'إذن صرف مخزني' : 'Material Issue';

  const lines = getStockEntryLines(entry);
  return {
    docType: 'stock_entry',
    number: entry.entryNumber,
    issueDate: entry.date,
    partyLabelAr: 'مسار الحركة المخزنية:',
    partyLabelEn: 'Warehouse Routing:',
    partyName:
      entry.type === 'transfer'
        ? `${srcName} ← ${tgtName}`
        : entry.type === 'receipt'
        ? tgtName
        : srcName,
    status: 'sent',
    warehouseName: entry.type === 'receipt' ? tgtName : srcName,
    taxLevel: 'none',
    hideTaxTotals: true,
    subtotal: entry.totalCost,
    totalDiscount: 0,
    totalTax: 0,
    grandTotal: entry.totalCost,
    amountPaid: 0,
    notes: entry.notes,
    items: lines.map((ln, idx) => ({
      id: `${entry.id}-ln-${idx}`,
      itemCode: ln.itemId,
      description: ln.itemName,
      quantity: ln.quantity,
      unitPrice: ln.unitCost,
      total: ln.totalCost,
      extraCells: {
        unit: ln.unit || (isAr ? 'وحدة' : 'Unit')
      }
    })),
    fieldValues: {
      entryTypeLabel,
      sourceWarehouseName: srcName,
      targetWarehouseName: tgtName,
      referenceDoc: entry.referenceDoc || '—'
    }
  };
}

export function mapStockReconciliationToPrintable(
  rec: StockReconciliation,
  warehouses: Warehouse[],
  isAr: boolean
): PrintableDocData {
  const whName =
    warehouses.find(w => w.id === rec.warehouseId)?.name ||
    rec.items[0]?.warehouseName ||
    '—';
  const purposeLabel =
    rec.purpose === 'opening_stock'
      ? isAr ? 'مخزون أول المدة' : 'Opening Stock'
      : isAr ? 'جرد وتسوية مخزنية' : 'Stock Reconciliation';

  return {
    docType: 'stock_reconciliation',
    number: rec.reconciliationNumber,
    issueDate: `${rec.postingDate}${rec.postingTime ? ' ' + rec.postingTime : ''}`,
    partyLabelAr: 'المستودع والغرض:',
    partyLabelEn: 'Warehouse & Purpose:',
    partyName: whName,
    status: rec.status === 'submitted' ? 'sent' : rec.status === 'cancelled' ? 'cancelled' : 'draft',
    warehouseName: whName,
    costCenterName: rec.costCenterName,
    taxLevel: 'none',
    hideTaxTotals: true,
    subtotal: rec.totalDifferenceAmount,
    totalDiscount: 0,
    totalTax: 0,
    grandTotal: rec.totalDifferenceAmount,
    amountPaid: 0,
    notes: rec.remarks,
    items: rec.items.map(it => ({
      id: it.id,
      itemCode: it.sku || it.itemId,
      description: it.itemName,
      quantity: it.qty,
      unitPrice: it.valuationRate,
      total: it.amountDifference,
      extraCells: {
        currentQty: it.currentQty,
        qtyDiff: it.qtyDifference
      }
    })),
    fieldValues: {
      purposeLabel,
      totalDifferenceQty: rec.totalDifferenceQty
    },
    tableSummaryRows: [
      { labelAr: 'صافي فرق الكمية', labelEn: 'Total Qty Variance', value: rec.totalDifferenceQty },
      { labelAr: 'صافي فرق التقييم', labelEn: 'Net Valuation Variance', value: rec.totalDifferenceAmount, isTotal: true, isHighlight: true }
    ]
  };
}

export function mapSalarySlipToPrintable(
  slip: SalarySlipRecord,
  isAr: boolean
): PrintableDocData {
  const rows: PrintableDocData['items'] = [
    {
      id: 'sal-basic',
      description: isAr ? 'الراتب الأساسي' : 'Basic Salary',
      quantity: 1,
      unitPrice: slip.basicSalary,
      total: slip.basicSalary,
      extraCells: { componentType: isAr ? 'استحقاق' : 'Earning' }
    },
    {
      id: 'sal-housing',
      description: isAr ? 'بدل سكن' : 'Housing Allowance',
      quantity: 1,
      unitPrice: slip.housingAllowance,
      total: slip.housingAllowance,
      extraCells: { componentType: isAr ? 'استحقاق' : 'Earning' }
    },
    {
      id: 'sal-transport',
      description: isAr ? 'بدل نقل ومواصلات' : 'Transport Allowance',
      quantity: 1,
      unitPrice: slip.transportAllowance,
      total: slip.transportAllowance,
      extraCells: { componentType: isAr ? 'استحقاق' : 'Earning' }
    }
  ];
  if (slip.otherAllowances > 0) {
    rows.push({
      id: 'sal-other',
      description: isAr ? 'بدلات أخرى' : 'Other Allowances',
      quantity: 1,
      unitPrice: slip.otherAllowances,
      total: slip.otherAllowances,
      extraCells: { componentType: isAr ? 'استحقاق' : 'Earning' }
    });
  }
  if (slip.overtimeAmount > 0) {
    rows.push({
      id: 'sal-ot',
      description: isAr ? `ساعات إضافية (${slip.overtimeHours} س)` : `Overtime (${slip.overtimeHours}h)`,
      quantity: 1,
      unitPrice: slip.overtimeAmount,
      total: slip.overtimeAmount,
      extraCells: { componentType: isAr ? 'استحقاق' : 'Earning' }
    });
  }
  if (slip.bonusesAmount > 0) {
    rows.push({
      id: 'sal-bonus',
      description: isAr ? 'مكافآت وحوافز' : 'Bonuses',
      quantity: 1,
      unitPrice: slip.bonusesAmount,
      total: slip.bonusesAmount,
      extraCells: { componentType: isAr ? 'استحقاق' : 'Earning' }
    });
  }
  if (slip.absenceDeduction > 0) {
    rows.push({
      id: 'sal-abs',
      description: isAr ? `خصم غياب (${slip.absentDays} يوم)` : `Absence Deduction (${slip.absentDays}d)`,
      quantity: 1,
      unitPrice: -slip.absenceDeduction,
      total: -slip.absenceDeduction,
      extraCells: { componentType: isAr ? 'استقطاع' : 'Deduction' }
    });
  }
  if (slip.lateDeduction > 0) {
    rows.push({
      id: 'sal-late',
      description: isAr ? 'خصم تأخير' : 'Lateness Deduction',
      quantity: 1,
      unitPrice: -slip.lateDeduction,
      total: -slip.lateDeduction,
      extraCells: { componentType: isAr ? 'استقطاع' : 'Deduction' }
    });
  }
  if (slip.gosiDeduction > 0) {
    rows.push({
      id: 'sal-gosi',
      description: isAr ? 'التأمينات الاجتماعية' : 'Social Insurance (GOSI)',
      quantity: 1,
      unitPrice: -slip.gosiDeduction,
      total: -slip.gosiDeduction,
      extraCells: { componentType: isAr ? 'استقطاع' : 'Deduction' }
    });
  }

  return {
    docType: 'salary_slip',
    number: slip.slipNumber,
    issueDate: slip.paymentDate || slip.monthKey,
    partyLabelAr: 'بيانات الموظف:',
    partyLabelEn: 'Employee Details:',
    partyName: slip.employeeName,
    status: slip.status === 'paid' ? 'paid' : 'draft',
    paymentMethodLabel: isAr ? 'تحويل بنكي (WPS)' : 'Bank Transfer (WPS)',
    taxLevel: 'none',
    hideTaxTotals: true,
    subtotal: slip.grossSalary,
    totalDiscount: slip.totalDeductions,
    totalTax: 0,
    grandTotal: slip.netSalary,
    amountPaid: slip.status === 'paid' ? slip.netSalary : 0,
    notes: slip.notes,
    items: rows,
    fieldValues: {
      monthYear: `${slip.month} ${slip.year}`,
      department: slip.department,
      position: slip.position,
      presentDays: `${slip.presentDays} / ${slip.workingDaysInMonth}`,
      absentDays: slip.absentDays,
      overtimeHours: slip.overtimeHours,
      grossSalary: slip.grossSalary,
      totalDeductions: slip.totalDeductions
    },
    tableSummaryRows: [
      { labelAr: 'إجمالي المستحقات (Gross)', labelEn: 'Gross Salary', value: slip.grossSalary },
      { labelAr: 'إجمالي الاستقطاعات', labelEn: 'Total Deductions', value: slip.totalDeductions, isNegative: true },
      { labelAr: 'صافي الراتب المستحق', labelEn: 'Net Salary Payable', value: slip.netSalary, isTotal: true, isHighlight: true }
    ]
  };
}

export function mapContractToPrintable(
  contract: ProjectContract,
  isAr: boolean
): PrintableDocData {
  return {
    docType: 'project_contract',
    number: contract.contractNumber,
    issueDate: contract.startDate,
    dueDate: contract.endDate,
    partyLabelAr: 'بيانات الطرف الثاني:',
    partyLabelEn: 'Second Party:',
    partyName: contract.clientName || (isAr ? 'الجهة المتعاقد معها' : 'Contracting Party'),
    status: contract.status === 'active' ? 'sent' : 'draft',
    taxLevel: 'none',
    hideTaxTotals: true,
    subtotal: contract.totalAmount,
    totalDiscount: 0,
    totalTax: 0,
    grandTotal: contract.totalAmount,
    amountPaid: 0,
    notes: contract.notes,
    terms: contract.paymentTerms,
    items: [
      {
        id: contract.id,
        description: contract.title,
        quantity: 1,
        unitPrice: contract.totalAmount,
        total: contract.totalAmount
      }
    ],
    fieldValues: {
      contractTitle: contract.title,
      startDate: contract.startDate,
      projectName: contract.projectName || '—',
      paymentTerms: contract.paymentTerms || '—'
    }
  };
}

export function mapCertificateToPrintable(
  cert: ProjectCertificate,
  isAr: boolean
): PrintableDocData {
  const typeLabel =
    cert.certificateType === 'final'
      ? isAr ? `مستخلص ختامي (${cert.sequenceNumber})` : `Final Certificate #${cert.sequenceNumber}`
      : isAr ? `مستخلص جاري (${cert.sequenceNumber})` : `Progress Certificate #${cert.sequenceNumber}`;

  return {
    docType: 'project_certificate',
    number: cert.certificateNumber,
    issueDate: cert.date,
    partyLabelAr: cert.partyType === 'client' ? 'الجهة المالكة / العميل:' : 'مقاول الباطن:',
    partyLabelEn: cert.partyType === 'client' ? 'Client:' : 'Subcontractor:',
    partyName: cert.partyName,
    status: cert.amountPaid >= cert.netPayable ? 'paid' : cert.amountPaid > 0 ? 'partial' : 'unpaid',
    costCenterName: cert.costCenterName,
    taxLevel: cert.taxPercent > 0 ? 'invoice' : 'none',
    invoiceTaxPercent: cert.taxPercent,
    subtotal: cert.currentWorksAmount,
    totalDiscount: cert.advanceDeductionAmount + cert.retentionAmount + cert.otherDeductions,
    totalTax: cert.taxAmount,
    grandTotal: cert.netPayable,
    amountPaid: cert.amountPaid,
    notes: cert.notes,
    items: cert.items.map(it => ({
      id: it.id,
      itemCode: it.itemCode,
      description: it.description,
      quantity: it.currentQuantity,
      unitPrice: it.unitPrice,
      total: it.currentAmount,
      extraCells: {
        unit: it.unit,
        contractQty: it.contractQuantity,
        prevQty: it.previousQuantity,
        currQty: it.currentQuantity
      }
    })),
    fieldValues: {
      certificateTypeLabel: typeLabel,
      periodRange: cert.periodFrom && cert.periodTo ? `${cert.periodFrom} — ${cert.periodTo}` : '—',
      projectName: cert.projectName || '—',
      contractNumber: cert.contractNumber || '—'
    },
    tableSummaryRows: [
      { labelAr: 'إجمالي الأعمال التراكمي', labelEn: 'Cumulative Works', value: cert.totalCumulativeWorks },
      { labelAr: 'المستخلصات السابقة', labelEn: 'Previous Works', value: cert.previousWorksAmount, isNegative: true },
      { labelAr: 'قيمة الأعمال الحالية', labelEn: 'Current Works', value: cert.currentWorksAmount },
      ...(cert.advanceDeductionAmount > 0
        ? [{ labelAr: `استقطاع المقدم (${cert.advanceDeductionPercent}%)`, labelEn: 'Advance Recovery', value: cert.advanceDeductionAmount, isNegative: true }]
        : []),
      ...(cert.retentionAmount > 0
        ? [{ labelAr: `تأمين الأعمال (${cert.retentionPercent}%)`, labelEn: 'Retention', value: cert.retentionAmount, isNegative: true }]
        : []),
      ...(cert.taxAmount > 0
        ? [{ labelAr: `ضريبة القيمة المضافة (${cert.taxPercent}%)`, labelEn: 'VAT', value: cert.taxAmount }]
        : []),
      { labelAr: 'صافي المستخلص المستحق', labelEn: 'Net Payable', value: cert.netPayable, isTotal: true, isHighlight: true }
    ]
  };
}

export function mapWorkOrderToPrintable(
  wo: WorkOrder,
  bom?: BillOfMaterials,
  inventory: InventoryItem[] = [],
  isAr = true
): PrintableDocData {
  const factor = bom && bom.quantity > 0 ? wo.qtyToManufacture / bom.quantity : wo.qtyToManufacture;
  const baseItems = bom
    ? bom.items.map((it, idx) => {
        const reqQty = Math.round(it.qty * factor * 100) / 100;
        const itemObj = inventory.find(i => i.id === it.itemId);
        return {
          id: it.id || `wo-rm-${idx}`,
          itemCode: itemObj?.sku || it.itemId,
          description: it.itemName,
          quantity: reqQty,
          unitPrice: it.rate,
          total: Math.round(reqQty * it.rate * 100) / 100,
          extraCells: { unit: it.uom }
        };
      })
    : [
        {
          id: wo.id,
          itemCode: wo.productionItemId,
          description: wo.productionItemName,
          quantity: wo.qtyToManufacture,
          unitPrice: wo.qtyToManufacture > 0 ? wo.estimatedCost / wo.qtyToManufacture : wo.estimatedCost,
          total: wo.estimatedCost,
          extraCells: { unit: isAr ? 'وحدة' : 'Unit' }
        }
      ];

  const scrapPrintItems = (wo.scrapItems || []).map((sc, idx) => ({
    id: sc.id || `wo-scrap-${idx}`,
    itemCode: sc.sku || sc.itemId,
    description: `${isAr ? '[هالك]' : '[Scrap]'} ${sc.itemName}${sc.notes ? ` — ${sc.notes}` : ''}`,
    quantity: sc.qty,
    unitPrice: sc.unitCost,
    total: sc.totalCost,
    extraCells: { unit: sc.unit || (isAr ? 'وحدة' : 'Unit') }
  }));

  const items = [...baseItems, ...scrapPrintItems];
  const scrapTotal = Number(wo.scrapCost) || scrapPrintItems.reduce((s, x) => s + x.total, 0);
  const grandTotal =
    wo.actualCost > 0
      ? wo.actualCost
      : Math.round(((wo.estimatedCost || 0) + scrapTotal) * 100) / 100;

  return {
    docType: 'work_order',
    number: wo.workOrderNo,
    issueDate: wo.plannedStartDate,
    dueDate: wo.expectedDeliveryDate,
    partyLabelAr: 'المنتج والمستودعات:',
    partyLabelEn: 'Production & Warehouses:',
    partyName: wo.productionItemName,
    status: wo.status === 'completed' ? 'paid' : 'sent',
    warehouseName: wo.targetWarehouseName,
    taxLevel: 'none',
    hideTaxTotals: true,
    subtotal: wo.estimatedCost,
    totalDiscount: 0,
    totalTax: 0,
    grandTotal,
    amountPaid: 0,
    notes: wo.notes,
    items,
    fieldValues: {
      productionItemName: wo.productionItemName,
      bomNo: wo.bomNo || '—',
      qtyToManufacture: wo.qtyToManufacture,
      producedQty: wo.producedQty,
      sourceWarehouseName: wo.sourceWarehouseName || '—',
      targetWarehouseName: wo.targetWarehouseName || '—',
      estimatedCost: wo.estimatedCost,
      scrapCost: scrapTotal
    }
  };
}

export function mapBomToPrintable(
  bom: BillOfMaterials,
  inventory: InventoryItem[] = []
): PrintableDocData {
  return {
    docType: 'bill_of_materials',
    number: bom.bomNo,
    issueDate: bom.createdAt ? bom.createdAt.split('T')[0] : new Date().toISOString().split('T')[0],
    partyLabelAr: 'المنتج النهائي:',
    partyLabelEn: 'Finished Good:',
    partyName: bom.itemName,
    status: bom.isActive ? 'sent' : 'draft',
    taxLevel: 'none',
    hideTaxTotals: true,
    subtotal: bom.rawMaterialCost,
    totalDiscount: 0,
    totalTax: 0,
    grandTotal: bom.totalCost,
    amountPaid: 0,
    notes: bom.description,
    items: bom.items.map((it, idx) => {
      const itemObj = inventory.find(i => i.id === it.itemId);
      return {
        id: it.id || `bom-it-${idx}`,
        itemCode: itemObj?.sku || it.itemId,
        description: it.itemName,
        quantity: it.qty,
        unitPrice: it.rate,
        total: it.amount,
        extraCells: { unit: it.uom }
      };
    }),
    fieldValues: {
      bomQty: `${bom.quantity} ${bom.uom}`,
      rawMaterialCost: bom.rawMaterialCost,
      operatingCost: bom.operatingCost,
      unitCost: bom.unitCost
    },
    tableSummaryRows: [
      { labelAr: 'تكلفة المواد الخام', labelEn: 'Raw Materials Cost', value: bom.rawMaterialCost },
      { labelAr: 'التكلفة التشغيلية', labelEn: 'Operating Cost', value: bom.operatingCost },
      { labelAr: 'التكلفة الإجمالية للقائمة', labelEn: 'Total BOM Cost', value: bom.totalCost, isTotal: true },
      { labelAr: 'تكلفة الوحدة الواحدة', labelEn: 'Unit Cost', value: bom.unitCost, isHighlight: true }
    ]
  };
}

export function mapMaintenanceVisitToPrintable(
  visit: MaintenanceVisit,
  isAr: boolean
): PrintableDocData {
  const mTypeLabel =
    visit.maintenanceType === 'preventive'
      ? isAr ? 'صيانة وقائية' : 'Preventive'
      : visit.maintenanceType === 'corrective'
      ? isAr ? 'صيانة تصحيحية' : 'Corrective'
      : visit.maintenanceType === 'calibration'
      ? isAr ? 'معايرة وفحص' : 'Calibration'
      : isAr ? 'تفتيش دوري' : 'Inspection';

  const visitItems = (visit.items || []).filter(
    it => it.description.trim() || Number(it.unitPrice) > 0
  );

  const lines: PrintableDocData['items'] =
    visitItems.length > 0
      ? [
          ...visitItems.map(it => ({
            id: it.id,
            description: it.description || (isAr ? 'خدمة / بند صيانة' : 'Maintenance Item'),
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            discountPercent: it.discountPercent,
            taxPercent: it.taxPercent,
            total: it.total
          })),
          ...(visit.laborCost > 0
            ? [
                {
                  id: `${visit.id}-labor`,
                  description: isAr
                    ? `أجور الفني وتكلفة الزيارة (${visit.technicianName || 'فني الصيانة'})`
                    : `Technician Labor (${visit.technicianName || 'Technician'})`,
                  quantity: 1,
                  unitPrice: visit.laborCost,
                  total: visit.laborCost
                }
              ]
            : [])
        ]
      : [
          {
            id: `${visit.id}-parts`,
            description: isAr ? `قطع غيار ومواد مستخدمة — ${visit.workPerformed}` : `Spare Parts — ${visit.workPerformed}`,
            quantity: 1,
            unitPrice: visit.sparePartsCost,
            total: visit.sparePartsCost
          },
          {
            id: `${visit.id}-labor`,
            description: isAr ? `أجور الفني وتكلفة الزيارة (${visit.technicianName || 'فني الصيانة'})` : `Technician Labor (${visit.technicianName || 'Technician'})`,
            quantity: 1,
            unitPrice: visit.laborCost,
            total: visit.laborCost
          }
        ];

  const taxLevel = visit.taxLevel || 'none';
  const subtotal = visit.subtotal ?? visit.totalCost;
  const totalDiscount = visit.totalDiscount ?? 0;
  const totalTax = visit.totalTax ?? 0;
  const grandTotal = visit.grandTotal ?? visit.totalCost;

  return {
    docType: 'maintenance_visit',
    number: visit.visitNo,
    issueDate: visit.visitDate,
    dueDate: visit.completionDate,
    partyLabelAr: 'الأصل والعميل:',
    partyLabelEn: 'Asset & Customer:',
    partyName: visit.customerName || visit.assetName,
    status: visit.status === 'completed' ? 'paid' : visit.status === 'cancelled' ? 'cancelled' : 'sent',
    discountLevel: visit.discountLevel,
    taxLevel,
    invoiceDiscountType: visit.invoiceDiscountType,
    invoiceDiscountValue: visit.invoiceDiscountValue,
    invoiceTaxPercent: visit.invoiceTaxPercent,
    hideTaxTotals: taxLevel === 'none' && totalTax === 0 && totalDiscount === 0,
    subtotal,
    totalDiscount,
    totalTax,
    grandTotal,
    amountPaid: 0,
    notes: visit.notes || visit.workPerformed,
    items: lines,
    fieldValues: {
      scheduleNo: visit.scheduleNo || visit.invoiceNumber || '—',
      maintenanceTypeLabel: mTypeLabel,
      assetName: visit.assetName,
      technicianName: visit.technicianName || '—',
      sparePartsCost: visit.sparePartsCost,
      laborCost: visit.laborCost
    }
  };
}

export function mapReceptionBookingToPrintable(
  booking: ReceptionBooking,
  isAr: boolean
): PrintableDocData {
  const totalDiscount = booking.services.reduce((s, r) => s + (Number(r.discountAmount) || 0), 0);
  return {
    docType: 'reception_booking',
    number: booking.bookingNumber,
    issueDate: `${booking.bookingDate} ${booking.bookingTime}`,
    partyLabelAr: 'بيانات المريض والعيادة:',
    partyLabelEn: 'Patient & Clinic Info:',
    partyName: booking.patientName,
    partyPhone: booking.patientMobile,
    status: booking.outstandingAmount <= 0 ? 'paid' : booking.paidAmount > 0 ? 'partial' : 'unpaid',
    paymentMethodLabel: booking.modeOfPayment || (isAr ? 'نقدي' : 'Cash'),
    taxLevel: 'none',
    hideTaxTotals: true,
    subtotal: booking.total + totalDiscount,
    totalDiscount,
    totalTax: 0,
    grandTotal: booking.total,
    amountPaid: booking.paidAmount,
    notes: booking.notes,
    items: booking.services.map(s => ({
      id: s.id,
      description: s.description || s.appointmentTypeName,
      quantity: s.qty,
      unitPrice: s.rate,
      discountPercent: s.qty * s.rate > 0 ? Math.round((s.discountAmount / (s.qty * s.rate)) * 100) : 0,
      total: s.amount,
      extraCells: {
        discountAmount: s.discountAmount
      }
    })),
    fieldValues: {
      queueNumber: `#${booking.queueNumber}`,
      serviceUnitName: booking.serviceUnitName || booking.departmentName || '—',
      practitionerName: booking.practitionerName || '—'
    }
  };
}

export function buildFallbackSamplePrintableDoc(
  docType: PrintFormatDocType,
  taxRate: number,
  isAr: boolean
): PrintableDocData {
  const today = new Date().toISOString().split('T')[0];

  switch (docType) {
    case 'pos_receipt':
      return {
        docType,
        number: 'POS-2026-0042',
        issueDate: `${today} 14:35`,
        partyLabelAr: 'العميل:',
        partyLabelEn: 'Customer:',
        partyName: isAr ? 'عميل نقدي' : 'Walk-in Customer',
        partyPhone: '+966 50 555 1234',
        status: 'paid',
        warehouseName: isAr ? 'كاشير الفرع الرئيسي' : 'Main POS',
        paymentMethodLabel: isAr ? 'شبكة / مدى' : 'Card / Mada',
        taxLevel: 'invoice',
        invoiceTaxPercent: taxRate,
        subtotal: 200,
        totalDiscount: 0,
        totalTax: Math.round(200 * (taxRate / 100) * 100) / 100,
        grandTotal: Math.round(200 * (1 + taxRate / 100) * 100) / 100,
        amountPaid: Math.round(200 * (1 + taxRate / 100) * 100) / 100,
        items: [
          { id: 's-1', description: isAr ? 'منتج تجريبي 1' : 'Sample Item 1', quantity: 2, unitPrice: 60, total: 120 },
          { id: 's-2', description: isAr ? 'منتج تجريبي 2' : 'Sample Item 2', quantity: 1, unitPrice: 80, total: 80 }
        ],
        fieldValues: { posProfileName: isAr ? 'نقطة بيع رئيسية' : 'Main Terminal', cashierName: isAr ? 'أحمد علي' : 'Ahmed Ali', changeDue: 0 }
      };
    case 'payment_voucher':
      return {
        docType,
        number: 'PAY-2026-0018',
        issueDate: today,
        partyLabelAr: 'استلمنا من السادة:',
        partyLabelEn: 'Received From:',
        partyName: isAr ? 'مؤسسة الأفق للتجارة' : 'Horizon Trading Est.',
        status: 'paid',
        costCenterName: isAr ? 'الإدارة العامة' : 'Head Office',
        paymentMethodLabel: isAr ? 'تحويل بنكي' : 'Bank Transfer',
        taxLevel: 'none',
        hideTaxTotals: true,
        subtotal: 5000,
        totalDiscount: 0,
        totalTax: 0,
        grandTotal: 5000,
        amountPaid: 5000,
        notes: isAr ? 'دفعة مستحقة من حساب الفواتير' : 'Settlement payment on account',
        items: [{ id: 'p-1', description: isAr ? 'سداد دفعة من فاتورة مبيعات' : 'Invoice Payment Settlement', quantity: 1, unitPrice: 5000, total: 5000, extraCells: { refDoc: 'INV-2026-0010' } }],
        fieldValues: { voucherTypeLabel: isAr ? 'سند قبض مالي' : 'Receipt Voucher', referenceNumber: 'TRF-88291', linkedInvoiceNumber: 'INV-2026-0010' }
      };
    case 'journal_entry':
      return {
        docType,
        number: 'JV-2026-0012',
        issueDate: today,
        partyLabelAr: 'بيان القيد:',
        partyLabelEn: 'Remarks:',
        partyName: isAr ? 'قيد إثبات مصروفات إدارية وتشغيلية' : 'Administrative Expenses Accrual',
        status: 'sent',
        taxLevel: 'none',
        hideTaxTotals: true,
        subtotal: 4500,
        totalDiscount: 0,
        totalTax: 0,
        grandTotal: 4500,
        amountPaid: 4500,
        items: [
          { id: 'j-1', description: isAr ? 'مصروفات إدارية وعمومية' : 'Admin Expenses', quantity: 1, unitPrice: 4500, total: 4500, extraCells: { accountCode: '5201', costCenter: isAr ? 'المركز الرئيسي' : 'HQ', lineNotes: isAr ? 'استحقاق شهري' : 'Monthly', debit: 4500, credit: 0 } },
          { id: 'j-2', description: isAr ? 'البنك الأهلي الجاري' : 'Bank Current Account', quantity: 1, unitPrice: 4500, total: 4500, extraCells: { accountCode: '1102', costCenter: '—', lineNotes: isAr ? 'تحويل بنكي' : 'Transfer', debit: 0, credit: 4500 } }
        ],
        fieldValues: { referenceNumber: 'REF-109', totalDebit: 4500, totalCredit: 4500 },
        tableSummaryRows: [
          { labelAr: 'إجمالي المدين', labelEn: 'Total Debit', value: 4500, isTotal: true },
          { labelAr: 'إجمالي الدائن', labelEn: 'Total Credit', value: 4500, isTotal: true }
        ]
      };
    case 'expense_voucher':
      return {
        docType,
        number: 'EXP-2026-0007',
        issueDate: today,
        partyLabelAr: 'المستفيد:',
        partyLabelEn: 'Payee:',
        partyName: isAr ? 'شركة الاتصالات وتقنية المعلومات' : 'Telecom & IT Co.',
        status: 'paid',
        warehouseName: isAr ? 'الفرع الرئيسي' : 'Main Branch',
        paymentMethodLabel: isAr ? 'نقدي / عهدة' : 'Petty Cash',
        taxLevel: 'none',
        hideTaxTotals: true,
        subtotal: 1250,
        totalDiscount: 0,
        totalTax: 0,
        grandTotal: 1250,
        amountPaid: 1250,
        items: [{ id: 'e-1', description: isAr ? 'فاتورة الإنترنت والألياف البصرية' : 'Fiber Internet Bill', quantity: 1, unitPrice: 1250, total: 1250, extraCells: { category: isAr ? 'مصروفات اتصالات' : 'Telecom Expense' } }],
        fieldValues: { categoryLabel: isAr ? 'مصروفات اتصالات' : 'Telecom', referenceNumber: 'BILL-4451' }
      };
    case 'stock_entry':
      return {
        docType,
        number: 'STE-2026-0009',
        issueDate: today,
        partyLabelAr: 'مسار الحركة:',
        partyLabelEn: 'Warehouse Routing:',
        partyName: isAr ? 'المستودع الرئيسي ← مستودع الإنتاج' : 'Main WH → Production WH',
        status: 'sent',
        taxLevel: 'none',
        hideTaxTotals: true,
        subtotal: 3200,
        totalDiscount: 0,
        totalTax: 0,
        grandTotal: 3200,
        amountPaid: 0,
        items: [
          { id: 'st-1', itemCode: 'RM-001', description: isAr ? 'مادة خام أولى' : 'Raw Material A', quantity: 20, unitPrice: 100, total: 2000, extraCells: { unit: isAr ? 'كجم' : 'Kg' } },
          { id: 'st-2', itemCode: 'RM-002', description: isAr ? 'مادة تعبئة وتغليف' : 'Packaging Box', quantity: 40, unitPrice: 30, total: 1200, extraCells: { unit: isAr ? 'قطعة' : 'Pcs' } }
        ],
        fieldValues: { entryTypeLabel: isAr ? 'تحويل بين مستودعات' : 'Material Transfer', sourceWarehouseName: isAr ? 'المستودع الرئيسي' : 'Main WH', targetWarehouseName: isAr ? 'مستودع الإنتاج' : 'Production WH', referenceDoc: 'WO-2026-003' }
      };
    case 'stock_reconciliation':
      return {
        docType,
        number: 'RECO-2026-0004',
        issueDate: today,
        partyLabelAr: 'المستودع:',
        partyLabelEn: 'Warehouse:',
        partyName: isAr ? 'المستودع الرئيسي' : 'Main Warehouse',
        status: 'sent',
        taxLevel: 'none',
        hideTaxTotals: true,
        subtotal: 450,
        totalDiscount: 0,
        totalTax: 0,
        grandTotal: 450,
        amountPaid: 0,
        items: [
          { id: 'sr-1', itemCode: 'ITM-101', description: isAr ? 'صنف مخزني تجريبي' : 'Sample Stock Item', quantity: 53, unitPrice: 150, total: 450, extraCells: { currentQty: 50, qtyDiff: 3 } }
        ],
        fieldValues: { purposeLabel: isAr ? 'جرد وتسوية مخزنية' : 'Stock Reconciliation', totalDifferenceQty: 3 },
        tableSummaryRows: [
          { labelAr: 'صافي فرق الكمية', labelEn: 'Total Qty Diff', value: 3 },
          { labelAr: 'صافي فرق القيمة', labelEn: 'Net Variance', value: 450, isTotal: true, isHighlight: true }
        ]
      };
    case 'salary_slip':
      return {
        docType,
        number: 'SAL-2026-0031',
        issueDate: today,
        partyLabelAr: 'بيانات الموظف:',
        partyLabelEn: 'Employee Details:',
        partyName: isAr ? 'خالد عبد الرحمن السعيد' : 'Khalid Al-Saeed',
        status: 'paid',
        taxLevel: 'none',
        hideTaxTotals: true,
        subtotal: 9500,
        totalDiscount: 500,
        totalTax: 0,
        grandTotal: 9000,
        amountPaid: 9000,
        items: [
          { id: 'ss-1', description: isAr ? 'الراتب الأساسي' : 'Basic Salary', quantity: 1, unitPrice: 7000, total: 7000, extraCells: { componentType: isAr ? 'استحقاق' : 'Earning' } },
          { id: 'ss-2', description: isAr ? 'بدل سكن ونقل' : 'Housing & Transport', quantity: 1, unitPrice: 2500, total: 2500, extraCells: { componentType: isAr ? 'استحقاق' : 'Earning' } },
          { id: 'ss-3', description: isAr ? 'تأمينات اجتماعية' : 'Social Insurance', quantity: 1, unitPrice: -500, total: -500, extraCells: { componentType: isAr ? 'استقطاع' : 'Deduction' } }
        ],
        fieldValues: { monthYear: isAr ? 'نوفمبر 2026' : 'Nov 2026', department: isAr ? 'المالية والمحاسبة' : 'Finance', position: isAr ? 'محاسب أول' : 'Senior Accountant', presentDays: '26 / 26', absentDays: 0, overtimeHours: 4, grossSalary: 9500, totalDeductions: 500 },
        tableSummaryRows: [
          { labelAr: 'إجمالي المستحقات', labelEn: 'Gross Pay', value: 9500 },
          { labelAr: 'إجمالي الاستقطاعات', labelEn: 'Deductions', value: 500, isNegative: true },
          { labelAr: 'صافي الراتب المستحق', labelEn: 'Net Payable', value: 9000, isTotal: true, isHighlight: true }
        ]
      };
    case 'project_contract':
      return {
        docType,
        number: 'CNT-2026-0005',
        issueDate: today,
        dueDate: today,
        partyLabelAr: 'الطرف الثاني:',
        partyLabelEn: 'Second Party:',
        partyName: isAr ? 'شركة البناء المتكامل للمقاولات' : 'Integrated Construction Co.',
        status: 'sent',
        taxLevel: 'none',
        hideTaxTotals: true,
        subtotal: 450000,
        totalDiscount: 0,
        totalTax: 0,
        grandTotal: 450000,
        amountPaid: 0,
        items: [
          { id: 'cnt-1', description: isAr ? 'عقد تنفيذ الأعمال الإنشائية والتشطيبات' : 'Construction & Finishing Scope', quantity: 1, unitPrice: 450000, total: 450000 }
        ],
        fieldValues: { contractTitle: isAr ? 'عقد مقاولات عامة' : 'General Contracting Agreement', startDate: today, projectName: isAr ? 'مشروع برج الأعمال' : 'Business Tower Project', retentionPercent: '5%' }
      };
    case 'project_certificate':
      return {
        docType,
        number: 'CERT-2026-0003',
        issueDate: today,
        partyLabelAr: 'الجهة المالكة / المقاول:',
        partyLabelEn: 'Client / Contractor:',
        partyName: isAr ? 'شركة التطوير العقاري الحديثة' : 'Modern Real Estate Dev.',
        status: 'partial',
        costCenterName: isAr ? 'مشروع برج الأعمال' : 'Business Tower',
        taxLevel: 'invoice',
        invoiceTaxPercent: taxRate,
        subtotal: 120000,
        totalDiscount: 12000,
        totalTax: Math.round(120000 * (taxRate / 100)),
        grandTotal: 108000 + Math.round(120000 * (taxRate / 100)),
        amountPaid: 50000,
        items: [
          { id: 'pc-1', itemCode: '101', description: isAr ? 'أعمال الخرسانة المسلحة' : 'Concrete Works', quantity: 100, unitPrice: 1200, total: 120000, extraCells: { unit: isAr ? 'م3' : 'm3', contractQty: 500, prevQty: 200, currQty: 100 } }
        ],
        fieldValues: { certificateTypeLabel: isAr ? 'مستخلص جاري (رقم 3)' : 'Progress Certificate #3', periodRange: `${today} — ${today}`, projectName: isAr ? 'مشروع برج الأعمال' : 'Business Tower', contractNumber: 'CNT-2026-0005' }
      };
    case 'work_order':
      return {
        docType,
        number: 'WO-2026-0014',
        issueDate: today,
        dueDate: today,
        partyLabelAr: 'المنتج والمستودع:',
        partyLabelEn: 'Production Item:',
        partyName: isAr ? 'منتج تام الصنع - نموذج أ' : 'Finished Product - Model A',
        status: 'sent',
        warehouseName: isAr ? 'مستودع الإنتاج' : 'Production WH',
        taxLevel: 'none',
        hideTaxTotals: true,
        subtotal: 6400,
        totalDiscount: 0,
        totalTax: 0,
        grandTotal: 6400,
        amountPaid: 0,
        items: [
          { id: 'wo-1', itemCode: 'RM-10', description: isAr ? 'مادة خام أساسية' : 'Primary Raw Material', quantity: 50, unitPrice: 100, total: 5000, extraCells: { unit: isAr ? 'كجم' : 'Kg' } },
          { id: 'wo-2', itemCode: 'RM-11', description: isAr ? 'مكونات تجميع' : 'Assembly Components', quantity: 20, unitPrice: 70, total: 1400, extraCells: { unit: isAr ? 'قطعة' : 'Pcs' } }
        ],
        fieldValues: { productionItemName: isAr ? 'منتج تام الصنع - نموذج أ' : 'Finished Product - Model A', bomNo: 'BOM-001', qtyToManufacture: 100, producedQty: 40, sourceWarehouseName: isAr ? 'مستودع الخامات' : 'Raw Materials WH', targetWarehouseName: isAr ? 'مستودع التام' : 'Finished Goods WH', estimatedCost: 6400 }
      };
    case 'bill_of_materials':
      return {
        docType,
        number: 'BOM-2026-001',
        issueDate: today,
        partyLabelAr: 'المنتج النهائي:',
        partyLabelEn: 'Finished Good:',
        partyName: isAr ? 'منتج تصنيع قياسي' : 'Standard Manufactured Product',
        status: 'sent',
        taxLevel: 'none',
        hideTaxTotals: true,
        subtotal: 420,
        totalDiscount: 0,
        totalTax: 0,
        grandTotal: 500,
        amountPaid: 0,
        items: [
          { id: 'bm-1', itemCode: 'RM-01', description: isAr ? 'ألوح معدنية' : 'Metal Sheets', quantity: 4, unitPrice: 80, total: 320, extraCells: { unit: isAr ? 'لوح' : 'Sheet' } },
          { id: 'bm-2', itemCode: 'RM-02', description: isAr ? 'طلاء ومواد تثبيت' : 'Coating & Fasteners', quantity: 2, unitPrice: 50, total: 100, extraCells: { unit: isAr ? 'لتر' : 'Ltr' } }
        ],
        fieldValues: { bomQty: isAr ? '1 وحدة' : '1 Unit', rawMaterialCost: 420, operatingCost: 80, unitCost: 500 },
        tableSummaryRows: [
          { labelAr: 'تكلفة المواد الخام', labelEn: 'Raw Material Cost', value: 420 },
          { labelAr: 'التكلفة التشغيلية', labelEn: 'Operating Cost', value: 80 },
          { labelAr: 'تكلفة الوحدة', labelEn: 'Unit Cost', value: 500, isTotal: true, isHighlight: true }
        ]
      };
    case 'maintenance_visit':
      return {
        docType,
        number: 'MV-2026-0021',
        issueDate: today,
        dueDate: today,
        partyLabelAr: 'الأصل والعميل:',
        partyLabelEn: 'Asset & Customer:',
        partyName: isAr ? 'مؤسسة التجهيزات الصناعية' : 'Industrial Equip. Co.',
        status: 'paid',
        taxLevel: 'none',
        hideTaxTotals: true,
        subtotal: 850,
        totalDiscount: 0,
        totalTax: 0,
        grandTotal: 850,
        amountPaid: 0,
        notes: isAr ? 'فحص دوري وتغيير الفلاتر والزيوت ومعايرة الحساسات' : 'Routine check, filter replacement & calibration',
        items: [
          { id: 'mv-1', description: isAr ? 'قطع غيار وفلاتر أصلية' : 'Original Filters & Spare Parts', quantity: 1, unitPrice: 500, total: 500 },
          { id: 'mv-2', description: isAr ? 'أجور الفحص الفني والتركيب' : 'Technician Service Fee', quantity: 1, unitPrice: 350, total: 350 }
        ],
        fieldValues: { scheduleNo: 'MS-2026-004', maintenanceTypeLabel: isAr ? 'صيانة وقائية' : 'Preventive', assetName: isAr ? 'خط الإنتاج رقم 2' : 'Production Line #2', technicianName: isAr ? 'م. طارق محمود' : 'Eng. Tarek Mahmoud', sparePartsCost: 500, laborCost: 350 }
      };
    case 'reception_booking':
      return {
        docType,
        number: 'VIS-2026-0108',
        issueDate: `${today} 10:15`,
        partyLabelAr: 'بيانات المريض:',
        partyLabelEn: 'Patient Info:',
        partyName: isAr ? 'سارة محمد عبد الله' : 'Sara Mohammed',
        partyPhone: '01001234567',
        status: 'paid',
        paymentMethodLabel: isAr ? 'نقدي' : 'Cash',
        taxLevel: 'none',
        hideTaxTotals: true,
        subtotal: 350,
        totalDiscount: 50,
        totalTax: 0,
        grandTotal: 300,
        amountPaid: 300,
        items: [
          { id: 'rb-1', description: isAr ? 'كشف استشاري باطنة' : 'Internal Medicine Consultation', quantity: 1, unitPrice: 350, discountPercent: 14, total: 300, extraCells: { discountAmount: 50 } }
        ],
        fieldValues: { queueNumber: '#12', serviceUnitName: isAr ? 'عيادة الباطنة' : 'Internal Medicine Clinic', practitionerName: isAr ? 'د. محمود حسن' : 'Dr. Mahmoud Hassan' }
      };
    default:
      return {
        docType,
        number: 'PREVIEW-2026-0001',
        issueDate: today,
        dueDate: today,
        partyLabelAr: docType.startsWith('purchase') ? 'بيانات المورد:' : 'بيانات العميل:',
        partyLabelEn: docType.startsWith('purchase') ? 'Supplier:' : 'Customer:',
        partyName: isAr ? 'شركة النخبة للتوريدات الحديثة' : 'Elite Modern Supplies Co.',
        partyPhone: '+966 50 123 4567',
        partyTaxNumber: '310000000000003',
        status: 'unpaid',
        warehouseName: isAr ? 'المستودع الرئيسي' : 'Main Warehouse',
        costCenterName: isAr ? 'المركز الرئيسي' : 'Headquarters',
        paymentMethodLabel: isAr ? 'تحويل بنكي' : 'Bank Transfer',
        taxLevel: 'invoice',
        invoiceTaxPercent: taxRate,
        subtotal: 10000,
        totalDiscount: 500,
        totalTax: Math.round(10000 * (taxRate / 100) * 100) / 100,
        grandTotal: Math.round(10000 * (1 + taxRate / 100) * 100) / 100,
        amountPaid: 0,
        notes: isAr ? 'نموذج معاينة مباشر من استوديو Build' : 'Live preview document from Build Studio',
        items: [
          { id: 'prev-1', itemCode: 'ITM-101', description: isAr ? 'بند تجريبي أول - خدمات وتوريدات' : 'Sample Line Item 1', quantity: 2, unitPrice: 3500, discountPercent: 0, taxPercent: taxRate, total: 7000 },
          { id: 'prev-2', itemCode: 'ITM-102', description: isAr ? 'بند تجريبي ثاني - أجهزة ومعدات' : 'Sample Line Item 2', quantity: 1, unitPrice: 3500, discountPercent: 14, taxPercent: taxRate, total: 3000 }
        ]
      };
  }
}
