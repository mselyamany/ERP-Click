import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

function utf8Bytes(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

function concatUint8Arrays(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

function encodeTlvField(tag: number, value: string | Uint8Array): Uint8Array {
  const valBytes = typeof value === 'string' ? utf8Bytes(value) : value;
  const len = valBytes.length;
  // Support lengths up to 255 in 1 byte (standard ZATCA TLV Tags 1-9 fit within 1 byte or 2 bytes)
  if (len < 128) {
    const buf = new Uint8Array(2 + len);
    buf[0] = tag;
    buf[1] = len;
    buf.set(valBytes, 2);
    return buf;
  }
  const lenBytes = len <= 255 ? [0x81, len] : [0x82, (len >> 8) & 0xff, len & 0xff];
  const buf = new Uint8Array(1 + lenBytes.length + len);
  buf[0] = tag;
  lenBytes.forEach((b, idx) => {
    buf[1 + idx] = b;
  });
  buf.set(valBytes, 1 + lenBytes.length);
  return buf;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUint8(b64: string): Uint8Array {
  const bin = atob(b64.trim());
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

/**
 * Generates ZATCA Phase 1 (Tags 1–5) TLV Base64 QR Code string
 */
export function buildZatcaPhase1QrBase64(params: {
  sellerName: string;
  vatNumber: string;
  timestampIso: string;
  totalWithVat: number;
  vatTotal: number;
}): string {
  const seller = (params.sellerName || '').trim() || 'Seller';
  const vat = (params.vatNumber || '').trim() || '300000000000003';
  const ts = (params.timestampIso || new Date().toISOString()).trim();
  const totalStr = Math.abs(Number(params.totalWithVat) || 0).toFixed(2);
  const vatStr = Math.abs(Number(params.vatTotal) || 0).toFixed(2);

  const tlv = concatUint8Arrays([
    encodeTlvField(1, seller),
    encodeTlvField(2, vat),
    encodeTlvField(3, ts),
    encodeTlvField(4, totalStr),
    encodeTlvField(5, vatStr)
  ]);

  return uint8ToBase64(tlv);
}

export interface DecodedZatcaQrTag {
  tag: number;
  labelAr: string;
  labelEn: string;
  value: string;
}

const TAG_META: Record<number, { ar: string; en: string; binary?: boolean }> = {
  1: { ar: 'اسم البائع / المنشأة', en: 'Seller Name' },
  2: { ar: 'الرقم الضريبي للبائع', en: 'Seller VAT Number' },
  3: { ar: 'طابع الوقت والتاريخ', en: 'Invoice Timestamp' },
  4: { ar: 'إجمالي الفاتورة (مع الضريبة)', en: 'Invoice Total (incl. VAT)' },
  5: { ar: 'إجمالي ضريبة القيمة المضافة', en: 'VAT Total' },
  6: { ar: 'بصمة تجزئة XML (SHA-256)', en: 'XML Invoice Hash (Phase 2)', binary: true },
  7: { ar: 'التوقيع الرقمي ECDSA', en: 'ECDSA Signature (Phase 2)', binary: true },
  8: { ar: 'المفتاح العام للشهادة', en: 'ECDSA Public Key (Phase 2)', binary: true },
  9: { ar: 'توقيع ختم الهيئة (CSID)', en: 'ZATCA CSID Stamp Signature', binary: true }
};

export function decodeZatcaQrBase64(qrBase64: string): DecodedZatcaQrTag[] {
  if (!qrBase64) return [];
  try {
    const bytes = base64ToUint8(qrBase64);
    const out: DecodedZatcaQrTag[] = [];
    const decoder = new TextDecoder('utf-8', { fatal: false });
    let i = 0;
    while (i + 1 < bytes.length) {
      const tag = bytes[i++];
      let len = bytes[i++];
      if (len === 0x81 && i < bytes.length) {
        len = bytes[i++];
      } else if (len === 0x82 && i + 1 < bytes.length) {
        len = (bytes[i] << 8) | bytes[i + 1];
        i += 2;
      }
      if (i + len > bytes.length) break;
      const slice = bytes.subarray(i, i + len);
      i += len;
      const meta = TAG_META[tag] || { ar: `حقل ${tag}`, en: `Tag ${tag}`, binary: tag >= 6 };
      const value = meta.binary
        ? uint8ToBase64(slice)
        : decoder.decode(slice);
      out.push({
        tag,
        labelAr: meta.ar,
        labelEn: meta.en,
        value
      });
    }
    return out;
  } catch {
    return [];
  }
}

interface ZatcaQrImageProps {
  value: string;
  size?: number;
  className?: string;
  alt?: string;
}

export const ZatcaQrImage: React.FC<ZatcaQrImageProps> = ({
  value,
  size = 112,
  className = '',
  alt = 'ZATCA QR Code'
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    if (!value) {
      setDataUrl('');
      return;
    }
    QRCode.toDataURL(value, {
      width: Math.max(96, size * 2),
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff'
      }
    })
      .then(url => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return React.createElement(
      'div',
      {
        style: { width: size, height: size },
        className: `flex items-center justify-center bg-slate-100 text-[10px] font-mono text-slate-400 rounded ${className}`
      },
      'QR'
    );
  }

  return React.createElement('img', {
    src: dataUrl,
    alt,
    width: size,
    height: size,
    className: `block bg-white rounded ${className}`
  });
};
