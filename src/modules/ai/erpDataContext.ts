import type { ErpContextType } from '../../context/ErpContext';
import { AiScopeModule } from './aiTypes';

function round2(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function tokenizeQuery(query?: string): string[] {
  if (!query) return [];
  return query
    .toLowerCase()
    .split(/[\s,،.;:/\\-]+/)
    .map(t => t.trim())
    .filter(t => t.length >= 2);
}

function scoreRecordMatch(record: unknown, tokens: string[]): number {
  if (tokens.length === 0) return 0;
  let hay = '';
  try {
    hay = JSON.stringify(record).toLowerCase();
  } catch {
    return 0;
  }
  let hits = 0;
  for (const tok of tokens) {
    if (hay.includes(tok)) hits += 1;
  }
  return hits;
}

function pickPrioritized<T>(
  records: T[],
  tokens: string[],
  limit: number,
  priorityPredicate?: (r: T) => boolean
): T[] {
  if (records.length <= limit) return records;
  const scored = records.map((rec, idx) => {
    const qScore = scoreRecordMatch(rec, tokens) * 100;
    const pScore = priorityPredicate && priorityPredicate(rec) ? 20 : 0;
    return { rec, score: qScore + pScore, idx };
  });
  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  return scored.slice(0, limit).map(s => s.rec);
}

export interface ErpCoverageMetrics {
  salesInvoicesCount: number;
  quotesAndOrdersCount: number;
  purchaseInvoicesCount: number;
  posInvoicesCount: number;
  receptionBookingsCount: number;
  pendingRequestsCount: number;
  clientsAndSuppliersCount: number;
  inventoryItemsCount: number;
  employeesCount: number;
  projectsCount: number;
  journalsAndPaymentsCount: number;
  totalEntitiesCount: number;
}

export function getErpCoverageMetrics(erp: ErpContextType): ErpCoverageMetrics {
  const invoices = Array.isArray(erp.invoices) ? erp.invoices : [];
  const purchaseInvoices = Array.isArray(erp.purchaseInvoices) ? erp.purchaseInvoices : [];
  const posInvoices = Array.isArray(erp.posInvoices) ? erp.posInvoices : [];
  const receptionBookings = Array.isArray(erp.receptionBookings) ? erp.receptionBookings : [];
  const hrLeaveRequests = Array.isArray(erp.hrLeaveRequests) ? erp.hrLeaveRequests : [];
  const employeeExpenseClaims = Array.isArray(erp.employeeExpenseClaims) ? erp.employeeExpenseClaims : [];
  const maintenanceIssues = Array.isArray(erp.maintenanceIssues) ? erp.maintenanceIssues : [];
  const crmLeads = Array.isArray(erp.crmLeads) ? erp.crmLeads : [];
  const clients = Array.isArray(erp.clients) ? erp.clients : [];
  const suppliers = Array.isArray(erp.suppliers) ? erp.suppliers : [];
  const inventory = Array.isArray(erp.inventory) ? erp.inventory : [];
  const employees = Array.isArray(erp.employees) ? erp.employees : [];
  const projects = Array.isArray(erp.projects) ? erp.projects : [];
  const journalEntries = Array.isArray(erp.journalEntries) ? erp.journalEntries : [];
  const paymentEntries = Array.isArray(erp.paymentEntries) ? erp.paymentEntries : [];

  const salesInvoicesCount = invoices.filter(i => i.type === 'invoice').length;
  const quotesAndOrdersCount =
    invoices.filter(i => i.type === 'quote' || i.type === 'sales_order').length +
    purchaseInvoices.filter(p => p.docType === 'purchase_order').length;

  const pendingRequestsCount =
    hrLeaveRequests.filter(l => l.status === 'pending').length +
    employeeExpenseClaims.filter(c => c.status === 'draft').length +
    maintenanceIssues.filter(m => m.status === 'open' || m.status === 'in_progress').length +
    receptionBookings.filter(b => b.status === 'Unpaid' || b.status === 'Partly Paid').length +
    crmLeads.filter(l => l.status === 'open' || l.status === 'lead').length;

  const totalEntitiesCount =
    invoices.length +
    purchaseInvoices.length +
    posInvoices.length +
    receptionBookings.length +
    hrLeaveRequests.length +
    employeeExpenseClaims.length +
    maintenanceIssues.length +
    clients.length +
    suppliers.length +
    inventory.length +
    employees.length +
    projects.length +
    journalEntries.length +
    paymentEntries.length;

  return {
    salesInvoicesCount,
    quotesAndOrdersCount,
    purchaseInvoicesCount: purchaseInvoices.filter(p => p.docType !== 'purchase_order').length,
    posInvoicesCount: posInvoices.length,
    receptionBookingsCount: receptionBookings.length,
    pendingRequestsCount,
    clientsAndSuppliersCount: clients.length + suppliers.length,
    inventoryItemsCount: inventory.length,
    employeesCount: employees.length,
    projectsCount: projects.length,
    journalsAndPaymentsCount: journalEntries.length + paymentEntries.length,
    totalEntitiesCount,
  };
}

export function buildErpContextSnapshot(
  erp: ErpContextType,
  options: { scope?: AiScopeModule; query?: string } = {}
): string {
  const scope: AiScopeModule = options.scope || 'all';
  const query = options.query;
  const tokens = tokenizeQuery(query);
  const isFocused = (mod: AiScopeModule) => scope === 'all' || scope === mod;
  const limitFor = (mod: AiScopeModule, allCap: number, focusedCap: number) =>
    scope === mod ? focusedCap : allCap;

  const settings = erp.settings;
  const activeCompany = erp.activeCompany;
  const branches = Array.isArray(erp.branches) ? erp.branches : [];
  const costCenters = Array.isArray(erp.costCenters) ? erp.costCenters : [];
  const fiscalYears = Array.isArray(erp.fiscalYears) ? erp.fiscalYears : [];

  const invoices = Array.isArray(erp.invoices) ? erp.invoices : [];
  const clients = Array.isArray(erp.clients) ? erp.clients : [];
  const suppliers = Array.isArray(erp.suppliers) ? erp.suppliers : [];
  const purchaseInvoices = Array.isArray(erp.purchaseInvoices) ? erp.purchaseInvoices : [];
  const posInvoices = Array.isArray(erp.posInvoices) ? erp.posInvoices : [];
  const posSessions = Array.isArray(erp.posSessions) ? erp.posSessions : [];
  const inventory = Array.isArray(erp.inventory) ? erp.inventory : [];
  const warehouses = Array.isArray(erp.warehouses) ? erp.warehouses : [];
  const stockEntries = Array.isArray(erp.stockEntries) ? erp.stockEntries : [];
  const stockReconciliations = Array.isArray(erp.stockReconciliations) ? erp.stockReconciliations : [];
  const chartOfAccounts = Array.isArray(erp.chartOfAccounts) ? erp.chartOfAccounts : [];
  const paymentMethods = Array.isArray(erp.paymentMethods) ? erp.paymentMethods : [];
  const journalEntries = Array.isArray(erp.journalEntries) ? erp.journalEntries : [];
  const paymentEntries = Array.isArray(erp.paymentEntries) ? erp.paymentEntries : [];
  const expenses = Array.isArray(erp.expenses) ? erp.expenses : [];
  const fixedAssets = Array.isArray(erp.fixedAssets) ? erp.fixedAssets : [];
  const employees = Array.isArray(erp.employees) ? erp.employees : [];
  const hrDepartments = Array.isArray(erp.hrDepartments) ? erp.hrDepartments : [];
  const hrLeaveRequests = Array.isArray(erp.hrLeaveRequests) ? erp.hrLeaveRequests : [];
  const employeeExpenseClaims = Array.isArray(erp.employeeExpenseClaims) ? erp.employeeExpenseClaims : [];
  const hrPenaltiesRewards = Array.isArray(erp.hrPenaltiesRewards) ? erp.hrPenaltiesRewards : [];
  const attendanceRecords = Array.isArray(erp.attendanceRecords) ? erp.attendanceRecords : [];
  const salarySlips = Array.isArray(erp.salarySlips) ? erp.salarySlips : [];
  const biometricDevices = Array.isArray(erp.biometricDevices) ? erp.biometricDevices : [];
  const projects = Array.isArray(erp.projects) ? erp.projects : [];
  const projectTasks = Array.isArray(erp.projectTasks) ? erp.projectTasks : [];
  const contracts = Array.isArray(erp.contracts) ? erp.contracts : [];
  const certificates = Array.isArray(erp.certificates) ? erp.certificates : [];
  const boms = Array.isArray(erp.boms) ? erp.boms : [];
  const workOrders = Array.isArray(erp.workOrders) ? erp.workOrders : [];
  const crmLeads = Array.isArray(erp.crmLeads) ? erp.crmLeads : [];
  const crmOpportunities = Array.isArray(erp.crmOpportunities) ? erp.crmOpportunities : [];
  const crmActivities = Array.isArray(erp.crmActivities) ? erp.crmActivities : [];
  const maintenanceSchedules = Array.isArray(erp.maintenanceSchedules) ? erp.maintenanceSchedules : [];
  const maintenanceVisits = Array.isArray(erp.maintenanceVisits) ? erp.maintenanceVisits : [];
  const maintenanceIssues = Array.isArray(erp.maintenanceIssues) ? erp.maintenanceIssues : [];
  const receptionBookings = Array.isArray(erp.receptionBookings) ? erp.receptionBookings : [];
  const patients = Array.isArray(erp.patients) ? erp.patients : [];
  const medicalDepartments = Array.isArray(erp.medicalDepartments) ? erp.medicalDepartments : [];
  const healthcarePractitioners = Array.isArray(erp.healthcarePractitioners) ? erp.healthcarePractitioners : [];
  const healthcareServiceUnits = Array.isArray(erp.healthcareServiceUnits) ? erp.healthcareServiceUnits : [];
  const appointmentTypes = Array.isArray(erp.appointmentTypes) ? erp.appointmentTypes : [];
  const waPilotLogs = Array.isArray(erp.waPilotLogs) ? erp.waPilotLogs : [];
  const activityLogs = Array.isArray(erp.activityLogs) ? erp.activityLogs : [];

  // Exact aggregations across 100% of records
  const salesOnly = invoices.filter(i => i.type === 'invoice' && i.status !== 'cancelled');
  const quotesList = invoices.filter(i => i.type === 'quote');
  const salesOrdersList = invoices.filter(i => i.type === 'sales_order');
  const purchaseBills = purchaseInvoices.filter(p => p.docType !== 'purchase_order' && p.status !== 'cancelled');
  const purchaseOrders = purchaseInvoices.filter(p => p.docType === 'purchase_order');
  const lowStockItems = inventory.filter(item => item.type !== 'service' && item.stockQuantity <= item.minStockAlert);

  const expensesByCategory: Record<string, number> = {};
  for (const exp of expenses) {
    const cat = String(exp.category || 'other');
    expensesByCategory[cat] = round2((expensesByCategory[cat] || 0) + (Number(exp.amount) || 0));
  }

  const bookingStatusCounts: Record<string, { count: number; total: number; paid: number; outstanding: number }> = {};
  for (const b of receptionBookings) {
    const st = String(b.status || 'Unknown');
    if (!bookingStatusCounts[st]) {
      bookingStatusCounts[st] = { count: 0, total: 0, paid: 0, outstanding: 0 };
    }
    bookingStatusCounts[st].count += 1;
    bookingStatusCounts[st].total = round2(bookingStatusCounts[st].total + (Number(b.total) || 0));
    bookingStatusCounts[st].paid = round2(bookingStatusCounts[st].paid + (Number(b.paidAmount) || 0));
    bookingStatusCounts[st].outstanding = round2(bookingStatusCounts[st].outstanding + (Number(b.outstandingAmount) || 0));
  }

  const snapshot: Record<string, unknown> = {
    generatedAt: new Date().toISOString(),
    todayDate: new Date().toISOString().split('T')[0],
    currentUser: erp.currentUser
      ? {
          id: erp.currentUser.id,
          name: erp.currentUser.name,
          role: erp.currentUser.role,
        }
      : undefined,
    companyProfile: {
      id: activeCompany?.id,
      nameAr: settings?.name,
      nameEn: settings?.nameEn,
      currency: settings?.currency,
      currencySymbol: settings?.currencySymbol,
      taxRatePercent: settings?.taxRate,
      fiscalYear: settings?.fiscalYear,
      domain: settings?.domain,
      branches: branches.map(b => ({ id: b.id, code: b.code, nameAr: b.nameAr, isDefault: b.isDefault })),
      costCenters: costCenters.map(c => ({ id: c.id, code: c.code, nameAr: c.nameAr, budget: c.budget })),
      fiscalYears: fiscalYears.map(fy => ({ name: fy.name, start: fy.yearStartDate, end: fy.yearEndDate, isClosed: fy.isClosed })),
      paymentMethods: paymentMethods.map(pm => ({
        id: pm.id,
        code: pm.code,
        nameAr: pm.nameAr,
        nameEn: pm.nameEn,
        type: pm.type,
        defaultAccountId: pm.defaultAccountId,
      })),
    },
    exactComputedStats: erp.stats || {},
    systemTotalsAndCounts: {
      salesInvoices: {
        totalCount: invoices.filter(i => i.type === 'invoice').length,
        activeCount: salesOnly.length,
        unpaidOrPartialCount: salesOnly.filter(i => i.status === 'submitted' || i.status === 'partial' || i.status === 'overdue').length,
        overdueCount: salesOnly.filter(i => i.status === 'overdue').length,
        cancelledCount: invoices.filter(i => i.type === 'invoice' && i.status === 'cancelled').length,
        returnsCount: invoices.filter(i => i.isReturn).length,
        totalBilled: round2(salesOnly.reduce((s, i) => s + (i.isReturn ? -Math.abs(i.grandTotal) : i.grandTotal), 0)),
        totalPaid: round2(salesOnly.reduce((s, i) => s + (i.amountPaid || 0), 0)),
      },
      quotesAndOrders: {
        quotesCount: quotesList.length,
        salesOrdersCount: salesOrdersList.length,
        purchaseOrdersCount: purchaseOrders.length,
      },
      pos: {
        posInvoicesCount: posInvoices.length,
        posSessionsCount: posSessions.length,
        openSessionsCount: posSessions.filter(s => s.status === 'open').length,
        posTotalSales: round2(posInvoices.filter(p => p.status !== 'voided' && !p.isReturn).reduce((s, p) => s + (p.grandTotal || 0), 0)),
      },
      purchases: {
        purchaseBillsCount: purchaseBills.length,
        unpaidBillsCount: purchaseBills.filter(p => p.status === 'submitted' || p.status === 'partial').length,
        totalPurchased: round2(purchaseBills.reduce((s, p) => s + (p.isReturn ? -Math.abs(p.grandTotal) : p.grandTotal), 0)),
        totalPaid: round2(purchaseBills.reduce((s, p) => s + (p.amountPaid || 0), 0)),
      },
      accounting: {
        accountsCount: chartOfAccounts.length,
        journalEntriesCount: journalEntries.length,
        paymentEntriesCount: paymentEntries.length,
        expensesCount: expenses.length,
        expensesTotal: round2(expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0)),
        expensesByCategory,
        fixedAssetsCount: fixedAssets.length,
        fixedAssetsCost: round2(fixedAssets.reduce((s, a) => s + (Number(a.purchaseCost) || 0), 0)),
      },
      stock: {
        itemsCount: inventory.length,
        warehousesCount: warehouses.length,
        stockEntriesCount: stockEntries.length,
        stockReconciliationsCount: stockReconciliations.length,
        lowStockItemsCount: lowStockItems.length,
      },
      requestsAndTickets: {
        hrLeaveRequestsTotal: hrLeaveRequests.length,
        hrLeaveRequestsPending: hrLeaveRequests.filter(l => l.status === 'pending').length,
        employeeExpenseClaimsTotal: employeeExpenseClaims.length,
        employeeExpenseClaimsDraftOrApproved: employeeExpenseClaims.filter(c => c.status === 'draft' || c.status === 'approved').length,
        hrPenaltiesRewardsCount: hrPenaltiesRewards.length,
        maintenanceIssuesTotal: maintenanceIssues.length,
        maintenanceIssuesOpen: maintenanceIssues.filter(m => m.status === 'open' || m.status === 'in_progress').length,
        maintenanceVisitsCount: maintenanceVisits.length,
        crmLeadsCount: crmLeads.length,
        crmOpportunitiesCount: crmOpportunities.length,
      },
      healthcare: {
        patientsCount: patients.length,
        practitionersCount: healthcarePractitioners.length,
        serviceUnitsCount: healthcareServiceUnits.length,
        appointmentTypesCount: appointmentTypes.length,
        receptionBookingsCount: receptionBookings.length,
        bookingsByStatus: bookingStatusCounts,
      },
      hrAndPayroll: {
        employeesCount: employees.length,
        activeEmployeesCount: employees.filter(e => e.isActive).length,
        departmentsCount: hrDepartments.length,
        attendanceRecordsCount: attendanceRecords.length,
        salarySlipsCount: salarySlips.length,
        biometricDevicesCount: biometricDevices.length,
      },
      projectsAndManufacturing: {
        projectsCount: projects.length,
        projectTasksCount: projectTasks.length,
        contractsCount: contracts.length,
        certificatesCount: certificates.length,
        bomsCount: boms.length,
        workOrdersCount: workOrders.length,
      },
      messagingLogsCount: waPilotLogs.length,
    },
  };

  if (isFocused('selling')) {
    snapshot.sellingDetails = {
      invoicesQuotesAndOrders: pickPrioritized(
        invoices,
        tokens,
        limitFor('selling', 40, 120),
        i => i.status === 'overdue' || i.status === 'submitted' || i.status === 'partial' || i.type !== 'invoice'
      ).map(i => ({
        id: i.id,
        number: i.number,
        type: i.type,
        clientId: i.clientId,
        clientName: i.clientName,
        issueDate: i.issueDate,
        dueDate: i.dueDate,
        grandTotal: i.grandTotal,
        amountPaid: i.amountPaid,
        outstanding: round2((i.grandTotal || 0) - (i.amountPaid || 0)),
        status: i.status,
        isReturn: Boolean(i.isReturn),
        branchName: i.branchName,
        costCenterName: i.costCenterName,
        itemsCount: Array.isArray(i.items) ? i.items.length : 0,
        itemsSummary: Array.isArray(i.items)
          ? i.items.slice(0, 6).map(it => `${it.description} (${it.quantity}×${it.unitPrice})`)
          : [],
      })),
      clients: pickPrioritized(clients, tokens, limitFor('selling', 50, 120), c => c.balanceDue > 0).map(c => ({
        id: c.id,
        name: c.name,
        phone: c.phone,
        city: c.city,
        totalBilled: c.totalBilled,
        totalPaid: c.totalPaid,
        balanceDue: c.balanceDue,
      })),
    };
  }

  if (isFocused('pos')) {
    snapshot.posDetails = {
      sessions: posSessions.slice(0, 20).map(s => ({
        sessionNo: s.sessionNo,
        profile: s.posProfileName,
        cashierName: s.cashierName,
        openingDate: s.openingDate,
        status: s.status,
        openingCash: s.openingCash,
        netSales: s.netSales,
        invoicesCount: s.invoicesCount,
      })),
      posInvoices: pickPrioritized(posInvoices, tokens, limitFor('pos', 25, 80)).map(p => ({
        posInvoiceNo: p.posInvoiceNo,
        postingDate: p.postingDate,
        clientName: p.clientName,
        cashierName: p.cashierName,
        grandTotal: p.grandTotal,
        paidAmount: p.paidAmount,
        status: p.status,
        isReturn: Boolean(p.isReturn),
      })),
    };
  }

  if (isFocused('buying')) {
    snapshot.buyingDetails = {
      purchaseOrdersAndBills: pickPrioritized(
        purchaseInvoices,
        tokens,
        limitFor('buying', 35, 110),
        p => p.status === 'submitted' || p.status === 'partial' || p.docType === 'purchase_order'
      ).map(p => ({
        id: p.id,
        billNumber: p.billNumber,
        docType: p.docType || 'purchase_invoice',
        supplierId: p.supplierId,
        supplierName: p.supplierName,
        billDate: p.billDate,
        dueDate: p.dueDate,
        grandTotal: p.grandTotal,
        amountPaid: p.amountPaid,
        outstanding: round2((p.grandTotal || 0) - (p.amountPaid || 0)),
        status: p.status,
      })),
      suppliers: pickPrioritized(suppliers, tokens, limitFor('buying', 50, 120), s => s.balanceDue > 0).map(s => ({
        id: s.id,
        name: s.name,
        phone: s.phone,
        category: s.category,
        totalPurchased: s.totalPurchased,
        totalPaid: s.totalPaid,
        balanceDue: s.balanceDue,
      })),
    };
  }

  if (isFocused('accounting')) {
    snapshot.accountingDetails = {
      keyAccounts: pickPrioritized(
        chartOfAccounts,
        tokens,
        limitFor('accounting', 45, 120),
        a => !a.isGroup || Math.abs(a.balance || 0) > 0
      ).map(a => ({
        id: a.id,
        code: a.code,
        nameAr: a.nameAr,
        nameEn: a.nameEn,
        rootType: a.rootType,
        isGroup: a.isGroup,
        balance: a.balance,
      })),
      journalEntries: pickPrioritized(journalEntries, tokens, limitFor('accounting', 25, 90)).map(j => ({
        entryNumber: j.entryNumber,
        date: j.date,
        totalDebit: j.totalDebit,
        totalCredit: j.totalCredit,
        status: j.status,
        remarks: j.remarks,
      })),
      paymentEntries: pickPrioritized(paymentEntries, tokens, limitFor('accounting', 25, 90)).map(p => ({
        paymentNumber: p.paymentNumber,
        type: p.type,
        partyName: p.partyName,
        amount: p.amount,
        date: p.date,
        modeOfPayment: p.modeOfPayment,
        linkedInvoiceNumber: p.linkedInvoiceNumber,
        status: p.status,
      })),
      expenses: pickPrioritized(expenses, tokens, limitFor('accounting', 30, 100)).map(e => ({
        title: e.title,
        category: e.category,
        amount: e.amount,
        date: e.date,
        payee: e.payee,
        costCenterName: e.costCenterName,
      })),
      fixedAssets: fixedAssets.slice(0, 35).map(fa => ({
        assetCode: fa.assetCode,
        name: fa.name,
        category: fa.category,
        purchaseCost: fa.purchaseCost,
        status: fa.status,
      })),
    };
  }

  if (isFocused('stock')) {
    snapshot.stockDetails = {
      warehouses: warehouses.map(w => ({ id: w.id, name: w.name, code: w.code, location: w.location, isDefault: w.isDefault })),
      lowStockAlerts: lowStockItems.slice(0, 50).map(it => ({
        id: it.id,
        sku: it.sku,
        name: it.name,
        stockQuantity: it.stockQuantity,
        minStockAlert: it.minStockAlert,
        unit: it.unit,
        costPrice: it.costPrice,
        salePrice: it.salePrice,
      })),
      inventoryItems: pickPrioritized(
        inventory,
        tokens,
        limitFor('stock', 60, 140),
        it => it.stockQuantity <= it.minStockAlert
      ).map(it => ({
        id: it.id,
        sku: it.sku,
        name: it.name,
        type: it.type,
        category: it.category,
        unit: it.unit,
        stockQuantity: it.stockQuantity,
        minStockAlert: it.minStockAlert,
        costPrice: it.costPrice,
        salePrice: it.salePrice,
      })),
      recentStockEntries: stockEntries.slice(0, 20).map(se => ({
        entryNumber: se.entryNumber,
        type: se.type,
        itemName: se.itemName,
        quantity: se.quantity,
        date: se.date,
        totalCost: se.totalCost,
      })),
      recentReconciliations: stockReconciliations.slice(0, 15).map(sr => ({
        reconciliationNumber: sr.reconciliationNumber,
        purpose: sr.purpose,
        postingDate: sr.postingDate,
        totalDifferenceQty: sr.totalDifferenceQty,
        totalDifferenceAmount: sr.totalDifferenceAmount,
        status: sr.status,
      })),
    };
  }

  if (isFocused('hr')) {
    snapshot.hrAndRequestsDetails = {
      employees: pickPrioritized(employees, tokens, limitFor('hr', 45, 120)).map(e => ({
        id: e.id,
        employeeCode: e.employeeCode,
        name: e.name,
        position: e.position,
        department: e.department,
        basicSalary: e.basicSalary,
        todayStatus: e.todayStatus,
        annualLeaveBalance: e.annualLeaveBalance,
        isActive: e.isActive,
      })),
      leaveRequests: pickPrioritized(hrLeaveRequests, tokens, limitFor('hr', 30, 90), l => l.status === 'pending').map(l => ({
        id: l.id,
        employeeId: l.employeeId,
        employeeName: l.employeeName,
        department: l.department,
        leaveType: l.leaveType,
        fromDate: l.fromDate,
        toDate: l.toDate,
        days: l.days,
        reason: l.reason,
        status: l.status,
      })),
      expenseClaims: pickPrioritized(employeeExpenseClaims, tokens, limitFor('hr', 25, 80), c => c.status === 'draft').map(c => ({
        id: c.id,
        claimNumber: c.claimNumber,
        employeeName: c.employeeName,
        category: c.category,
        amount: c.amount,
        date: c.date,
        description: c.description,
        status: c.status,
      })),
      penaltiesAndRewards: hrPenaltiesRewards.slice(0, 25).map(p => ({
        referenceNumber: p.referenceNumber,
        employeeName: p.employeeName,
        recordType: p.recordType,
        amount: p.amount,
        reason: p.reason,
        status: p.status,
      })),
      biometricDevices: biometricDevices.map(d => ({
        id: d.id,
        name: d.name,
        brand: d.brand,
        hostOrUrl: d.hostOrUrl,
        isEnabled: d.isEnabled,
        lastSyncAt: d.lastSyncAt,
      })),
      salarySlips: salarySlips.slice(0, 30).map(s => ({
        slipNumber: s.slipNumber,
        employeeName: s.employeeName,
        monthKey: s.monthKey,
        grossSalary: s.grossSalary,
        totalDeductions: s.totalDeductions,
        netSalary: s.netSalary,
        status: s.status,
      })),
    };
  }

  if (isFocused('healthcare')) {
    snapshot.healthcareDetails = {
      medicalDepartments: medicalDepartments.map(d => ({ id: d.id, name: d.name })),
      serviceUnits: healthcareServiceUnits.map(u => ({
        id: u.id,
        name: u.name,
        departmentName: u.departmentName,
        staffDiscountPercent: u.staffDiscountPercent,
        staffChildrenDiscountPercent: u.staffChildrenDiscountPercent,
        serviceProviderDiscountPercent: u.serviceProviderDiscountPercent,
      })),
      practitioners: healthcarePractitioners.map(p => ({
        id: p.id,
        name: p.practitionerName,
        departmentName: p.departmentName,
        status: p.status,
        opConsultingCharge: p.opConsultingCharge,
      })),
      appointmentTypes: appointmentTypes.map(a => ({
        id: a.id,
        name: a.name,
        allowBookingFor: a.allowBookingFor,
        defaultDuration: a.defaultDuration,
      })),
      patients: pickPrioritized(patients, tokens, 35).map(pt => ({
        id: pt.id,
        patientCode: pt.patientCode,
        patientName: pt.patientName,
        mobile: pt.mobile,
        staffCategory: pt.staffCategory,
      })),
      receptionBookings: pickPrioritized(
        receptionBookings,
        tokens,
        limitFor('healthcare', 35, 120),
        b => b.status === 'Unpaid' || b.status === 'Partly Paid'
      ).map(b => ({
        bookingNumber: b.bookingNumber,
        bookingDate: b.bookingDate,
        bookingTime: b.bookingTime,
        queueNumber: b.queueNumber,
        patientName: b.patientName,
        patientMobile: b.patientMobile,
        staffCategory: b.staffCategory,
        staffDiscountPercent: b.staffDiscountPercent,
        practitionerName: b.practitionerName,
        serviceUnitName: b.serviceUnitName,
        services: Array.isArray(b.services) ? b.services.map(s => `${s.appointmentTypeName} (${s.amount})`) : [],
        total: b.total,
        paidAmount: b.paidAmount,
        outstandingAmount: b.outstandingAmount,
        status: b.status,
        refSalesInvoiceNumber: b.refSalesInvoiceNumber,
      })),
    };
  }

  if (isFocused('projects')) {
    snapshot.projectsDetails = {
      projects: projects.slice(0, limitFor('projects', 25, 80)).map(p => ({
        id: p.id,
        title: p.title,
        clientName: p.clientName,
        budget: p.budget,
        spent: p.spent,
        progressPercent: p.progressPercent,
        status: p.status,
        deadline: p.deadline,
      })),
      tasks: projectTasks.slice(0, limitFor('projects', 25, 80)).map(t => ({
        taskNumber: t.taskNumber,
        title: t.title,
        employeeName: t.employeeName,
        priority: t.priority,
        status: t.status,
        dueDate: t.dueDate,
      })),
      contracts: contracts.slice(0, 20).map(c => ({
        contractNumber: c.contractNumber,
        title: c.title,
        clientName: c.clientName,
        totalAmount: c.totalAmount,
        status: c.status,
      })),
      certificates: certificates.slice(0, 20).map(cert => ({
        certificateNumber: cert.certificateNumber,
        projectName: cert.projectName,
        netPayable: cert.netPayable,
        paidAmount: cert.amountPaid,
        status: cert.status,
      })),
    };
  }

  if (isFocused('manufacturing')) {
    snapshot.manufacturingDetails = {
      workOrders: workOrders.slice(0, limitFor('manufacturing', 20, 80)).map(wo => ({
        workOrderNo: wo.workOrderNo,
        productionItemName: wo.productionItemName,
        qtyToManufacture: wo.qtyToManufacture,
        producedQty: wo.producedQty,
        estimatedCost: wo.estimatedCost,
        actualCost: wo.actualCost,
        status: wo.status,
      })),
      bomsCount: boms.length,
    };
  }

  if (isFocused('crm')) {
    snapshot.crmDetails = {
      leads: pickPrioritized(crmLeads, tokens, limitFor('crm', 25, 100)).map(l => ({
        leadNo: l.leadNo,
        leadName: l.leadName,
        companyName: l.companyName,
        status: l.status,
        source: l.source,
        estimatedValue: l.estimatedValue,
      })),
      opportunities: pickPrioritized(crmOpportunities, tokens, limitFor('crm', 25, 100)).map(o => ({
        opportunityNo: o.opportunityNo,
        title: o.title,
        partyName: o.partyName,
        stage: o.stage,
        probability: o.probability,
        opportunityAmount: o.opportunityAmount,
        expectedClosingDate: o.expectedClosingDate,
      })),
      upcomingActivities: crmActivities.filter(a => a.status === 'scheduled').slice(0, 20),
    };
  }

  if (isFocused('maintenance')) {
    snapshot.maintenanceDetails = {
      issueTickets: pickPrioritized(
        maintenanceIssues,
        tokens,
        limitFor('maintenance', 25, 100),
        m => m.status === 'open' || m.status === 'in_progress'
      ).map(m => ({
        issueNo: m.issueNo,
        subject: m.subject,
        assetName: m.assetName,
        customerName: m.customerName,
        priority: m.priority,
        warrantyStatus: m.warrantyStatus,
        status: m.status,
        reportedDate: m.reportedDate,
      })),
      visits: maintenanceVisits.slice(0, 20).map(v => ({
        visitNo: v.visitNo,
        assetName: v.assetName,
        visitDate: v.visitDate,
        totalCost: v.totalCost,
        status: v.status,
      })),
      schedulesCount: maintenanceSchedules.length,
    };
  }

  if (scope === 'all') {
    snapshot.recentSystemActivity = activityLogs.slice(0, 12).map(a => ({
      timestamp: a.timestamp,
      action: a.action,
      details: a.details,
      type: a.type,
    }));
  }

  return JSON.stringify(snapshot);
}
