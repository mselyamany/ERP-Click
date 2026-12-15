import React, { useMemo, useState } from 'react';
import { Printer, X, Phone, Mail, Globe, FileSignature, LayoutTemplate } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { Client, CompanySettings, ContractLegalDocument, ProjectContract } from '../../types/erp';
import { PrintableDocumentView } from '../../components/Common/PrintableDocumentView';
import { mapContractToPrintable } from '../../utils/printableDocMappers';
import { getClauseOrdinalLabel, resolveContractLegalDocument } from './contractLegalUtils';

interface ContractPrintViewProps {
  contract: ProjectContract;
  legalDoc?: ContractLegalDocument;
  settings: CompanySettings;
  client?: Client | null;
  isAr: boolean;
  onClose: () => void;
}

export const ContractPrintView: React.FC<ContractPrintViewProps> = ({
  contract,
  legalDoc,
  settings,
  client,
  isAr,
  onClose
}) => {
  const {
    printFormats,
    getDefaultPrintFormat,
    formatCurrency
  } = useErp();

  const [viewMode, setViewMode] = useState<'legal' | 'builder'>('legal');

  const contractFormats = useMemo(
    () => printFormats.filter(pf => pf.docType === 'project_contract'),
    [printFormats]
  );

  const activeContractFormat = useMemo(
    () =>
      getDefaultPrintFormat('project_contract') ||
      contractFormats[0],
    [contractFormats, getDefaultPrintFormat]
  );

  const doc = legalDoc || resolveContractLegalDocument(contract, settings, client);
  const visibleClauses = doc.clauses.filter(c => c.content.trim() || c.title?.trim());

  const firstPartyEntity = settings.name || settings.nameEn || '';
  const secondPartyEntity = client?.companyName || contract.clientName || client?.name || '';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:static print:overflow-visible"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[94vh] flex flex-col bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto print:shadow-none print:border-none print:max-h-none print:rounded-none print:w-full print:max-w-none"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-3.5 bg-slate-900 text-white shrink-0 no-print">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <FileSignature className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className="text-xs font-bold truncate">
              {isAr
                ? `معاينة العقد: ${contract.title || contract.contractNumber}`
                : `Contract Preview: ${contract.title || contract.contractNumber}`}
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[11px] shrink-0">
              {contract.contractNumber}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700 text-[11px]">
              <button
                type="button"
                onClick={() => setViewMode('legal')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                  viewMode === 'legal' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {isAr ? 'الصيغة القانونية' : 'Legal Clauses'}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('builder')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-colors ${
                  viewMode === 'builder' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                <LayoutTemplate className="w-3 h-3" />
                <span>{isAr ? 'نموذج الطباعة' : 'Print Format'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isAr ? 'طباعة / حفظ PDF' : 'Print / Save PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
              aria-label={isAr ? 'إغلاق' : 'Close'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet */}
        {viewMode === 'builder' && activeContractFormat ? (
          <div className="flex-1 overflow-y-auto bg-white">
            <PrintableDocumentView
              doc={mapContractToPrintable(contract, isAr)}
              format={activeContractFormat}
              settings={settings}
              isAr={isAr}
              formatCurrency={formatCurrency}
              elementId="printable-document"
            />
          </div>
        ) : (
        <div
          id="printable-document"
          dir={isAr ? 'rtl' : 'ltr'}
          className="flex-1 overflow-y-auto px-8 py-6 sm:px-12 sm:py-8 bg-white text-slate-900 print:overflow-visible print:p-0"
        >
          <table className="w-full border-collapse">
            {/* Repeating Letterhead Header across Printed Pages */}
            <thead className="table-header-group">
              <tr>
                <td className="pb-4 border-b border-slate-300">
                  <div className="flex items-center justify-between gap-4" dir="ltr">
                    <div className="flex items-center gap-4 min-w-0">
                      {settings.logoUrl && (
                        <img
                          src={settings.logoUrl}
                          alt={settings.name}
                          className="h-14 max-w-[130px] object-contain shrink-0"
                        />
                      )}
                      <div className="min-w-0 text-left">
                        <div className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">
                          {settings.nameEn || settings.name}
                        </div>
                        {settings.nameEn && settings.name && settings.nameEn !== settings.name && (
                          <div className="text-xs font-semibold text-slate-600 mt-0.5" dir="rtl">
                            {settings.name}
                          </div>
                        )}
                        {settings.address && (
                          <div className="text-[11px] text-slate-600 mt-1">
                            Address: {settings.address}
                          </div>
                        )}
                        <div className="text-[11px] text-slate-600 flex flex-wrap gap-x-4 gap-y-0.5 mt-0.5">
                          {settings.taxNumber && (
                            <span>
                              Tax No.: <span className="font-mono">{settings.taxNumber}</span>
                            </span>
                          )}
                          {settings.commercialRecord && (
                            <span>
                              Commercial Reg.: <span className="font-mono">{settings.commercialRecord}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </td>
              </tr>
            </thead>

            {/* Repeating Footer across Printed Pages */}
            <tfoot className="table-footer-group">
              <tr>
                <td className="pt-4 border-t border-slate-300">
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-600"
                    dir="ltr"
                  >
                    <div className="flex items-center gap-1.5">
                      {settings.phone && (
                        <>
                          <Phone className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                          <span className="font-mono">{settings.phone}</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {settings.email && (
                        <>
                          <Mail className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                          <span>{settings.email}</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {settings.website && (
                        <>
                          <Globe className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                          <span>{settings.website}</span>
                        </>
                      )}
                    </div>
                  </div>
                </td>
              </tr>
            </tfoot>

            {/* Main Contract Legal Body */}
            <tbody>
              <tr>
                <td className="py-6 align-top space-y-5">
                  {/* Centered Underlined Contract Title */}
                  <div className="text-center pt-1 pb-2">
                    <h1 className="inline-block text-xl sm:text-2xl font-extrabold text-slate-950 border-b-2 border-slate-950 pb-1 px-4">
                      {contract.title}
                    </h1>
                  </div>

                  {/* Date & Opening Line */}
                  <div className="space-y-2 text-[15px] leading-relaxed text-slate-900">
                    {doc.contractDateText && (
                      <p className="font-bold text-base">{doc.contractDateText}</p>
                    )}
                    <p className="font-bold">
                      {isAr ? 'قد تحرر هذا العقد بين كل من :' : 'This Agreement is made and entered into by and between:'}
                    </p>
                  </div>

                  {/* First Party & Second Party */}
                  <div className="space-y-4 text-[14.5px] leading-8 text-slate-900">
                    <div className="space-y-1">
                      <p className="whitespace-pre-wrap text-justify">{doc.firstPartyText}</p>
                      <div className="text-end font-bold text-[15px] pt-0.5">
                        {isAr ? '( الطرف الأول )' : '( First Party )'}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <p className="whitespace-pre-wrap text-justify">{doc.secondPartyText}</p>
                      <div className="text-end font-bold text-[15px] pt-0.5">
                        {isAr ? '( الطرف الثاني )' : '( Second Party )'}
                      </div>
                    </div>
                  </div>

                  {/* Preamble (تمهيد) */}
                  {doc.preambleText?.trim() && (
                    <div className="space-y-2 pt-1">
                      <h2 className="inline-block text-base font-extrabold text-slate-950 border-b border-slate-900 pb-0.5">
                        {isAr ? 'تمهيد :-' : 'Preamble:'}
                      </h2>
                      <p className="whitespace-pre-wrap text-[14.5px] leading-8 font-medium text-slate-900 text-justify">
                        {doc.preambleText}
                      </p>
                    </div>
                  )}

                  {/* Agreement Intro */}
                  {doc.agreementIntroText?.trim() && (
                    <p className="text-[15px] font-bold text-slate-950 leading-relaxed pt-1">
                      {doc.agreementIntroText}
                    </p>
                  )}

                  {/* Dynamic Legal Clauses */}
                  <div className="space-y-5 pt-1">
                    {visibleClauses.map((clause, idx) => {
                      const ordinal = getClauseOrdinalLabel(idx, isAr);
                      const fullHeading = clause.title?.trim()
                        ? `${ordinal}:- ${clause.title.trim()}`
                        : `${ordinal}:-`;
                      return (
                        <div key={clause.id} className="space-y-1.5">
                          <h3 className="inline-block text-[15px] font-extrabold text-slate-950 border-b border-slate-900 pb-0.5 break-after-avoid">
                            {fullHeading}
                          </h3>
                          {clause.content.trim() && (
                            <p className="whitespace-pre-wrap text-[14.5px] leading-8 font-medium text-slate-900 text-justify">
                              {clause.content}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Signatures Block */}
                  <div className="pt-10 pb-4 break-inside-avoid">
                    <div className="grid grid-cols-2 gap-8 text-center">
                      <div className="space-y-3">
                        <div className="font-extrabold text-[15px] text-slate-950">
                          {isAr ? 'الطرف الأول' : 'First Party'}
                        </div>
                        <div className="text-sm font-bold text-slate-900 min-h-[20px]">
                          {firstPartyEntity}
                        </div>
                        <div className="text-sm font-semibold text-slate-800 min-h-[20px]">
                          {[doc.firstPartyRepTitle, doc.firstPartyRepName].filter(Boolean).join(' ') || '..............................'}
                        </div>
                        <div className="pt-4 font-bold text-sm text-slate-900">
                          {isAr ? 'التوقيع' : 'Signature'}
                        </div>
                        <div className="mx-auto w-44 border-b border-dotted border-slate-400 pt-4" />
                      </div>

                      <div className="space-y-3">
                        <div className="font-extrabold text-[15px] text-slate-950">
                          {isAr ? 'الطرف الثاني' : 'Second Party'}
                        </div>
                        <div className="text-sm font-bold text-slate-900 min-h-[20px]">
                          {secondPartyEntity || '..............................'}
                        </div>
                        <div className="text-sm font-semibold text-slate-800 min-h-[20px]">
                          {[doc.secondPartyRepTitle, doc.secondPartyRepName].filter(Boolean).join(' ') || '..............................'}
                        </div>
                        <div className="pt-4 font-bold text-sm text-slate-900">
                          {isAr ? 'التوقيع' : 'Signature'}
                        </div>
                        <div className="mx-auto w-44 border-b border-dotted border-slate-400 pt-4" />
                      </div>
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        )}
      </div>
    </div>
  );
};
