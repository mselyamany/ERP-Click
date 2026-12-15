import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

const TRANSPARENT_PIXEL =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

function normalizePdfDataUrl(rawDataUrl: string): string {
  const b64 = rawDataUrl.includes(',') ? rawDataUrl.split(',', 2)[1] : rawDataUrl;
  return `data:application/pdf;base64,${b64}`;
}

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function isPngMostlyBlank(dataUrl: string): Promise<boolean> {
  if (typeof document === 'undefined' || !dataUrl) return false;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image inspect failed'));
      el.src = dataUrl;
    });
    const sampleSize = 64;
    const canvas = document.createElement('canvas');
    canvas.width = sampleSize;
    canvas.height = sampleSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sampleSize, sampleSize);
    ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
    const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);
    let nonWhitePixels = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245) {
        nonWhitePixels += 1;
        if (nonWhitePixels >= 6) return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

let cachedFontEmbedCss: string | null = null;

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => (typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('read failed')));
    reader.onerror = () => reject(reader.error || new Error('Blob read error'));
    reader.readAsDataURL(blob);
  });
}

async function getSafeFontEmbedCss(): Promise<string> {
  if (cachedFontEmbedCss !== null) return cachedFontEmbedCss;
  if (typeof document === 'undefined') return '';

  try {
    const links = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
      .map(el => (el as HTMLLinkElement).href)
      .filter(href => Boolean(href && href.includes('fonts.googleapis.com')));

    const cssParts: string[] = [];
    for (const cssUrl of links) {
      try {
        const res = await fetch(cssUrl);
        if (!res.ok) continue;
        let cssText = await res.text();
        const urlMatches = Array.from(cssText.matchAll(/url\((["']?)(https?:\/\/[^)"']+)\1\)/g));
        const uniqueUrls = Array.from(new Set(urlMatches.map(m => m[2])));
        const replacements = await Promise.all(
          uniqueUrls.map(async fontUrl => {
            try {
              const fontRes = await fetch(fontUrl);
              if (!fontRes.ok) return null;
              const dataUrl = await blobToDataUrl(await fontRes.blob());
              return [fontUrl, dataUrl] as const;
            } catch {
              return null;
            }
          })
        );
        for (const entry of replacements) {
          if (entry) {
            cssText = cssText.split(entry[0]).join(entry[1]);
          }
        }
        cssParts.push(cssText);
      } catch {
        // ignore network/CORS font fetch errors silently
      }
    }
    cachedFontEmbedCss = cssParts.join('\n');
    return cachedFontEmbedCss;
  } catch {
    cachedFontEmbedCss = '';
    return '';
  }
}

async function renderNodeToPngSafe(element: HTMLElement): Promise<string> {
  try {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>(resolve => setTimeout(resolve, 1200))
      ]);
    }
  } catch {
    // ignore font readiness error
  }

  const baseOpts = {
    pixelRatio: 2,
    backgroundColor: '#ffffff',
    cacheBust: false,
    imagePlaceholder: TRANSPARENT_PIXEL
  };

  try {
    const fontEmbedCSS = await getSafeFontEmbedCss();
    const primaryPng = await toPng(element, {
      ...baseOpts,
      fontEmbedCSS
    });
    if (primaryPng && !(await isPngMostlyBlank(primaryPng))) {
      return primaryPng;
    }
  } catch {
    // retry below with skipFonts
  }

  const fallbackPng = await toPng(element, {
    ...baseOpts,
    fontEmbedCSS: '',
    skipFonts: true
  });

  if (!fallbackPng || (await isPngMostlyBlank(fallbackPng))) {
    throw new Error('Captured document image was blank');
  }
  return fallbackPng;
}

/**
 * Captures a DOM element (e.g. #wa-pilot-printable-capture or #printable-invoice)
 * as a crisp high-DPI A4/A5 PDF returned as a clean RFC-2397 `data:application/pdf;base64,...` string.
 * Supports multi-page documents automatically when height exceeds a single page.
 */
export async function captureElementToPdfBase64(
  element: HTMLElement,
  options?: { paperSize?: 'A4' | 'A5' | 'Letter' | 'Thermal80' }
): Promise<string> {
  const dataUrl = await renderNodeToPngSafe(element);

  if (options?.paperSize === 'Thermal80') {
    const tempPdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const imgProps = tempPdf.getImageProperties(dataUrl);
    const widthMm = 80;
    const contentHeightMm = Math.max(40, imgProps.height * (widthMm / imgProps.width));
    const pageHeightMm = Math.max(80, Math.ceil(contentHeightMm + 4));
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [widthMm, pageHeightMm]
    });
    pdf.addImage(dataUrl, 'PNG', 0, 2, widthMm, contentHeightMm, undefined, 'FAST');
    return normalizePdfDataUrl(pdf.output('datauristring'));
  }

  const format =
    options?.paperSize === 'A5' ? 'a5' : options?.paperSize === 'Letter' ? 'letter' : 'a4';

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const imgProps = pdf.getImageProperties(dataUrl);

  const fullWidthRenderHeight = imgProps.height * (pageWidth / imgProps.width);

  if (fullWidthRenderHeight <= pageHeight * 1.02) {
    const ratio = Math.min(pageWidth / imgProps.width, pageHeight / imgProps.height);
    const renderWidth = imgProps.width * ratio;
    const renderHeight = imgProps.height * ratio;
    const offsetX = (pageWidth - renderWidth) / 2;
    pdf.addImage(dataUrl, 'PNG', offsetX, 0, renderWidth, renderHeight, undefined, 'FAST');
  } else {
    let yOffset = 0;
    let pageIndex = 0;
    while (yOffset < fullWidthRenderHeight - 1 && pageIndex < 20) {
      if (pageIndex > 0) pdf.addPage();
      pdf.addImage(
        dataUrl,
        'PNG',
        0,
        -yOffset,
        pageWidth,
        fullWidthRenderHeight,
        undefined,
        'FAST'
      );
      yOffset += pageHeight;
      pageIndex += 1;
    }
  }

  return normalizePdfDataUrl(pdf.output('datauristring'));
}

/**
 * Generates a real formatted Arabic/English Invoice or Document PDF off-screen via DOM capture
 * when PrintableDocumentView is not explicitly provided (e.g. background automation triggers).
 */
export async function captureDocumentSummaryPdfBase64(params: {
  companyName: string;
  companyLogoUrl?: string;
  receiptLogoUrl?: string;
  receiptCenterName?: string;
  receiptFooterAddress?: string;
  docType?: string;
  referenceName?: string;
  recipientName?: string;
  currency?: string;
  caption?: string;
  docData?: Record<string, unknown>;
  isAr?: boolean;
}): Promise<string> {
  const {
    companyName,
    companyLogoUrl = '',
    receiptLogoUrl = '',
    receiptCenterName = 'عيادات المغفرة التخصصية',
    receiptFooterAddress = 'كفر ابراش - مشتول السوق - الشرقية\nالطريق الداخلي - أعلى مسجد المغفرة',
    docType = '',
    referenceName = '',
    recipientName = '',
    currency = '',
    caption = '',
    docData = {},
    isAr = true
  } = params;

  const docLabelsAr: Record<string, string> = {
    sales_invoice: 'فاتورة مبيعات',
    quotation: 'عرض سعر',
    sales_order: 'أمر بيع',
    purchase_invoice: 'فاتورة مشتريات',
    purchase_order: 'أمر شراء',
    payment_entry: 'سند قبض / صرف',
    work_order: 'أمر تصنيع',
    maintenance_visit: 'زيارة صيانة',
    reception_booking: 'حجز واستقبال',
    client: 'كشف حساب عميل',
    supplier: 'كشف حساب مورد'
  };
  const docLabelsEn: Record<string, string> = {
    sales_invoice: 'Sales Invoice',
    quotation: 'Quotation',
    sales_order: 'Sales Order',
    purchase_invoice: 'Purchase Invoice',
    purchase_order: 'Purchase Order',
    payment_entry: 'Payment Entry',
    work_order: 'Work Order',
    maintenance_visit: 'Maintenance Visit',
    reception_booking: 'Booking Receipt',
    client: 'Client Statement',
    supplier: 'Supplier Statement'
  };

  const docTitle = isAr ? docLabelsAr[docType] || 'مستند' : docLabelsEn[docType] || 'Document';
  const rawItems = Array.isArray(docData.items)
    ? (docData.items as Record<string, unknown>[])
    : Array.isArray(docData.statementRows)
    ? (docData.statementRows as Record<string, unknown>[])
    : [];
  const fmt = (val: unknown) => {
    const n = Number(val);
    return Number.isFinite(n)
      ? n.toLocaleString(isAr ? 'ar-EG' : 'en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        })
      : String(val ?? '');
  };

  const grandTotal =
    docData.grandTotal ??
    docData.closingNet ??
    docData.balanceDue ??
    docData.totalBilled ??
    docData.amount;

  if (typeof document !== 'undefined' && document.body && docType === 'reception_booking') {
    const wrapper = document.createElement('div');
    wrapper.style.position = 'fixed';
    wrapper.style.left = '0';
    wrapper.style.top = '0';
    wrapper.style.width = '0';
    wrapper.style.height = '0';
    wrapper.style.overflow = 'hidden';
    wrapper.style.pointerEvents = 'none';
    wrapper.style.zIndex = '-9999';

    const bookingNumber = String(docData.bookingNumber || referenceName || '');
    const bookingDateRaw = String(docData.bookingDate || '');
    const bookingTime = String(docData.bookingTime || '');
    const patientName = String(docData.patientName || recipientName || '');
    const serviceUnitName = String(docData.serviceUnitName || docData.departmentName || '-');
    const practitionerName = String(docData.practitionerName || '-');
    const queueNumber = String(docData.queueNumber ?? '');
    const modeOfPayment = String(docData.modeOfPayment || 'غير مدفوع');
    const bookingTotal = Number(docData.total ?? docData.grandTotal ?? 0);
    const paidAmount = Number(docData.paidAmount ?? 0);
    const outstandingAmount = Number(docData.outstandingAmount ?? Math.max(0, bookingTotal - paidAmount));

    const dateParts = bookingDateRaw.split('-');
    const formattedDate =
      dateParts.length === 3 ? `${dateParts[2]}-${dateParts[1]}-${dateParts[0]}` : bookingDateRaw;
    const weekdayNames = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const parsedDate = bookingDateRaw ? new Date(`${bookingDateRaw}T00:00:00`) : null;
    const weekday =
      parsedDate && !Number.isNaN(parsedDate.getTime()) ? weekdayNames[parsedDate.getDay()] : '';

    const rawServices = Array.isArray(docData.services)
      ? (docData.services as Record<string, unknown>[])
      : [];
    const servicesRowsHtml = rawServices
      .map(s => {
        const title = String(s.description || s.appointmentTypeName || 'خدمة');
        const qty = Number(s.qty ?? 1);
        const rate = Number(s.rate ?? 0);
        const disc = Number(s.discountAmount ?? 0);
        const amt = Number(s.amount ?? qty * rate - disc);
        return `
          <tr>
            <td style="border:1px solid #000;padding:4px;text-align:right;">${escapeHtml(title)}</td>
            <td style="border:1px solid #000;padding:4px;text-align:center;">${(qty * rate).toFixed(2)}</td>
            <td style="border:1px solid #000;padding:4px;text-align:center;">${disc.toFixed(2)}</td>
            <td style="border:1px solid #000;padding:4px;text-align:center;font-weight:700;">${amt.toFixed(2)}</td>
          </tr>
        `;
      })
      .join('');

    const receiptCard = document.createElement('div');
    receiptCard.style.width = '302px';
    receiptCard.style.backgroundColor = '#ffffff';
    receiptCard.style.color = '#000000';
    receiptCard.style.padding = '12px';
    receiptCard.style.border = '1px solid #cbd5e1';
    receiptCard.style.fontFamily = 'Cairo, Tajawal, Segoe UI, Tahoma, sans-serif';
    receiptCard.style.fontSize = '11px';
    receiptCard.style.lineHeight = '1.25';
    receiptCard.style.direction = 'rtl';

    const logoHtml = receiptLogoUrl
      ? `<img src="${escapeHtml(receiptLogoUrl)}" alt="${escapeHtml(receiptCenterName || 'Logo')}" style="max-height:56px;max-width:180px;display:block;margin:0 auto 6px;object-fit:contain;" />`
      : '';

    const footerHtml = receiptFooterAddress
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean)
      .map(line => escapeHtml(line))
      .join('<br />');

    receiptCard.innerHTML = `
      <div style="text-align:center;padding-bottom:8px;margin-bottom:8px;border-bottom:1px solid #000;">
        ${logoHtml}
        <div style="font-size:14px;font-weight:800;">${escapeHtml(receiptCenterName)}</div>
      </div>
      <table style="width:100%;font-size:10.5px;border-collapse:collapse;margin-bottom:8px;">
        <tbody>
          <tr><td style="font-weight:700;padding:2px 0;width:28%;">رقم الزيارة</td><td style="font-weight:700;text-align:center;padding:2px 0;">${escapeHtml(bookingNumber)}</td><td style="width:18%;"></td></tr>
          <tr><td style="font-weight:700;padding:2px 0;">التاريخ</td><td style="font-weight:700;text-align:center;padding:2px 0;">${escapeHtml(formattedDate)}</td><td style="font-weight:700;text-align:left;padding:2px 0;">${escapeHtml(weekday)}</td></tr>
          <tr><td style="font-weight:700;padding:2px 0;">الوقت</td><td style="font-weight:700;text-align:center;padding:2px 0;">${escapeHtml(bookingTime)}</td><td></td></tr>
          <tr><td style="font-weight:700;padding:2px 0;">المريض</td><td style="font-weight:700;text-align:center;padding:2px 0;">${escapeHtml(patientName)}</td><td></td></tr>
          <tr><td style="font-weight:700;padding:2px 0;">وحدة الخدمات</td><td style="font-weight:700;text-align:center;padding:2px 0;">${escapeHtml(serviceUnitName)}</td><td></td></tr>
          <tr><td style="font-weight:700;padding:2px 0;">الدكتور</td><td style="font-weight:700;text-align:center;padding:2px 0;">${escapeHtml(practitionerName)}</td><td></td></tr>
          <tr><td style="font-weight:700;padding:2px 0;">رقم الدور</td><td style="font-weight:800;text-align:center;padding:2px 0;font-size:13px;">#${escapeHtml(queueNumber)}</td><td></td></tr>
        </tbody>
      </table>
      <table style="width:100%;border-collapse:collapse;border:1px solid #000;font-size:10px;margin-bottom:8px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="border:1px solid #000;padding:4px;text-align:right;width:40%;">الخدمة</th>
            <th style="border:1px solid #000;padding:4px;text-align:center;width:20%;">السعر</th>
            <th style="border:1px solid #000;padding:4px;text-align:center;width:20%;">خصم</th>
            <th style="border:1px solid #000;padding:4px;text-align:center;width:20%;">الإجمالي</th>
          </tr>
        </thead>
        <tbody>
          ${servicesRowsHtml}
          <tr>
            <td style="border:1px solid #000;padding:4px;font-weight:800;text-align:right;">الإجمالي</td>
            <td style="border:1px solid #000;padding:4px;font-weight:800;text-align:center;" colspan="3">${bookingTotal.toFixed(2)}</td>
          </tr>
        </tbody>
      </table>
      <table style="width:100%;border-collapse:collapse;border:1px solid #000;font-size:10px;margin-bottom:8px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="border:1px solid #000;padding:4px;width:10%;">م</th>
            <th style="border:1px solid #000;padding:4px;text-align:right;">الطريقة</th>
            <th style="border:1px solid #000;padding:4px;text-align:center;width:32%;">المبلغ</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="border:1px solid #000;padding:4px;text-align:center;">1</td>
            <td style="border:1px solid #000;padding:4px;text-align:right;">${escapeHtml(modeOfPayment)}</td>
            <td style="border:1px solid #000;padding:4px;text-align:center;">${paidAmount.toFixed(2)}</td>
          </tr>
          <tr>
            <td style="border:1px solid #000;padding:4px;"></td>
            <td style="border:1px solid #000;padding:4px;font-weight:700;text-align:right;">الإجمالي المدفوع</td>
            <td style="border:1px solid #000;padding:4px;text-align:center;font-weight:700;">${paidAmount.toFixed(2)}</td>
          </tr>
        </tbody>
      </table>
      <div style="display:flex;align-items:center;justify-content:space-between;padding:4px;font-weight:800;font-size:11px;">
        <span>المتبقي</span>
        <span>${outstandingAmount.toFixed(2)}</span>
      </div>
      ${footerHtml ? `<div style="margin-top:8px;padding-top:8px;border-top:1px solid #000;text-align:center;font-size:9.5px;font-weight:700;line-height:1.35;">${footerHtml}</div>` : ''}
    `;

    wrapper.appendChild(receiptCard);
    document.body.appendChild(wrapper);
    try {
      return await captureElementToPdfBase64(receiptCard, { paperSize: 'Thermal80' });
    } catch {
      // Fallback below if DOM capture fails
    } finally {
      wrapper.remove();
    }
  }

  if (typeof document !== 'undefined' && document.body) {
    // Clip ONLY the outer wrapper at 0x0 so html-to-image clones the inner `card` cleanly at full width.
    const wrapper = document.createElement('div');
    wrapper.style.position = 'fixed';
    wrapper.style.left = '0';
    wrapper.style.top = '0';
    wrapper.style.width = '0';
    wrapper.style.height = '0';
    wrapper.style.overflow = 'hidden';
    wrapper.style.pointerEvents = 'none';
    wrapper.style.zIndex = '-9999';

    const card = document.createElement('div');
    card.style.width = '794px';
    card.style.backgroundColor = '#ffffff';
    card.style.color = '#0f172a';
    card.style.padding = '36px 40px';
    card.style.fontFamily = 'Cairo, Tajawal, Segoe UI, Tahoma, sans-serif';
    card.style.direction = isAr ? 'rtl' : 'ltr';

    const issueDate = docData.issueDate || docData.date || docData.printedAt || new Date().toISOString().split('T')[0];
    const dueDate = docData.dueDate || '';
    const status = docData.status || '';
    const party =
      recipientName ||
      String(
        docData.clientName ||
          docData.customerName ||
          docData.supplierName ||
          docData.partyName ||
          docData.name ||
          ''
      );
    const subtotal = docData.subtotal ?? docData.totalBilled ?? docData.totalPurchased ?? docData.totalDebit;
    const discountTotal = docData.discountTotal ?? docData.totalDiscount;
    const taxTotal = docData.taxTotal ?? docData.totalTax;
    const amountPaid = docData.amountPaid ?? docData.totalPaid ?? docData.totalCredit;

    const itemsRowsHtml = rawItems
      .map((item, idx) => {
        const name = String(item.description || item.name || item.itemName || `Item ${idx + 1}`);
        const qty = Number(item.qty ?? item.quantity ?? 1);
        const rate = Number(item.rate ?? item.unitPrice ?? item.price ?? 0);
        const total = Number(item.total ?? item.amount ?? qty * rate);
        return `
          <tr style="border-bottom:1px solid #e2e8f0;">
            <td style="padding:9px 10px;text-align:center;color:#64748b;">${idx + 1}</td>
            <td style="padding:9px 10px;font-weight:600;color:#0f172a;">${escapeHtml(name)}</td>
            <td style="padding:9px 10px;text-align:center;">${qty}</td>
            <td style="padding:9px 10px;text-align:end;font-family:monospace;">${fmt(rate)}</td>
            <td style="padding:9px 10px;text-align:end;font-weight:700;font-family:monospace;">${fmt(total)}</td>
          </tr>
        `;
      })
      .join('');

    card.innerHTML = `
      <div style="border-bottom:2px solid #059669;padding-bottom:16px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:flex-start;">
        <div>
          <div style="font-size:22px;font-weight:800;color:#0f172a;">${escapeHtml(companyName)}</div>
          <div style="font-size:13px;color:#059669;font-weight:700;margin-top:4px;">${escapeHtml(docTitle)}</div>
        </div>
        <div style="text-align:${isAr ? 'left' : 'right'};">
          <div style="font-size:12px;color:#64748b;">${isAr ? 'رقم المستند' : 'Document No.'}</div>
          <div style="font-size:18px;font-weight:800;font-family:monospace;color:#0f172a;">${escapeHtml(referenceName)}</div>
          ${status ? `<div style="font-size:11px;color:#475569;margin-top:3px;">${escapeHtml(String(status))}</div>` : ''}
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;margin-bottom:20px;font-size:13px;">
        <div><strong>${isAr ? 'العميل / الجهة:' : 'Party:'}</strong> ${escapeHtml(party || '—')}</div>
        <div><strong>${isAr ? 'تاريخ الإصدار:' : 'Issue Date:'}</strong> ${escapeHtml(String(issueDate || '—'))}</div>
        ${dueDate ? `<div><strong>${isAr ? 'تاريخ الاستحقاق:' : 'Due Date:'}</strong> ${escapeHtml(String(dueDate))}</div>` : ''}
        ${currency ? `<div><strong>${isAr ? 'العملة:' : 'Currency:'}</strong> ${escapeHtml(currency)}</div>` : ''}
      </div>

      ${
        rawItems.length > 0
          ? `
        <table style="width:100%;border-collapse:collapse;font-size:12.5px;margin-bottom:20px;border:1px solid #e2e8f0;">
          <thead>
            <tr style="background:#f1f5f9;color:#334155;border-bottom:2px solid #cbd5e1;">
              <th style="padding:10px;text-align:center;width:44px;">#</th>
              <th style="padding:10px;text-align:start;">${isAr ? 'الصنف / البيان' : 'Item / Description'}</th>
              <th style="padding:10px;text-align:center;width:72px;">${isAr ? 'الكمية' : 'Qty'}</th>
              <th style="padding:10px;text-align:end;width:110px;">${isAr ? 'السعر' : 'Rate'}</th>
              <th style="padding:10px;text-align:end;width:120px;">${isAr ? 'الإجمالي' : 'Amount'}</th>
            </tr>
          </thead>
          <tbody>${itemsRowsHtml}</tbody>
        </table>
      `
          : ''
      }

      <div style="display:flex;justify-content:flex-end;margin-bottom:20px;">
        <div style="width:280px;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;background:#f8fafc;font-size:13px;">
          ${subtotal !== undefined ? `<div style="display:flex;justify-content:space-between;margin-bottom:6px;"><span>${isAr ? 'المجموع الفرعي' : 'Subtotal'}</span><span style="font-family:monospace;">${fmt(subtotal)} ${escapeHtml(currency)}</span></div>` : ''}
          ${Number(discountTotal) > 0 ? `<div style="display:flex;justify-content:space-between;margin-bottom:6px;color:#dc2626;"><span>${isAr ? 'الخصم' : 'Discount'}</span><span style="font-family:monospace;">-${fmt(discountTotal)} ${escapeHtml(currency)}</span></div>` : ''}
          ${Number(taxTotal) > 0 ? `<div style="display:flex;justify-content:space-between;margin-bottom:6px;"><span>${isAr ? 'الضريبة' : 'Tax'}</span><span style="font-family:monospace;">${fmt(taxTotal)} ${escapeHtml(currency)}</span></div>` : ''}
          ${
            grandTotal !== undefined
              ? `<div style="display:flex;justify-content:space-between;padding-top:8px;border-top:1px solid #cbd5e1;font-weight:800;font-size:15px;color:#059669;"><span>${isAr ? 'الإجمالي النهائي' : 'Grand Total'}</span><span style="font-family:monospace;">${fmt(grandTotal)} ${escapeHtml(currency)}</span></div>`
              : ''
          }
          ${Number(amountPaid) > 0 ? `<div style="display:flex;justify-content:space-between;margin-top:6px;color:#334155;"><span>${isAr ? 'المدفوع' : 'Paid'}</span><span style="font-family:monospace;">${fmt(amountPaid)} ${escapeHtml(currency)}</span></div>` : ''}
        </div>
      </div>

      ${
        caption
          ? `<div style="border-top:1px solid #e2e8f0;padding-top:12px;font-size:12.5px;color:#475569;white-space:pre-wrap;">${escapeHtml(caption)}</div>`
          : ''
      }
    `;

    wrapper.appendChild(card);
    document.body.appendChild(wrapper);
    try {
      return await captureElementToPdfBase64(card);
    } catch {
      // Fallback below if DOM capture fails
    } finally {
      wrapper.remove();
    }
  }

  return buildSummaryPdfBase64({
    title: `${companyName} - ${referenceName || docTitle}`,
    subtitle: docType,
    lines: [
      partyLine(recipientName),
      docData.issueDate ? `Date: ${String(docData.issueDate)}` : '',
      grandTotal !== undefined ? `Total: ${String(grandTotal)} ${currency}` : '',
      caption
    ].filter(Boolean)
  });
}

function partyLine(recipientName: string): string {
  return recipientName ? `Party: ${recipientName}` : '';
}

/**
 * Generates a fallback single-page PDF document from key-value summary lines
 * when a DOM canvas is unavailable.
 */
export function buildSummaryPdfBase64(params: {
  title: string;
  subtitle?: string;
  lines: string[];
}): string {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  pdf.setFontSize(14);
  pdf.text(params.title, 15, 20);
  if (params.subtitle) {
    pdf.setFontSize(10);
    pdf.text(params.subtitle, 15, 28);
  }
  pdf.setFontSize(10);
  let y = 38;
  for (const line of params.lines) {
    if (y > 275) {
      pdf.addPage();
      y = 20;
    }
    pdf.text(line.slice(0, 95), 15, y);
    y += 7;
  }
  return normalizePdfDataUrl(pdf.output('datauristring'));
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file as base64'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('File read error'));
    reader.readAsDataURL(file);
  });
}
