import React, { useMemo, useRef, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  BiometricAuthType,
  BiometricBrand,
  BiometricDeviceConfig,
  BiometricProtocol,
  BiometricPunchMode
} from './types';
import { parseBiometricAttlogText } from './hrLogic';
import {
  Fingerprint,
  Plus,
  RefreshCw,
  Upload,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Trash2,
  Clock,
  Search,
  X,
  Activity,
  ArrowRight,
  ArrowLeft,
  Save,
  SlidersHorizontal
} from 'lucide-react';

export const HrBiometricTab: React.FC = () => {
  const {
    branches,
    hrDepartments,
    employees,
    updateEmployee,
    biometricDevices,
    addBiometricDevice,
    updateBiometricDevice,
    deleteBiometricDevice,
    biometricSettings,
    updateBiometricSettings,
    biometricSyncLogs,
    clearBiometricSyncLogs,
    isBiometricSyncing,
    syncBiometricDevicesNow,
    importBiometricPunches,
    language
  } = useErp();

  const isAr = language === 'ar';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // DocType navigation state: 'list' vs 'form'
  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [editingDeviceId, setEditingDeviceId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Sync & rules UI state
  const [showSyncRules, setShowSyncRules] = useState(false);
  const [syncFromDate, setSyncFromDate] = useState('');
  const [syncToDate, setSyncToDate] = useState('');
  const [actionBanner, setActionBanner] = useState<{ ok: boolean; text: string } | null>(null);

  // Device Form fields
  const [devName, setDevName] = useState('');
  const [devBrand, setDevBrand] = useState<BiometricBrand>('zkteco');
  const [devProtocol, setDevProtocol] = useState<BiometricProtocol>('zkteco_tcp');
  const [devSerial, setDevSerial] = useState('');
  const [devHostOrUrl, setDevHostOrUrl] = useState('');
  const [devPort, setDevPort] = useState('4370');
  const [devBranchId, setDevBranchId] = useState('all');
  const [devDeptId, setDevDeptId] = useState('');
  const [devAuthType, setDevAuthType] = useState<BiometricAuthType>('bearer');
  const [devAuthHeader, setDevAuthHeader] = useState('X-API-Key');
  const [devUsername, setDevUsername] = useState('');
  const [devCredential, setDevCredential] = useState('');
  const [devIsEnabled, setDevIsEnabled] = useState(true);
  const [devNotes, setDevNotes] = useState('');
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [formFeedback, setFormFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Employee PIN mapper state
  const [pinSearch, setPinSearch] = useState('');
  const [pinDrafts, setPinDrafts] = useState<Record<string, string>>({});
  const [savedPinEmpId, setSavedPinEmpId] = useState<string | null>(null);

  const editingDevice = useMemo(
    () => (editingDeviceId ? biometricDevices.find(d => d.id === editingDeviceId) || null : null),
    [biometricDevices, editingDeviceId]
  );

  const activeEmployees = useMemo(
    () => employees.filter(e => e.isActive),
    [employees]
  );

  const filteredMappingEmployees = useMemo(() => {
    const q = pinSearch.trim().toLowerCase();
    return activeEmployees.filter(emp => {
      if (!q) return true;
      return (
        emp.name.toLowerCase().includes(q) ||
        (emp.employeeCode || '').toLowerCase().includes(q) ||
        (emp.biometricUserId || '').toLowerCase().includes(q) ||
        (emp.department || '').toLowerCase().includes(q) ||
        (emp.branchName || '').toLowerCase().includes(q)
      );
    });
  }, [activeEmployees, pinSearch]);

  const latestUnmatchedPins = useMemo(() => {
    const firstWithUnmatched = biometricSyncLogs.find(l => l.unmatchedPins && l.unmatchedPins.length > 0);
    return firstWithUnmatched?.unmatchedPins || [];
  }, [biometricSyncLogs]);

  const openNewDeviceForm = () => {
    setEditingDeviceId(null);
    setDevName('');
    setDevBrand('zkteco');
    setDevProtocol('zkteco_tcp');
    setDevSerial('');
    setDevHostOrUrl('');
    setDevPort('4370');
    setDevBranchId('all');
    setDevDeptId('');
    setDevAuthType('bearer');
    setDevAuthHeader('X-API-Key');
    setDevUsername('');
    setDevCredential('');
    setDevIsEnabled(true);
    setDevNotes('');
    setFormFeedback(null);
    setConfirmDelete(false);
    setViewMode('form');
  };

  const openDeviceForm = (dev: BiometricDeviceConfig) => {
    setEditingDeviceId(dev.id);
    setDevName(dev.name);
    setDevBrand(dev.brand);
    setDevProtocol(dev.protocol);
    setDevSerial(dev.serialNumber || '');
    setDevHostOrUrl(dev.hostOrUrl || '');
    setDevPort(String(dev.port || 4370));
    setDevBranchId(dev.branchId || 'all');
    setDevDeptId(dev.departmentId || '');
    setDevAuthType(dev.authType || 'bearer');
    setDevAuthHeader(dev.authHeaderName || 'X-API-Key');
    setDevUsername(dev.username || '');
    setDevCredential('');
    setDevIsEnabled(dev.isEnabled);
    setDevNotes(dev.notes || '');
    setFormFeedback(null);
    setConfirmDelete(false);
    setViewMode('form');
  };

  const handleSaveDevice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!devName.trim()) return;

    const branchObj = branches.find(b => b.id === devBranchId);
    const branchName =
      devBranchId === 'all' || !devBranchId
        ? isAr
          ? 'جميع الفروع'
          : 'All Branches'
        : isAr
        ? branchObj?.nameAr || ''
        : branchObj?.nameEn || branchObj?.nameAr || '';

    const payload = {
      name: devName.trim(),
      brand: devBrand,
      protocol: devProtocol,
      serialNumber: devSerial.trim() || undefined,
      hostOrUrl: devHostOrUrl.trim() || undefined,
      port: Number(devPort) || 4370,
      authType: devAuthType,
      authHeaderName: devAuthHeader.trim() || undefined,
      username: devUsername.trim() || undefined,
      credential: devCredential.trim() || undefined,
      branchId: devBranchId || 'all',
      branchName,
      departmentId: devDeptId || undefined,
      isPrimary: editingDevice ? editingDevice.isPrimary : biometricDevices.length === 0,
      isEnabled: devIsEnabled,
      notes: devNotes.trim() || undefined
    };

    if (editingDevice) {
      updateBiometricDevice(editingDevice.id, payload);
      setFormFeedback({
        ok: true,
        text: isAr ? 'تم حفظ التعديلات بنجاح.' : 'Device changes saved.'
      });
    } else {
      addBiometricDevice(payload);
      setViewMode('list');
      setActionBanner({
        ok: true,
        text: isAr ? `تمت إضافة جهاز "${payload.name}" بنجاح.` : `Device "${payload.name}" added.`
      });
    }
  };

  const handleTestConnection = async () => {
    setIsTestingConnection(true);
    setFormFeedback(null);
    try {
      const resp = await fetch('/api/hr/biometric/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingDevice?.id,
          name: devName.trim() || 'Device',
          protocol: devProtocol,
          serialNumber: devSerial.trim() || undefined,
          hostOrUrl: devHostOrUrl.trim() || undefined,
          port: Number(devPort) || 4370,
          authType: devAuthType,
          authHeaderName: devAuthHeader.trim() || undefined,
          username: devUsername.trim() || undefined,
          credential: devCredential.trim() || undefined,
          branchId: devBranchId
        })
      });
      const data = await resp.json().catch(() => null);
      const ok = Boolean(resp.ok && data?.ok);
      const text = ok
        ? String(data.message || (isAr ? 'تم الاتصال بنجاح' : 'Connected successfully'))
        : String(data?.error || (isAr ? 'تعذر الاتصال بالجهاز' : 'Connection failed'));

      setFormFeedback({ ok, text });
      if (editingDevice?.id) {
        updateBiometricDevice(editingDevice.id, {
          lastSyncStatus: ok ? 'success' : 'error',
          lastSyncMessage: text
        });
      }
    } catch (err) {
      setFormFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Network error'
      });
    } finally {
      setIsTestingConnection(false);
    }
  };

  const handleRunSync = async (deviceId?: string) => {
    const res = await syncBiometricDevicesNow({
      deviceId,
      fromDate: syncFromDate || undefined,
      toDate: syncToDate || undefined,
      trigger: 'manual'
    });
    if (viewMode === 'form') {
      setFormFeedback({ ok: res.ok, text: res.message });
    } else {
      setActionBanner({ ok: res.ok, text: res.message });
    }
  };

  const handleDeleteCurrentDevice = () => {
    if (!editingDevice) return;
    const deletedName = editingDevice.name;
    deleteBiometricDevice(editingDevice.id);
    setConfirmDelete(false);
    setEditingDeviceId(null);
    setViewMode('list');
    setActionBanner({
      ok: true,
      text: isAr ? `تم حذف الجهاز "${deletedName}".` : `Device "${deletedName}" deleted.`
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawText = String(reader.result || '');
      const firstDev = biometricDevices[0];
      const punches = parseBiometricAttlogText(rawText, {
        deviceId: firstDev?.id,
        deviceName: firstDev?.name || file.name,
        serialNumber: firstDev?.serialNumber,
        branchId: firstDev?.branchId
      });
      const out = importBiometricPunches(punches, {
        deviceName: file.name,
        trigger: 'file_import',
        branchName: firstDev?.branchName
      });
      setActionBanner({
        ok: out.punchesCount > 0,
        text: out.message
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveEmployeePin = (empId: string, val: string) => {
    updateEmployee(empId, { biometricUserId: val.trim() || undefined });
    setSavedPinEmpId(empId);
    setTimeout(() => setSavedPinEmpId(prev => (prev === empId ? null : prev)), 1500);
  };

  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  // =========================================================================
  // VIEW 1: DEVICE DOCUMENT FORM (Click row or Add Device -> Edit/Test/Sync/Delete)
  // =========================================================================
  if (viewMode === 'form') {
    return (
      <div className="space-y-4">
        <form
          onSubmit={handleSaveDevice}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
        >
          {/* DocType Header Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                <BackIcon className="w-3.5 h-3.5" />
                <span>{isAr ? 'أجهزة البصمة' : 'Biometric Devices'}</span>
              </button>
              <span className="text-slate-300 dark:text-slate-600">/</span>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {editingDevice ? editingDevice.name : isAr ? 'جهاز بصمة جديد' : 'New Biometric Device'}
              </h3>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  devIsEnabled
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {devIsEnabled ? (isAr ? 'مفعل' : 'Active') : isAr ? 'معطل' : 'Disabled'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {editingDevice && (
                <>
                  <button
                    type="button"
                    disabled={isTestingConnection}
                    onClick={() => void handleTestConnection()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <Activity className={`w-3.5 h-3.5 ${isTestingConnection ? 'animate-pulse text-indigo-600' : ''}`} />
                    <span>{isAr ? 'اختبار الاتصال' : 'Test Connection'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBiometricSyncing || !devIsEnabled}
                    onClick={() => void handleRunSync(editingDevice.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isBiometricSyncing ? 'animate-spin' : ''}`} />
                    <span>{isAr ? 'سحب الآن' : 'Sync Now'}</span>
                  </button>

                  {confirmDelete ? (
                    <div className="inline-flex items-center gap-1 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg px-2 py-1">
                      <button
                        type="button"
                        onClick={handleDeleteCurrentDevice}
                        className="px-2 py-0.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-md"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-2 py-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  )}
                </>
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isAr ? 'حفظ' : 'Save'}</span>
              </button>
            </div>
          </div>

          {/* DocType Form Body */}
          <div className="p-6 space-y-5 text-xs">
            {formFeedback && (
              <div
                className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border ${
                  formFeedback.ok
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  {formFeedback.ok ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{formFeedback.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFormFeedback(null)}
                  className="p-0.5 opacity-70 hover:opacity-100"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'اسم الجهاز / الموقع *' : 'Device Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={devName}
                  onChange={e => setDevName(e.target.value)}
                  placeholder={isAr ? 'مثال: بصمة الاستقبال' : 'e.g. Main Reception Terminal'}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'نوع الجهاز (Brand)' : 'Brand'}
                </label>
                <select
                  value={devBrand}
                  onChange={e => setDevBrand(e.target.value as BiometricBrand)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="zkteco">ZKTeco</option>
                  <option value="hikvision">Hikvision</option>
                  <option value="biotime">ZKTeco BioTime / BioCloud</option>
                  <option value="suprema">Suprema</option>
                  <option value="anviz">Anviz</option>
                  <option value="generic">{isAr ? 'جهاز آخر / API' : 'Other / Custom'}</option>
                </select>
              </div>
            </div>

            {devProtocol !== 'adms_push' && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className={devProtocol === 'zkteco_tcp' ? 'md:col-span-2' : 'md:col-span-4'}>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {devProtocol === 'zkteco_tcp'
                      ? isAr
                        ? 'عنوان الـ IP (محلي أو Public IP / DDNS) *'
                        : 'Device IP Address (Local LAN or Public IP / DDNS) *'
                      : isAr
                      ? 'عنوان الجهاز أو رابط API *'
                      : 'Device IP or API URL *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={devHostOrUrl}
                    onChange={e => setDevHostOrUrl(e.target.value)}
                    dir="ltr"
                    placeholder={
                      devProtocol === 'zkteco_tcp'
                        ? '192.168.1.201 or 41.xx.xx.xx'
                        : devProtocol === 'hikvision_isapi'
                        ? 'http://192.168.1.64'
                        : 'https://biotime.example.com/api/transactions/'
                    }
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                  />
                </div>

                {devProtocol === 'zkteco_tcp' && (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        {isAr ? 'المنفذ (Port)' : 'Port'}
                      </label>
                      <input
                        type="number"
                        value={devPort}
                        onChange={e => setDevPort(e.target.value)}
                        dir="ltr"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        {isAr ? 'CommKey (اختياري)' : 'CommKey (Optional)'}
                      </label>
                      <input
                        type="password"
                        value={devCredential}
                        onChange={e => setDevCredential(e.target.value)}
                        placeholder={editingDevice?.maskedCredentialHint || '0'}
                        dir="ltr"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'بروتوكول الاتصال' : 'Protocol'}
                </label>
                <select
                  value={devProtocol}
                  onChange={e => setDevProtocol(e.target.value as BiometricProtocol)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="zkteco_tcp">ZKTeco TCP (IP / Port)</option>
                  <option value="hikvision_isapi">Hikvision ISAPI</option>
                  <option value="rest_api">REST API / BioTime</option>
                  <option value="adms_push">ADMS Cloud Push</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'الفرع المرتبط (اختياري)' : 'Branch (Optional)'}
                </label>
                <select
                  value={devBranchId}
                  onChange={e => setDevBranchId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="all">{isAr ? '— جميع الفروع —' : '— All Branches —'}</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.code} - {isAr ? b.nameAr : b.nameEn || b.nameAr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'القسم المرتبط (اختياري)' : 'Department (Optional)'}
                </label>
                <select
                  value={devDeptId}
                  onChange={e => setDevDeptId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="">{isAr ? '— جميع الأقسام —' : '— All Departments —'}</option>
                  {hrDepartments.map(d => (
                    <option key={d.id} value={d.id}>
                      {isAr ? d.nameAr : d.nameEn || d.nameAr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {(devProtocol === 'rest_api' || devProtocol === 'hikvision_isapi') && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isAr ? 'نوع المصادقة' : 'Auth Type'}
                  </label>
                  <select
                    value={devAuthType}
                    onChange={e => setDevAuthType(e.target.value as BiometricAuthType)}
                    className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="bearer">Bearer Token</option>
                    <option value="api_key">API Key Header</option>
                    <option value="basic">Basic Auth</option>
                    <option value="none">{isAr ? 'بدون' : 'None'}</option>
                  </select>
                </div>

                {devAuthType === 'basic' && (
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'اسم المستخدم' : 'Username'}
                    </label>
                    <input
                      type="text"
                      value={devUsername}
                      onChange={e => setDevUsername(e.target.value)}
                      dir="ltr"
                      className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                    />
                  </div>
                )}

                {devAuthType === 'api_key' && (
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'اسم الـ Header' : 'Header Name'}
                    </label>
                    <input
                      type="text"
                      value={devAuthHeader}
                      onChange={e => setDevAuthHeader(e.target.value)}
                      dir="ltr"
                      className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                    />
                  </div>
                )}

                {devAuthType !== 'none' && (
                  <div className={devAuthType === 'bearer' ? 'md:col-span-2' : ''}>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {isAr ? 'كلمة المرور / التوكن' : 'API Key / Password'}
                    </label>
                    <input
                      type="password"
                      value={devCredential}
                      onChange={e => setDevCredential(e.target.value)}
                      placeholder={editingDevice?.maskedCredentialHint || ''}
                      dir="ltr"
                      className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'الرقم التسلسلي (اختياري)' : 'Serial Number (Optional)'}
                  {devProtocol === 'adms_push' && ' *'}
                </label>
                <input
                  type="text"
                  required={devProtocol === 'adms_push'}
                  value={devSerial}
                  onChange={e => setDevSerial(e.target.value)}
                  dir="ltr"
                  placeholder="SN"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
                />
              </div>

              <label className="inline-flex items-center gap-2.5 py-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={devIsEnabled}
                  onChange={e => setDevIsEnabled(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                />
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {isAr ? 'تفعيل السحب من هذا الجهاز' : 'Device Enabled'}
                </span>
              </label>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: BIOMETRIC DEVICES LIST (Clickable rows, no row action icons)
  // =========================================================================
  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Fingerprint className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>{isAr ? 'أجهزة البصمة والحضور' : 'Biometric Devices'}</span>
              <span className="text-xs font-mono text-slate-400">({biometricDevices.length})</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isAr
                ? 'أضف أجهزة البصمة محلياً أو عبر Public IP، واضغط على أي جهاز للتعديل أو الاختبار أو الحذف.'
                : 'Add local or public-IP biometric devices and click any row to edit, test, sync, or delete.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".dat,.txt,.csv,.log"
              onChange={handleFileUpload}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => setShowSyncRules(v => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border rounded-lg transition-colors ${
                showSyncRules
                  ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{isAr ? 'قواعد السحب' : 'Sync Rules'}</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isAr ? 'استيراد ملف' : 'Import File'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleRunSync()}
              disabled={isBiometricSyncing || biometricDevices.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 disabled:opacity-50 border border-indigo-200 dark:border-indigo-800 rounded-lg transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isBiometricSyncing ? 'animate-spin' : ''}`} />
              <span>
                {isBiometricSyncing
                  ? isAr
                    ? 'جاري السحب...'
                    : 'Syncing...'
                  : isAr
                  ? 'سحب الحضور الآن'
                  : 'Sync All'}
              </span>
            </button>

            <button
              type="button"
              onClick={openNewDeviceForm}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'إضافة جهاز بصمة' : 'Add Device'}</span>
            </button>
          </div>
        </div>

        {/* Collapsible Sync Rules */}
        {showSyncRules && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg">
              <div>
                <div className="font-semibold text-slate-800 dark:text-slate-100">
                  {isAr ? 'السحب التلقائي' : 'Auto Sync'}
                </div>
                <div className="text-[11px] text-slate-500">
                  {biometricSettings.autoSyncEnabled
                    ? isAr
                      ? `كل ${biometricSettings.syncIntervalMinutes} د`
                      : `Every ${biometricSettings.syncIntervalMinutes}m`
                    : isAr
                    ? 'يدوي'
                    : 'Manual'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={biometricSettings.syncIntervalMinutes}
                  onChange={e =>
                    updateBiometricSettings({ syncIntervalMinutes: Number(e.target.value) || 15 })
                  }
                  className="px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md font-mono text-xs"
                >
                  <option value={1}>1m</option>
                  <option value={5}>5m</option>
                  <option value={15}>15m</option>
                  <option value={30}>30m</option>
                  <option value={60}>60m</option>
                </select>
                <input
                  type="checkbox"
                  checked={biometricSettings.autoSyncEnabled}
                  onChange={() =>
                    updateBiometricSettings({ autoSyncEnabled: !biometricSettings.autoSyncEnabled })
                  }
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {isAr ? 'آلية البصمات' : 'Pairing Mode'}
              </label>
              <select
                value={biometricSettings.punchMode}
                onChange={e =>
                  updateBiometricSettings({ punchMode: e.target.value as BiometricPunchMode })
                }
                className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="first_in_last_out">
                  {isAr ? 'أول بصمة حضور وآخرها انصراف' : 'First In / Last Out'}
                </option>
                <option value="check_in_out_code">
                  {isAr ? 'حسب حالة الدخول/الخروج' : 'By Device State'}
                </option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {isAr ? 'سماحية التأخير (د)' : 'Grace Late (min)'}
              </label>
              <input
                type="number"
                min={0}
                max={120}
                value={biometricSettings.graceLateMinutes}
                onChange={e =>
                  updateBiometricSettings({
                    graceLateMinutes: Math.max(0, Number(e.target.value) || 0)
                  })
                }
                className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {isAr ? 'منع التكرار (د)' : 'Min Gap (min)'}
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={biometricSettings.minPunchGapMinutes}
                onChange={e =>
                  updateBiometricSettings({
                    minPunchGapMinutes: Math.max(0, Number(e.target.value) || 0)
                  })
                }
                className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {isAr ? 'نطاق تاريخ السحب' : 'Date Range'}
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="date"
                  value={syncFromDate}
                  onChange={e => setSyncFromDate(e.target.value)}
                  className="w-1/2 px-1.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-[11px]"
                />
                <input
                  type="date"
                  value={syncToDate}
                  onChange={e => setSyncToDate(e.target.value)}
                  className="w-1/2 px-1.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-[11px]"
                />
              </div>
            </div>
          </div>
        )}

        {actionBanner && (
          <div
            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs border ${
              actionBanner.ok
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {actionBanner.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>{actionBanner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionBanner(null)}
              className="p-0.5 opacity-70 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Clickable DocType Table (Zero per-row action buttons) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
              <tr>
                <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'اسم الجهاز' : 'Device'}</th>
                <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'العنوان / IP' : 'Endpoint / IP'}</th>
                <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'الفرع' : 'Branch'}</th>
                <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'آخر مزامنة' : 'Last Sync'}</th>
                <th className="py-2.5 px-4 text-end font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {biometricDevices.map(dev => (
                <tr
                  key={dev.id}
                  onClick={() => openDeviceForm(dev)}
                  className="cursor-pointer hover:bg-indigo-50/50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="font-semibold text-indigo-700 dark:text-indigo-400">{dev.name}</div>
                    <div className="text-[11px] text-slate-400 uppercase">{dev.brand}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-700 dark:text-slate-300" dir="ltr">
                    {dev.hostOrUrl
                      ? `${dev.hostOrUrl}${dev.protocol === 'zkteco_tcp' && dev.port ? `:${dev.port}` : ''}`
                      : dev.serialNumber
                      ? `SN: ${dev.serialNumber}`
                      : '—'}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                    {dev.branchName || (isAr ? 'جميع الفروع' : 'All Branches')}
                  </td>
                  <td className="py-3 px-4 text-[11px] text-slate-500">
                    {dev.lastSyncAt ? (
                      <span className="font-mono tabular-nums">
                        {new Date(dev.lastSyncAt).toLocaleString(isAr ? 'ar-EG' : 'en-US')}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-3 px-4 text-end">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        !dev.isEnabled
                          ? 'text-slate-400'
                          : dev.lastSyncStatus === 'error'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {!dev.isEnabled ? (
                        <Clock className="w-3.5 h-3.5" />
                      ) : dev.lastSyncStatus === 'error' ? (
                        <XCircle className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {!dev.isEnabled
                          ? isAr
                            ? 'معطل'
                            : 'Disabled'
                          : dev.lastSyncStatus === 'error'
                          ? isAr
                            ? 'خطأ'
                            : 'Error'
                          : isAr
                          ? 'مفعل'
                          : 'Active'}
                      </span>
                    </span>
                  </td>
                </tr>
              ))}
              {biometricDevices.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    {isAr
                      ? 'لا توجد أجهزة بصمة مسجلة بعد. اضغط "إضافة جهاز بصمة" لإضافة جهازك الأول.'
                      : 'No biometric devices yet. Click "Add Device" to get started.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Split: Employee Biometric PIN Mapping + Sync Log */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'ربط أرقام البصمة بالموظفين (Biometric PIN)' : 'Employee Biometric ID Mapping'}
              </h4>
              <p className="text-[11px] text-slate-500">
                {isAr
                  ? 'ضع رقم الموظف المسجل على جهاز البصمة لمطابقة البصمات تلقائياً.'
                  : 'Assign each employee terminal PIN for punch matching.'}
              </p>
            </div>
            <div className="relative w-52">
              <Search
                className={`w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 text-slate-400 ${
                  isAr ? 'right-2.5' : 'left-2.5'
                }`}
              />
              <input
                type="text"
                value={pinSearch}
                onChange={e => setPinSearch(e.target.value)}
                placeholder={isAr ? 'بحث بالاسم أو الرقم...' : 'Filter employees...'}
                className={`w-full py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg ${
                  isAr ? 'pr-8 pl-2.5' : 'pl-8 pr-2.5'
                }`}
              />
            </div>
          </div>

          {latestUnmatchedPins.length > 0 && (
            <div className="px-4 py-2 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isAr ? 'أرقام بصمة غير مربوطة بموظف:' : 'Unmapped PINs:'}{' '}
                <span className="font-mono font-bold">{latestUnmatchedPins.join(', ')}</span>
              </span>
            </div>
          )}

          <div className="overflow-x-auto max-h-80">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 sticky top-0">
                <tr>
                  <th className="py-2 px-3 text-start font-semibold">{isAr ? 'الموظف' : 'Employee'}</th>
                  <th className="py-2 px-3 text-start font-semibold">{isAr ? 'الفرع / القسم' : 'Branch / Dept'}</th>
                  <th className="py-2 px-3 text-start font-semibold">{isAr ? 'الكود' : 'Code'}</th>
                  <th className="py-2 px-3 text-start font-semibold w-36">{isAr ? 'رقم البصمة (PIN)' : 'PIN'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredMappingEmployees.map(emp => {
                  const currentVal =
                    pinDrafts[emp.id] !== undefined ? pinDrafts[emp.id] : emp.biometricUserId || '';
                  return (
                    <tr key={emp.id}>
                      <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">{emp.name}</td>
                      <td className="py-2 px-3 text-slate-500 dark:text-slate-400">
                        {emp.branchName ? `${emp.branchName} · ` : ''}
                        {emp.department}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-500">{emp.employeeCode || '—'}</td>
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={currentVal}
                            onChange={e =>
                              setPinDrafts(prev => ({ ...prev, [emp.id]: e.target.value }))
                            }
                            onBlur={() => handleSaveEmployeePin(emp.id, currentVal)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSaveEmployeePin(emp.id, currentVal);
                              }
                            }}
                            placeholder="PIN"
                            dir="ltr"
                            className="w-24 px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-mono text-slate-900 dark:text-white"
                          />
                          {savedPinEmpId === emp.id && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'سجل عمليات السحب' : 'Sync Log'}
              </h4>
              <p className="text-[11px] text-slate-500">
                {isAr ? 'آخر عمليات سحب البصمات والحضور' : 'Recent biometric sync history'}
              </p>
            </div>
            {biometricSyncLogs.length > 0 && (
              <button
                type="button"
                onClick={clearBiometricSyncLogs}
                className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {isAr ? 'مسح السجل' : 'Clear'}
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/60 overflow-y-auto max-h-80">
            {biometricSyncLogs.map(log => (
              <div key={log.id} className="p-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
                    {log.status === 'success' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : log.status === 'partial' ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    )}
                    <span className="truncate">{log.deviceName}</span>
                  </div>
                  <span className="text-[10px] font-mono tabular-nums text-slate-400 shrink-0">
                    {new Date(log.timestamp).toLocaleTimeString(isAr ? 'ar-EG' : 'en-US', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300">{log.message}</div>
              </div>
            ))}
            {biometricSyncLogs.length === 0 && (
              <div className="py-10 text-center text-xs text-slate-400">
                {isAr ? 'لا توجد عمليات سحب مسجلة بعد' : 'No sync operations logged yet'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
