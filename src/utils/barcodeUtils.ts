/**
 * Code-128B Barcode SVG generator + EAN-13 random barcode generator
 * Zero external runtime dependencies, produces scannable SVG bars.
 */

// Standard Code 128 patterns (indices 0..106)
// Each 6-digit string defines alternating bar, space, bar, space, bar, space widths.
// Stop code (106) has 7 elements.
const CODE128_PATTERNS: string[] = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112'
];

export interface BarcodeSvgData {
  bars: Array<{ x: number; width: number }>;
  totalWidth: number;
  encodedText: string;
}

/**
 * Encodes printable ASCII text into Code-128B bars with quiet zones on left & right.
 */
export function buildCode128SvgBars(rawText: string): BarcodeSvgData {
  // Sanitize to printable Code128B ASCII (32..126); fallback to '000000' if empty
  const cleaned = (rawText || '')
    .split('')
    .filter(ch => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code <= 126;
    })
    .join('');

  const encodedText = cleaned || '000000';
  const startCode = 104; // START B
  const codes: number[] = [startCode];

  let checksum = startCode;
  for (let i = 0; i < encodedText.length; i++) {
    const val = encodedText.charCodeAt(i) - 32;
    codes.push(val);
    checksum += val * (i + 1);
  }
  codes.push(checksum % 103);
  codes.push(106); // STOP

  const quietZone = 10;
  let cursor = quietZone;
  const bars: Array<{ x: number; width: number }> = [];

  for (const sym of codes) {
    const pattern = CODE128_PATTERNS[sym] || CODE128_PATTERNS[0];
    for (let j = 0; j < pattern.length; j++) {
      const w = Number(pattern[j]);
      if (j % 2 === 0) {
        bars.push({ x: cursor, width: w });
      }
      cursor += w;
    }
  }

  return {
    bars,
    totalWidth: cursor + quietZone,
    encodedText
  };
}

import { StockNumberingSettings } from '../types/erp';

export const DEFAULT_STOCK_NUMBERING: StockNumberingSettings = {
  itemCodeAutoGenerate: true,
  itemCodePrefix: 'ITEM-',
  itemCodeDigits: 4,
  itemCodeNextIndex: 1,
  barcodeEnabled: false,
  barcodeMethod: 'ean13_index',
  barcodePrefix: '628',
  barcodeDigits: 6,
  barcodeNextIndex: 1
};

export function resolveStockNumbering(
  cfg?: Partial<StockNumberingSettings>
): StockNumberingSettings {
  return {
    itemCodeAutoGenerate: cfg?.itemCodeAutoGenerate ?? DEFAULT_STOCK_NUMBERING.itemCodeAutoGenerate,
    itemCodePrefix: cfg?.itemCodePrefix ?? DEFAULT_STOCK_NUMBERING.itemCodePrefix,
    itemCodeDigits: Math.max(1, Math.min(10, Number(cfg?.itemCodeDigits) || DEFAULT_STOCK_NUMBERING.itemCodeDigits)),
    itemCodeNextIndex: Math.max(1, Number(cfg?.itemCodeNextIndex) || DEFAULT_STOCK_NUMBERING.itemCodeNextIndex),
    barcodeEnabled: cfg?.barcodeEnabled ?? DEFAULT_STOCK_NUMBERING.barcodeEnabled,
    barcodeMethod: cfg?.barcodeMethod ?? DEFAULT_STOCK_NUMBERING.barcodeMethod,
    barcodePrefix: cfg?.barcodePrefix ?? DEFAULT_STOCK_NUMBERING.barcodePrefix,
    barcodeDigits: Math.max(2, Math.min(12, Number(cfg?.barcodeDigits) || DEFAULT_STOCK_NUMBERING.barcodeDigits)),
    barcodeNextIndex: Math.max(1, Number(cfg?.barcodeNextIndex) || DEFAULT_STOCK_NUMBERING.barcodeNextIndex)
  };
}

export function computeEan13CheckDigit(first12Digits: string): string {
  const padded = first12Digits.replace(/\D/g, '').padStart(12, '0').slice(0, 12);
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = Number(padded[i]);
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  return String((10 - (sum % 10)) % 10);
}

/**
 * Generates a valid 13-digit EAN-13 barcode (prefix + 9 random digits + check digit).
 */
export function generateRandomBarcode(rawPrefix = '628'): string {
  const cleanPrefix = rawPrefix.replace(/\D/g, '').slice(0, 9) || '628';
  let body = cleanPrefix;
  while (body.length < 12) {
    body += Math.floor(Math.random() * 10).toString();
  }
  return `${body}${computeEan13CheckDigit(body)}`;
}

/**
 * Generates the next Item Code (`كود الصنف`) using configured prefix, digits, and next index.
 */
export function formatNextItemCode(
  rawCfg?: Partial<StockNumberingSettings>,
  existingSkus: string[] = []
): string {
  const cfg = resolveStockNumbering(rawCfg);
  const existingSet = new Set(existingSkus.map(s => s.trim().toLowerCase()));
  let idx = cfg.itemCodeNextIndex;
  for (let attempt = 0; attempt < 1000; attempt++) {
    const candidate = `${cfg.itemCodePrefix}${String(idx).padStart(cfg.itemCodeDigits, '0')}`;
    if (!existingSet.has(candidate.toLowerCase())) {
      return candidate;
    }
    idx++;
  }
  return `${cfg.itemCodePrefix}${String(idx).padStart(cfg.itemCodeDigits, '0')}`;
}

/**
 * Generates barcode strictly based on StockNumberingSettings.
 * If Barcode settings are NOT configured/enabled, takes `itemCode` (كود الصنف).
 */
export function generateBarcodeFromSettings(
  rawCfg: Partial<StockNumberingSettings> | undefined,
  itemCode: string,
  existingBarcodes: string[] = []
): string {
  const cfg = resolveStockNumbering(rawCfg);
  if (!cfg.barcodeEnabled || cfg.barcodeMethod === 'item_code') {
    return (itemCode || '').trim();
  }

  const existingSet = new Set(existingBarcodes.filter(Boolean).map(b => b.trim().toLowerCase()));

  if (cfg.barcodeMethod === 'ean13_random') {
    for (let attempt = 0; attempt < 50; attempt++) {
      const candidate = generateRandomBarcode(cfg.barcodePrefix || '628');
      if (!existingSet.has(candidate.toLowerCase())) return candidate;
    }
    return generateRandomBarcode(cfg.barcodePrefix || '628');
  }

  if (cfg.barcodeMethod === 'prefix_index') {
    let idx = cfg.barcodeNextIndex;
    for (let attempt = 0; attempt < 1000; attempt++) {
      const candidate = `${cfg.barcodePrefix}${String(idx).padStart(cfg.barcodeDigits, '0')}`;
      if (!existingSet.has(candidate.toLowerCase())) return candidate;
      idx++;
    }
    return `${cfg.barcodePrefix}${String(idx).padStart(cfg.barcodeDigits, '0')}`;
  }

  // Default: 'ean13_index' -> numeric prefix + zero-padded index filling 12 digits + EAN-13 check digit
  const numericPrefix = (cfg.barcodePrefix.replace(/\D/g, '') || '628').slice(0, 8);
  const seqWidth = Math.max(1, 12 - numericPrefix.length);
  let idx = cfg.barcodeNextIndex;
  for (let attempt = 0; attempt < 1000; attempt++) {
    const seq = String(idx).padStart(seqWidth, '0').slice(-seqWidth);
    const body12 = `${numericPrefix}${seq}`;
    const candidate = `${body12}${computeEan13CheckDigit(body12)}`;
    if (!existingSet.has(candidate.toLowerCase())) return candidate;
    idx++;
  }
  const fallbackSeq = String(idx).padStart(seqWidth, '0').slice(-seqWidth);
  const body12 = `${numericPrefix}${fallbackSeq}`;
  return `${body12}${computeEan13CheckDigit(body12)}`;
}

/**
 * Computes updated numbering settings (advancing itemCodeNextIndex / barcodeNextIndex) after creating an item.
 */
export function advanceStockNumberingOnCreate(
  rawCfg: Partial<StockNumberingSettings> | undefined,
  createdSku: string,
  createdBarcode: string,
  existingSkus: string[] = [],
  existingBarcodes: string[] = []
): StockNumberingSettings {
  const cfg = resolveStockNumbering(rawCfg);
  const next = { ...cfg };

  if (cfg.itemCodeAutoGenerate && createdSku.trim()) {
    const expectedSku = formatNextItemCode(cfg, existingSkus);
    if (createdSku.trim().toLowerCase() === expectedSku.toLowerCase() || createdSku.startsWith(cfg.itemCodePrefix)) {
      const numericTail = createdSku.slice(cfg.itemCodePrefix.length).match(/^\d+/)?.[0];
      const parsedTail = numericTail ? parseInt(numericTail, 10) : cfg.itemCodeNextIndex;
      next.itemCodeNextIndex = Math.max(cfg.itemCodeNextIndex + 1, (Number.isFinite(parsedTail) ? parsedTail : cfg.itemCodeNextIndex) + 1);
    }
  }

  if (cfg.barcodeEnabled && (cfg.barcodeMethod === 'ean13_index' || cfg.barcodeMethod === 'prefix_index') && createdBarcode.trim()) {
    const expectedBc = generateBarcodeFromSettings(cfg, createdSku, existingBarcodes);
    if (createdBarcode.trim().toLowerCase() === expectedBc.toLowerCase()) {
      next.barcodeNextIndex = cfg.barcodeNextIndex + 1;
    }
  }

  return next;
}
