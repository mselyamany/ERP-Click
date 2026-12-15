import React, { useRef, useState } from 'react';
import {
  Paperclip,
  Upload,
  FileText,
  Image as ImageIcon,
  Eye,
  Download,
  Trash2,
  X,
  AlertCircle,
  FileSpreadsheet
} from 'lucide-react';
import { AttachmentItem } from '../../types/erp';
import { useErp } from '../../context/ErpContext';
import {
  formatFileSize,
  getFileExtension,
  isImageMimeOrExt,
  isPdfMimeOrExt,
  processAttachmentFiles
} from '../../utils/fileUtils';

interface AttachmentsFieldProps {
  attachments: AttachmentItem[];
  onChange: (next: AttachmentItem[]) => void;
  title?: string;
  compact?: boolean;
  readOnly?: boolean;
}

export const AttachmentsField: React.FC<AttachmentsFieldProps> = ({
  attachments,
  onChange,
  title,
  compact = false,
  readOnly = false
}) => {
  const { language, systemSettings, currentUser } = useErp();
  const isAr = language === 'ar';
  const inputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<AttachmentItem | null>(null);

  const handleFiles = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0 || readOnly) return;
    setUploadError(null);
    setIsProcessing(true);
    try {
      const { items, errors } = await processAttachmentFiles(
        files,
        systemSettings,
        currentUser?.name,
        isAr
      );
      if (errors.length > 0) {
        setUploadError(errors[0]);
      }
      if (items.length > 0) {
        onChange([...attachments, ...items]);
      }
    } finally {
      setIsProcessing(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const handleRemove = (id: string) => {
    if (readOnly) return;
    onChange(attachments.filter(a => a.id !== id));
  };

  const renderFileIcon = (item: AttachmentItem) => {
    if (isImageMimeOrExt(item.mimeType, item.name)) {
      return (
        <div className="w-9 h-9 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0 flex items-center justify-center">
          <img src={item.dataUrl} alt={item.name} className="w-full h-full object-cover" />
        </div>
      );
    }
    const ext = getFileExtension(item.name);
    if (['xlsx', 'xls', 'csv'].includes(ext)) {
      return (
        <div className="w-9 h-9 rounded-lg border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 shrink-0 flex items-center justify-center">
          <FileSpreadsheet className="w-4 h-4" />
        </div>
      );
    }
    if (isPdfMimeOrExt(item.mimeType, item.name)) {
      return (
        <div className="w-9 h-9 rounded-lg border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 shrink-0 flex items-center justify-center">
          <FileText className="w-4 h-4" />
        </div>
      );
    }
    return (
      <div className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0 flex items-center justify-center">
        <Paperclip className="w-4 h-4" />
      </div>
    );
  };

  return (
    <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-900/40 p-3.5 space-y-3">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Paperclip className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
            {title || (isAr ? 'المرفقات والمستندات المؤيدة' : 'Attachments & Supporting Files')}
          </span>
          {attachments.length > 0 && (
            <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
              · {attachments.length}
            </span>
          )}
        </div>

        {!readOnly && (
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-[10px] text-slate-400 font-mono tabular-nums">
              {isAr ? `الحد: ${systemSettings.maxFileSizeMb} MB` : `Max: ${systemSettings.maxFileSizeMb} MB`}
            </span>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={isProcessing}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>
                {isProcessing
                  ? isAr
                    ? 'جارٍ الرفع...'
                    : 'Uploading...'
                  : isAr
                  ? 'إرفاق ملف'
                  : 'Attach File'}
              </span>
            </button>
            <input
              ref={inputRef}
              type="file"
              multiple
              onChange={e => handleFiles(e.target.files)}
              className="hidden"
            />
          </div>
        )}
      </div>

      {/* Dropzone */}
      {!readOnly && (
        <div
          onDragOver={e => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={e => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          className={`border border-dashed rounded-lg px-3 ${compact ? 'py-2' : 'py-2.5'} text-center cursor-pointer transition-colors ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300'
              : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-600 text-slate-500 dark:text-slate-400'
          }`}
        >
          <p className="text-[11px]">
            {isAr
              ? 'اسحب الملفات وأفلتها هنا أو انقر لاختيار صور، PDF، أو ملفات أوفيس'
              : 'Drag and drop files here, or click to select images, PDFs, or documents'}
          </p>
        </div>
      )}

      {/* Upload Error */}
      {uploadError && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] text-rose-700 dark:text-rose-300">
          <div className="flex items-center gap-1.5 min-w-0">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="text-rose-500 hover:text-rose-700 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Attached Files List */}
      {attachments.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {attachments.map(item => {
            const canPreview =
              isImageMimeOrExt(item.mimeType, item.name) || isPdfMimeOrExt(item.mimeType, item.name);
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2.5 p-2 rounded-lg bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {renderFileIcon(item)}
                  <div className="min-w-0">
                    <p
                      className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate"
                      title={item.name}
                    >
                      {item.name}
                    </p>
                    <p className="text-[10px] text-slate-400 font-mono tabular-nums truncate">
                      {formatFileSize(item.size, isAr)}
                      {item.uploadedBy ? ` · ${item.uploadedBy}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {canPreview && (
                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="p-1.5 rounded-md text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors"
                      title={isAr ? 'معاينة' : 'Preview'}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <a
                    href={item.dataUrl}
                    download={item.name}
                    className="p-1.5 rounded-md text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors"
                    title={isAr ? 'تنزيل' : 'Download'}
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                      title={isAr ? 'حذف المرفق' : 'Remove'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* In-App Preview Lightbox Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {isImageMimeOrExt(previewItem.mimeType, previewItem.name) ? (
                  <ImageIcon className="w-4 h-4 text-indigo-500 shrink-0" />
                ) : (
                  <FileText className="w-4 h-4 text-rose-500 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {previewItem.name}
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                    {formatFileSize(previewItem.size, isAr)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={previewItem.dataUrl}
                  download={previewItem.name}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تنزيل' : 'Download'}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors"
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 bg-slate-100/70 dark:bg-slate-950/60 flex items-center justify-center min-h-[320px]">
              {isImageMimeOrExt(previewItem.mimeType, previewItem.name) ? (
                <img
                  src={previewItem.dataUrl}
                  alt={previewItem.name}
                  className="max-w-full max-h-[72vh] rounded-lg object-contain shadow-md"
                />
              ) : isPdfMimeOrExt(previewItem.mimeType, previewItem.name) ? (
                <iframe
                  src={previewItem.dataUrl}
                  title={previewItem.name}
                  className="w-full h-[72vh] rounded-lg border border-slate-200 dark:border-slate-700 bg-white"
                />
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'لا تتوفر معاينة مباشرة لهذا النوع، يمكنك تنزيل الملف.'
                    : 'Direct preview unavailable for this file type. You can download it.'}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
