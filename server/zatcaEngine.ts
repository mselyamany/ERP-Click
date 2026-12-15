import crypto from 'node:crypto';
import fs from 'node:fs';

export type ZatcaEnv = 'sandbox' | 'simulation' | 'production';
export type ZatcaSubmissionType = 'standard' | 'simplified';
export type ZatcaInvoiceTypeCode = '388' | '381' | '383';

// Strictly allowlisted official ZATCA Fatoora API endpoints (SSRF protection)
const ZATCA_BASE_URLS: Record<ZatcaEnv, string> = {
  sandbox: 'https://gw-fatoora.zatca.gov.sa/e-invoicing/developer-portal',
  simulation: 'https://gw-fatoora.zatca.gov.sa/e-invoicing/simulation',
  production: 'https://gw-fatoora.zatca.gov.sa/e-invoicing/core',
};

const CERTIFICATE_TEMPLATE_NAMES: Record<ZatcaEnv, string> = {
  sandbox: 'TSTZATCA-Code-Signing',
  simulation: 'PREZATCA-Code-Signing',
  production: 'ZATCA-Code-Signing',
};

export const ZATCA_GENESIS_PIH =
  'NWZlY2ViNjZmZmM4NmYzOGQ5NTI3ODZjNmQ2OTZjNzljMmRiYzIzOWRkNGU5MWI0NjcyOWQ3M2EyN2ZiNTdlOQ==';

export interface ServerZatcaSecrets {
  privateKeyPem?: string;
  publicKeyDerBase64?: string;
  complianceToken?: string;
  complianceSecret?: string;
  complianceRequestId?: string;
  productionToken?: string;
  productionSecret?: string;
  productionRequestId?: string;
  environment?: ZatcaEnv;
  updatedAt: string;
}

// Persistent server-side credential vault keyed by companyId (stored outside Vite watch dir, never returned raw to frontend)
const ZATCA_VAULT_FILE = '/tmp/erp-click-zatca-vault.json';
const zatcaServerVault = new Map<string, ServerZatcaSecrets>();

try {
  if (fs.existsSync(ZATCA_VAULT_FILE)) {
    const raw = fs.readFileSync(ZATCA_VAULT_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const [cid, rec] of Object.entries(parsed)) {
        if (rec && typeof rec === 'object') {
          zatcaServerVault.set(cid, rec as ServerZatcaSecrets);
        }
      }
    }
  }
} catch {
  // Ignore corrupted/missing cache file and start clean
}

function setZatcaVaultEntry(companyId: string, entry: ServerZatcaSecrets) {
  zatcaServerVault.set(companyId, entry);
  try {
    const obj: Record<string, ServerZatcaSecrets> = {};
    for (const [k, v] of zatcaServerVault.entries()) {
      obj[k] = v;
    }
    fs.writeFileSync(ZATCA_VAULT_FILE, JSON.stringify(obj), { mode: 0o600 });
  } catch {
    // Non-fatal if /tmp is read-only
  }
}

export function getZatcaSecretStatus(companyId: string) {
  const rec = zatcaServerVault.get(companyId);
  const activeToken = rec?.productionToken || rec?.complianceToken || '';
  const maskedTokenHint = activeToken
    ? `${activeToken.slice(0, 6)}••••${activeToken.slice(-4)}`
    : '';
  return {
    hasServerPrivateKey: Boolean(rec?.privateKeyPem),
    hasComplianceCsid: Boolean(rec?.complianceToken && rec?.complianceSecret),
    hasProductionCsid: Boolean(rec?.productionToken && rec?.productionSecret),
    complianceRequestId: rec?.complianceRequestId || '',
    productionRequestId: rec?.productionRequestId || '',
    maskedTokenHint,
    environment: rec?.environment || 'sandbox',
  };
}

export function saveZatcaManualSecrets(
  companyId: string,
  payload: {
    privateKeyPem?: string;
    complianceToken?: string;
    complianceSecret?: string;
    complianceRequestId?: string;
    productionToken?: string;
    productionSecret?: string;
    productionRequestId?: string;
    environment?: ZatcaEnv;
  }
) {
  const existing = zatcaServerVault.get(companyId) || { updatedAt: new Date().toISOString() };
  const next: ServerZatcaSecrets = { ...existing, updatedAt: new Date().toISOString() };

  if (payload.privateKeyPem && payload.privateKeyPem.trim()) {
    const pem = payload.privateKeyPem.trim();
    const keyObj = crypto.createPrivateKey(pem);
    const pubDer = crypto.createPublicKey(keyObj).export({ type: 'spki', format: 'der' });
    next.privateKeyPem = pem;
    next.publicKeyDerBase64 = pubDer.toString('base64');
  }
  if (payload.complianceToken?.trim()) next.complianceToken = payload.complianceToken.trim();
  if (payload.complianceSecret?.trim()) next.complianceSecret = payload.complianceSecret.trim();
  if (payload.complianceRequestId?.trim()) next.complianceRequestId = payload.complianceRequestId.trim();
  if (payload.productionToken?.trim()) next.productionToken = payload.productionToken.trim();
  if (payload.productionSecret?.trim()) next.productionSecret = payload.productionSecret.trim();
  if (payload.productionRequestId?.trim()) next.productionRequestId = payload.productionRequestId.trim();
  if (payload.environment) next.environment = payload.environment;

  setZatcaVaultEntry(companyId, next);
  return getZatcaSecretStatus(companyId);
}

// ---------------------------------------------------------------------------
// Minimal Pure-JS ASN.1 DER Encoder for ZATCA secp256k1 PKCS#10 CSR
// ---------------------------------------------------------------------------
function derLength(len: number): Buffer {
  if (len < 0x80) return Buffer.from([len]);
  const bytes: number[] = [];
  let n = len;
  while (n > 0) {
    bytes.unshift(n & 0xff);
    n >>= 8;
  }
  return Buffer.from([0x80 | bytes.length, ...bytes]);
}

function derWrap(tag: number, content: Buffer): Buffer {
  return Buffer.concat([Buffer.from([tag]), derLength(content.length), content]);
}

const derSeq = (...items: Buffer[]) => derWrap(0x30, Buffer.concat(items));
const derSet = (...items: Buffer[]) => derWrap(0x31, Buffer.concat(items));
const derInt = (n: number) => {
  if (n === 0) return derWrap(0x02, Buffer.from([0]));
  const bytes: number[] = [];
  let v = n;
  while (v > 0) {
    bytes.unshift(v & 0xff);
    v >>= 8;
  }
  if (bytes[0] & 0x80) bytes.unshift(0);
  return derWrap(0x02, Buffer.from(bytes));
};
const derUtf8 = (s: string) => derWrap(0x0c, Buffer.from(s, 'utf8'));
const derPrintable = (s: string) => derWrap(0x13, Buffer.from(s, 'ascii'));
const derOctet = (b: Buffer) => derWrap(0x04, b);
const derBitString = (b: Buffer) => derWrap(0x03, Buffer.concat([Buffer.from([0x00]), b]));

function derOid(oid: string): Buffer {
  const parts = oid.split('.').map(Number);
  const out: number[] = [parts[0] * 40 + parts[1]];
  for (let i = 2; i < parts.length; i++) {
    let v = parts[i];
    if (v === 0) {
      out.push(0);
      continue;
    }
    const stack: number[] = [];
    while (v > 0) {
      stack.unshift((v & 0x7f) | (stack.length > 0 ? 0x80 : 0));
      v >>>= 7;
    }
    out.push(...stack);
  }
  return derWrap(0x06, Buffer.from(out));
}

function derAttr(oid: string, valBuf: Buffer): Buffer {
  return derSet(derSeq(derOid(oid), valBuf));
}

export interface CsrInput {
  companyId: string;
  environment: ZatcaEnv;
  commonName: string;
  organizationName: string;
  organizationUnit: string;
  countryCode: string;
  egsSerialNumber: string; // 1-ERPClick|2-ZATCA|3-...
  vatNumber: string; // 15 digits
  invoiceTypeCapability: string; // 1100 | 1000 | 0100
  registeredAddress: string;
  businessCategory: string;
}

export function generateZatcaCsrAndKeys(input: CsrInput) {
  const pair = crypto.generateKeyPairSync('ec', {
    namedCurve: 'secp256k1',
    publicKeyEncoding: { type: 'spki', format: 'der' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  const spkiDer = Buffer.isBuffer(pair.publicKey)
    ? pair.publicKey
    : Buffer.from(pair.publicKey);

  const country = (input.countryCode || 'SA').toUpperCase().slice(0, 2);
  const subjectName = derSeq(
    derAttr('2.5.4.6', derPrintable(country)), // C
    derAttr('2.5.4.11', derUtf8(input.organizationUnit || 'Main Branch')), // OU
    derAttr('2.5.4.10', derUtf8(input.organizationName || 'Organization')), // O
    derAttr('2.5.4.3', derUtf8(input.commonName || `${input.vatNumber}-EGS`)) // CN
  );

  // Extension 1: Certificate Template Name (1.3.6.1.4.1.311.20.2)
  const tplName = CERTIFICATE_TEMPLATE_NAMES[input.environment] || CERTIFICATE_TEMPLATE_NAMES.sandbox;
  const extTemplate = derSeq(
    derOid('1.3.6.1.4.1.311.20.2'),
    derOctet(derPrintable(tplName))
  );

  // Extension 2: Subject Alternative Name (2.5.29.17 -> directoryName [4])
  const sanDirName = derSeq(
    derAttr('2.5.4.4', derUtf8(input.egsSerialNumber)), // SN
    derAttr('0.9.2342.19200300.100.1.1', derUtf8(input.vatNumber)), // UID
    derAttr('2.5.4.12', derUtf8(input.invoiceTypeCapability || '1100')), // title
    derAttr('2.5.4.26', derUtf8(input.registeredAddress || 'Riyadh, Saudi Arabia')), // registeredAddress
    derAttr('2.5.4.15', derUtf8(input.businessCategory || 'Trading')) // businessCategory
  );
  const sanGeneralNames = derSeq(derWrap(0xa4, sanDirName)); // [4] EXPLICIT Name
  const extSan = derSeq(derOid('2.5.29.17'), derOctet(sanGeneralNames));

  // ExtensionRequest attribute (1.2.840.113549.1.9.14)
  const extReqAttr = derSeq(
    derOid('1.2.840.113549.1.9.14'),
    derSet(derSeq(extTemplate, extSan))
  );
  const attributes = derWrap(0xa0, extReqAttr);

  const certReqInfo = derSeq(derInt(0), subjectName, spkiDer, attributes);

  // Sign CertificationRequestInfo with ECDSA-with-SHA256 (1.2.840.10045.4.3.2)
  const signer = crypto.createSign('SHA256');
  signer.update(certReqInfo);
  const sig = signer.sign(pair.privateKey);
  const sigAlg = derSeq(derOid('1.2.840.10045.4.3.2'));
  const csrDer = derSeq(certReqInfo, sigAlg, derBitString(sig));

  const csrBase64OfDer = csrDer.toString('base64');
  const lines = csrBase64OfDer.match(/.{1,64}/g) || [csrBase64OfDer];
  const csrPem = `-----BEGIN CERTIFICATE REQUEST-----\n${lines.join('\n')}\n-----END CERTIFICATE REQUEST-----`;
  // ZATCA API expects Base64 of the PEM CSR string
  const csrZatcaBase64 = Buffer.from(csrPem, 'utf8').toString('base64');

  // Persist private key & public key DER securely on server
  const existing = zatcaServerVault.get(input.companyId) || { updatedAt: new Date().toISOString() };
  setZatcaVaultEntry(input.companyId, {
    ...existing,
    privateKeyPem: pair.privateKey,
    publicKeyDerBase64: spkiDer.toString('base64'),
    environment: input.environment,
    updatedAt: new Date().toISOString(),
  });

  return {
    csrPem,
    csrBase64: csrZatcaBase64,
    secretStatus: getZatcaSecretStatus(input.companyId),
  };
}

// ---------------------------------------------------------------------------
// TLV QR Code Encoder (Tags 1–9 for ZATCA Phase 1 & Phase 2)
// ---------------------------------------------------------------------------
function tlvField(tag: number, value: string | Buffer): Buffer {
  const valBuf = typeof value === 'string' ? Buffer.from(value, 'utf8') : value;
  const len = valBuf.length;
  const lenBuf =
    len < 0x80
      ? Buffer.from([len])
      : len <= 0xff
      ? Buffer.from([0x81, len])
      : Buffer.from([0x82, (len >> 8) & 0xff, len & 0xff]);
  return Buffer.concat([Buffer.from([tag]), lenBuf, valBuf]);
}

export function buildZatcaPhase2QrBase64(params: {
  sellerName: string;
  vatNumber: string;
  timestampIso: string;
  grandTotal: number;
  vatTotal: number;
  invoiceHashBase64?: string;
  ecdsaSignatureBase64?: string;
  publicKeyDerBase64?: string;
  csidSignatureBytes?: Buffer;
}): string {
  const parts: Buffer[] = [
    tlvField(1, params.sellerName || 'Seller'),
    tlvField(2, params.vatNumber || '300000000000003'),
    tlvField(3, params.timestampIso),
    tlvField(4, Math.abs(Number(params.grandTotal) || 0).toFixed(2)),
    tlvField(5, Math.abs(Number(params.vatTotal) || 0).toFixed(2)),
  ];
  if (params.invoiceHashBase64) parts.push(tlvField(6, params.invoiceHashBase64));
  if (params.ecdsaSignatureBase64) parts.push(tlvField(7, params.ecdsaSignatureBase64));
  if (params.publicKeyDerBase64) parts.push(tlvField(8, Buffer.from(params.publicKeyDerBase64, 'base64')));
  if (params.csidSignatureBytes && params.csidSignatureBytes.length > 0) {
    parts.push(tlvField(9, params.csidSignatureBytes));
  }
  return Buffer.concat(parts).toString('base64');
}

// ---------------------------------------------------------------------------
// ZATCA UBL 2.1 XML Generator & ECDSA / XAdES Signer
// ---------------------------------------------------------------------------
function xmlEscape(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export interface ZatcaInvoiceBuildInput {
  companyId: string;
  uuid: string;
  icv: number;
  pih: string;
  invoiceNumber: string;
  issueDate: string; // YYYY-MM-DD
  issueTime: string; // HH:mm:ss
  invoiceTypeCode: ZatcaInvoiceTypeCode; // 388 | 381 | 383
  submissionType: ZatcaSubmissionType; // standard | simplified
  currency: string;
  taxCategory: 'S' | 'Z' | 'E' | 'O';
  taxExemptionReasonCode?: string;
  taxExemptionReason?: string;
  returnAgainstNo?: string;
  instructionNote?: string;
  paymentMeansCode?: string;
  seller: {
    name: string;
    vatNumber: string;
    crn: string;
    crnScheme?: string;
    streetName: string;
    buildingNo: string;
    additionalNo?: string;
    district: string;
    city: string;
    postalCode: string;
    countryCode: string;
  };
  buyer: {
    name: string;
    vatNumber?: string;
    crn?: string;
    streetName?: string;
    buildingNo?: string;
    additionalNo?: string;
    district?: string;
    city?: string;
    postalCode?: string;
    countryCode?: string;
  };
  items: {
    id?: string;
    description: string;
    quantity: number;
    unitPrice: number;
    discountAmount?: number;
    taxPercent: number;
  }[];
  totalDiscount?: number;
}

export function buildAndSignZatcaUblXml(input: ZatcaInvoiceBuildInput) {
  const invoiceTypeSub = input.submissionType === 'standard' ? '0100000' : '0200000';
  const currency = (input.currency || 'SAR').toUpperCase();
  const issueTimeClean = /^\d{2}:\d{2}:\d{2}/.test(input.issueTime || '')
    ? input.issueTime.slice(0, 8)
    : `${(input.issueTime || '12:00').slice(0, 5)}:00`;
  const timestampIso = `${input.issueDate}T${issueTimeClean}Z`;

  let lineExtensionSum = 0;
  let totalTaxAmount = 0;

  const normalizedLines = (input.items.length > 0
    ? input.items
    : [{ description: 'Item', quantity: 1, unitPrice: 0, discountAmount: 0, taxPercent: 15 }]
  ).map((it, idx) => {
    const qty = Math.max(0.0001, Math.abs(Number(it.quantity) || 1));
    const price = Math.abs(Number(it.unitPrice) || 0);
    const lineGross = Math.round(qty * price * 100) / 100;
    const disc = Math.min(lineGross, Math.max(0, Math.abs(Number(it.discountAmount) || 0)));
    const net = Math.round((lineGross - disc) * 100) / 100;
    const taxPct = input.taxCategory === 'S' ? Math.max(0, Number(it.taxPercent ?? 15)) : 0;
    const taxAmt = Math.round(net * (taxPct / 100) * 100) / 100;
    const lineWithTax = Math.round((net + taxAmt) * 100) / 100;

    lineExtensionSum += net;
    totalTaxAmount += taxAmt;

    return {
      idx: idx + 1,
      description: it.description || `Item ${idx + 1}`,
      qty,
      price,
      disc,
      net,
      taxPct,
      taxAmt,
      lineWithTax,
    };
  });

  const docAllowance = Math.max(0, Math.abs(Number(input.totalDiscount) || 0));
  const taxableAmount = Math.max(0, Math.round((lineExtensionSum - docAllowance) * 100) / 100);
  if (docAllowance > 0 && input.taxCategory === 'S') {
    const avgRate = lineExtensionSum > 0 ? totalTaxAmount / lineExtensionSum : 0.15;
    totalTaxAmount = Math.round(taxableAmount * avgRate * 100) / 100;
  } else {
    totalTaxAmount = Math.round(totalTaxAmount * 100) / 100;
  }
  const taxInclusiveAmount = Math.round((taxableAmount + totalTaxAmount) * 100) / 100;

  // Ensure server has an ECDSA secp256k1 keypair for signing (auto-provision ephemeral test key if needed)
  let secretRec = zatcaServerVault.get(input.companyId);
  if (!secretRec?.privateKeyPem || !secretRec.publicKeyDerBase64) {
    const pair = crypto.generateKeyPairSync('ec', {
      namedCurve: 'secp256k1',
      publicKeyEncoding: { type: 'spki', format: 'der' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    const spkiDer = Buffer.isBuffer(pair.publicKey) ? pair.publicKey : Buffer.from(pair.publicKey);
    secretRec = {
      ...(secretRec || {}),
      privateKeyPem: pair.privateKey,
      publicKeyDerBase64: spkiDer.toString('base64'),
      updatedAt: new Date().toISOString(),
    };
    setZatcaVaultEntry(input.companyId, secretRec);
  }

  const certToken = secretRec.productionToken || secretRec.complianceToken || '';
  const certDigestBase64 = crypto
    .createHash('sha256')
    .update(certToken || secretRec.publicKeyDerBase64 || 'ZATCA-SANDBOX-CERT')
    .digest('base64');

  const billingRefXml =
    (input.invoiceTypeCode === '381' || input.invoiceTypeCode === '383')
      ? `\n    <cac:BillingReference>\n      <cac:InvoiceDocumentReference>\n        <cbc:ID>${xmlEscape(input.returnAgainstNo || input.invoiceNumber)}</cbc:ID>\n      </cac:InvoiceDocumentReference>\n    </cac:BillingReference>`
      : '';

  const instructionNoteXml =
    (input.invoiceTypeCode === '381' || input.invoiceTypeCode === '383')
      ? `\n      <cbc:InstructionNote>${xmlEscape(input.instructionNote || 'Sales Adjustment / Return')}</cbc:InstructionNote>`
      : '';

  const exemptionXml =
    input.taxCategory !== 'S'
      ? `\n          <cbc:TaxExemptionReasonCode>${xmlEscape(input.taxExemptionReasonCode || (input.taxCategory === 'Z' ? 'VATEX-SA-32' : input.taxCategory === 'E' ? 'VATEX-SA-29' : 'VATEX-SA-OOS'))}</cbc:TaxExemptionReasonCode>\n          <cbc:TaxExemptionReason>${xmlEscape(input.taxExemptionReason || (input.taxCategory === 'Z' ? 'Zero rated supplies' : input.taxCategory === 'E' ? 'Exempt supplies' : 'Not subject to VAT'))}</cbc:TaxExemptionReason>`
      : '';

  const taxPercentForSub = input.taxCategory === 'S' ? (normalizedLines[0]?.taxPct ?? 15) : 0;

  const buyerIdXml = input.buyer.crn
    ? `<cac:PartyIdentification><cbc:ID schemeID="CRN">${xmlEscape(input.buyer.crn)}</cbc:ID></cac:PartyIdentification>`
    : `<cac:PartyIdentification><cbc:ID schemeID="OTH">${xmlEscape(input.buyer.vatNumber || '0000000000')}</cbc:ID></cac:PartyIdentification>`;

  const buyerVatXml = input.buyer.vatNumber
    ? `<cac:PartyTaxScheme><cbc:CompanyID>${xmlEscape(input.buyer.vatNumber)}</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>`
    : `<cac:PartyTaxScheme><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>`;

  const invoiceBodyWithoutExt = `  <cbc:ProfileID>reporting:1.0</cbc:ProfileID>
  <cbc:ID>${xmlEscape(input.invoiceNumber)}</cbc:ID>
  <cbc:UUID>${xmlEscape(input.uuid)}</cbc:UUID>
  <cbc:IssueDate>${xmlEscape(input.issueDate)}</cbc:IssueDate>
  <cbc:IssueTime>${xmlEscape(issueTimeClean)}</cbc:IssueTime>
  <cbc:InvoiceTypeCode name="${invoiceTypeSub}">${input.invoiceTypeCode}</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>${xmlEscape(currency)}</cbc:DocumentCurrencyCode>
  <cbc:TaxCurrencyCode>${xmlEscape(currency)}</cbc:TaxCurrencyCode>${billingRefXml}
  <cac:AdditionalDocumentReference>
    <cbc:ID>ICV</cbc:ID>
    <cbc:UUID>${input.icv}</cbc:UUID>
  </cac:AdditionalDocumentReference>
  <cac:AdditionalDocumentReference>
    <cbc:ID>PIH</cbc:ID>
    <cac:Attachment>
      <cbc:EmbeddedDocumentBinaryObject mimeCode="text/plain">${xmlEscape(input.pih || ZATCA_GENESIS_PIH)}</cbc:EmbeddedDocumentBinaryObject>
    </cac:Attachment>
  </cac:AdditionalDocumentReference>
  <cac:Signature>
    <cbc:ID>urn:oasis:names:specification:ubl:signature:Invoice</cbc:ID>
    <cbc:SignatureMethod>urn:oasis:names:specification:ubl:dsig:enveloped:xades</cbc:SignatureMethod>
  </cac:Signature>
  <cac:AccountingSupplierParty>
    <cac:Party>
      <cac:PartyIdentification>
        <cbc:ID schemeID="${xmlEscape(input.seller.crnScheme || 'CRN')}">${xmlEscape(input.seller.crn || '1010000000')}</cbc:ID>
      </cac:PartyIdentification>
      <cac:PostalAddress>
        <cbc:StreetName>${xmlEscape(input.seller.streetName || 'King Fahd Road')}</cbc:StreetName>
        <cbc:BuildingNumber>${xmlEscape(input.seller.buildingNo || '1234')}</cbc:BuildingNumber>
        <cbc:PlotIdentification>${xmlEscape(input.seller.additionalNo || '5678')}</cbc:PlotIdentification>
        <cbc:CitySubdivisionName>${xmlEscape(input.seller.district || 'Al Olaya')}</cbc:CitySubdivisionName>
        <cbc:CityName>${xmlEscape(input.seller.city || 'Riyadh')}</cbc:CityName>
        <cbc:PostalZone>${xmlEscape(input.seller.postalCode || '12345')}</cbc:PostalZone>
        <cac:Country><cbc:IdentificationCode>${xmlEscape(input.seller.countryCode || 'SA')}</cbc:IdentificationCode></cac:Country>
      </cac:PostalAddress>
      <cac:PartyTaxScheme>
        <cbc:CompanyID>${xmlEscape(input.seller.vatNumber)}</cbc:CompanyID>
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:PartyTaxScheme>
      <cac:PartyLegalEntity>
        <cbc:RegistrationName>${xmlEscape(input.seller.name)}</cbc:RegistrationName>
      </cac:PartyLegalEntity>
    </cac:Party>
  </cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty>
    <cac:Party>
      ${buyerIdXml}
      <cac:PostalAddress>
        <cbc:StreetName>${xmlEscape(input.buyer.streetName || 'Main Street')}</cbc:StreetName>
        <cbc:BuildingNumber>${xmlEscape(input.buyer.buildingNo || '1000')}</cbc:BuildingNumber>
        <cbc:PlotIdentification>${xmlEscape(input.buyer.additionalNo || '1000')}</cbc:PlotIdentification>
        <cbc:CitySubdivisionName>${xmlEscape(input.buyer.district || 'Central')}</cbc:CitySubdivisionName>
        <cbc:CityName>${xmlEscape(input.buyer.city || 'Riyadh')}</cbc:CityName>
        <cbc:PostalZone>${xmlEscape(input.buyer.postalCode || '11564')}</cbc:PostalZone>
        <cac:Country><cbc:IdentificationCode>${xmlEscape(input.buyer.countryCode || 'SA')}</cbc:IdentificationCode></cac:Country>
      </cac:PostalAddress>
      ${buyerVatXml}
      <cac:PartyLegalEntity>
        <cbc:RegistrationName>${xmlEscape(input.buyer.name || 'Cash Customer')}</cbc:RegistrationName>
      </cac:PartyLegalEntity>
    </cac:Party>
  </cac:AccountingCustomerParty>
  <cac:Delivery>
    <cbc:ActualDeliveryDate>${xmlEscape(input.issueDate)}</cbc:ActualDeliveryDate>
  </cac:Delivery>
  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>${xmlEscape(input.paymentMeansCode || '10')}</cbc:PaymentMeansCode>${instructionNoteXml}
  </cac:PaymentMeans>
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="${xmlEscape(currency)}">${totalTaxAmount.toFixed(2)}</cbc:TaxAmount>
    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="${xmlEscape(currency)}">${taxableAmount.toFixed(2)}</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="${xmlEscape(currency)}">${totalTaxAmount.toFixed(2)}</cbc:TaxAmount>
      <cac:TaxCategory>
        <cbc:ID>${input.taxCategory}</cbc:ID>
        <cbc:Percent>${taxPercentForSub.toFixed(2)}</cbc:Percent>${exemptionXml}
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:TaxCategory>
    </cac:TaxSubtotal>
  </cac:TaxTotal>
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="${xmlEscape(currency)}">${totalTaxAmount.toFixed(2)}</cbc:TaxAmount>
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="${xmlEscape(currency)}">${lineExtensionSum.toFixed(2)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="${xmlEscape(currency)}">${taxableAmount.toFixed(2)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="${xmlEscape(currency)}">${taxInclusiveAmount.toFixed(2)}</cbc:TaxInclusiveAmount>
    <cbc:AllowanceTotalAmount currencyID="${xmlEscape(currency)}">${docAllowance.toFixed(2)}</cbc:AllowanceTotalAmount>
    <cbc:PayableAmount currencyID="${xmlEscape(currency)}">${taxInclusiveAmount.toFixed(2)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
${normalizedLines
  .map(
    l => `  <cac:InvoiceLine>
    <cbc:ID>${l.idx}</cbc:ID>
    <cbc:InvoicedQuantity unitCode="PCE">${l.qty.toFixed(2)}</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="${xmlEscape(currency)}">${l.net.toFixed(2)}</cbc:LineExtensionAmount>
    <cac:TaxTotal>
      <cbc:TaxAmount currencyID="${xmlEscape(currency)}">${l.taxAmt.toFixed(2)}</cbc:TaxAmount>
      <cbc:RoundingAmount currencyID="${xmlEscape(currency)}">${l.lineWithTax.toFixed(2)}</cbc:RoundingAmount>
    </cac:TaxTotal>
    <cac:Item>
      <cbc:Name>${xmlEscape(l.description)}</cbc:Name>
      <cac:ClassifiedTaxCategory>
        <cbc:ID>${input.taxCategory}</cbc:ID>
        <cbc:Percent>${l.taxPct.toFixed(2)}</cbc:Percent>
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:ClassifiedTaxCategory>
    </cac:Item>
    <cac:Price>
      <cbc:PriceAmount currencyID="${xmlEscape(currency)}">${l.price.toFixed(2)}</cbc:PriceAmount>
      <cac:AllowanceCharge>
        <cbc:ChargeIndicator>false</cbc:ChargeIndicator>
        <cbc:AllowanceChargeReason>Discount</cbc:AllowanceChargeReason>
        <cbc:Amount currencyID="${xmlEscape(currency)}">${l.disc.toFixed(2)}</cbc:Amount>
      </cac:AllowanceCharge>
    </cac:Price>
  </cac:InvoiceLine>`
  )
  .join('\n')}`;

  // Compute canonical SHA-256 Invoice Hash (excluding UBLExtensions, Signature, QR)
  const unsignedForHash = `<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">\n${invoiceBodyWithoutExt}\n</Invoice>`;
  const invoiceHashBytes = crypto.createHash('sha256').update(unsignedForHash, 'utf8').digest();
  const invoiceHashBase64 = invoiceHashBytes.toString('base64');

  // Sign Invoice Hash with ECDSA secp256k1
  const signer = crypto.createSign('SHA256');
  signer.update(invoiceHashBytes);
  const signatureDer = signer.sign(secretRec.privateKeyPem!);
  const ecdsaSignatureBase64 = signatureDer.toString('base64');

  const signedPropsDigest = crypto
    .createHash('sha256')
    .update(`<xades:SignedProperties Id="xadesSignedProperties"><xades:SignedSignatureProperties><xades:SigningTime>${timestampIso}</xades:SigningTime></xades:SignedSignatureProperties></xades:SignedProperties>`, 'utf8')
    .digest('base64');

  const qrBase64 = buildZatcaPhase2QrBase64({
    sellerName: input.seller.name,
    vatNumber: input.seller.vatNumber,
    timestampIso,
    grandTotal: taxInclusiveAmount,
    vatTotal: totalTaxAmount,
    invoiceHashBase64,
    ecdsaSignatureBase64,
    publicKeyDerBase64: secretRec.publicKeyDerBase64,
  });

  const signedXml = `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2">
  <ext:UBLExtensions>
    <ext:UBLExtension>
      <ext:ExtensionURI>urn:oasis:names:specification:ubl:dsig:enveloped:xades</ext:ExtensionURI>
      <ext:ExtensionContent>
        <sig:UBLDocumentSignatures xmlns:sig="urn:oasis:names:specification:ubl:schema:xsd:CommonSignatureComponents-2" xmlns:sac="urn:oasis:names:specification:ubl:schema:xsd:SignatureAggregateComponents-2" xmlns:sbc="urn:oasis:names:specification:ubl:schema:xsd:SignatureBasicComponents-2">
          <sac:SignatureInformation>
            <cbc:ID>urn:oasis:names:specification:ubl:signature:1</cbc:ID>
            <sbc:ReferencedSignatureID>urn:oasis:names:specification:ubl:signature:Invoice</sbc:ReferencedSignatureID>
            <ds:Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#" Id="signature">
              <ds:SignedInfo>
                <ds:CanonicalizationMethod Algorithm="http://www.w3.org/2006/12/xml-c14n11"/>
                <ds:SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#ecdsa-sha256"/>
                <ds:Reference Id="invoiceSignedData" URI="">
                  <ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"/>
                  <ds:DigestValue>${invoiceHashBase64}</ds:DigestValue>
                </ds:Reference>
                <ds:Reference Type="http://www.w3.org/2000/09/xmldsig#SignatureProperties" URI="#xadesSignedProperties">
                  <ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"/>
                  <ds:DigestValue>${signedPropsDigest}</ds:DigestValue>
                </ds:Reference>
              </ds:SignedInfo>
              <ds:SignatureValue>${ecdsaSignatureBase64}</ds:SignatureValue>
              <ds:KeyInfo>
                <ds:X509Data>
                  <ds:X509Certificate>${xmlEscape(certToken || secretRec.publicKeyDerBase64)}</ds:X509Certificate>
                </ds:X509Data>
              </ds:KeyInfo>
              <ds:Object>
                <xades:QualifyingProperties xmlns:xades="http://uri.etsi.org/01903/v1.3.2#" Target="signature">
                  <xades:SignedProperties Id="xadesSignedProperties">
                    <xades:SignedSignatureProperties>
                      <xades:SigningTime>${timestampIso}</xades:SigningTime>
                      <xades:SigningCertificate>
                        <xades:Cert>
                          <xades:CertDigest>
                            <ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"/>
                            <ds:DigestValue>${certDigestBase64}</ds:DigestValue>
                          </xades:CertDigest>
                        </xades:Cert>
                      </xades:SigningCertificate>
                    </xades:SignedSignatureProperties>
                  </xades:SignedProperties>
                </xades:QualifyingProperties>
              </ds:Object>
            </ds:Signature>
          </sac:SignatureInformation>
        </sig:UBLDocumentSignatures>
      </ext:ExtensionContent>
    </ext:UBLExtension>
  </ext:UBLExtensions>
${invoiceBodyWithoutExt}
  <cac:AdditionalDocumentReference>
    <cbc:ID>QR</cbc:ID>
    <cac:Attachment>
      <cbc:EmbeddedDocumentBinaryObject mimeCode="text/plain">${qrBase64}</cbc:EmbeddedDocumentBinaryObject>
    </cac:Attachment>
  </cac:AdditionalDocumentReference>
</Invoice>`;

  return {
    xmlContent: signedXml,
    invoiceHash: invoiceHashBase64,
    qrBase64,
    ecdsaSignature: ecdsaSignatureBase64,
    subtotal: taxableAmount,
    vatAmount: totalTaxAmount,
    grandTotal: taxInclusiveAmount,
  };
}

// ---------------------------------------------------------------------------
// Fatoora Portal HTTP Client (Strictly Allowlisted Official Domains Only)
// ---------------------------------------------------------------------------
async function callFatooraApi(
  env: ZatcaEnv,
  path: string,
  options: {
    method?: 'POST' | 'GET';
    headers?: Record<string, string>;
    body?: unknown;
  }
) {
  const baseUrl = ZATCA_BASE_URLS[env];
  if (!baseUrl) {
    return { ok: false, status: 400, data: null as Record<string, unknown> | null, error: 'Unsupported ZATCA environment.' };
  }
  const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const resp = await fetch(url, {
      method: options.method || 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'Accept-Version': 'V2',
        'Accept-Language': 'en',
        ...(options.headers || {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    const text = await resp.text();
    let parsed: Record<string, unknown> | null = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { rawText: text.slice(0, 1000) };
    }
    return {
      ok: resp.ok,
      status: resp.status,
      url,
      data: parsed,
      error: resp.ok ? undefined : `Fatoora HTTP ${resp.status}: ${String(parsed?.message || parsed?.error || text.slice(0, 200))}`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      url,
      data: null,
      error: err instanceof Error ? err.message : 'Network error connecting to ZATCA Fatoora.',
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function requestFatooraComplianceCsid(params: {
  companyId: string;
  environment: ZatcaEnv;
  csrBase64: string;
  otp: string;
  simulateOffline?: boolean;
}) {
  if (params.simulateOffline) {
    const fakeReqId = String(Date.now()).slice(-10);
    const simToken = Buffer.from(`SIM-CCSID-${params.companyId}-${fakeReqId}`).toString('base64');
    const simSecret = `sim-sec-${crypto.randomBytes(8).toString('hex')}`;
    const existing = zatcaServerVault.get(params.companyId) || { updatedAt: new Date().toISOString() };
    setZatcaVaultEntry(params.companyId, {
      ...existing,
      complianceToken: simToken,
      complianceSecret: simSecret,
      complianceRequestId: fakeReqId,
      environment: params.environment,
      updatedAt: new Date().toISOString(),
    });
    return {
      ok: true,
      simulated: true,
      httpStatus: 200,
      endpoint: 'local-simulator://compliance',
      requestID: fakeReqId,
      dispositionMessage: 'ISSUED (Local ZATCA Sandbox Simulator)',
      secretStatus: getZatcaSecretStatus(params.companyId),
    };
  }

  const res = await callFatooraApi(params.environment, '/compliance', {
    method: 'POST',
    headers: { OTP: params.otp.trim() },
    body: { csr: params.csrBase64.trim() },
  });

  if (!res.ok || !res.data) {
    return {
      ok: false,
      simulated: false,
      httpStatus: res.status,
      endpoint: res.url,
      error: res.error || 'Failed to obtain Compliance CSID from Fatoora.',
      rawResponse: res.data,
    };
  }

  const binarySecurityToken = String(res.data.binarySecurityToken || '');
  const secret = String(res.data.secret || '');
  const requestID = String(res.data.requestID || '');

  if (binarySecurityToken && secret) {
    const existing = zatcaServerVault.get(params.companyId) || { updatedAt: new Date().toISOString() };
    setZatcaVaultEntry(params.companyId, {
      ...existing,
      complianceToken: binarySecurityToken,
      complianceSecret: secret,
      complianceRequestId: requestID,
      environment: params.environment,
      updatedAt: new Date().toISOString(),
    });
  }

  return {
    ok: Boolean(binarySecurityToken && secret),
    simulated: false,
    httpStatus: res.status,
    endpoint: res.url,
    requestID,
    dispositionMessage: String(res.data.dispositionMessage || 'ISSUED'),
    secretStatus: getZatcaSecretStatus(params.companyId),
    rawResponse: res.data,
  };
}

export async function requestFatooraProductionCsid(params: {
  companyId: string;
  environment: ZatcaEnv;
  complianceRequestId?: string;
  simulateOffline?: boolean;
}) {
  const existing = zatcaServerVault.get(params.companyId);
  const reqId = params.complianceRequestId || existing?.complianceRequestId || '';

  if (params.simulateOffline) {
    const prodReqId = String(Date.now()).slice(-10);
    const prodToken = Buffer.from(`SIM-PCSID-${params.companyId}-${prodReqId}`).toString('base64');
    const prodSecret = `sim-prod-${crypto.randomBytes(8).toString('hex')}`;
    setZatcaVaultEntry(params.companyId, {
      ...(existing || {}),
      productionToken: prodToken,
      productionSecret: prodSecret,
      productionRequestId: prodReqId,
      environment: params.environment,
      updatedAt: new Date().toISOString(),
    });
    return {
      ok: true,
      simulated: true,
      httpStatus: 200,
      endpoint: 'local-simulator://production/csids',
      requestID: prodReqId,
      dispositionMessage: 'ISSUED (Local ZATCA Simulator)',
      secretStatus: getZatcaSecretStatus(params.companyId),
    };
  }

  if (!existing?.complianceToken || !existing?.complianceSecret) {
    return {
      ok: false,
      simulated: false,
      httpStatus: 400,
      error: 'Compliance CSID credentials are missing on the server. Obtain Compliance CSID first.',
    };
  }

  const basicAuth = Buffer.from(`${existing.complianceToken}:${existing.complianceSecret}`).toString('base64');
  const res = await callFatooraApi(params.environment, '/production/csids', {
    method: 'POST',
    headers: { Authorization: `Basic ${basicAuth}` },
    body: { compliance_request_id: reqId },
  });

  if (!res.ok || !res.data) {
    return {
      ok: false,
      simulated: false,
      httpStatus: res.status,
      endpoint: res.url,
      error: res.error || 'Failed to upgrade to Production CSID.',
      rawResponse: res.data,
    };
  }

  const binarySecurityToken = String(res.data.binarySecurityToken || '');
  const secret = String(res.data.secret || '');
  const requestID = String(res.data.requestID || '');

  if (binarySecurityToken && secret) {
    setZatcaVaultEntry(params.companyId, {
      ...existing,
      productionToken: binarySecurityToken,
      productionSecret: secret,
      productionRequestId: requestID,
      environment: params.environment,
      updatedAt: new Date().toISOString(),
    });
  }

  return {
    ok: Boolean(binarySecurityToken && secret),
    simulated: false,
    httpStatus: res.status,
    endpoint: res.url,
    requestID,
    dispositionMessage: String(res.data.dispositionMessage || 'ISSUED'),
    secretStatus: getZatcaSecretStatus(params.companyId),
    rawResponse: res.data,
  };
}

function extractValidationMessages(data: Record<string, unknown> | null) {
  const out: { type: 'INFO' | 'WARNING' | 'ERROR'; code: string; category: string; message: string; status?: string }[] = [];
  if (!data) return out;
  const vr = (data.validationResults || {}) as Record<string, unknown>;
  const pushList = (arr: unknown, type: 'INFO' | 'WARNING' | 'ERROR') => {
    if (!Array.isArray(arr)) return;
    for (const item of arr) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      out.push({
        type,
        code: String(obj.code || ''),
        category: String(obj.category || ''),
        message: String(obj.message || ''),
        status: obj.status ? String(obj.status) : undefined,
      });
    }
  };
  pushList(vr.infoMessages, 'INFO');
  pushList(vr.warningMessages, 'WARNING');
  pushList(vr.errorMessages, 'ERROR');
  return out;
}

export async function submitZatcaInvoiceToPortal(params: {
  companyId: string;
  environment: ZatcaEnv;
  submissionType: ZatcaSubmissionType;
  mode: 'compliance_check' | 'live_submit';
  uuid: string;
  invoiceHash: string;
  xmlContent: string;
  simulateOffline?: boolean;
}) {
  const xmlBase64 = Buffer.from(params.xmlContent, 'utf8').toString('base64');

  if (params.simulateOffline) {
    const isStd = params.submissionType === 'standard';
    return {
      ok: true,
      simulated: true,
      httpStatus: 200,
      endpoint:
        params.mode === 'compliance_check'
          ? 'local-simulator://compliance/invoices'
          : isStd
          ? 'local-simulator://invoices/clearance/single'
          : 'local-simulator://invoices/reporting/single',
      clearanceStatus: isStd ? 'CLEARED' : undefined,
      reportingStatus: !isStd ? 'REPORTED' : undefined,
      clearedXmlContent: isStd ? params.xmlContent : undefined,
      validationMessages: [
        {
          type: 'INFO' as const,
          code: 'XSD_ZATCA_VALID',
          category: 'XSD validation',
          message: 'Complied with UBL 2.1 XSD & EN 16931 / ZATCA rules (Local Sandbox Simulator)',
          status: 'PASS',
        },
      ],
      rawResponse: {
        simulation: true,
        clearanceStatus: isStd ? 'CLEARED' : undefined,
        reportingStatus: !isStd ? 'REPORTED' : undefined,
      },
    };
  }

  const secretRec = zatcaServerVault.get(params.companyId);
  const useComplianceCreds = params.mode === 'compliance_check' || !secretRec?.productionToken;
  const token = useComplianceCreds ? secretRec?.complianceToken : secretRec?.productionToken;
  const secret = useComplianceCreds ? secretRec?.complianceSecret : secretRec?.productionSecret;

  if (!token || !secret) {
    return {
      ok: false,
      simulated: false,
      httpStatus: 400,
      error: 'ZATCA CSID credentials are not configured on the server yet. Complete onboarding or run Local Simulator.',
      validationMessages: [],
    };
  }

  const basicAuth = Buffer.from(`${token}:${secret}`).toString('base64');
  const apiPath =
    params.mode === 'compliance_check'
      ? '/compliance/invoices'
      : params.submissionType === 'standard'
      ? '/invoices/clearance/single'
      : '/invoices/reporting/single';

  const headers: Record<string, string> = {
    Authorization: `Basic ${basicAuth}`,
  };
  if (params.mode === 'live_submit') {
    headers['Clearance-Status'] = params.submissionType === 'standard' ? '1' : '0';
  }

  const res = await callFatooraApi(params.environment, apiPath, {
    method: 'POST',
    headers,
    body: {
      invoiceHash: params.invoiceHash,
      uuid: params.uuid,
      invoice: xmlBase64,
    },
  });

  const validationMessages = extractValidationMessages(res.data);
  const clearanceStatus = res.data?.clearanceStatus ? String(res.data.clearanceStatus) : undefined;
  const reportingStatus = res.data?.reportingStatus ? String(res.data.reportingStatus) : undefined;
  const clearedInvoiceB64 = res.data?.clearedInvoice ? String(res.data.clearedInvoice) : '';
  const clearedXmlContent = clearedInvoiceB64
    ? Buffer.from(clearedInvoiceB64, 'base64').toString('utf8')
    : undefined;

  const passed =
    res.ok &&
    (clearanceStatus === 'CLEARED' ||
      reportingStatus === 'REPORTED' ||
      !validationMessages.some(m => m.type === 'ERROR'));

  return {
    ok: passed,
    simulated: false,
    httpStatus: res.status,
    endpoint: res.url,
    clearanceStatus,
    reportingStatus,
    clearedXmlContent,
    validationMessages,
    error: passed ? undefined : res.error || 'ZATCA validation failed.',
    rawResponse: res.data,
  };
}
