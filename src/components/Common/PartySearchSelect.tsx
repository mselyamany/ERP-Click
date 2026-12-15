import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useErp } from '../../context/ErpContext';
import {
  Search,
  UserPlus,
  Check,
  ChevronDown,
  X,
  Plus
} from 'lucide-react';
import { SelectOrAdd } from './SelectOrAdd';

interface PartySearchSelectProps {
  type: 'client' | 'supplier';
  selectedId?: string;
  selectedName?: string;
  onSelect: (party: {
    id: string;
    name: string;
    phone?: string;
    taxNumber?: string;
    email?: string;
    companyName?: string;
  }) => void;
  placeholder?: string;
  label?: string;
  required?: boolean;
  compact?: boolean;
  disabled?: boolean;
  className?: string;
}

export const PartySearchSelect: React.FC<PartySearchSelectProps> = ({
  type,
  selectedId,
  selectedName,
  onSelect,
  placeholder,
  label,
  required = false,
  compact = false,
  disabled = false,
  className = ''
}) => {
  const { clients, clientGroups, suppliers, supplierGroups, addClient, addSupplier, language } = useErp();
  const isAr = language === 'ar';

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [dropdownCoords, setDropdownCoords] = useState<{
    top: number;
    left: number;
    width: number;
    openUpwards: boolean;
  } | null>(null);

  // Quick Add Form
  const [quickName, setQuickName] = useState('');
  const [quickPartyType, setQuickPartyType] = useState<'company' | 'individual'>('company');
  const [quickGroupId, setQuickGroupId] = useState('');
  const [quickPhone, setQuickPhone] = useState('');
  const [quickTax, setQuickTax] = useState('');
  const [quickEmail, setQuickEmail] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const updateDropdownPosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const minDropdownWidth = Math.max(rect.width, 280);
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const estimatedDropdownHeight = 290;

    const spaceBelow = viewportHeight - rect.bottom;
    const openUpwards = spaceBelow < estimatedDropdownHeight && rect.top > estimatedDropdownHeight;

    let left = isAr ? rect.right - minDropdownWidth : rect.left;
    if (left + minDropdownWidth > viewportWidth - 12) {
      left = viewportWidth - minDropdownWidth - 12;
    }
    if (left < 12) {
      left = 12;
    }

    setDropdownCoords({
      top: openUpwards ? rect.top - 4 : rect.bottom + 4,
      left,
      width: Math.min(minDropdownWidth, viewportWidth - 24),
      openUpwards
    });
  }, [isAr]);

  useEffect(() => {
    if (!isOpen) return;
    updateDropdownPosition();

    const handleScrollOrResize = (e: Event) => {
      if (dropdownRef.current && e.target instanceof Node && dropdownRef.current.contains(e.target)) {
        return;
      }
      updateDropdownPosition();
    };

    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    return () => {
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen, updateDropdownPosition]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inContainer = containerRef.current?.contains(target);
      const inDropdown = dropdownRef.current?.contains(target);
      if (!inContainer && !inDropdown) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const partyList = type === 'client' ? clients : suppliers;

  const filteredParties = partyList.filter(p => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return true;
    const nameMatch = p.name.toLowerCase().includes(term);
    const companyMatch = (p.companyName || '').toLowerCase().includes(term);
    const phoneMatch = (p.phone || '').includes(term);
    return nameMatch || companyMatch || phoneMatch;
  });

  const handleOpenQuickAdd = () => {
    setQuickName(searchTerm.trim());
    setQuickPartyType('company');
    setQuickGroupId(
      type === 'client' ? clientGroups[0]?.id || '' : supplierGroups[0]?.id || ''
    );
    setQuickPhone('');
    setQuickTax('');
    setQuickEmail('');
    setIsQuickAddOpen(true);
    setIsOpen(false);
  };

  const handleSaveQuickParty = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!quickName.trim()) return;
    const trimmedName = quickName.trim();

    if (type === 'client') {
      const pickedGroup = clientGroups.find(g => g.id === quickGroupId);
      const groupName = pickedGroup
        ? isAr ? pickedGroup.nameAr : pickedGroup.nameEn || pickedGroup.nameAr
        : undefined;
      const newClient = addClient({
        name: trimmedName,
        companyName: quickPartyType === 'company' ? trimmedName : '',
        clientType: quickPartyType,
        groupId: pickedGroup?.id || undefined,
        groupName,
        email: quickEmail.trim(),
        phone: quickPhone.trim(),
        city: isAr ? 'الرياض' : 'Riyadh',
        address: '',
        taxNumber: quickTax.trim(),
        creditLimit: 50000,
        paymentTerms: '30 Days Net',
        notes: isAr ? 'تمت الإضافة السريعة' : 'Quick added'
      });

      onSelect({
        id: newClient.id,
        name: newClient.name,
        companyName: newClient.companyName,
        phone: newClient.phone,
        taxNumber: newClient.taxNumber,
        email: newClient.email
      });
    } else {
      const pickedGroup = supplierGroups.find(g => g.id === quickGroupId);
      const groupName = pickedGroup
        ? isAr ? pickedGroup.nameAr : pickedGroup.nameEn || pickedGroup.nameAr
        : undefined;
      const newSupplier = addSupplier({
        name: trimmedName,
        companyName: quickPartyType === 'company' ? trimmedName : '',
        supplierType: quickPartyType,
        groupId: pickedGroup?.id || undefined,
        groupName,
        email: quickEmail.trim(),
        phone: quickPhone.trim(),
        city: isAr ? 'الرياض' : 'Riyadh',
        address: '',
        taxNumber: quickTax.trim(),
        category: groupName || (isAr ? 'موردون' : 'General'),
        notes: isAr ? 'تمت الإضافة السريعة' : 'Quick added'
      });

      onSelect({
        id: newSupplier.id,
        name: newSupplier.name,
        companyName: newSupplier.companyName,
        phone: newSupplier.phone,
        taxNumber: newSupplier.taxNumber,
        email: newSupplier.email
      });
    }

    setIsQuickAddOpen(false);
    setSearchTerm('');
  };

  const matchedParty = partyList.find(p => p.id === selectedId);
  const currentDisplay = selectedName || matchedParty?.name || '';

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {label && (
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      {/* Main trigger button */}
      <div
        ref={triggerRef}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => {
          if (!disabled) setIsOpen(prev => !prev);
        }}
        onKeyDown={e => {
          if (disabled) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsOpen(prev => !prev);
          } else if (e.key === 'Escape') {
            setIsOpen(false);
          }
        }}
        className={`w-full flex items-center justify-between border rounded-lg transition-colors ${
          compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
        } ${
          disabled
            ? 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 opacity-60 cursor-not-allowed'
            : isOpen
            ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-white dark:bg-slate-900 cursor-pointer'
            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer'
        }`}
      >
        <span
          className={
            currentDisplay
              ? 'text-slate-900 dark:text-white font-medium truncate pe-1.5'
              : 'text-slate-400 truncate pe-1.5'
          }
        >
          {currentDisplay ||
            placeholder ||
            (type === 'client'
              ? isAr
                ? 'اختر العميل أو أضف جديد...'
                : 'Select or add client...'
              : isAr
              ? 'اختر المورد أو أضف جديد...'
              : 'Select or add supplier...')}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {currentDisplay && !required && !disabled && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                onSelect({ id: '', name: '' });
              }}
              className="p-0.5 text-slate-400 hover:text-rose-500 rounded-sm"
              title={isAr ? 'مسح الاختيار' : 'Clear selection'}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </div>

      {/* Portal Dropdown with live search & instant add button */}
      {isOpen &&
        dropdownCoords &&
        createPortal(
          <div
            ref={dropdownRef}
            style={{
              position: 'fixed',
              top: dropdownCoords.openUpwards ? undefined : dropdownCoords.top,
              bottom: dropdownCoords.openUpwards ? window.innerHeight - dropdownCoords.top : undefined,
              left: dropdownCoords.left,
              width: dropdownCoords.width
            }}
            className="z-[90] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100"
          >
            {/* Search Header */}
            <div className="p-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
              <div className="relative">
                <Search
                  className={`w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 text-slate-400 ${
                    isAr ? 'right-2.5' : 'left-2.5'
                  }`}
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder={isAr ? 'اكتب اسم الطرف للبحث...' : 'Type name to search...'}
                  className={`w-full py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500 ${
                    isAr ? 'pr-8 pl-2' : 'pl-8 pr-2'
                  }`}
                  onClick={e => e.stopPropagation()}
                />
              </div>
            </div>

            {/* Results List */}
            <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
              {filteredParties.map(party => {
                const isSelected = party.id === selectedId;
                return (
                  <div
                    key={party.id}
                    onClick={() => {
                      onSelect({
                        id: party.id,
                        name: party.name,
                        companyName: party.companyName,
                        phone: party.phone,
                        taxNumber: party.taxNumber,
                        email: party.email
                      });
                      setIsOpen(false);
                      setSearchTerm('');
                    }}
                    className={`flex items-center justify-between px-3 py-2.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                      isSelected
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium truncate">{party.name}</span>
                        {party.companyName && party.companyName !== party.name && (
                          <span className="text-[10px] text-slate-400 truncate">({party.companyName})</span>
                        )}
                      </div>
                      {party.phone && (
                        <span className="text-[10px] font-mono text-slate-400 block mt-0.5">{party.phone}</span>
                      )}
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />}
                  </div>
                );
              })}

              {filteredParties.length === 0 && (
                <div className="p-4 text-center text-xs text-slate-500">
                  <p>
                    {searchTerm.trim()
                      ? isAr
                        ? `لم يتم العثور على ${type === 'client' ? 'عميل' : 'مورد'} بهذا الاسم "${searchTerm}"`
                        : `No ${type} found matching "${searchTerm}"`
                      : isAr
                      ? 'لا توجد بيانات مسجلة حالياً'
                      : 'No records yet'}
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenQuickAdd}
                    className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {searchTerm.trim()
                        ? type === 'client'
                          ? isAr
                            ? `إضافة "${searchTerm}" كعميل جديد`
                            : `Add "${searchTerm}" as Client`
                          : isAr
                          ? `إضافة "${searchTerm}" كمورد جديد`
                          : `Add "${searchTerm}" as Supplier`
                        : type === 'client'
                        ? isAr
                          ? '+ إضافة عميل جديد'
                          : '+ Add New Client'
                        : isAr
                        ? '+ إضافة مورد جديد'
                        : '+ Add New Supplier'}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Persistent Quick-Add Footer Button */}
            {filteredParties.length > 0 && (
              <div className="p-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
                <button
                  type="button"
                  onClick={handleOpenQuickAdd}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-md transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {type === 'client'
                      ? isAr
                        ? '+ إضافة عميل جديد'
                        : '+ Add New Client'
                      : isAr
                      ? '+ إضافة مورد جديد'
                      : '+ Add New Supplier'}
                  </span>
                </button>
              </div>
            )}
          </div>,
          document.body
        )}

      {/* QUICK ADD MODAL (Portal) */}
      {isQuickAddOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setIsQuickAddOpen(false)}
          >
            <div
              className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                    {type === 'client'
                      ? isAr
                        ? 'إضافة عميل جديد'
                        : 'Add New Client'
                      : isAr
                      ? 'إضافة مورد جديد'
                      : 'Add New Supplier'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsQuickAddOpen(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveQuickParty} className="p-5 space-y-3.5 text-xs">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {type === 'client'
                      ? isAr
                        ? 'اسم العميل'
                        : 'Client Name'
                      : isAr
                      ? 'اسم المورد'
                      : 'Supplier Name'}{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={quickName}
                    onChange={e => setQuickName(e.target.value)}
                    placeholder={
                      type === 'client'
                        ? isAr
                          ? 'مثال: شركة الإبداع الرقمي'
                          : 'e.g. Acme Corp'
                        : isAr
                        ? 'مثال: مؤسسة التوريد المتحد'
                        : 'e.g. Global Supplies'
                    }
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {type === 'client'
                        ? isAr
                          ? 'نوع العميل'
                          : 'Client Type'
                        : isAr
                        ? 'نوع المورد'
                        : 'Supplier Type'}
                    </label>
                    <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setQuickPartyType('company')}
                        className={`py-1.5 text-[11px] font-semibold rounded-md transition-colors ${
                          quickPartyType === 'company'
                            ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {isAr ? 'شركة' : 'Company'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickPartyType('individual')}
                        className={`py-1.5 text-[11px] font-semibold rounded-md transition-colors ${
                          quickPartyType === 'individual'
                            ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {isAr ? 'فرد' : 'Individual'}
                      </button>
                    </div>
                  </div>
                  <div>
                    <SelectOrAdd
                      entityType={type === 'client' ? 'client_group' : 'supplier_group'}
                      label={
                        type === 'client'
                          ? isAr
                            ? 'مجموعة العملاء'
                            : 'Client Group'
                          : isAr
                          ? 'مجموعة الموردين'
                          : 'Supplier Group'
                      }
                      value={quickGroupId}
                      onChange={val => setQuickGroupId(val)}
                      options={(type === 'client' ? clientGroups : supplierGroups).map(g => ({
                        value: g.id,
                        label: isAr ? g.nameAr : g.nameEn || g.nameAr
                      }))}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'رقم الهاتف' : 'Phone'}
                  </label>
                  <input
                    type="text"
                    value={quickPhone}
                    onChange={e => setQuickPhone(e.target.value)}
                    placeholder="+966 50 123 4567"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'الرقم الضريبي (VAT)' : 'Tax Number'}
                    </label>
                    <input
                      type="text"
                      value={quickTax}
                      onChange={e => setQuickTax(e.target.value)}
                      placeholder="300000000000003"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'البريد الإلكتروني' : 'Email'}
                    </label>
                    <input
                      type="email"
                      value={quickEmail}
                      onChange={e => setQuickEmail(e.target.value)}
                      placeholder="contact@domain.com"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsQuickAddOpen(false)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
                  >
                    {isAr ? 'حفظ' : 'Save'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
