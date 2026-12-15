import * as XLSX from 'xlsx';

export interface ExportColumn {
  header: string;
  key: string;
}

export interface ExcelExportOptions {
  fileName: string;
  sheetName?: string;
  columns: ExportColumn[];
  rows: Record<string, any>[];
  isAr?: boolean;
}

export interface PdfExportPayload {
  title: string;
  subtitle?: string;
  companyName: string;
  companyNameEn?: string;
  taxNumber?: string;
  isAr: boolean;
  columns: ExportColumn[];
  rows: Record<string, any>[];
}

export function exportToExcel({
  fileName,
  sheetName = 'Report',
  columns,
  rows,
  isAr = true
}: ExcelExportOptions): void {
  const headers = columns.map(c => c.header);
  const dataRows = rows.map(row =>
    columns.map(col => {
      const val = row[col.key];
      if (val === undefined || val === null) return '';
      return val;
    })
  );

  const aoa = [headers, ...dataRows];
  const worksheet = XLSX.utils.aoa_to_sheet(aoa);

  // Set RTL view for Arabic sheets
  worksheet['!views'] = [{ rightToLeft: Boolean(isAr) }];

  // Auto-fit column widths
  worksheet['!cols'] = columns.map((col, idx) => {
    let maxLen = col.header.length;
    for (const r of dataRows) {
      const cellStr = String(r[idx] ?? '');
      if (cellStr.length > maxLen) {
        maxLen = cellStr.length;
      }
    }
    return { wch: Math.min(44, Math.max(12, maxLen + 4)) };
  });

  const safeSheetName = sheetName.replace(/[\\/?*[\]]/g, '').slice(0, 31) || 'Data';
  const workbook = XLSX.utils.book_new();
  workbook.Workbook = {
    Views: [{ RTL: Boolean(isAr) }]
  };
  XLSX.utils.book_append_sheet(workbook, worksheet, safeSheetName);
  XLSX.writeFile(workbook, `${fileName}.xlsx`);
}

export function triggerPdfExport(payload: PdfExportPayload): void {
  window.dispatchEvent(new CustomEvent('erp-pdf-export', { detail: payload }));
}

export function getExportRecords<T extends { id: string }>(
  records: T[],
  selectedIds: Set<string>
): T[] {
  if (selectedIds.size === 0) return records;
  const selected = records.filter(r => selectedIds.has(r.id));
  return selected.length > 0 ? selected : records;
}
