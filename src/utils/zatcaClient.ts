import {
  Client,
  CompanySettings,
  Invoice,
  PosInvoice,
  ZatcaCompanyConfig,
  ZatcaEnvironment,
  ZatcaInvoiceTypeCode,
  ZatcaSubmissionType,
  ZatcaValidationMessage
} from '../types/erp';

export const ZATCA_GENESIS_PIH =
  'NWZlY2ViNjZmZmM4NmYzOGQ5NTI3ODZjNmQ2OTZjNzljMmRiYzIzOWRkNGU5MWI0NjcyOWQ3M2EyN2ZiNTdlOQ==';

export function createDefaultZatcaConfig(
  companyId: string,
  settings?: CompanySettings
): ZatcaCompanyConfig {
  const cleanVat = String(settings?.taxNumber || '').replace(/\D/g, '');
  const validSaudiVat = /^3\d{13}3$/.test(cleanVat) ? cleanVat : '300000000000003';
  const uuidHint =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-egs1`;

  return {
    companyId,
    enabled: true,
    environment: 'sandbox',
    autoSubmitOnInvoicePost: false,
    invoiceTypeCapability: '1100',
    sellerNameAr: settings?.name || 'شركة كليك لحلول الأعمال',
    sellerNameEn: settings?.nameEn || 'Click Business Solutions',
    vatNumber: validSaudiVat,
    crn: String(settings?.commercialRecord || '1010000000').replace(/\D/g, '') || '1010000000',
    crnScheme: 'CRN',
    organizationUnit: 'Main Branch',
    egsSerialNumber: `1-ERPClick|2-ZATCA|3-${uuidHint}`,
    commonName: `${validSaudiVat}-EGS1`,
    businessCategory: 'Trading & Services',
    countryCode: 'SA',
    city: 'Riyadh',
    district: 'Al Olaya',
    streetName: settings?.address || 'King Fahd Road',
    buildingNo: '1234',
    additionalNo: '5678',
    postalCode: '12211',
    defaultTaxCategory: 'S',
    taxExemptionReasonCode: '',
    taxExemptionReason: '',
    onboardingStage: 'not_started',
    lastIcv: 0,
    lastPih: ZATCA_GENESIS_PIH,
    complianceChecksPassed: {},
    hasServerPrivateKey: false,
    hasComplianceCsid: false,
    hasProductionCsid: false,
    updatedAt: new Date().toISOString()
  };
}

export function buildZatcaSellerPayload(cfg: ZatcaCompanyConfig) {
  return {
    name: cfg.sellerNameAr || cfg.sellerNameEn || 'Seller',
    vatNumber: cfg.vatNumber,
    crn: cfg.crn,
    crnScheme: cfg.crnScheme,
    streetName: cfg.streetName,
    buildingNo: cfg.buildingNo,
    additionalNo: cfg.additionalNo,
    district: cfg.district,
    city: cfg.city,
    postalCode: cfg.postalCode,
    countryCode: cfg.countryCode || 'SA'
  };
}

export function inferSubmissionTypeForInvoice(
  inv: Invoice,
  client?: Client
): ZatcaSubmissionType {
  const tax = (inv.clientTaxNumber || client?.taxNumber || '').replace(/\s+/g, '');
  if (/^3\d{13}3$/.test(tax) || client?.clientType === 'company' && Boolean(tax)) {
    return 'standard';
  }
  return 'simplified';
}

export function buildZatcaPayloadFromSalesInvoice(params: {
  companyId: string;
  config: ZatcaCompanyConfig;
  invoice: Invoice;
  client?: Client;
  icv: number;
  pih: string;
  uuid: string;
  currency: string;
  submissionTypeOverride?: ZatcaSubmissionType;
}) {
  const { companyId, config, invoice, client, icv, pih, uuid, currency, submissionTypeOverride } = params;
  const isCredit = Boolean(invoice.isReturn || invoice.grandTotal < 0);
  const invoiceTypeCode: ZatcaInvoiceTypeCode = isCredit ? '381' : '388';
  const submissionType = submissionTypeOverride || inferSubmissionTypeForInvoice(invoice, client);
  const hasTax = invoice.taxLevel !== 'none' && Math.abs(invoice.totalTax) > 0;
  const taxCategory = hasTax ? 'S' : config.defaultTaxCategory === 'S' ? 'Z' : config.defaultTaxCategory;

  const items = invoice.items.map(it => {
    const qty = Math.max(0.0001, Math.abs(Number(it.quantity) || 1));
    const unitPrice = Math.abs(Number(it.unitPrice) || 0);
    const gross = qty * unitPrice;
    const discPct = Math.abs(Number(it.discountPercent) || 0);
    const discountAmount = Math.round(gross * (discPct / 100) * 100) / 100;
    const taxPct =
      !hasTax
        ? 0
        : invoice.taxLevel === 'item'
        ? Math.max(0, Number(it.taxPercent ?? 15))
        : Math.max(0, Number(invoice.invoiceTaxPercent ?? 15));

    return {
      description: it.description || 'Item',
      quantity: qty,
      unitPrice,
      discountAmount,
      taxPercent: taxPct
    };
  });

  const docDisc =
    invoice.discountLevel === 'invoice'
      ? invoice.invoiceDiscountType === 'amount'
        ? Math.abs(Number(invoice.invoiceDiscountValue) || 0)
        : Math.abs(Number(invoice.totalDiscount) || 0)
      : 0;

  return {
    companyId,
    environment: config.environment,
    uuid,
    icv,
    pih,
    invoiceNumber: invoice.number,
    issueDate: invoice.issueDate || new Date().toISOString().slice(0, 10),
    issueTime: '12:00:00',
    invoiceTypeCode,
    submissionType,
    currency: currency || 'SAR',
    taxCategory,
    taxExemptionReasonCode: !hasTax ? config.taxExemptionReasonCode || 'VATEX-SA-32' : undefined,
    taxExemptionReason: !hasTax ? config.taxExemptionReason || 'Zero rated supplies' : undefined,
    returnAgainstNo: invoice.returnAgainstNo,
    instructionNote: isCredit ? invoice.notes || `Credit Note against ${invoice.returnAgainstNo || invoice.number}` : undefined,
    paymentMeansCode: invoice.paymentMethod === 'cash' ? '10' : '30',
    seller: buildZatcaSellerPayload(config),
    buyer: {
      name: invoice.clientName || client?.name || 'Customer',
      vatNumber: invoice.clientTaxNumber || client?.taxNumber || undefined,
      crn: client?.crn || undefined,
      streetName: client?.streetName || client?.address || undefined,
      buildingNo: client?.buildingNo || undefined,
      additionalNo: client?.additionalNo || undefined,
      district: client?.district || undefined,
      city: client?.city || undefined,
      postalCode: client?.postalCode || undefined,
      countryCode: client?.countryCode || 'SA'
    },
    items,
    totalDiscount: docDisc
  };
}

export function buildZatcaPayloadFromPosInvoice(params: {
  companyId: string;
  config: ZatcaCompanyConfig;
  posInvoice: PosInvoice;
  client?: Client;
  icv: number;
  pih: string;
  uuid: string;
  currency: string;
}) {
  const { companyId, config, posInvoice, client, icv, pih, uuid, currency } = params;
  const isCredit = Boolean(posInvoice.isReturn || posInvoice.status === 'return' || posInvoice.grandTotal < 0);
  const invoiceTypeCode: ZatcaInvoiceTypeCode = isCredit ? '381' : '388';
  const hasTax = Math.abs(posInvoice.totalTax) > 0;
  const taxCategory = hasTax ? 'S' : 'Z';

  const items = posInvoice.items.map(it => ({
    description: it.name || 'POS Item',
    quantity: Math.max(0.0001, Math.abs(Number(it.quantity) || 1)),
    unitPrice: Math.abs(Number(it.unitPrice) || 0),
    discountAmount: Math.abs(Number(it.discountAmount) || 0),
    taxPercent: hasTax ? Math.max(0, Number(it.taxPercent ?? posInvoice.taxPercent ?? 15)) : 0
  }));

  return {
    companyId,
    environment: config.environment,
    uuid,
    icv,
    pih,
    invoiceNumber: posInvoice.posInvoiceNo,
    issueDate: posInvoice.postingDate || new Date().toISOString().slice(0, 10),
    issueTime: posInvoice.postingTime?.length === 5 ? `${posInvoice.postingTime}:00` : posInvoice.postingTime || '12:00:00',
    invoiceTypeCode,
    submissionType: 'simplified' as ZatcaSubmissionType,
    currency: currency || 'SAR',
    taxCategory,
    taxExemptionReasonCode: !hasTax ? 'VATEX-SA-32' : undefined,
    taxExemptionReason: !hasTax ? 'Zero rated supplies' : undefined,
    returnAgainstNo: posInvoice.returnAgainstNo,
    instructionNote: isCredit ? `POS Return against ${posInvoice.returnAgainstNo || posInvoice.posInvoiceNo}` : undefined,
    paymentMeansCode: '10',
    seller: buildZatcaSellerPayload(config),
    buyer: {
      name: posInvoice.clientName || client?.name || 'Walk-in Customer',
      vatNumber: client?.taxNumber || undefined,
      crn: client?.crn || undefined,
      streetName: client?.streetName || client?.address || undefined,
      buildingNo: client?.buildingNo || undefined,
      additionalNo: client?.additionalNo || undefined,
      district: client?.district || undefined,
      city: client?.city || undefined,
      postalCode: client?.postalCode || undefined,
      countryCode: client?.countryCode || 'SA'
    },
    items,
    totalDiscount: Math.abs(Number(posInvoice.totalDiscount) || 0)
  };
}

async function zatcaPost<T>(path: string, body: unknown): Promise<T> {
  const resp = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await resp.json().catch(() => ({ ok: false, error: `HTTP ${resp.status}` }));
  return data as T;
}

export async function apiGetZatcaStatus(companyId: string) {
  const resp = await fetch(`/api/zatca/status?companyId=${encodeURIComponent(companyId)}`);
  return resp.json() as Promise<{
    ok: boolean;
    genesisPih: string;
    hasServerPrivateKey: boolean;
    hasComplianceCsid: boolean;
    hasProductionCsid: boolean;
    complianceRequestId: string;
    productionRequestId: string;
    maskedTokenHint: string;
    environment: ZatcaEnvironment;
  }>;
}

export function apiSaveZatcaCredentials(payload: {
  companyId: string;
  environment: ZatcaEnvironment;
  privateKeyPem?: string;
  complianceToken?: string;
  complianceSecret?: string;
  complianceRequestId?: string;
  productionToken?: string;
  productionSecret?: string;
  productionRequestId?: string;
}) {
  return zatcaPost<{
    ok: boolean;
    error?: string;
    secretStatus?: {
      hasServerPrivateKey: boolean;
      hasComplianceCsid: boolean;
      hasProductionCsid: boolean;
      complianceRequestId: string;
      productionRequestId: string;
      maskedTokenHint: string;
      environment: ZatcaEnvironment;
    };
  }>('/api/zatca/save-credentials', payload);
}

export function apiGenerateZatcaCsr(payload: {
  companyId: string;
  environment: ZatcaEnvironment;
  commonName: string;
  organizationName: string;
  organizationUnit: string;
  countryCode: string;
  egsSerialNumber: string;
  vatNumber: string;
  invoiceTypeCapability: string;
  registeredAddress: string;
  businessCategory: string;
}) {
  return zatcaPost<{
    ok: boolean;
    error?: string;
    csrPem?: string;
    csrBase64?: string;
    secretStatus?: {
      hasServerPrivateKey: boolean;
      hasComplianceCsid: boolean;
      hasProductionCsid: boolean;
      maskedTokenHint: string;
    };
  }>('/api/zatca/generate-csr', payload);
}

export function apiRequestComplianceCsid(payload: {
  companyId: string;
  environment: ZatcaEnvironment;
  csrBase64: string;
  otp: string;
  simulateOffline?: boolean;
}) {
  return zatcaPost<{
    ok: boolean;
    simulated?: boolean;
    httpStatus?: number;
    endpoint?: string;
    requestID?: string;
    dispositionMessage?: string;
    error?: string;
    rawResponse?: unknown;
    secretStatus?: {
      hasServerPrivateKey: boolean;
      hasComplianceCsid: boolean;
      hasProductionCsid: boolean;
      maskedTokenHint: string;
    };
  }>('/api/zatca/compliance-csid', payload);
}

export function apiRunComplianceCheck(payload: {
  companyId: string;
  environment: ZatcaEnvironment;
  checkKind: string;
  icv: number;
  pih: string;
  seller: ReturnType<typeof buildZatcaSellerPayload>;
  simulateOffline?: boolean;
}) {
  return zatcaPost<{
    ok: boolean;
    simulated?: boolean;
    httpStatus?: number;
    endpoint?: string;
    clearanceStatus?: string;
    reportingStatus?: string;
    validationMessages?: ZatcaValidationMessage[];
    uuid?: string;
    invoiceHash?: string;
    qrBase64?: string;
    xmlContent?: string;
    error?: string;
    rawResponse?: unknown;
  }>('/api/zatca/compliance-check', payload);
}

export function apiRequestProductionCsid(payload: {
  companyId: string;
  environment: ZatcaEnvironment;
  complianceRequestId?: string;
  simulateOffline?: boolean;
}) {
  return zatcaPost<{
    ok: boolean;
    simulated?: boolean;
    httpStatus?: number;
    endpoint?: string;
    requestID?: string;
    dispositionMessage?: string;
    error?: string;
    rawResponse?: unknown;
    secretStatus?: {
      hasServerPrivateKey: boolean;
      hasComplianceCsid: boolean;
      hasProductionCsid: boolean;
      maskedTokenHint: string;
    };
  }>('/api/zatca/production-csid', payload);
}

export function apiGenerateZatcaXml(payload: Record<string, unknown>) {
  return zatcaPost<{
    ok: boolean;
    uuid?: string;
    xmlContent?: string;
    invoiceHash?: string;
    qrBase64?: string;
    subtotal?: number;
    vatAmount?: number;
    grandTotal?: number;
    error?: string;
  }>('/api/zatca/generate-xml', payload);
}

export function apiSubmitZatcaInvoice(payload: Record<string, unknown>) {
  return zatcaPost<{
    ok: boolean;
    simulated?: boolean;
    httpStatus?: number;
    endpoint?: string;
    clearanceStatus?: string;
    reportingStatus?: string;
    clearedXmlContent?: string;
    xmlContent?: string;
    invoiceHash?: string;
    qrBase64?: string;
    uuid?: string;
    subtotal?: number;
    vatAmount?: number;
    grandTotal?: number;
    validationMessages?: ZatcaValidationMessage[];
    error?: string;
    rawResponse?: unknown;
  }>('/api/zatca/submit-invoice', payload);
}
