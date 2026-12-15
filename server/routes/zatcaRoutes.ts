import crypto from 'node:crypto';
import type express from 'express';
import {
  buildAndSignZatcaUblXml,
  generateZatcaCsrAndKeys,
  getZatcaSecretStatus,
  requestFatooraComplianceCsid,
  requestFatooraProductionCsid,
  saveZatcaManualSecrets,
  submitZatcaInvoiceToPortal,
  ZATCA_GENESIS_PIH,
  ZatcaEnv,
  ZatcaInvoiceTypeCode,
  ZatcaSubmissionType,
} from '../zatcaEngine';

const resolveZatcaEnv = (raw: unknown): ZatcaEnv =>
  raw === 'simulation' || raw === 'production' ? raw : 'sandbox';

function buildZatcaPayloadFromBody(
  b: Record<string, unknown>,
  companyId: string,
  uuid: string
) {
  const seller = (b.seller || {}) as Record<string, unknown>;
  const buyer = (b.buyer || {}) as Record<string, unknown>;
  const rawItems = Array.isArray(b.items) ? b.items : [];
  const submissionType: ZatcaSubmissionType =
    b.submissionType === 'standard' ? 'standard' : 'simplified';
  const invoiceTypeCode: ZatcaInvoiceTypeCode =
    b.invoiceTypeCode === '381' || b.invoiceTypeCode === '383' ? b.invoiceTypeCode : '388';
  const taxCat =
    b.taxCategory === 'Z' || b.taxCategory === 'E' || b.taxCategory === 'O' ? b.taxCategory : 'S';

  return buildAndSignZatcaUblXml({
    companyId,
    uuid,
    icv: Math.max(1, Number(b.icv) || 1),
    pih: String(b.pih || ZATCA_GENESIS_PIH),
    invoiceNumber: String(b.invoiceNumber || 'INV-001'),
    issueDate: String(b.issueDate || new Date().toISOString().slice(0, 10)),
    issueTime: String(b.issueTime || '12:00:00'),
    invoiceTypeCode,
    submissionType,
    currency: String(b.currency || 'SAR'),
    taxCategory: taxCat,
    taxExemptionReasonCode:
      typeof b.taxExemptionReasonCode === 'string' ? b.taxExemptionReasonCode : undefined,
    taxExemptionReason:
      typeof b.taxExemptionReason === 'string' ? b.taxExemptionReason : undefined,
    returnAgainstNo: typeof b.returnAgainstNo === 'string' ? b.returnAgainstNo : undefined,
    instructionNote: typeof b.instructionNote === 'string' ? b.instructionNote : undefined,
    paymentMeansCode: typeof b.paymentMeansCode === 'string' ? b.paymentMeansCode : '10',
    seller: {
      name: String(seller.name || 'Seller'),
      vatNumber: String(seller.vatNumber || '300000000000003'),
      crn: String(seller.crn || '1010000000'),
      crnScheme: String(seller.crnScheme || 'CRN'),
      streetName: String(seller.streetName || 'King Fahd Road'),
      buildingNo: String(seller.buildingNo || '1234'),
      additionalNo: String(seller.additionalNo || '5678'),
      district: String(seller.district || 'Al Olaya'),
      city: String(seller.city || 'Riyadh'),
      postalCode: String(seller.postalCode || '12345'),
      countryCode: String(seller.countryCode || 'SA'),
    },
    buyer: {
      name: String(buyer.name || 'Customer'),
      vatNumber: typeof buyer.vatNumber === 'string' ? buyer.vatNumber : undefined,
      crn: typeof buyer.crn === 'string' ? buyer.crn : undefined,
      streetName: typeof buyer.streetName === 'string' ? buyer.streetName : undefined,
      buildingNo: typeof buyer.buildingNo === 'string' ? buyer.buildingNo : undefined,
      additionalNo: typeof buyer.additionalNo === 'string' ? buyer.additionalNo : undefined,
      district: typeof buyer.district === 'string' ? buyer.district : undefined,
      city: typeof buyer.city === 'string' ? buyer.city : undefined,
      postalCode: typeof buyer.postalCode === 'string' ? buyer.postalCode : undefined,
      countryCode: typeof buyer.countryCode === 'string' ? buyer.countryCode : undefined,
    },
    items: rawItems.map((it: Record<string, unknown>) => ({
      description: String(it.description || 'Item'),
      quantity: Number(it.quantity) || 1,
      unitPrice: Number(it.unitPrice) || 0,
      discountAmount: Number(it.discountAmount) || 0,
      taxPercent: Number(it.taxPercent ?? 15),
    })),
    totalDiscount: Number(b.totalDiscount) || 0,
  });
}

export function registerZatcaRoutes(app: express.Express) {
  app.get('/api/zatca/status', (req, res) => {
    const companyId = String(req.query.companyId || 'default').trim();
    return res.json({
      ok: true,
      genesisPih: ZATCA_GENESIS_PIH,
      ...getZatcaSecretStatus(companyId),
    });
  });

  app.post('/api/zatca/save-credentials', (req, res) => {
    try {
      const b = (req.body || {}) as Record<string, unknown>;
      const companyId = String(b.companyId || 'default').trim();
      const status = saveZatcaManualSecrets(companyId, {
        privateKeyPem: typeof b.privateKeyPem === 'string' ? b.privateKeyPem : undefined,
        complianceToken: typeof b.complianceToken === 'string' ? b.complianceToken : undefined,
        complianceSecret: typeof b.complianceSecret === 'string' ? b.complianceSecret : undefined,
        complianceRequestId:
          typeof b.complianceRequestId === 'string' ? b.complianceRequestId : undefined,
        productionToken: typeof b.productionToken === 'string' ? b.productionToken : undefined,
        productionSecret: typeof b.productionSecret === 'string' ? b.productionSecret : undefined,
        productionRequestId:
          typeof b.productionRequestId === 'string' ? b.productionRequestId : undefined,
        environment: resolveZatcaEnv(b.environment),
      });
      return res.json({ ok: true, secretStatus: status });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Invalid cryptographic key or credential format.',
      });
    }
  });

  app.post('/api/zatca/generate-csr', (req, res) => {
    try {
      const b = (req.body || {}) as Record<string, unknown>;
      const companyId = String(b.companyId || 'default').trim();
      const vatNumber = String(b.vatNumber || '').replace(/\s+/g, '');
      if (!/^3\d{13}3$/.test(vatNumber)) {
        return res.status(400).json({
          ok: false,
          error:
            'ZATCA VAT Number must be 15 digits starting and ending with 3 (e.g. 300000000000003).',
        });
      }
      const result = generateZatcaCsrAndKeys({
        companyId,
        environment: resolveZatcaEnv(b.environment),
        commonName: String(b.commonName || `${vatNumber}-EGS1`),
        organizationName: String(b.organizationName || 'Organization'),
        organizationUnit: String(b.organizationUnit || 'Main Branch'),
        countryCode: String(b.countryCode || 'SA'),
        egsSerialNumber: String(b.egsSerialNumber || `1-ERPClick|2-ZATCA|3-${crypto.randomUUID()}`),
        vatNumber,
        invoiceTypeCapability: String(b.invoiceTypeCapability || '1100'),
        registeredAddress: String(b.registeredAddress || 'Riyadh, Saudi Arabia'),
        businessCategory: String(b.businessCategory || 'Trading & Services'),
      });
      return res.json({ ok: true, ...result });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to generate secp256k1 CSR.',
      });
    }
  });

  app.post('/api/zatca/compliance-csid', async (req, res) => {
    const b = (req.body || {}) as Record<string, unknown>;
    const companyId = String(b.companyId || 'default').trim();
    const environment = resolveZatcaEnv(b.environment);
    const csrBase64 = String(b.csrBase64 || '').trim();
    const otp = String(b.otp || '').trim();
    const simulateOffline = Boolean(b.simulateOffline);

    if (!csrBase64) {
      return res
        .status(400)
        .json({ ok: false, error: 'CSR must be generated before requesting Compliance CSID.' });
    }
    if (!simulateOffline && !/^\d{6}$/.test(otp)) {
      return res
        .status(400)
        .json({ ok: false, error: 'A valid 6-digit Fatoora OTP is required (or enable Local Simulator).' });
    }
    const result = await requestFatooraComplianceCsid({
      companyId,
      environment,
      csrBase64,
      otp,
      simulateOffline,
    });
    return res.status(result.ok ? 200 : result.httpStatus || 400).json(result);
  });

  app.post('/api/zatca/compliance-check', async (req, res) => {
    try {
      const b = (req.body || {}) as Record<string, unknown>;
      const companyId = String(b.companyId || 'default').trim();
      const environment = resolveZatcaEnv(b.environment);
      const simulateOffline = Boolean(b.simulateOffline);
      const checkKind = String(b.checkKind || 'standard_388');
      const seller = (b.seller || {}) as Record<string, unknown>;

      const submissionType: ZatcaSubmissionType = checkKind.includes('simplified')
        ? 'simplified'
        : 'standard';
      const invoiceTypeCode: ZatcaInvoiceTypeCode = checkKind.includes('381')
        ? '381'
        : checkKind.includes('383')
        ? '383'
        : '388';

      const today = new Date().toISOString().slice(0, 10);
      const uuid = crypto.randomUUID();
      const built = buildAndSignZatcaUblXml({
        companyId,
        uuid,
        icv: Number(b.icv) || 1,
        pih: String(b.pih || ZATCA_GENESIS_PIH),
        invoiceNumber: `COMP-${checkKind.toUpperCase()}-${Date.now().toString().slice(-4)}`,
        issueDate: today,
        issueTime: '12:00:00',
        invoiceTypeCode,
        submissionType,
        currency: 'SAR',
        taxCategory: 'S',
        returnAgainstNo: invoiceTypeCode !== '388' ? 'COMP-ORIG-001' : undefined,
        instructionNote: invoiceTypeCode !== '388' ? 'Compliance test adjustment' : undefined,
        seller: {
          name: String(seller.name || 'Company'),
          vatNumber: String(seller.vatNumber || '300000000000003'),
          crn: String(seller.crn || '1010000000'),
          crnScheme: String(seller.crnScheme || 'CRN'),
          streetName: String(seller.streetName || 'King Fahd Road'),
          buildingNo: String(seller.buildingNo || '1234'),
          additionalNo: String(seller.additionalNo || '5678'),
          district: String(seller.district || 'Al Olaya'),
          city: String(seller.city || 'Riyadh'),
          postalCode: String(seller.postalCode || '12345'),
          countryCode: String(seller.countryCode || 'SA'),
        },
        buyer: {
          name: submissionType === 'standard' ? 'Sample B2B Buyer LLC' : 'Walk-in Customer',
          vatNumber: submissionType === 'standard' ? '300000000000003' : undefined,
          streetName: 'Olaya Street',
          buildingNo: '2222',
          additionalNo: '1111',
          district: 'Al Olaya',
          city: 'Riyadh',
          postalCode: '12211',
          countryCode: 'SA',
        },
        items: [
          {
            description: 'ZATCA Compliance Test Item',
            quantity: 1,
            unitPrice: 100,
            discountAmount: 0,
            taxPercent: 15,
          },
        ],
      });

      const portalRes = await submitZatcaInvoiceToPortal({
        companyId,
        environment,
        submissionType,
        mode: 'compliance_check',
        uuid,
        invoiceHash: built.invoiceHash,
        xmlContent: built.xmlContent,
        simulateOffline,
      });

      return res.json({
        ...portalRes,
        uuid,
        invoiceHash: built.invoiceHash,
        qrBase64: built.qrBase64,
        xmlContent: built.xmlContent,
        checkKind,
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Compliance check failed.',
      });
    }
  });

  app.post('/api/zatca/production-csid', async (req, res) => {
    const b = (req.body || {}) as Record<string, unknown>;
    const companyId = String(b.companyId || 'default').trim();
    const environment = resolveZatcaEnv(b.environment);
    const complianceRequestId =
      typeof b.complianceRequestId === 'string' ? b.complianceRequestId : undefined;
    const simulateOffline = Boolean(b.simulateOffline);

    const result = await requestFatooraProductionCsid({
      companyId,
      environment,
      complianceRequestId,
      simulateOffline,
    });
    return res.status(result.ok ? 200 : result.httpStatus || 400).json(result);
  });

  app.post('/api/zatca/generate-xml', (req, res) => {
    try {
      const b = (req.body || {}) as Record<string, unknown>;
      const companyId = String(b.companyId || 'default').trim();
      const uuid = String(b.uuid || crypto.randomUUID());
      const built = buildZatcaPayloadFromBody(b, companyId, uuid);
      return res.json({ ok: true, uuid, ...built });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to generate UBL 2.1 XML.',
      });
    }
  });

  app.post('/api/zatca/submit-invoice', async (req, res) => {
    try {
      const b = (req.body || {}) as Record<string, unknown>;
      const companyId = String(b.companyId || 'default').trim();
      const environment = resolveZatcaEnv(b.environment);
      const submissionType: ZatcaSubmissionType =
        b.submissionType === 'standard' ? 'standard' : 'simplified';
      const simulateOffline = Boolean(b.simulateOffline);
      const uuid = String(b.uuid || crypto.randomUUID());

      let xmlContent = typeof b.xmlContent === 'string' ? b.xmlContent : '';
      let invoiceHash = typeof b.invoiceHash === 'string' ? b.invoiceHash : '';
      let qrBase64 = typeof b.qrBase64 === 'string' ? b.qrBase64 : '';
      let totals = {
        subtotal: Number(b.subtotal) || 0,
        vatAmount: Number(b.vatAmount) || 0,
        grandTotal: Number(b.grandTotal) || 0,
      };

      if (!xmlContent || !invoiceHash) {
        const built = buildZatcaPayloadFromBody(b, companyId, uuid);
        xmlContent = built.xmlContent;
        invoiceHash = built.invoiceHash;
        qrBase64 = built.qrBase64;
        totals = {
          subtotal: built.subtotal,
          vatAmount: built.vatAmount,
          grandTotal: built.grandTotal,
        };
      }

      const portalRes = await submitZatcaInvoiceToPortal({
        companyId,
        environment,
        submissionType,
        mode: 'live_submit',
        uuid,
        invoiceHash,
        xmlContent,
        simulateOffline,
      });

      return res.json({
        ...portalRes,
        uuid,
        invoiceHash,
        qrBase64,
        xmlContent,
        ...totals,
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to submit invoice to ZATCA.',
      });
    }
  });
}
