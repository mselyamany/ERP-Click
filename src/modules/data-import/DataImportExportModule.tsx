import React, { useMemo, useRef, useState } from 'react';
import { useErp, NavTab } from '../../context/ErpContext';
import {
  DuplicatePolicy,
  EXCEL_ENTITY_SCHEMAS,
  EXCEL_MODULES_META,
  ExcelEntityKey,
  ExcelModuleKey,
  ExcelPublishResult,
  ParsedImportRow,
  downloadEntityTemplateWorkbook,
  exportAllEntitiesWorkbook,
  exportEntityExcelWorkbook,
  exportModuleEntitiesWorkbook,
  extractSheetRows,
  getSchemaByKey,
  parseExcelUpload,
  suggestColumnMapping,
  validateAndNormalizeImportRows
} from '../../utils/excelImportEngine';
import * as XLSX from 'xlsx';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  FolderArchive,
  Layers,
  RefreshCw,
  Rocket,
  Table2,
  Upload,
  X
} from 'lucide-react';

const normKey = (v: unknown): string =>
  String(v || '')
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');

export const DataImportExportModule: React.FC = () => {
  const {
    language,
    settings,
    hasPermission,
    isModuleEnabledForCompany,
    setActiveTab,
    publishExcelImport,
    chartOfAccounts,
    clients,
    suppliers,
    inventory,
    itemPrices,
    warehouses,
    stockEntries,
    costCenters,
    fixedAssets,
    projects,
    contracts,
    projectTasks,
    employees,
    attendanceRecords,
    salarySlips,
    invoices,
    purchaseInvoices,
    journalEntries,
    paymentEntries,
    posProfiles,
    posInvoices,
    workstations,
    boms,
    workOrders,
    jobCards,
    crmLeads,
    crmOpportunities,
    crmCampaigns,
    maintenanceSchedules,
    maintenanceVisits,
    maintenanceIssues,
    medicalDepartments,
    healthcareServiceUnits,
    appointmentTypes,
    healthcarePractitioners,
    patients,
    receptionBookings,
    getPaymentMethodLabel
  } = useErp();

  const isAr = language === 'ar';
  const canPublish = hasPermission('build', 'create') || hasPermission('build', 'post');

  const [moduleFilter, setModuleFilter] = useState<'all' | ExcelModuleKey>('all');
  const [selectedEntity, setSelectedEntity] = useState<ExcelEntityKey>('clients');
  const [duplicatePolicy, setDuplicatePolicy] = useState<DuplicatePolicy>('skip');

  // Upload & mapping wizard state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<unknown[][]>([]);
  const [columnMapping, setColumnMapping] = useState<Record<string, number | null>>({});
  const [parseError, setParseError] = useState('');
  const [publishResult, setPublishResult] = useState<ExcelPublishResult | null>(null);

  const enabledExcelModulesMeta = useMemo(
    () => EXCEL_MODULES_META.filter(m => isModuleEnabledForCompany(m.id)),
    [isModuleEnabledForCompany]
  );

  const enabledExcelSchemas = useMemo(
    () => EXCEL_ENTITY_SCHEMAS.filter(s => isModuleEnabledForCompany(s.moduleKey)),
    [isModuleEnabledForCompany]
  );

  const effectiveSelectedEntity = useMemo<ExcelEntityKey>(() => {
    if (enabledExcelSchemas.some(s => s.key === selectedEntity)) return selectedEntity;
    return enabledExcelSchemas[0]?.key || selectedEntity;
  }, [enabledExcelSchemas, selectedEntity]);

  const activeSchema = useMemo(
    () => getSchemaByKey(effectiveSelectedEntity),
    [effectiveSelectedEntity]
  );

  const activeModuleMeta = useMemo(
    () =>
      moduleFilter === 'all'
        ? undefined
        : enabledExcelModulesMeta.find(m => m.id === moduleFilter),
    [moduleFilter, enabledExcelModulesMeta]
  );

  const datasets = useMemo<Record<ExcelEntityKey, Record<string, any>[]>>(() => {
    const accCodeById = new Map(chartOfAccounts.map(a => [a.id, a.code]));
    const whCodeById = new Map(warehouses.map(w => [w.id, w.code]));
    const invSkuById = new Map(inventory.map(i => [i.id, i.sku]));

    const flattenSalesDocs = (docType: 'invoice' | 'quote' | 'sales_order') => {
      const list = invoices.filter(i => i.type === docType);
      const out: Record<string, any>[] = [];
      list.forEach(doc => {
        const lines = doc.items && doc.items.length > 0 ? doc.items : [null];
        lines.forEach(line => {
          out.push({
            number: doc.number,
            clientName: doc.clientName,
            issueDate: doc.issueDate,
            dueDate: doc.dueDate,
            itemSku: line?.productId ? invSkuById.get(line.productId) || '' : '',
            description: line?.description || '',
            quantity: line?.quantity ?? 1,
            unitPrice: line?.unitPrice ?? 0,
            discountPercent: line?.discountPercent ?? 0,
            taxPercent: line?.taxPercent ?? settings.taxRate,
            amountPaid: doc.amountPaid || 0,
            notes: doc.notes || ''
          });
        });
      });
      return out;
    };

    const flattenPurchaseDocs = (docType: 'purchase_invoice' | 'purchase_order') => {
      const list = purchaseInvoices.filter(b => (b.docType || 'purchase_invoice') === docType);
      const out: Record<string, any>[] = [];
      list.forEach(bill => {
        const lines = bill.items && bill.items.length > 0 ? bill.items : [null];
        lines.forEach(line => {
          out.push({
            number: bill.billNumber,
            supplierName: bill.supplierName,
            issueDate: bill.billDate,
            dueDate: bill.dueDate,
            itemSku: line?.productId ? invSkuById.get(line.productId) || '' : '',
            description: line?.description || '',
            quantity: line?.quantity ?? 1,
            unitPrice: line?.unitPrice ?? 0,
            taxPercent: line?.taxPercent ?? settings.taxRate,
            amountPaid: bill.amountPaid || 0
          });
        });
      });
      return out;
    };

    const flattenJournals = () => {
      const out: Record<string, any>[] = [];
      journalEntries.forEach(jv => {
        const lines = jv.lines && jv.lines.length > 0 ? jv.lines : [null];
        lines.forEach(line => {
          out.push({
            entryNumber: jv.entryNumber,
            date: jv.date,
            accountCode: line?.accountCode || '',
            accountName: line?.accountName || '',
            debit: line?.debit ?? 0,
            credit: line?.credit ?? 0,
            remarks: jv.remarks || ''
          });
        });
      });
      return out;
    };

    const flattenPosInvoices = () => {
      const out: Record<string, any>[] = [];
      posInvoices.forEach(pi => {
        const lines = pi.items && pi.items.length > 0 ? pi.items : [null];
        lines.forEach(line => {
          out.push({
            posInvoiceNo: pi.posInvoiceNo,
            postingDate: pi.postingDate,
            posProfileName: pi.posProfileName || '',
            clientName: pi.clientName || '',
            cashierName: pi.cashierName || '',
            itemSku: line?.sku || (line?.productId ? invSkuById.get(line.productId) || '' : ''),
            itemName: line?.name || '',
            quantity: line?.quantity ?? 1,
            unitPrice: line?.unitPrice ?? 0,
            taxPercent: line?.taxPercent ?? pi.taxPercent ?? 0,
            paidAmount: pi.paidAmount || 0
          });
        });
      });
      return out;
    };

    const flattenBoms = () => {
      const out: Record<string, any>[] = [];
      boms.forEach(bom => {
        const lines = bom.items && bom.items.length > 0 ? bom.items : [null];
        lines.forEach(line => {
          out.push({
            bomNo: bom.bomNo,
            itemName: bom.itemName,
            quantity: bom.quantity || 1,
            uom: bom.uom || 'قطعة',
            operatingCost: bom.operatingCost || 0,
            rawMaterialSku: line?.itemCode || (line?.itemId ? invSkuById.get(line.itemId) || '' : ''),
            rawMaterialName: line?.itemName || '',
            rawQty: line?.qty ?? 1,
            rawUom: line?.uom || 'قطعة',
            rawRate: line?.rate ?? 0
          });
        });
      });
      return out;
    };

    const flattenStockEntries = () => {
      const out: Record<string, any>[] = [];
      stockEntries.forEach(se => {
        if (se.items && se.items.length > 0) {
          se.items.forEach(line => {
            out.push({
              entryNumber: se.entryNumber,
              type: se.type,
              date: se.date,
              itemSku: line.sku || (line.itemId ? invSkuById.get(line.itemId) || '' : ''),
              itemName: line.itemName || se.itemName,
              quantity: line.quantity ?? se.quantity,
              unitCost: line.unitCost ?? se.unitCost,
              sourceWarehouseCode: se.sourceWarehouseId ? whCodeById.get(se.sourceWarehouseId) || '' : '',
              targetWarehouseCode: se.targetWarehouseId ? whCodeById.get(se.targetWarehouseId) || '' : '',
              referenceDoc: se.referenceDoc || '',
              notes: se.notes || ''
            });
          });
        } else {
          out.push({
            entryNumber: se.entryNumber,
            type: se.type,
            date: se.date,
            itemSku: se.itemId ? invSkuById.get(se.itemId) || '' : '',
            itemName: se.itemName,
            quantity: se.quantity,
            unitCost: se.unitCost,
            sourceWarehouseCode: se.sourceWarehouseId ? whCodeById.get(se.sourceWarehouseId) || '' : '',
            targetWarehouseCode: se.targetWarehouseId ? whCodeById.get(se.targetWarehouseId) || '' : '',
            referenceDoc: se.referenceDoc || '',
            notes: se.notes || ''
          });
        }
      });
      return out;
    };

    return {
      // Accounting
      chart_of_accounts: chartOfAccounts.map(a => ({
        code: a.code,
        nameAr: a.nameAr,
        nameEn: a.nameEn || '',
        rootType: a.rootType,
        parentCode: a.parentId ? accCodeById.get(a.parentId) || '' : '',
        isGroup: Boolean(a.isGroup),
        balance: a.balance || 0
      })),
      journal_entries: flattenJournals(),
      payment_entries: paymentEntries.map(p => ({
        paymentNumber: p.paymentNumber,
        type: p.type,
        partyType: p.partyType,
        partyName: p.partyName,
        amount: p.amount,
        date: p.date,
        modeOfPayment: getPaymentMethodLabel(p.modeOfPayment),
        remarks: p.remarks || ''
      })),
      cost_centers: costCenters.map(cc => ({
        code: cc.code,
        nameAr: cc.nameAr,
        nameEn: cc.nameEn || '',
        managerName: cc.managerName || '',
        budget: cc.budget || 0
      })),
      fixed_assets: fixedAssets.map(fa => ({
        assetCode: fa.assetCode,
        name: fa.name,
        category: fa.category,
        purchaseDate: fa.purchaseDate,
        grossValue: fa.purchaseCost,
        usefulLifeMonths: (fa.usefulLifeYears || 5) * 12,
        accumulatedDepreciation: fa.accumulatedDepreciation || 0
      })),
      // Selling
      clients: clients.map(c => ({
        name: c.name,
        groupName: c.groupName || '',
        contactPerson: c.companyName || '',
        phone: c.phone || '',
        email: c.email || '',
        taxNumber: c.taxNumber || '',
        address: c.address || '',
        totalBilled: c.totalBilled || 0,
        balanceDue: c.balanceDue || 0
      })),
      quotes: flattenSalesDocs('quote'),
      sales_orders: flattenSalesDocs('sales_order'),
      sales_invoices: flattenSalesDocs('invoice'),
      // POS
      pos_profiles: posProfiles.map(p => ({
        code: p.code,
        nameAr: p.nameAr,
        nameEn: p.nameEn || '',
        warehouseName: p.warehouseName || '',
        defaultClientName: p.defaultClientName || '',
        applyTax: Boolean(p.applyTax),
        allowDiscount: Boolean(p.allowDiscount),
        maxDiscountPercent: p.maxDiscountPercent || 0,
        defaultOpeningFloat: p.defaultOpeningFloat || 0,
        isActive: Boolean(p.isActive)
      })),
      pos_invoices: flattenPosInvoices(),
      // Buying
      suppliers: suppliers.map(s => ({
        name: s.name,
        groupName: s.groupName || '',
        contactPerson: s.companyName || '',
        phone: s.phone || '',
        email: s.email || '',
        taxNumber: s.taxNumber || '',
        address: s.address || '',
        paymentTerms: s.notes || ''
      })),
      purchase_orders: flattenPurchaseDocs('purchase_order'),
      purchase_invoices: flattenPurchaseDocs('purchase_invoice'),
      // Stock
      inventory: inventory.map(it => ({
        sku: it.sku,
        barcode: it.barcode || '',
        name: it.name,
        type: it.type === 'raw_material' ? 'مادة خام' : it.type === 'service' ? 'خدمة' : 'منتج يخزن',
        category: it.category || '',
        unit: it.unit || 'قطعة',
        salePrice: it.salePrice || 0,
        costPrice: it.costPrice || 0,
        stockQuantity: it.type === 'service' ? 0 : it.stockQuantity || 0,
        minStockAlert: it.minStockAlert || 0,
        warehouseCode: it.warehouseId ? whCodeById.get(it.warehouseId) || '' : ''
      })),
      warehouses: warehouses.map(w => ({
        code: w.code,
        name: w.name,
        location: w.location || '',
        managerName: w.managerName || '',
        isDefault: Boolean(w.isDefault)
      })),
      item_prices: itemPrices.map(ip => ({
        itemSku: ip.itemSku,
        itemName: ip.itemName,
        listName: ip.priceListName,
        listType: ip.type,
        rate: ip.rate
      })),
      stock_entries: flattenStockEntries(),
      // Manufacturing
      workstations: workstations.map(ws => ({
        code: ws.code,
        nameAr: ws.nameAr,
        workstationType: ws.workstationType || '',
        hourRateLabor: ws.hourRateLabor || 0,
        hourRateElectricity: ws.hourRateElectricity || 0,
        hourRateRent: ws.hourRateRent || 0,
        workingHoursPerDay: ws.workingHoursPerDay || 8,
        productionCapacity: ws.productionCapacity || 0
      })),
      boms: flattenBoms(),
      work_orders: workOrders.map(wo => ({
        workOrderNo: wo.workOrderNo,
        productionItemName: wo.productionItemName,
        bomNo: wo.bomNo || '',
        qtyToManufacture: wo.qtyToManufacture,
        producedQty: wo.producedQty || 0,
        plannedStartDate: wo.plannedStartDate,
        expectedDeliveryDate: wo.expectedDeliveryDate,
        estimatedCost: wo.estimatedCost || 0,
        status: wo.status
      })),
      job_cards: jobCards.map(jc => ({
        jobCardNo: jc.jobCardNo,
        workOrderNo: jc.workOrderNo || '',
        operationName: jc.operationName,
        workstationName: jc.workstationName || '',
        employeeName: jc.employeeName || '',
        forQuantity: jc.forQuantity || 0,
        completedQuantity: jc.completedQuantity || 0,
        timeSpentMinutes: jc.timeSpentMinutes || 0,
        postingDate: jc.postingDate,
        status: jc.status
      })),
      // CRM
      crm_leads: crmLeads.map(l => ({
        leadNo: l.leadNo,
        leadName: l.leadName,
        companyName: l.companyName || '',
        phone: l.phone || '',
        email: l.email || '',
        source: l.source,
        estimatedValue: l.estimatedValue || 0,
        status: l.status
      })),
      crm_opportunities: crmOpportunities.map(o => ({
        opportunityNo: o.opportunityNo,
        title: o.title,
        partyName: o.partyName,
        stage: o.stage,
        probability: o.probability || 0,
        opportunityAmount: o.opportunityAmount || 0,
        expectedClosingDate: o.expectedClosingDate
      })),
      crm_campaigns: crmCampaigns.map(c => ({
        code: c.code,
        name: c.name,
        channel: c.channel || '',
        startDate: c.startDate,
        budget: c.budget || 0,
        expectedRevenue: c.expectedRevenue || 0,
        status: c.status
      })),
      // Projects
      projects: projects.map(p => ({
        name: p.title,
        clientName: p.clientName || '',
        startDate: p.startDate,
        deadline: p.deadline,
        budget: p.budget || 0,
        status: p.status
      })),
      contracts: contracts.map(c => ({
        contractNumber: c.contractNumber,
        title: c.title,
        projectName: c.projectName || '',
        clientName: c.clientName || '',
        totalAmount: c.totalAmount || 0,
        startDate: c.startDate,
        endDate: c.endDate,
        paymentTerms: c.paymentTerms || '',
        status: c.status
      })),
      project_tasks: projectTasks.map(t => ({
        taskNumber: t.taskNumber,
        title: t.title,
        projectName: t.projectName || '',
        employeeName: t.employeeName || '',
        taskType: t.taskType,
        priority: t.priority,
        dueDate: t.dueDate,
        status: t.status
      })),
      // HR
      employees: employees.map(e => ({
        name: e.name,
        position: e.position,
        department: e.department,
        phone: e.phone || '',
        email: e.email || '',
        salary: e.basicSalary || 0,
        joinDate: e.joinDate
      })),
      hr_attendance: attendanceRecords.map(a => ({
        date: a.date,
        employeeName: a.employeeName,
        department: a.department || '',
        status: a.status,
        checkIn: a.checkIn || '',
        checkOut: a.checkOut || '',
        workingHours: a.workingHours ?? 8
      })),
      // Payroll
      salary_slips: salarySlips.map(ss => ({
        slipNumber: ss.slipNumber,
        employeeName: ss.employeeName,
        monthKey: ss.monthKey,
        basicSalary: ss.basicSalary || 0,
        housingAllowance: ss.housingAllowance || 0,
        transportAllowance: ss.transportAllowance || 0,
        bonusesAmount: ss.bonusesAmount || 0,
        totalDeductions: ss.totalDeductions || 0,
        netSalary: ss.netSalary || 0,
        status: ss.status
      })),
      // Maintenance
      maintenance_schedules: maintenanceSchedules.map(ms => ({
        scheduleNo: ms.scheduleNo,
        title: ms.title,
        assetName: ms.assetName,
        maintenanceType: ms.maintenanceType,
        periodicity: ms.periodicity,
        startDate: ms.startDate,
        nextDueDate: ms.nextDueDate,
        status: ms.status
      })),
      maintenance_visits: maintenanceVisits.map(mv => ({
        visitNo: mv.visitNo,
        assetName: mv.assetName,
        visitDate: mv.visitDate,
        technicianName: mv.technicianName || '',
        workPerformed: mv.workPerformed || '',
        sparePartsCost: mv.sparePartsCost || 0,
        laborCost: mv.laborCost || 0,
        status: mv.status
      })),
      maintenance_issues: maintenanceIssues.map(mi => ({
        issueNo: mi.issueNo,
        subject: mi.subject,
        assetName: mi.assetName,
        reportedBy: mi.reportedBy || '',
        reportedDate: mi.reportedDate,
        priority: mi.priority,
        warrantyStatus: mi.warrantyStatus,
        status: mi.status
      })),
      // Healthcare & Reception
      medical_departments: medicalDepartments.map(md => ({
        name: md.name,
        nameEn: md.nameEn || '',
        description: md.description || '',
        isActive: Boolean(md.isActive)
      })),
      healthcare_service_units: healthcareServiceUnits.map(su => ({
        name: su.name,
        departmentName: su.departmentName || '',
        allowAppointments: Boolean(su.allowAppointments),
        staffDiscountPercent: su.staffDiscountPercent || 0,
        staffChildrenDiscountPercent: su.staffChildrenDiscountPercent || 0,
        isActive: Boolean(su.isActive)
      })),
      appointment_types: appointmentTypes.map(at => ({
        name: at.name,
        allowBookingFor: at.allowBookingFor,
        defaultDuration: at.defaultDuration || 15,
        rate: at.serviceItems?.[0]?.rate ?? 0,
        isActive: Boolean(at.isActive)
      })),
      healthcare_practitioners: healthcarePractitioners.map(hp => ({
        practitionerName: hp.practitionerName,
        departmentName: hp.departmentName || '',
        mobile: hp.mobile || '',
        opConsultingCharge: hp.opConsultingCharge || 0,
        status: hp.status
      })),
      patients: patients.map(pt => ({
        patientName: pt.patientName,
        mobile: pt.mobile,
        sex: pt.sex,
        staffCategory: pt.staffCategory,
        locality: pt.locality || '',
        fullAddress: pt.fullAddress || '',
        dateOfBirth: pt.dateOfBirth || ''
      })),
      reception_bookings: receptionBookings.map(rb => ({
        bookingNumber: rb.bookingNumber,
        patientName: rb.patientName,
        patientMobile: rb.patientMobile,
        practitionerName: rb.practitionerName,
        serviceName: rb.services?.map(s => s.appointmentTypeName || s.serviceItemName).filter(Boolean).join(' + ') || '',
        bookingDate: rb.bookingDate,
        bookingTime: rb.bookingTime,
        total: rb.total || 0,
        paidAmount: rb.paidAmount || 0,
        status: rb.status
      }))
    };
  }, [
    chartOfAccounts,
    clients,
    suppliers,
    inventory,
    itemPrices,
    warehouses,
    stockEntries,
    costCenters,
    fixedAssets,
    projects,
    contracts,
    projectTasks,
    employees,
    attendanceRecords,
    salarySlips,
    invoices,
    purchaseInvoices,
    journalEntries,
    paymentEntries,
    posProfiles,
    posInvoices,
    workstations,
    boms,
    workOrders,
    jobCards,
    crmLeads,
    crmOpportunities,
    crmCampaigns,
    maintenanceSchedules,
    maintenanceVisits,
    maintenanceIssues,
    medicalDepartments,
    healthcareServiceUnits,
    appointmentTypes,
    healthcarePractitioners,
    patients,
    receptionBookings,
    settings.taxRate,
    getPaymentMethodLabel
  ]);

  const entityCounts = useMemo<Record<ExcelEntityKey, number>>(() => {
    return {
      chart_of_accounts: chartOfAccounts.length,
      journal_entries: journalEntries.length,
      payment_entries: paymentEntries.length,
      cost_centers: costCenters.length,
      fixed_assets: fixedAssets.length,
      clients: clients.length,
      quotes: invoices.filter(i => i.type === 'quote').length,
      sales_orders: invoices.filter(i => i.type === 'sales_order').length,
      sales_invoices: invoices.filter(i => i.type === 'invoice').length,
      pos_profiles: posProfiles.length,
      pos_invoices: posInvoices.length,
      suppliers: suppliers.length,
      purchase_orders: purchaseInvoices.filter(b => b.docType === 'purchase_order').length,
      purchase_invoices: purchaseInvoices.filter(b => (b.docType || 'purchase_invoice') === 'purchase_invoice').length,
      inventory: inventory.length,
      warehouses: warehouses.length,
      item_prices: itemPrices.length,
      stock_entries: stockEntries.length,
      workstations: workstations.length,
      boms: boms.length,
      work_orders: workOrders.length,
      job_cards: jobCards.length,
      crm_leads: crmLeads.length,
      crm_opportunities: crmOpportunities.length,
      crm_campaigns: crmCampaigns.length,
      projects: projects.length,
      contracts: contracts.length,
      project_tasks: projectTasks.length,
      employees: employees.length,
      hr_attendance: attendanceRecords.length,
      salary_slips: salarySlips.length,
      maintenance_schedules: maintenanceSchedules.length,
      maintenance_visits: maintenanceVisits.length,
      maintenance_issues: maintenanceIssues.length,
      medical_departments: medicalDepartments.length,
      healthcare_service_units: healthcareServiceUnits.length,
      appointment_types: appointmentTypes.length,
      healthcare_practitioners: healthcarePractitioners.length,
      patients: patients.length,
      reception_bookings: receptionBookings.length
    };
  }, [
    chartOfAccounts.length,
    journalEntries.length,
    paymentEntries.length,
    costCenters.length,
    fixedAssets.length,
    clients.length,
    invoices,
    posProfiles.length,
    posInvoices.length,
    suppliers.length,
    purchaseInvoices,
    inventory.length,
    warehouses.length,
    itemPrices.length,
    stockEntries.length,
    workstations.length,
    boms.length,
    workOrders.length,
    jobCards.length,
    crmLeads.length,
    crmOpportunities.length,
    crmCampaigns.length,
    projects.length,
    contracts.length,
    projectTasks.length,
    employees.length,
    attendanceRecords.length,
    salarySlips.length,
    maintenanceSchedules.length,
    maintenanceVisits.length,
    maintenanceIssues.length,
    medicalDepartments.length,
    healthcareServiceUnits.length,
    appointmentTypes.length,
    healthcarePractitioners.length,
    patients.length,
    receptionBookings.length
  ]);

  const moduleSchemaCounts = useMemo(() => {
    const map: Record<ExcelModuleKey, number> = {
      accounting: 0,
      selling: 0,
      pos: 0,
      buying: 0,
      stock: 0,
      manufacturing: 0,
      crm: 0,
      projects: 0,
      hr: 0,
      payroll: 0,
      maintenance: 0,
      healthcare: 0
    };
    EXCEL_ENTITY_SCHEMAS.forEach(s => {
      map[s.moduleKey] = (map[s.moduleKey] || 0) + 1;
    });
    return map;
  }, []);

  const existingKeys = useMemo(() => {
    const map = new Map<string, string>();
    if (!activeSchema.uniqueField) return map;
    const records = datasets[activeSchema.key] || [];
    records.forEach((rec, i) => {
      const val = rec[activeSchema.uniqueField!];
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        map.set(normKey(val), String(i + 1));
      }
    });
    return map;
  }, [activeSchema, datasets]);

  const resetUpload = () => {
    setUploadedFileName('');
    setWorkbook(null);
    setSheetNames([]);
    setSelectedSheet('');
    setHeaders([]);
    setRawRows([]);
    setColumnMapping({});
    setParseError('');
    setPublishResult(null);
  };

  const handleSelectModuleFilter = (nextMod: 'all' | ExcelModuleKey) => {
    setModuleFilter(nextMod);
    setPublishResult(null);
    if (nextMod !== 'all' && activeSchema.moduleKey !== nextMod) {
      const firstMatch = EXCEL_ENTITY_SCHEMAS.find(s => s.moduleKey === nextMod);
      if (firstMatch) {
        setSelectedEntity(firstMatch.key);
        if (workbook && selectedSheet) {
          setColumnMapping(suggestColumnMapping(headers, firstMatch));
        }
      }
    }
  };

  const handleSelectEntity = (key: ExcelEntityKey) => {
    setSelectedEntity(key);
    setPublishResult(null);
    if (workbook && selectedSheet) {
      const schema = getSchemaByKey(key);
      setColumnMapping(suggestColumnMapping(headers, schema));
    }
  };

  const applySheetSelection = (wb: XLSX.WorkBook, sheetName: string, schema = activeSchema) => {
    setSelectedSheet(sheetName);
    const { headers: hdrs, rawRows: rows } = extractSheetRows(wb, sheetName);
    setHeaders(hdrs);
    setRawRows(rows);
    setColumnMapping(suggestColumnMapping(hdrs, schema));
    setPublishResult(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseError('');
    setPublishResult(null);
    try {
      const { sheetNames: names, workbook: wb } = await parseExcelUpload(file);
      if (names.length === 0) {
        setParseError(isAr ? 'الملف فارغ ولا يحتوي على أي أوراق عمل.' : 'Workbook contains no sheets.');
        return;
      }
      setUploadedFileName(file.name);
      setWorkbook(wb);
      setSheetNames(names);
      applySheetSelection(wb, names[0], activeSchema);
    } catch {
      setParseError(
        isAr
          ? 'تعذر قراءة ملف الإكسيل. تأكد من أن الصيغة .xlsx أو .xls أو .csv صالحة.'
          : 'Unable to parse Excel file. Please ensure a valid .xlsx, .xls, or .csv file.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const parsedRows = useMemo<ParsedImportRow[]>(() => {
    if (rawRows.length === 0) return [];
    return validateAndNormalizeImportRows(rawRows, columnMapping, activeSchema, existingKeys, isAr);
  }, [rawRows, columnMapping, activeSchema, existingKeys, isAr]);

  const validRows = useMemo(() => parsedRows.filter(r => r.errors.length === 0), [parsedRows]);
  const errorRowCount = parsedRows.length - validRows.length;
  const duplicateCount = useMemo(() => validRows.filter(r => r.isDuplicate).length, [validRows]);

  const handlePublish = () => {
    if (!canPublish || validRows.length === 0) return;
    const res = publishExcelImport(
      activeSchema.key,
      validRows.map(r => r.data),
      { duplicatePolicy }
    );
    setPublishResult(res);
  };

  const filteredSchemas = useMemo(
    () =>
      moduleFilter === 'all'
        ? enabledExcelSchemas
        : enabledExcelSchemas.filter(s => s.moduleKey === moduleFilter),
    [moduleFilter, enabledExcelSchemas]
  );

  const mappedFieldCount = useMemo(
    () => Object.values(columnMapping).filter(v => v !== null && v !== undefined).length,
    [columnMapping]
  );

  return (
    <div className="space-y-6">
      {/* 1. HERO / SYSTEM BACKUP BAR */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white">
              {isAr ? 'نقل البيانات (استيراد وتصدير إكسيل)' : 'Data Transfer (Excel Import & Export)'}
            </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                {isAr
                  ? `تحكم كامل في نقل البيانات لجميع الموديولات المثبتة (${enabledExcelModulesMeta.length} موديول · ${enabledExcelSchemas.length} كيان) مع الفحص والمطابقة التلقائية قبل النشر.`
                  : `Standalone Excel export and import for all active modules (${enabledExcelModulesMeta.length} modules · ${enabledExcelSchemas.length} entities), with smart column mapping and live validation.`}
              </p>
            </div>
          </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeModuleMeta && (
            <button
              type="button"
              onClick={() => exportModuleEntitiesWorkbook(activeModuleMeta.id, datasets, settings.name, isAr)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>
                {isAr
                  ? `تصدير موديول ${activeModuleMeta.labelAr} (.xlsx)`
                  : `Export ${activeModuleMeta.labelEn} (.xlsx)`}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => exportAllEntitiesWorkbook(datasets, settings.name, isAr)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shadow-xs"
          >
            <FolderArchive className="w-4 h-4" />
            <span>
              {isAr
                ? `تصدير الموديولات المثبتة (${enabledExcelSchemas.length} كيان .xlsx)`
                : `Export Installed Modules (${enabledExcelSchemas.length} entities .xlsx)`}
            </span>
          </button>
        </div>
      </div>

      {/* 2. STANDALONE MODULE FILTER + ENTITY CARDS */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectModuleFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                moduleFilter === 'all'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
              }`}
            >
              {isAr ? `كل الموديولات (${enabledExcelSchemas.length})` : `All Modules (${enabledExcelSchemas.length})`}
            </button>

            {enabledExcelModulesMeta.map(mod => {
              const isActive = moduleFilter === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => handleSelectModuleFilter(mod.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors inline-flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                  }`}
                >
                  <span>{isAr ? mod.labelAr : mod.labelEn}</span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {moduleSchemaCounts[mod.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {filteredSchemas.length} {isAr ? 'كيان متاح' : 'entities'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filteredSchemas.map(schema => {
            const isSelected = schema.key === selectedEntity;
            const count = entityCounts[schema.key] || 0;
            const modMeta = EXCEL_MODULES_META.find(m => m.id === schema.moduleKey);
            return (
              <button
                key={schema.key}
                type="button"
                onClick={() => handleSelectEntity(schema.key)}
                className={`text-start p-4 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-500 ring-1 ring-indigo-500/40'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 mb-0.5 truncate">
                      {isAr ? modMeta?.labelAr : modMeta?.labelEn}
                    </div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {isAr ? schema.labelAr : schema.labelEn}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                      {isAr ? schema.descAr : schema.descEn}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold tabular-nums shrink-0 ${
                      isSelected
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {count}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800 w-full">
                  <span>{schema.fields.length} {isAr ? 'حقل' : 'fields'}</span>
                  <span className="font-mono">{schema.sheetNameEn}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. ACTIVE ENTITY WORKBENCH: EXPORT / TEMPLATE / UPLOAD */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? activeSchema.labelAr : activeSchema.labelEn}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? `السجلات الحالية بالشركة: ${entityCounts[activeSchema.key] || 0} · الحقول المطلوبة: ${activeSchema.fields.filter(f => f.required).map(f => f.labelAr).join('، ')}`
                  : `Current records: ${entityCounts[activeSchema.key] || 0} · Required: ${activeSchema.fields.filter(f => f.required).map(f => f.labelEn).join(', ')}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => exportEntityExcelWorkbook(activeSchema, datasets[activeSchema.key] || [], isAr)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isAr ? 'تصدير البيانات الحالية' : 'Export Current Data'}</span>
            </button>

            <button
              type="button"
              onClick={() => downloadEntityTemplateWorkbook(activeSchema, isAr)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition-colors whitespace-nowrap"
            >
              <Table2 className="w-3.5 h-3.5 text-indigo-500" />
              <span>{isAr ? 'تحميل قالب إكسيل فارغ' : 'Download Template'}</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shadow-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isAr ? 'رفع ملف إكسيل للاستيراد' : 'Upload Excel File'}</span>
            </button>
          </div>
        </div>

        {parseError && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{parseError}</span>
            </div>
            <button type="button" onClick={() => setParseError('')} className="p-1">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {publishResult && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-bold text-emerald-900 dark:text-emerald-200">
                  {isAr ? 'تم اعتماد ونشر البيانات بنجاح داخل النظام' : 'Data Published Successfully'}
                </p>
                <p className="text-emerald-700 dark:text-emerald-300 font-mono">
                  {isAr
                    ? `سجلات جديدة مضافة: ${publishResult.inserted} · سجلات محدثة: ${publishResult.updated} · تم تخطيها: ${publishResult.skipped}`
                    : `Inserted: ${publishResult.inserted} · Updated: ${publishResult.updated} · Skipped: ${publishResult.skipped}`}
                </p>
                {publishResult.errors.length > 0 && (
                  <p className="text-rose-600 dark:text-rose-400">
                    {publishResult.errors.slice(0, 3).join(' | ')}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab(activeSchema.moduleKey as NavTab)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap shrink-0"
            >
              <span>{isAr ? 'عرض البيانات في القسم' : 'Open Module'}</span>
              <ArrowRight className={`w-3.5 h-3.5 ${isAr ? 'rotate-180' : ''}`} />
            </button>
          </div>
        )}

        {!workbook ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-600 rounded-2xl p-8 text-center cursor-pointer transition-colors bg-slate-50/50 dark:bg-slate-800/30 space-y-2"
          >
            <Upload className="w-8 h-8 mx-auto text-indigo-500" />
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
              {isAr
                ? `اضغط هنا لرفع ملف إكسيل (.xlsx / .xls / .csv) لـ "${activeSchema.labelAr}"`
                : `Click to upload Excel (.xlsx / .xls / .csv) for "${activeSchema.labelEn}"`}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isAr
                ? 'يمكنك تحميل القالب الجاهز أولاً أو رفع أي شيت إكسيل وسيتعرف النظام تلقائياً على الأعمدة ويسمح لك بالمراجعة قبل النشر.'
                : 'Upload any spreadsheet; columns are auto-matched and previewed before publishing.'}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* File info + Sheet picker + Duplicate Policy */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between gap-2 md:col-span-1">
                <div className="min-w-0">
                  <span className="text-[11px] text-slate-400 block">{isAr ? 'الملف المرفوع' : 'Uploaded File'}</span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate block">{uploadedFileName}</span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {rawRows.length} {isAr ? 'صف' : 'rows'} · {headers.length} {isAr ? 'عمود' : 'cols'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={resetUpload}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  title={isAr ? 'إزالة الملف' : 'Clear file'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {isAr ? 'ورقة العمل (Sheet)' : 'Worksheet'}
                </label>
                <select
                  value={selectedSheet}
                  onChange={e => workbook && applySheetSelection(workbook, e.target.value, activeSchema)}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                >
                  {sheetNames.map(name => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {isAr ? 'سياسة التعامل مع السجلات المكررة' : 'Duplicate Record Policy'}
                </label>
                <select
                  value={duplicatePolicy}
                  onChange={e => setDuplicatePolicy(e.target.value as DuplicatePolicy)}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                >
                  <option value="skip">{isAr ? 'تخطي السجلات الموجودة مسبقاً' : 'Skip existing records'}</option>
                  <option value="update">{isAr ? 'تحديث بيانات السجلات الموجودة' : 'Update existing records'}</option>
                  <option value="insert">{isAr ? 'إضافة الكل كسجلات جديدة' : 'Insert all as new records'}</option>
                </select>
              </div>
            </div>

            {/* Column Mapping */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-500" />
                  <span>
                    {isAr
                      ? `مطابقة أعمدة الإكسيل مع حقول النظام (${mappedFieldCount}/${activeSchema.fields.length})`
                      : `Column Mapping (${mappedFieldCount}/${activeSchema.fields.length})`}
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => setColumnMapping(suggestColumnMapping(headers, activeSchema))}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>{isAr ? 'إعادة المطابقة التلقائية' : 'Auto-Map Columns'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {activeSchema.fields.map(field => {
                  const mappedIdx = columnMapping[field.key];
                  return (
                    <div
                      key={field.key}
                      className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {isAr ? field.labelAr : field.labelEn}
                          {field.required && <span className="text-rose-500 ms-0.5">*</span>}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">{field.type}</span>
                      </div>
                      <select
                        value={mappedIdx === null || mappedIdx === undefined ? '' : String(mappedIdx)}
                        onChange={e =>
                          setColumnMapping(prev => ({
                            ...prev,
                            [field.key]: e.target.value === '' ? null : Number(e.target.value)
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      >
                        <option value="">{isAr ? '-- تجاهل / غير مطابق --' : '-- Ignore / Unmapped --'}</option>
                        {headers.map((h, i) => (
                          <option key={`${h}-${i}`} value={String(i)}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Preview & Validation Summary */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold font-mono tabular-nums">
                    {isAr ? `صفوف صالحة للنشر: ${validRows.length}` : `Valid rows: ${validRows.length}`}
                  </span>
                  {duplicateCount > 0 && (
                    <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-semibold font-mono tabular-nums">
                      {isAr ? `مكرر مسبقاً: ${duplicateCount}` : `Duplicates: ${duplicateCount}`}
                    </span>
                  )}
                  {errorRowCount > 0 && (
                    <span className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-semibold font-mono tabular-nums">
                      {isAr ? `صفوف بها أخطاء: ${errorRowCount}` : `Rows with errors: ${errorRowCount}`}
                    </span>
                  )}
                </div>

                {canPublish && (
                  <button
                    type="button"
                    disabled={validRows.length === 0}
                    onClick={handlePublish}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white shadow-sm transition-colors whitespace-nowrap"
                  >
                    <Rocket className="w-4 h-4" />
                    <span>
                      {isAr
                        ? `اعتماد ونشر البيانات (${validRows.length})`
                        : `Approve & Publish (${validRows.length})`}
                    </span>
                  </button>
                )}
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto max-h-80">
                  <table className="w-full text-xs text-start">
                    <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800 sticky top-0">
                      <tr>
                        <th className="py-2.5 px-3 text-center w-12">#</th>
                        <th className="py-2.5 px-3 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                        {activeSchema.fields.slice(0, 6).map(f => (
                          <th key={f.key} className="py-2.5 px-3 text-start whitespace-nowrap">
                            {isAr ? f.labelAr : f.labelEn}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {parsedRows.slice(0, 50).map(row => {
                        const hasErr = row.errors.length > 0;
                        return (
                          <tr
                            key={row.rowIndex}
                            className={
                              hasErr
                                ? 'bg-rose-50/40 dark:bg-rose-950/20'
                                : row.isDuplicate
                                ? 'bg-amber-50/40 dark:bg-amber-950/20'
                                : ''
                            }
                          >
                            <td className="py-2 px-3 text-center font-mono text-slate-400">{row.rowIndex}</td>
                            <td className="py-2 px-3 whitespace-nowrap">
                              {hasErr ? (
                                <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                                  {row.errors[0]}
                                </span>
                              ) : row.isDuplicate ? (
                                <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                                  {row.warnings[0]}
                                </span>
                              ) : (
                                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                  {isAr ? 'جاهز للنشر' : 'Ready'}
                                </span>
                              )}
                            </td>
                            {activeSchema.fields.slice(0, 6).map(f => (
                              <td key={f.key} className="py-2 px-3 truncate max-w-[180px] text-slate-700 dark:text-slate-200">
                                {typeof row.data[f.key] === 'boolean'
                                  ? row.data[f.key]
                                    ? isAr ? 'نعم' : 'Yes'
                                    : isAr ? 'لا' : 'No'
                                  : String(row.data[f.key] ?? '')}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {parsedRows.length > 50 && (
                  <div className="px-4 py-2 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500">
                    {isAr
                      ? `يتم عرض أول 50 صفاً فقط في المعاينة من أصل ${parsedRows.length} صفاً — سيتم نشر جميع الصفوف الصالحة عند الاعتماد.`
                      : `Showing first 50 of ${parsedRows.length} rows in preview — all valid rows will be published.`}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
