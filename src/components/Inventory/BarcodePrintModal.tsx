import React, { useMemo, useState } from 'react';
import { Printer, X, ScanBarcode } from 'lucide-react';
import { InventoryItem } from '../../types/erp';
import { buildCode128SvgBars } from '../../utils/barcodeUtils';
import { NumericInput } from '../Common/NumericInput';

interface BarcodePrintModalProps {
  item: InventoryItem;
  companyName: string;
  currencySymbol: string;
  isAr: boolean;
  onClose: () => void;
}

export const BarcodePrintModal: React.FC<BarcodePrintModalProps> = ({
  item,
  companyName,
  currencySymbol,
  isAr,
  onClose
}) => {
  const itemCode = (item.sku || item.id).trim();
  const codeValue = (item.barcode || itemCode).trim();
  const [copies, setCopies] = useState<number>(1);
  const [layout, setLayout] = useState<'grid' | 'thermal'>('thermal');
  const [showPrice, setShowPrice] = useState<boolean>(true);
  const [showSku, setShowSku] = useState<boolean>(true);
  const [showItemName, setShowItemName] = useState<boolean>(false);
  const [showCompany, setShowCompany] = useState<boolean>(false);

  const svgData = useMemo(() => buildCode128SvgBars(codeValue), [codeValue]);
  const copyArray = useMemo(() => Array.from({ length: Math.max(1, Math.min(60, copies || 1)) }), [copies]);

  const renderSticker = (index: number) => (
    <div
      key={index}
      className={`border border-dashed border-slate-300 rounded-lg bg-white text-slate-900 flex flex-col items-center justify-between text-center break-inside-avoid ${
        layout === 'thermal' ? 'w-[220px] min-h-[110px] p-2.5 mx-auto mb-3' : 'p-2.5 min-h-[108px]'
      }`}
    >
      {showCompany && companyName && (
        <div className="text-[9px] font-bold text-slate-500 truncate max-w-full">{companyName}</div>
      )}
      {showItemName && (
        <div className="text-[11px] font-bold text-slate-900 leading-tight line-clamp-1 max-w-full">
          {item.name}
        </div>
      )}

      <div className="w-full flex flex-col items-center my-1">
        <svg
          viewBox={`0 0 ${svgData.totalWidth} 44`}
          className="w-full max-w-[180px] h-10"
          preserveAspectRatio="none"
          aria-label={codeValue}
        >
          <rect x={0} y={0} width={svgData.totalWidth} height={44} fill="#ffffff" />
          {svgData.bars.map((bar, bIdx) => (
            <rect key={bIdx} x={bar.x} y={2} width={bar.width} height={40} fill="#0f172a" />
          ))}
        </svg>
        <div className="font-mono text-[10px] font-bold tracking-widest text-slate-800 mt-0.5" dir="ltr">
          {codeValue}
        </div>
      </div>

      {(showSku || showPrice) && (
        <div className="w-full flex items-center justify-between gap-2 text-[10px] border-t border-slate-100 pt-1">
          {showSku ? (
            <span className="font-mono font-semibold text-slate-700 truncate" dir="ltr">
              {itemCode}
            </span>
          ) : (
            <span />
          )}
          {showPrice && (
            <span className="font-mono font-extrabold text-slate-900 tabular-nums">
              {Number(item.salePrice || 0).toFixed(2)} {currencySymbol}
            </span>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs">
      <div className="relative w-full max-w-3xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Toolbar (Hidden on print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
              <ScanBarcode className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'طباعة ملصق الباركود' : 'Print Barcode Label'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {item.name} — <span className="font-mono">{codeValue}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
            >
              <Printer className="w-4 h-4" />
              <span>{isAr ? 'طباعة الباركود' : 'Print Barcode'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Options Bar (Hidden on print) */}
        <div className="no-print flex flex-wrap items-center gap-3.5 px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-600 dark:text-slate-400">
              {isAr ? 'عدد النسخ:' : 'Copies:'}
            </span>
            <NumericInput
              min={1}
              max={60}
              integerOnly
              value={copies}
              onChange={val => setCopies(Math.min(60, Math.max(1, val || 1)))}
              className="w-16 px-2 py-1 text-center font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
            <button
              type="button"
              onClick={() => setLayout('thermal')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                layout === 'thermal'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {isAr ? 'طابعة حرارية 50×25' : 'Thermal 50x25'}
            </button>
            <button
              type="button"
              onClick={() => setLayout('grid')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                layout === 'grid'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {isAr ? 'ورقة ملصقات A4' : 'A4 Sheet Grid'}
            </button>
          </div>

          <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={showPrice}
              onChange={e => setShowPrice(e.target.checked)}
              className="w-3.5 h-3.5 rounded text-indigo-600"
            />
            <span>{isAr ? 'السعر' : 'Price'}</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={showSku}
              onChange={e => setShowSku(e.target.checked)}
              className="w-3.5 h-3.5 rounded text-indigo-600"
            />
            <span>{isAr ? 'كود الصنف' : 'Item Code'}</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={showItemName}
              onChange={e => setShowItemName(e.target.checked)}
              className="w-3.5 h-3.5 rounded text-indigo-600"
            />
            <span>{isAr ? 'اسم الصنف' : 'Item Name'}</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={showCompany}
              onChange={e => setShowCompany(e.target.checked)}
              className="w-3.5 h-3.5 rounded text-indigo-600"
            />
            <span>{isAr ? 'اسم الشركة' : 'Company'}</span>
          </label>
        </div>

        {/* Printable Preview Area */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-100 dark:bg-slate-950/60">
          <div
            id="printable-document"
            className="bg-white text-slate-900 p-4 rounded-xl shadow-xs mx-auto max-w-full"
          >
            {layout === 'grid' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {copyArray.map((_, idx) => renderSticker(idx))}
              </div>
            ) : (
              <div className="flex flex-col items-center">
                {copyArray.map((_, idx) => renderSticker(idx))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
