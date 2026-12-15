import React, { useEffect, useMemo, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import { CurrencyCode, PriceList, PriceListType } from '../../types/erp';
import {
  Tags,
  Plus,
  Search,
  Edit3,
  Trash2,
  Star,
  CheckCircle2,
  X,
  Info,
  ShoppingCart,
  ShoppingBag
} from 'lucide-react';
import { NumericInput } from './NumericInput';
import { SelectOrAdd } from './SelectOrAdd';

interface PriceListsManagerProps {
  mode: 'selling' | 'buying' | 'both';
}

export const PriceListsManager: React.FC<PriceListsManagerProps> = ({ mode }) => {
  const {
    priceLists,
    itemPrices,
    inventory,
    addPriceList,
    updatePriceList,
    deletePriceList,
    upsertItemPrice,
    deleteItemPrice,
    formatCurrency,
    settings,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [activeType, setActiveType] = useState<PriceListType>(
    mode === 'buying' ? 'buying' : 'selling'
  );

  useEffect(() => {
    if (mode !== 'both') {
      setActiveType(mode);
    }
  }, [mode]);

  const filteredLists = useMemo(
    () => priceLists.filter(pl => pl.type === activeType),
    [priceLists, activeType]
  );

  const [selectedListId, setSelectedListId] = useState<string>('');

  useEffect(() => {
    if (filteredLists.length === 0) {
      setSelectedListId('');
      return;
    }
    if (!filteredLists.some(pl => pl.id === selectedListId)) {
      const def =
        filteredLists.find(pl => pl.isDefault && pl.isActive) ||
        filteredLists.find(pl => pl.isActive) ||
        filteredLists[0];
      setSelectedListId(def?.id || '');
    }
  }, [filteredLists, selectedListId]);

  const selectedList = useMemo(
    () => filteredLists.find(pl => pl.id === selectedListId) || filteredLists[0],
    [filteredLists, selectedListId]
  );

  const [searchTerm, setSearchTerm] = useState('');

  // Create / Edit Price List Modal
  const [isListModalOpen, setIsListModalOpen] = useState(false);
  const [editingList, setEditingList] = useState<PriceList | null>(null);
  const [listSaveNotice, setListSaveNotice] = useState<string | null>(null);
  const [plName, setPlName] = useState('');
  const [plNameEn, setPlNameEn] = useState('');
  const [plCurrency, setPlCurrency] = useState<CurrencyCode>(settings.currency || 'SAR');
  const [plIsDefault, setPlIsDefault] = useState(false);
  const [plIsActive, setPlIsActive] = useState(true);
  const [plDescription, setPlDescription] = useState('');

  // Add / Edit Item Price Modal
  const [isPriceModalOpen, setIsPriceModalOpen] = useState(false);
  const [priceSaveNotice, setPriceSaveNotice] = useState<string | null>(null);
  const [priceItemId, setPriceItemId] = useState('');
  const [priceRate, setPriceRate] = useState<number>(0);

  const openEditItemPriceModal = (itemId: string, rate: number) => {
    setPriceSaveNotice(null);
    setPriceItemId(itemId);
    setPriceRate(rate);
    setIsPriceModalOpen(true);
  };

  const openAddListModal = () => {
    setEditingList(null);
    setListSaveNotice(null);
    setPlName('');
    setPlNameEn('');
    setPlCurrency(settings.currency || 'SAR');
    setPlIsDefault(filteredLists.length === 0);
    setPlIsActive(true);
    setPlDescription('');
    setIsListModalOpen(true);
  };

  const openEditListModal = (pl: PriceList) => {
    setEditingList(pl);
    setListSaveNotice(null);
    setPlName(pl.name);
    setPlNameEn(pl.nameEn || '');
    setPlCurrency(pl.currency || settings.currency || 'SAR');
    setPlIsDefault(Boolean(pl.isDefault));
    setPlIsActive(pl.isActive);
    setPlDescription(pl.description || '');
    setIsListModalOpen(true);
  };

  const handleSaveList = (e: React.FormEvent) => {
    e.preventDefault();
    if (!plName.trim()) return;
    const fields = {
      name: plName.trim(),
      nameEn: plNameEn.trim() || plName.trim(),
      currency: plCurrency || settings.currency || 'SAR',
      isDefault: plIsDefault,
      isActive: plIsActive,
      description: plDescription.trim() || undefined
    };
    if (editingList) {
      updatePriceList(editingList.id, fields);
      setEditingList({ ...editingList, ...fields });
    } else {
      const created = addPriceList({
        ...fields,
        type: activeType
      });
      setSelectedListId(created.id);
      setEditingList(created);
    }
    setListSaveNotice(isAr ? 'تم الحفظ بنجاح' : 'Saved successfully');
    setTimeout(() => setListSaveNotice(null), 3500);
  };

  const openAddItemPriceModal = () => {
    if (!selectedList) return;
    setPriceSaveNotice(null);
    const firstUnpriced =
      inventory.find(
        it => !itemPrices.some(ip => ip.priceListId === selectedList.id && ip.itemId === it.id)
      ) || inventory[0];
    setPriceItemId(firstUnpriced?.id || '');
    if (firstUnpriced) {
      const existing = itemPrices.find(
        ip => ip.priceListId === selectedList.id && ip.itemId === firstUnpriced.id
      );
      setPriceRate(
        existing
          ? existing.rate
          : activeType === 'selling'
          ? firstUnpriced.salePrice
          : firstUnpriced.costPrice
      );
    } else {
      setPriceRate(0);
    }
    setIsPriceModalOpen(true);
  };

  const handleSaveItemPrice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedList || !priceItemId) return;
    upsertItemPrice({
      priceListId: selectedList.id,
      itemId: priceItemId,
      rate: Math.max(0, Number(priceRate) || 0),
      type: selectedList.type
    });
    setPriceSaveNotice(isAr ? 'تم الحفظ بنجاح' : 'Saved successfully');
    setTimeout(() => setPriceSaveNotice(null), 3500);
  };

  const activeListPrices = useMemo(() => {
    if (!selectedList) return [];
    const q = searchTerm.toLowerCase().trim();
    return itemPrices
      .filter(ip => ip.priceListId === selectedList.id)
      .filter(ip => {
        if (!q) return true;
        const item = inventory.find(it => it.id === ip.itemId);
        const name = (item?.name || ip.itemName || '').toLowerCase();
        const sku = (item?.sku || ip.itemSku || '').toLowerCase();
        return name.includes(q) || sku.includes(q);
      });
  }, [itemPrices, selectedList, searchTerm, inventory]);

  return (
    <div className="space-y-4">
      {/* Header & Mode Switcher (for Stock module 'both' mode) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center shrink-0">
            <Tags className="w-4.5 h-4.5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {mode === 'selling'
                ? isAr
                  ? 'قوائم أسعار البيع'
                  : 'Selling Price Lists'
                : mode === 'buying'
                ? isAr
                  ? 'قوائم أسعار الشراء'
                  : 'Buying Price Lists'
                : isAr
                ? 'قوائم الأسعار (البيع والشراء)'
                : 'Price Lists (Selling & Buying)'}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
              <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <span>
                {activeType === 'selling'
                  ? isAr
                    ? 'يتم تسجيل سعر الصنف تلقائياً في قائمة البيع عند أول فاتورة مبيعات مؤكدة أو نقطة بيع، ويُستخدم كسعر افتراضي في المبيعات.'
                    : 'Item selling prices are auto-recorded on the first confirmed sale and used as default pricing.'
                  : isAr
                  ? 'يتم تسجيل سعر الصنف تلقائياً في قائمة الشراء عند أول فاتورة شراء مؤكدة، ويُستخدم كسعر افتراضي في المشتريات.'
                  : 'Item buying prices are auto-recorded on the first confirmed purchase and used as default pricing.'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {mode === 'both' && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setActiveType('selling')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  activeType === 'selling'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{isAr ? 'قوائم أسعار البيع' : 'Selling Lists'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveType('buying')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  activeType === 'buying'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
                }`}
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>{isAr ? 'قوائم أسعار الشراء' : 'Buying Lists'}</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={openAddListModal}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'قائمة أسعار جديدة' : 'New Price List'}</span>
          </button>
        </div>
      </div>

      {/* Main Split: Price Lists Selector + Items Pricing Table */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Price Lists Cards Column */}
        <div className="lg:col-span-1 space-y-2">
          <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 px-1">
              {activeType === 'selling'
                ? isAr
                  ? `قوائم البيع (${filteredLists.length})`
                  : `Selling Lists (${filteredLists.length})`
                : isAr
                ? `قوائم الشراء (${filteredLists.length})`
                : `Buying Lists (${filteredLists.length})`}
            </div>
            {filteredLists.map(pl => {
              const isSelected = selectedList?.id === pl.id;
              const count = itemPrices.filter(ip => ip.priceListId === pl.id).length;
              return (
                <div
                  key={pl.id}
                  onClick={() => setSelectedListId(pl.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-700 shadow-xs'
                      : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {isAr ? pl.name : pl.nameEn || pl.name}
                        </span>
                        {pl.isDefault && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                            <Star className="w-2.5 h-2.5 fill-current" />
                            <span>{isAr ? 'افتراضية' : 'Default'}</span>
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
                        <span>
                          {count} {isAr ? 'صنف مسعر' : 'items'}
                        </span>
                        <span>•</span>
                        <span className={pl.isActive ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}>
                          {pl.isActive ? (isAr ? 'نشطة' : 'Active') : (isAr ? 'موقوفة' : 'Inactive')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            {filteredLists.length === 0 && (
              <div className="p-4 text-center text-xs text-slate-500">
                {isAr ? 'لا توجد قوائم أسعار بعد' : 'No price lists yet'}
              </div>
            )}
          </div>
        </div>

        {/* Selected Price List Items Table */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute top-2.5 start-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={isAr ? 'بحث باسم الصنف أو الكود...' : 'Search item name or SKU...'}
                className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden focus:border-indigo-500"
              />
            </div>

            {selectedList && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditListModal(selectedList)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تعديل القائمة' : 'Edit List'}</span>
                </button>
                {!selectedList.isDefault && (
                  <button
                    type="button"
                    onClick={() => updatePriceList(selectedList.id, { isDefault: true, isActive: true })}
                    className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg hover:bg-amber-100"
                  >
                    <Star className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تعيين كافتراضية' : 'Set Default'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={openAddItemPriceModal}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إضافة / تحديث سعر صنف' : 'Add / Update Item Price'}</span>
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 px-3 text-start font-bold">{isAr ? 'كود الصنف' : 'Item Code'}</th>
                  <th className="py-2.5 px-3 text-start font-bold">{isAr ? 'اسم الصنف' : 'Item Name'}</th>
                  <th className="py-2.5 px-3 text-center font-bold">{isAr ? 'الوحدة' : 'Unit'}</th>
                  <th className="py-2.5 px-3 text-end font-bold">
                    {activeType === 'selling'
                      ? isAr
                        ? 'السعر الافتراضي بالكتالوج'
                        : 'Catalog Sale Price'
                      : isAr
                      ? 'التكلفة الافتراضية بالكتالوج'
                      : 'Catalog Cost Price'}
                  </th>
                  <th className="py-2.5 px-3 text-end font-bold">
                    {activeType === 'selling'
                      ? isAr
                        ? 'سعر القائمة (بيع)'
                        : 'List Selling Rate'
                      : isAr
                      ? 'سعر القائمة (شراء)'
                      : 'List Buying Rate'}
                  </th>
                  <th className="py-2.5 px-3 text-center font-bold">{isAr ? 'آخر تحديث' : 'Updated'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeListPrices.map(ip => {
                  const invItem = inventory.find(it => it.id === ip.itemId);
                  const catalogPrice =
                    activeType === 'selling' ? invItem?.salePrice ?? 0 : invItem?.costPrice ?? 0;
                  return (
                    <tr
                      key={ip.id}
                      onClick={() => openEditItemPriceModal(ip.itemId, ip.rate)}
                      className="cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-400">
                        {invItem?.sku || ip.itemSku || '—'}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                        {invItem?.name || ip.itemName || ip.itemId}
                      </td>
                      <td className="py-2.5 px-3 text-center text-slate-600 dark:text-slate-400">
                        {invItem?.unit || ip.unit || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {formatCurrency(catalogPrice)}
                      </td>
                      <td className="py-2.5 px-3 text-end">
                        <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                          {formatCurrency(ip.rate)}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {ip.updatedAt ? ip.updatedAt.split('T')[0] : '—'}
                      </td>
                    </tr>
                  );
                })}
                {activeListPrices.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500 dark:text-slate-400">
                      {isAr
                        ? 'لا توجد أسعار مسجلة في هذه القائمة بعد. سيتم التسجيل تلقائياً عند أول عملية مؤكدة أو يمكنك الإضافة يدوياً.'
                        : 'No item prices recorded in this list yet. Prices auto-record on first confirmed transaction or can be added manually.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create / Edit Price List Modal */}
      {isListModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={() => setIsListModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Tags className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  {editingList
                    ? isAr
                      ? 'تعديل قائمة الأسعار'
                      : 'Edit Price List'
                    : activeType === 'selling'
                    ? isAr
                      ? 'إضافة قائمة أسعار بيع جديدة'
                      : 'Add Selling Price List'
                    : isAr
                    ? 'إضافة قائمة أسعار شراء جديدة'
                    : 'Add Buying Price List'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsListModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveList} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'اسم القائمة (عربي)' : 'Price List Name'} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={plName}
                  onChange={e => setPlName(e.target.value)}
                  placeholder={
                    activeType === 'selling'
                      ? isAr
                        ? 'مثال: أسعار الجملة / أسعار كبار العملاء'
                        : 'e.g. Wholesale Selling'
                      : isAr
                      ? 'مثال: أسعار موردي الجملة'
                      : 'e.g. Bulk Buying'
                  }
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'English Name'}
                  </label>
                  <input
                    type="text"
                    value={plNameEn}
                    onChange={e => setPlNameEn(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'العملة' : 'Currency'}
                  </label>
                  <select
                    value={plCurrency}
                    onChange={e => setPlCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                  >
                    <option value="EGP">EGP</option>
                    <option value="SAR">SAR</option>
                    <option value="AED">AED</option>
                    <option value="KWD">KWD</option>
                    <option value="QAR">QAR</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'وصف مختصر' : 'Description'}
                </label>
                <input
                  type="text"
                  value={plDescription}
                  onChange={e => setPlDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center gap-4 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={plIsDefault}
                    onChange={e => setPlIsDefault(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600"
                  />
                  <span>{isAr ? 'قائمة افتراضية' : 'Default List'}</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={plIsActive}
                    onChange={e => setPlIsActive(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600"
                  />
                  <span>{isAr ? 'نشطة' : 'Active'}</span>
                </label>
              </div>

              {listSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{listSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div>
                  {editingList && filteredLists.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        deletePriceList(editingList.id);
                        setIsListModalOpen(false);
                        setEditingList(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg font-semibold transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف القائمة' : 'Delete List'}</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsListModalOpen(false)}
                    className="px-3.5 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                  >
                    {isAr ? 'إغلاق' : 'Close'}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                  >
                    {isAr ? 'حفظ' : 'Save'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Update Item Price Modal */}
      {isPriceModalOpen && selectedList && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={() => setIsPriceModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                {isAr
                  ? `تسعير صنف في: ${selectedList.name}`
                  : `Set Item Price: ${selectedList.nameEn || selectedList.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setIsPriceModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveItemPrice} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isAr ? 'الصنف' : 'Item'} <span className="text-rose-500">*</span>
                </label>
                <SelectOrAdd
                  entityType="inventory_item"
                  value={priceItemId}
                  onChange={newId => {
                    setPriceItemId(newId);
                    const invItem = inventory.find(i => i.id === newId);
                    const existing = itemPrices.find(
                      ip => ip.priceListId === selectedList.id && ip.itemId === newId
                    );
                    setPriceRate(
                      existing
                        ? existing.rate
                        : activeType === 'selling'
                        ? invItem?.salePrice ?? 0
                        : invItem?.costPrice ?? 0
                    );
                  }}
                  options={inventory.map(it => ({
                    value: it.id,
                    label: `${it.sku} - ${it.name}`
                  }))}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {activeType === 'selling'
                    ? isAr
                      ? 'سعر البيع في القائمة'
                      : 'Selling Rate'
                    : isAr
                    ? 'سعر الشراء في القائمة'
                    : 'Buying Rate'}{' '}
                  <span className="text-rose-500">*</span>
                </label>
                <NumericInput
                  min={0}
                  value={priceRate}
                  onChange={setPriceRate}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white tabular-nums"
                />
              </div>

              {priceSaveNotice && (
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{priceSaveNotice}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div>
                  {(() => {
                    const existingEntry = itemPrices.find(
                      ip => ip.priceListId === selectedList.id && ip.itemId === priceItemId
                    );
                    if (!existingEntry) return null;
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          deleteItemPrice(existingEntry.id);
                          setIsPriceModalOpen(false);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg font-semibold transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'حذف من القائمة' : 'Remove'}</span>
                      </button>
                    );
                  })()}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPriceModalOpen(false)}
                    className="px-3.5 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                  >
                    {isAr ? 'إغلاق' : 'Close'}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs"
                  >
                    {isAr ? 'حفظ السعر' : 'Save Price'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
