import React, { useEffect } from 'react';
import { X, Users, Truck, UserCheck } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { GeneralLedgerTab } from '../../modules/accounting/GeneralLedgerTab';

export type StatementPartyType = 'client' | 'supplier' | 'employee';

interface PartyStatementModalProps {
  isOpen: boolean;
  partyType: StatementPartyType;
  partyId: string;
  partyName?: string;
  onClose: () => void;
}

export const PartyStatementModal: React.FC<PartyStatementModalProps> = ({
  isOpen,
  partyType,
  partyId,
  partyName,
  onClose
}) => {
  const { clients, suppliers, employees, language } = useErp();
  const isAr = language === 'ar';

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !partyId) return null;

  const resolvedName =
    partyName ||
    (partyType === 'client'
      ? clients.find(c => c.id === partyId)?.name
      : partyType === 'supplier'
      ? suppliers.find(s => s.id === partyId)?.name
      : employees.find(e => e.id === partyId)?.name) ||
    '';

  const roleMeta =
    partyType === 'client'
      ? {
          icon: Users,
          title: isAr ? 'كشف حساب العميل' : 'Customer Account Statement',
          pillClass: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
        }
      : partyType === 'supplier'
      ? {
          icon: Truck,
          title: isAr ? 'كشف حساب المورد' : 'Supplier Account Statement',
          pillClass: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
        }
      : {
          icon: UserCheck,
          title: isAr ? 'كشف حساب الموظف' : 'Employee Account Statement',
          pillClass: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
        };

  const RoleIcon = roleMeta.icon;

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center p-2 sm:p-4 bg-slate-950/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[92vh] bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ${roleMeta.pillClass}`}>
              <RoleIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{roleMeta.title}</span>
            </span>
            {resolvedName && (
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                {resolvedName}
              </h3>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
            <span>{isAr ? 'إغلاق' : 'Close'}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-5">
          <GeneralLedgerTab
            key={`${partyType}-${partyId}`}
            initialViewMode={partyType}
            initialPartyId={partyId}
            modalMode
          />
        </div>
      </div>
    </div>
  );
};
