import { AttachmentItem, SystemSettings } from '../types/erp';

export function formatFileSize(bytes: number, isAr = false): string {
  if (!bytes || bytes < 0) return isAr ? '0 بايت' : '0 B';
  if (bytes < 1024) return `${bytes} ${isAr ? 'بايت' : 'B'}`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getFileExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.slice(idx + 1).toLowerCase() : '';
}

export function isImageMimeOrExt(mimeType?: string, filename?: string): boolean {
  if (mimeType && mimeType.startsWith('image/')) return true;
  const ext = filename ? getFileExtension(filename) : '';
  return ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext);
}

export function isPdfMimeOrExt(mimeType?: string, filename?: string): boolean {
  if (mimeType === 'application/pdf') return true;
  const ext = filename ? getFileExtension(filename) : '';
  return ext === 'pdf';
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function resizeRasterImage(
  dataUrl: string,
  maxDimension: number,
  outputMime: 'image/jpeg' | 'image/png',
  quality: number
): Promise<string> {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const { naturalWidth: w, naturalHeight: h } = img;
      if (!w || !h) {
        resolve(dataUrl);
        return;
      }
      const scale = Math.min(1, maxDimension / Math.max(w, h));
      const targetW = Math.max(1, Math.round(w * scale));
      const targetH = Math.max(1, Math.round(h * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      if (outputMime === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      try {
        resolve(canvas.toDataURL(outputMime, quality));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return dataUrl.length;
  const b64 = dataUrl.slice(commaIdx + 1);
  return Math.round((b64.length * 3) / 4);
}

/**
 * Validates and prepares uploaded files as AttachmentItem[] using SystemSettings.
 */
export async function processAttachmentFiles(
  fileList: FileList | File[],
  systemSettings: Pick<SystemSettings, 'maxFileSizeMb' | 'allowedFileExtensions' | 'optimizeImages'>,
  uploadedBy: string | undefined,
  isAr: boolean
): Promise<{ items: AttachmentItem[]; errors: string[] }> {
  const files = Array.from(fileList);
  const maxMb = Math.max(1, Number(systemSettings.maxFileSizeMb) || 10);
  const maxBytes = maxMb * 1024 * 1024;
  const allowedList = (systemSettings.allowedFileExtensions || '')
    .split(',')
    .map(s => s.trim().toLowerCase().replace(/^\./, ''))
    .filter(Boolean);

  const items: AttachmentItem[] = [];
  const errors: string[] = [];

  for (const file of files) {
    const ext = getFileExtension(file.name);
    if (allowedList.length > 0 && ext && !allowedList.includes(ext)) {
      errors.push(
        isAr
          ? `الامتداد ".${ext}" غير مسموح للملف "${file.name}". الصيغ المسموحة: ${allowedList.join(', ')}`
          : `Extension ".${ext}" is not allowed for "${file.name}". Allowed: ${allowedList.join(', ')}`
      );
      continue;
    }

    if (file.size > maxBytes) {
      errors.push(
        isAr
          ? `حجم الملف "${file.name}" يتجاوز الحد الأقصى (${maxMb} MB).`
          : `File "${file.name}" exceeds the ${maxMb} MB limit.`
      );
      continue;
    }

    try {
      let dataUrl = await readFileAsDataUrl(file);
      let finalSize = file.size;
      let finalMime = file.type || (ext === 'pdf' ? 'application/pdf' : 'application/octet-stream');

      const isRaster =
        file.type.startsWith('image/') && !file.type.includes('svg') && !file.type.includes('gif');
      if (isRaster && systemSettings.optimizeImages) {
        const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const optimized = await resizeRasterImage(dataUrl, 1400, outputMime, 0.82);
        const optBytes = estimateBase64Bytes(optimized);
        if (optBytes < finalSize || file.size > 400 * 1024) {
          dataUrl = optimized;
          finalSize = optBytes;
          finalMime = outputMime;
        }
      }

      items.push({
        id: `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        mimeType: finalMime,
        size: finalSize,
        dataUrl,
        uploadedAt: new Date().toISOString(),
        uploadedBy
      });
    } catch {
      errors.push(
        isAr ? `تعذر قراءة الملف "${file.name}".` : `Could not read file "${file.name}".`
      );
    }
  }

  return { items, errors };
}

/**
 * Prepares a crisp, storage-friendly Company Logo (preserves PNG/SVG/WebP transparency).
 */
export async function processCompanyLogoFile(
  file: File,
  isAr: boolean
): Promise<{ dataUrl?: string; error?: string }> {
  if (!file.type.startsWith('image/') && !['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(getFileExtension(file.name))) {
    return {
      error: isAr ? 'يرجى اختيار ملف صورة صالح (PNG, JPG, WebP, SVG).' : 'Please select a valid image file (PNG, JPG, WebP, SVG).'
    };
  }
  if (file.size > 5 * 1024 * 1024) {
    return {
      error: isAr ? 'حجم الشعار يتجاوز 5 ميجابايت.' : 'Logo file exceeds 5 MB.'
    };
  }
  try {
    const raw = await readFileAsDataUrl(file);
    if (file.type === 'image/svg+xml' || getFileExtension(file.name) === 'svg') {
      return { dataUrl: raw };
    }
    const outputMime = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
    const resized = await resizeRasterImage(raw, 420, outputMime, 0.9);
    return { dataUrl: resized };
  } catch {
    return {
      error: isAr ? 'تعذر تحميل صورة الشعار.' : 'Failed to load logo image.'
    };
  }
}

/**
 * Prepares a crisp, storage-friendly Inventory Item image (up to 480px).
 */
export async function processItemImageFile(
  file: File,
  isAr: boolean
): Promise<{ dataUrl?: string; error?: string }> {
  if (!file.type.startsWith('image/') && !['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(getFileExtension(file.name))) {
    return {
      error: isAr ? 'يرجى اختيار ملف صورة صالح (PNG, JPG, WebP, SVG).' : 'Please select a valid image file (PNG, JPG, WebP, SVG).'
    };
  }
  if (file.size > 5 * 1024 * 1024) {
    return {
      error: isAr ? 'حجم صورة الصنف يتجاوز 5 ميجابايت.' : 'Item image exceeds 5 MB.'
    };
  }
  try {
    const raw = await readFileAsDataUrl(file);
    if (file.type === 'image/svg+xml' || getFileExtension(file.name) === 'svg') {
      return { dataUrl: raw };
    }
    const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const resized = await resizeRasterImage(raw, 480, outputMime, 0.86);
    return { dataUrl: resized };
  } catch {
    return {
      error: isAr ? 'تعذر تحميل صورة الصنف.' : 'Failed to load item image.'
    };
  }
}
