import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CloudUpload,
  FolderOpen,
  Link2,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Unplug
} from 'lucide-react';
import { CloudSolutionBrandIcon, GoogleGLogo } from './CloudSolutionIcons';
import { useErp } from '../../context/ErpContext';
import { SystemSettings } from '../../types/erp';
import {
  CLOUD_SOLUTIONS_CATALOG,
  CloudBackupFileEntry,
  CloudIntegrationsStatusMap,
  CloudSolutionId,
  deleteIntegrationBackup,
  disconnectIntegration,
  downloadIntegrationBackup,
  fetchIntegrationsStatus,
  listIntegrationBackups,
  PermanentCloudProviderId,
  saveIntegrationConfig,
  testIntegrationConnection,
  uploadIntegrationBackup
} from '../../utils/cloudIntegrationsClient';
import {
  buildBackupFileName,
  deleteDriveBackup,
  downloadDriveBackup,
  DriveAuthError,
  DriveAuthState,
  DriveBackupFile,
  DriveScopeMissingError,
  getDriveAccessToken,
  listDriveBackups,
  sanitizeFilePrefix,
  sanitizeFolderName,
  signInWithGoogleDrive,
  signOutGoogleDrive,
  subscribeDriveAuth,
  uploadDriveBackup
} from '../../utils/googleDriveBackup';

interface CloudIntegrationsHubProps {
  draft: SystemSettings;
  setField: <K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) => void;
  canEdit: boolean;
  isAr: boolean;
  setNotice: (msg: string | null) => void;
  setErrorMsg: (msg: string | null) => void;
  inputClass: string;
  labelClass: string;
}

type RestoreTarget =
  | { source: 'permanent'; provider: PermanentCloudProviderId; file: CloudBackupFileEntry }
  | { source: 'google_drive'; file: DriveBackupFile };

type DeleteTarget =
  | { source: 'permanent'; provider: PermanentCloudProviderId; file: CloudBackupFileEntry }
  | { source: 'google_drive'; file: DriveBackupFile };

export const CloudIntegrationsHub: React.FC<CloudIntegrationsHubProps> = ({
  draft,
  setField,
  canEdit,
  isAr,
  setNotice,
  setErrorMsg,
  inputClass,
  labelClass
}) => {
  const { systemSettings, updateSystemSettings, getBackupDataJSON, importDataJSON } = useErp();

  const [selectedProvider, setSelectedProvider] = useState<CloudSolutionId>('server_vault');
  const [statusMap, setStatusMap] = useState<CloudIntegrationsStatusMap | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);

  // Per-provider editable forms (secrets are ALWAYS kept blank unless the user types a new secret)
  const [s3Form, setS3Form] = useState({
    endpoint: '',
    region: 'us-east-1',
    bucket: '',
    folder: 'erp-click-backups',
    accessKeyId: '',
    secretAccessKey: ''
  });
  const [webdavForm, setWebdavForm] = useState({
    url: '',
    username: '',
    password: '',
    folder: 'ERP_Click_Backups'
  });
  const [githubForm, setGithubForm] = useState({
    repo: '',
    branch: 'main',
    folder: 'erp-backups',
    token: ''
  });
  const [dropboxForm, setDropboxForm] = useState({
    folder: 'ERP Click Backups',
    mode: 'refresh_token' as 'refresh_token' | 'access_token',
    appKey: '',
    appSecret: '',
    refreshToken: '',
    accessToken: ''
  });
  const [webhookForm, setWebhookForm] = useState({
    url: '',
    authType: 'bearer' as 'none' | 'bearer' | 'header_key',
    headerName: 'X-API-Key',
    secretToken: ''
  });
  const [googleDriveForm, setGoogleDriveForm] = useState({
    folder: 'ERP Click Backups',
    clientId: '',
    clientSecret: '',
    refreshToken: ''
  });
  const [googleDriveAuthTab, setGoogleDriveAuthTab] = useState<'permanent' | 'google_oauth'>(
    'permanent'
  );

  // Backups & action states for permanent providers
  const [providerFiles, setProviderFiles] = useState<CloudBackupFileEntry[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [isUploadingNow, setIsUploadingNow] = useState(false);
  const [isUploadingAll, setIsUploadingAll] = useState(false);
  const [isActionBusy, setIsActionBusy] = useState(false);
  const [confirmDisconnectProvider, setConfirmDisconnectProvider] =
    useState<PermanentCloudProviderId | null>(null);
  const [confirmRestoreTarget, setConfirmRestoreTarget] = useState<RestoreTarget | null>(null);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<DeleteTarget | null>(null);

  // Google Drive optional browser OAuth state
  const [driveAuth, setDriveAuth] = useState<DriveAuthState>({
    user: null,
    hasToken: false,
    needsAuth: true
  });
  const [isDriveSigningIn, setIsDriveSigningIn] = useState(false);
  const [isDriveUploading, setIsDriveUploading] = useState(false);
  const [isDriveLoadingList, setIsDriveLoadingList] = useState(false);
  const [driveBackups, setDriveBackups] = useState<DriveBackupFile[]>([]);

  const isPermanentId = (val: string): val is PermanentCloudProviderId =>
    val === 'server_vault' ||
    val === 's3' ||
    val === 'webdav' ||
    val === 'github' ||
    val === 'dropbox' ||
    val === 'google_drive' ||
    val === 'webhook';

  const activeProviders: PermanentCloudProviderId[] = Array.isArray(draft.cloudEnabledProviders)
    ? draft.cloudEnabledProviders.filter(isPermanentId)
    : ['server_vault'];

  const syncFormsFromStatus = useCallback((providers: CloudIntegrationsStatusMap) => {
    setS3Form({
      endpoint: providers.s3?.config?.endpoint || '',
      region: providers.s3?.config?.region || 'us-east-1',
      bucket: providers.s3?.config?.bucket || '',
      folder: providers.s3?.config?.folder || 'erp-click-backups',
      accessKeyId: providers.s3?.config?.accessKeyId || '',
      secretAccessKey: ''
    });
    setWebdavForm({
      url: providers.webdav?.config?.url || '',
      username: providers.webdav?.config?.username || '',
      password: '',
      folder: providers.webdav?.config?.folder || 'ERP_Click_Backups'
    });
    setGithubForm({
      repo: providers.github?.config?.repo || '',
      branch: providers.github?.config?.branch || 'main',
      folder: providers.github?.config?.folder || 'erp-backups',
      token: ''
    });
    setDropboxForm({
      folder: providers.dropbox?.config?.folder || 'ERP Click Backups',
      mode:
        providers.dropbox?.config?.mode === 'access_token' ? 'access_token' : 'refresh_token',
      appKey: providers.dropbox?.config?.appKey || '',
      appSecret: '',
      refreshToken: '',
      accessToken: ''
    });
    const rawAuth = providers.webhook?.config?.authType;
    setWebhookForm({
      url: providers.webhook?.config?.url || '',
      authType: rawAuth === 'none' || rawAuth === 'header_key' ? rawAuth : 'bearer',
      headerName: providers.webhook?.config?.headerName || 'X-API-Key',
      secretToken: ''
    });
    const gdCfg = providers.google_drive?.config || {};
    setGoogleDriveForm({
      folder: gdCfg.folder || 'ERP Click Backups',
      clientId: gdCfg.clientId || '',
      clientSecret: '',
      refreshToken: ''
    });
    if (providers.google_drive?.connected) {
      setGoogleDriveAuthTab('permanent');
    } else if (getDriveAccessToken()) {
      setGoogleDriveAuthTab('google_oauth');
    }
  }, []);

  const refreshStatus = useCallback(
    async (alsoSyncForms = true) => {
      setIsLoadingStatus(true);
      try {
        const providers = await fetchIntegrationsStatus();
        setStatusMap(providers);
        if (alsoSyncForms) {
          syncFormsFromStatus(providers);
        }
        return providers;
      } catch (err) {
        setErrorMsg(
          isAr
            ? `تعذر تحميل حالة التكاملات السحابية: ${(err as Error).message}`
            : `Failed to load cloud integration status: ${(err as Error).message}`
        );
        return null;
      } finally {
        setIsLoadingStatus(false);
      }
    },
    [isAr, setErrorMsg, syncFormsFromStatus]
  );

  const loadPermanentBackups = useCallback(
    async (provider: PermanentCloudProviderId) => {
      if (provider === 'webhook') {
        setProviderFiles([]);
        return;
      }
      setIsLoadingFiles(true);
      try {
        const files = await listIntegrationBackups(provider);
        setProviderFiles(files);
      } catch (err) {
        setProviderFiles([]);
        setErrorMsg(
          isAr
            ? `تعذر جلب قائمة النسخ الاحتياطية: ${(err as Error).message}`
            : `Failed to load backups: ${(err as Error).message}`
        );
      } finally {
        setIsLoadingFiles(false);
      }
    },
    [isAr, setErrorMsg]
  );

  const loadDriveBackupsList = useCallback(
    async (explicitToken?: string, folderNameOverride?: string) => {
      const token = explicitToken || getDriveAccessToken();
      if (!token) return;
      setIsDriveLoadingList(true);
      try {
        const folder =
          folderNameOverride ??
          draft.googleDriveBackupFolderName ??
          systemSettings.googleDriveBackupFolderName;
        const result = await listDriveBackups(token, folder);
        setDriveBackups(result.files);
      } catch (err) {
        if (err instanceof DriveScopeMissingError) {
          setErrorMsg(
            isAr
              ? 'الحساب لا يملك صلاحية Google Drive. اضغط "Sign in with Google" وحدد مربع الصلاحية.'
              : 'Google Drive permission is missing. Sign in again and check the Drive permission box.'
          );
        } else if (err instanceof DriveAuthError) {
          setErrorMsg(
            isAr
              ? 'انتهت جلسة Google Drive المؤقتة. يرجى إعادة تسجيل الدخول.'
              : 'Google Drive session expired. Please sign in again.'
          );
        } else {
          setErrorMsg(
            isAr
              ? `تعذر تحميل نسخ Google Drive: ${(err as Error).message}`
              : `Failed to load Google Drive backups: ${(err as Error).message}`
          );
        }
      } finally {
        setIsDriveLoadingList(false);
      }
    },
    [
      draft.googleDriveBackupFolderName,
      isAr,
      setErrorMsg,
      systemSettings.googleDriveBackupFolderName
    ]
  );

  useEffect(() => {
    void refreshStatus(true);
  }, [refreshStatus]);

  useEffect(() => {
    const unsubscribe = subscribeDriveAuth(state => setDriveAuth(state));
    const onCloudUpdated = () => {
      void refreshStatus(false);
      if (selectedProvider !== 'webhook') {
        const st = statusMap?.[selectedProvider];
        if (selectedProvider === 'server_vault' || st?.connected) {
          void loadPermanentBackups(selectedProvider);
        }
      }
    };
    const onDriveUpdated = () => {
      if (getDriveAccessToken()) {
        void loadDriveBackupsList();
      }
    };
    window.addEventListener('erp-cloud-backup-updated', onCloudUpdated);
    window.addEventListener('erp-gdrive-backup-updated', onDriveUpdated);
    return () => {
      unsubscribe();
      window.removeEventListener('erp-cloud-backup-updated', onCloudUpdated);
      window.removeEventListener('erp-gdrive-backup-updated', onDriveUpdated);
    };
  }, [loadDriveBackupsList, loadPermanentBackups, refreshStatus, selectedProvider, statusMap]);

  useEffect(() => {
    setConfirmDisconnectProvider(null);
    const status = statusMap?.[selectedProvider];
    if (selectedProvider === 'google_drive') {
      if (googleDriveAuthTab === 'google_oauth') {
        if (driveAuth.hasToken) {
          void loadDriveBackupsList();
        }
      } else if (status?.connected) {
        void loadPermanentBackups('google_drive');
      } else {
        setProviderFiles([]);
      }
      return;
    }
    if (selectedProvider === 'server_vault' || status?.connected) {
      void loadPermanentBackups(selectedProvider);
    } else {
      setProviderFiles([]);
    }
  }, [
    selectedProvider,
    googleDriveAuthTab,
    driveAuth.hasToken,
    statusMap,
    loadPermanentBackups,
    loadDriveBackupsList
  ]);

  const buildPayloadForProvider = (provider: PermanentCloudProviderId): Record<string, unknown> => {
    if (provider === 's3') {
      const payload: Record<string, unknown> = {
        endpoint: s3Form.endpoint.trim(),
        region: s3Form.region.trim() || 'us-east-1',
        bucket: s3Form.bucket.trim(),
        folder: s3Form.folder.trim() || 'erp-click-backups',
        accessKeyId: s3Form.accessKeyId.trim()
      };
      if (s3Form.secretAccessKey.trim()) {
        payload.secretAccessKey = s3Form.secretAccessKey.trim();
      }
      return payload;
    }
    if (provider === 'webdav') {
      const payload: Record<string, unknown> = {
        url: webdavForm.url.trim(),
        username: webdavForm.username.trim(),
        folder: webdavForm.folder.trim() || 'ERP_Click_Backups'
      };
      if (webdavForm.password) {
        payload.password = webdavForm.password;
      }
      return payload;
    }
    if (provider === 'github') {
      const payload: Record<string, unknown> = {
        repo: githubForm.repo.trim(),
        branch: githubForm.branch.trim() || 'main',
        folder: githubForm.folder.trim() || 'erp-backups'
      };
      if (githubForm.token.trim()) {
        payload.token = githubForm.token.trim();
      }
      return payload;
    }
    if (provider === 'dropbox') {
      const payload: Record<string, unknown> = {
        folder: dropboxForm.folder.trim() || 'ERP Click Backups',
        appKey: dropboxForm.appKey.trim()
      };
      if (dropboxForm.appSecret.trim()) payload.appSecret = dropboxForm.appSecret.trim();
      if (dropboxForm.refreshToken.trim()) payload.refreshToken = dropboxForm.refreshToken.trim();
      if (dropboxForm.accessToken.trim()) payload.accessToken = dropboxForm.accessToken.trim();
      return payload;
    }
    if (provider === 'google_drive') {
      const payload: Record<string, unknown> = {
        authMode: 'refresh_token',
        folder: googleDriveForm.folder.trim() || 'ERP Click Backups',
        clientId: googleDriveForm.clientId.trim()
      };
      if (googleDriveForm.clientSecret.trim()) {
        payload.clientSecret = googleDriveForm.clientSecret.trim();
      }
      if (googleDriveForm.refreshToken.trim()) {
        payload.refreshToken = googleDriveForm.refreshToken.trim();
      }
      return payload;
    }
    if (provider === 'webhook') {
      const payload: Record<string, unknown> = {
        url: webhookForm.url.trim(),
        authType: webhookForm.authType,
        headerName: webhookForm.headerName.trim() || 'X-API-Key'
      };
      if (webhookForm.secretToken.trim()) {
        payload.secretToken = webhookForm.secretToken.trim();
      }
      return payload;
    }
    return {};
  };

  const showTempNotice = (msg: string) => {
    setErrorMsg(null);
    setNotice(msg);
    setTimeout(() => setNotice(null), 4500);
  };

  const handleToggleAutoProvider = (solutionId: CloudSolutionId) => {
    if (!canEdit) return;
    const exists =
      activeProviders.includes(solutionId) ||
      (solutionId === 'google_drive' && Boolean(draft.googleDriveAutoBackupEnabled));
    const nextList = exists
      ? activeProviders.filter(id => id !== solutionId)
      : [...activeProviders, solutionId];

    if (solutionId === 'google_drive') {
      const nextVal = !exists;
      setField('googleDriveAutoBackupEnabled', nextVal);
      setField('cloudEnabledProviders', nextList);
      updateSystemSettings({
        ...draft,
        googleDriveAutoBackupEnabled: nextVal,
        cloudEnabledProviders: nextList
      });
      return;
    }

    setField('cloudEnabledProviders', nextList);
    updateSystemSettings({ ...draft, cloudEnabledProviders: nextList });
  };

  const handleSavePermanentConfig = async (provider: PermanentCloudProviderId) => {
    if (!canEdit) return;
    setIsSavingConfig(true);
    setErrorMsg(null);
    try {
      const payload = buildPayloadForProvider(provider);
      const nextProviders = await saveIntegrationConfig(provider, payload);
      setStatusMap(nextProviders);
      syncFormsFromStatus(nextProviders);

      // Auto-enable this solution in scheduled auto-backups once connected
      if (nextProviders[provider]?.connected && !activeProviders.includes(provider)) {
        const nextEnabled = [...activeProviders, provider];
        setField('cloudEnabledProviders', nextEnabled);
        updateSystemSettings({ ...draft, cloudEnabledProviders: nextEnabled });
      }

      showTempNotice(
        isAr
          ? 'تم حفظ الربط الدائم على السيرفر بنجاح. سيبقى التكامل مفتوحاً باستمرار بدون انتهاء جلسة.'
          : 'Permanent integration saved on server. It will stay connected across reloads.'
      );
      if (nextProviders[provider]?.connected && provider !== 'webhook') {
        await loadPermanentBackups(provider);
      }
    } catch (err) {
      setErrorMsg(
        isAr
          ? `تعذر حفظ إعدادات التكامل: ${(err as Error).message}`
          : `Failed to save integration settings: ${(err as Error).message}`
      );
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handleTestPermanentConnection = async (provider: PermanentCloudProviderId) => {
    setIsTesting(true);
    setErrorMsg(null);
    try {
      const payload = provider === 'server_vault' ? undefined : buildPayloadForProvider(provider);
      const res = await testIntegrationConnection(provider, payload);
      if (res.providers) {
        setStatusMap(res.providers);
      }
      showTempNotice(
        isAr
          ? `نجح الاتصال الدائم: ${res.message}`
          : `Connection verified: ${res.message}`
      );
    } catch (err) {
      setErrorMsg(
        isAr
          ? `فشل اختبار الاتصال: ${(err as Error).message}`
          : `Connection test failed: ${(err as Error).message}`
      );
    } finally {
      setIsTesting(false);
    }
  };

  const handleDisconnectPermanent = async (provider: PermanentCloudProviderId) => {
    if (!canEdit || provider === 'server_vault') return;
    setIsActionBusy(true);
    setErrorMsg(null);
    try {
      const nextProviders = await disconnectIntegration(provider);
      setStatusMap(nextProviders);
      syncFormsFromStatus(nextProviders);
      setProviderFiles([]);
      setConfirmDisconnectProvider(null);
      const nextEnabled = activeProviders.filter(id => id !== provider);
      const safeEnabled: PermanentCloudProviderId[] =
        nextEnabled.length > 0 ? nextEnabled : ['server_vault'];
      setField('cloudEnabledProviders', safeEnabled);
      updateSystemSettings({ ...draft, cloudEnabledProviders: safeEnabled });
      showTempNotice(
        isAr ? 'تم فصل التكامل وحذف بيانات الربط من السيرفر.' : 'Integration disconnected.'
      );
    } catch (err) {
      setErrorMsg(
        isAr
          ? `تعذر فصل التكامل: ${(err as Error).message}`
          : `Failed to disconnect integration: ${(err as Error).message}`
      );
    } finally {
      setIsActionBusy(false);
    }
  };

  const handleUploadPermanentNow = async (provider: PermanentCloudProviderId) => {
    setIsUploadingNow(true);
    setErrorMsg(null);
    try {
      const fileName = buildBackupFileName(draft.cloudBackupFilePrefix || 'erp_click_backup');
      const jsonContent = getBackupDataJSON();
      await uploadIntegrationBackup(provider, fileName, jsonContent, 25);

      const nowIso = new Date().toISOString();
      updateSystemSettings({
        ...draft,
        cloudLastBackupAt: nowIso,
        cloudLastBackupFileName: fileName,
        cloudLastBackupProvider: provider
      });

      const meta = CLOUD_SOLUTIONS_CATALOG.find(c => c.id === provider);
      showTempNotice(
        isAr
          ? `تم حفظ النسخة "${fileName}" في ${meta?.nameAr || provider}.`
          : `Saved backup "${fileName}" to ${meta?.nameEn || provider}.`
      );
      await refreshStatus(false);
      if (provider !== 'webhook') {
        await loadPermanentBackups(provider);
      }
    } catch (err) {
      setErrorMsg(
        isAr
          ? `فشل رفع النسخة الاحتياطية: ${(err as Error).message}`
          : `Backup upload failed: ${(err as Error).message}`
      );
    } finally {
      setIsUploadingNow(false);
    }
  };

  const handleBackupAllConnected = async () => {
    setIsUploadingAll(true);
    setErrorMsg(null);
    try {
      const jsonContent = getBackupDataJSON();
      const fileName = buildBackupFileName(draft.cloudBackupFilePrefix || 'erp_click_backup');
      const targets: PermanentCloudProviderId[] = activeProviders.filter(
        p => p === 'server_vault' || Boolean(statusMap?.[p]?.connected)
      );
      if (targets.length === 0) targets.push('server_vault');

      const succeededNames: string[] = [];
      const errors: string[] = [];

      for (const provider of targets) {
        const meta = CLOUD_SOLUTIONS_CATALOG.find(c => c.id === provider);
        try {
          await uploadIntegrationBackup(provider, fileName, jsonContent, 25);
          succeededNames.push(isAr ? meta?.nameAr || provider : meta?.nameEn || provider);
        } catch (err) {
          errors.push(`${isAr ? meta?.nameAr : meta?.nameEn}: ${(err as Error).message}`);
        }
      }

      const driveToken = getDriveAccessToken();
      const handledGooglePermanent = targets.includes('google_drive');
      if (!handledGooglePermanent && draft.googleDriveAutoBackupEnabled && driveToken) {
        try {
          const folder = sanitizeFolderName(draft.googleDriveBackupFolderName);
          await uploadDriveBackup(driveToken, folder, fileName, jsonContent);
          succeededNames.push('Google Drive');
          updateSystemSettings({
            ...draft,
            googleDriveLastBackupAt: new Date().toISOString(),
            googleDriveLastBackupFileName: fileName,
            cloudLastBackupAt: new Date().toISOString(),
            cloudLastBackupFileName: fileName,
            cloudLastBackupProvider: targets[0]
          });
        } catch (err) {
          errors.push(`Google Drive: ${(err as Error).message}`);
        }
      } else {
        updateSystemSettings({
          ...draft,
          cloudLastBackupAt: new Date().toISOString(),
          cloudLastBackupFileName: fileName,
          cloudLastBackupProvider: targets[0]
        });
      }

      await refreshStatus(false);
      if (selectedProvider === 'google_drive') {
        if (googleDriveAuthTab === 'google_oauth' && driveToken) {
          await loadDriveBackupsList(driveToken);
        } else if (statusMap?.google_drive?.connected) {
          await loadPermanentBackups('google_drive');
        }
      } else if (selectedProvider !== 'webhook') {
        await loadPermanentBackups(selectedProvider);
      }

      if (succeededNames.length > 0) {
        showTempNotice(
          isAr
            ? `تم النسخ الاحتياطي بنجاح (${succeededNames.join(' ، ')}).`
            : `Backup synced successfully to: ${succeededNames.join(', ')}.`
        );
      }
      if (errors.length > 0) {
        setErrorMsg(
          isAr
            ? `تعذر الرفع إلى بعض الحلول: ${errors.join(' | ')}`
            : `Some providers returned errors: ${errors.join(' | ')}`
        );
      }
    } finally {
      setIsUploadingAll(false);
    }
  };

  // Google Drive actions
  const handleGoogleDriveSignIn = async (loginHint?: string) => {
    setIsDriveSigningIn(true);
    setErrorMsg(null);
    try {
      const { user } = await signInWithGoogleDrive(loginHint);
      showTempNotice(
        isAr
          ? `تم ربط حساب Google Drive بنجاح (${user.email || user.displayName || 'Google'}).`
          : `Connected to Google Drive (${user.email || user.displayName || 'Google'}).`
      );
    } catch (err: unknown) {
      if (err instanceof DriveScopeMissingError) {
        setErrorMsg(
          isAr
            ? 'لم يتم تحديد صلاحية Google Drive في نافذة Google. اضغط "Sign in with Google" وحدد مربع الصلاحية.'
            : 'Google Drive permission was not checked. Click "Sign in with Google" and grant Drive access.'
        );
      } else {
        const errCode = (err as { code?: string } | null)?.code;
        if (errCode !== 'auth/popup-closed-by-user') {
          const errMessage = err instanceof Error ? err.message : '';
          setErrorMsg(
            isAr
              ? `تعذر ربط حساب Google Drive: ${errMessage || 'خطأ غير متوقع'}`
              : `Google Drive sign-in failed: ${errMessage || 'Unexpected error'}`
          );
        }
      }
    } finally {
      setIsDriveSigningIn(false);
    }
  };

  const handleGoogleDriveSignOut = async () => {
    await signOutGoogleDrive();
    setDriveBackups([]);
    showTempNotice(isAr ? 'تم فصل حساب Google Drive.' : 'Disconnected from Google Drive.');
  };

  const handleSaveDriveConfig = () => {
    if (!canEdit) return;
    const nextSettings: SystemSettings = {
      ...draft,
      googleDriveBackupFolderName: sanitizeFolderName(draft.googleDriveBackupFolderName),
      googleDriveFilePrefix: sanitizeFilePrefix(draft.googleDriveFilePrefix)
    };
    updateSystemSettings(nextSettings);
    showTempNotice(
      isAr ? 'تم حفظ إعدادات Google Drive.' : 'Google Drive settings saved.'
    );
    if (getDriveAccessToken()) {
      void loadDriveBackupsList(undefined, nextSettings.googleDriveBackupFolderName);
    }
  };

  const handleUploadDriveNow = async () => {
    const token = getDriveAccessToken();
    if (!token) {
      setErrorMsg(
        isAr
          ? 'يرجى تسجيل الدخول بحساب Google أولاً لرفع النسخة إلى Drive.'
          : 'Please sign in with Google first to upload to Drive.'
      );
      return;
    }
    setIsDriveUploading(true);
    setErrorMsg(null);
    try {
      const folderName = sanitizeFolderName(draft.googleDriveBackupFolderName);
      const fileName = buildBackupFileName(draft.googleDriveFilePrefix);
      await uploadDriveBackup(token, folderName, fileName, getBackupDataJSON());
      updateSystemSettings({
        ...draft,
        googleDriveBackupFolderName: folderName,
        googleDriveFilePrefix: sanitizeFilePrefix(draft.googleDriveFilePrefix),
        googleDriveLastBackupAt: new Date().toISOString(),
        googleDriveLastBackupFileName: fileName
      });
      showTempNotice(
        isAr
          ? `تم رفع النسخة "${fileName}" إلى Google Drive.`
          : `Uploaded "${fileName}" to Google Drive.`
      );
      await loadDriveBackupsList(token, folderName);
    } catch (err) {
      setErrorMsg(
        isAr
          ? `فشل الرفع إلى Google Drive: ${(err as Error).message}`
          : `Failed to upload to Google Drive: ${(err as Error).message}`
      );
    } finally {
      setIsDriveUploading(false);
    }
  };

  // Shared Download / Restore / Delete handlers
  const handleDownloadFile = async (
    target:
      | { source: 'permanent'; provider: PermanentCloudProviderId; file: CloudBackupFileEntry }
      | { source: 'google_drive'; file: DriveBackupFile }
  ) => {
    setIsActionBusy(true);
    setErrorMsg(null);
    try {
      let content = '';
      if (target.source === 'permanent') {
        content = await downloadIntegrationBackup(target.provider, target.file.id);
      } else {
        const token = getDriveAccessToken();
        if (!token) throw new DriveAuthError();
        content = await downloadDriveBackup(token, target.file.id);
      }
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(content);
      const anchor = document.createElement('a');
      anchor.setAttribute('href', dataStr);
      anchor.setAttribute(
        'download',
        target.file.name.endsWith('.json') ? target.file.name : `${target.file.name}.json`
      );
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch (err) {
      setErrorMsg(
        isAr
          ? `تعذر تنزيل الملف: ${(err as Error).message}`
          : `Download failed: ${(err as Error).message}`
      );
    } finally {
      setIsActionBusy(false);
    }
  };

  const handleConfirmRestore = async () => {
    if (!confirmRestoreTarget) return;
    setIsActionBusy(true);
    setErrorMsg(null);
    try {
      let content = '';
      if (confirmRestoreTarget.source === 'permanent') {
        content = await downloadIntegrationBackup(
          confirmRestoreTarget.provider,
          confirmRestoreTarget.file.id
        );
      } else {
        const token = getDriveAccessToken();
        if (!token) throw new DriveAuthError();
        content = await downloadDriveBackup(token, confirmRestoreTarget.file.id);
      }
      const ok = importDataJSON(content);
      if (ok) {
        showTempNotice(
          isAr
            ? `تمت استعادة النسخة الاحتياطية "${confirmRestoreTarget.file.name}" بنجاح.`
            : `Restored backup "${confirmRestoreTarget.file.name}" successfully.`
        );
      } else {
        setErrorMsg(
          isAr ? 'محتوى ملف النسخة الاحتياطية غير صالح.' : 'Backup file content is invalid.'
        );
      }
    } catch (err) {
      setErrorMsg(
        isAr
          ? `فشلت استعادة النسخة: ${(err as Error).message}`
          : `Restore failed: ${(err as Error).message}`
      );
    } finally {
      setIsActionBusy(false);
      setConfirmRestoreTarget(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteTarget) return;
    setIsActionBusy(true);
    setErrorMsg(null);
    try {
      if (confirmDeleteTarget.source === 'permanent') {
        await deleteIntegrationBackup(confirmDeleteTarget.provider, confirmDeleteTarget.file.id);
        setProviderFiles(prev => prev.filter(f => f.id !== confirmDeleteTarget.file.id));
        await refreshStatus(false);
      } else {
        const token = getDriveAccessToken();
        if (!token) throw new DriveAuthError();
        await deleteDriveBackup(token, confirmDeleteTarget.file.id);
        setDriveBackups(prev => prev.filter(f => f.id !== confirmDeleteTarget.file.id));
      }
      showTempNotice(
        isAr
          ? `تم حذف النسخة "${confirmDeleteTarget.file.name}".`
          : `Deleted backup "${confirmDeleteTarget.file.name}".`
      );
    } catch (err) {
      setErrorMsg(
        isAr ? `تعذر حذف الملف: ${(err as Error).message}` : `Delete failed: ${(err as Error).message}`
      );
    } finally {
      setIsActionBusy(false);
      setConfirmDeleteTarget(null);
    }
  };

  const formatBytes = (sizeVal?: number | string) => {
    const bytes = Number(sizeVal || 0);
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getSolutionConnectionState = (id: CloudSolutionId) => {
    const st = statusMap?.[id];
    if (id === 'google_drive') {
      const permanentConnected = Boolean(st?.connected);
      const browserConnected = Boolean(driveAuth.hasToken && driveAuth.user);
      return {
        connected: permanentConnected || browserConnected,
        alwaysOn: permanentConnected,
        enabledInAuto:
          activeProviders.includes('google_drive') || Boolean(draft.googleDriveAutoBackupEnabled),
        hasSecret: Boolean(st?.hasSecret),
        maskedHint: st?.maskedHint,
        backupsCount: st?.backupsCount
      };
    }
    return {
      connected: id === 'server_vault' ? true : Boolean(st?.connected),
      alwaysOn: true,
      enabledInAuto: activeProviders.includes(id),
      hasSecret: Boolean(st?.hasSecret),
      maskedHint: st?.maskedHint,
      backupsCount: st?.backupsCount
    };
  };

  const selectedMeta = CLOUD_SOLUTIONS_CATALOG.find(s => s.id === selectedProvider)!;
  const selectedPermanentStatus = statusMap?.[selectedProvider];
  const selectedIsPermanentConnected =
    selectedProvider === 'server_vault' || Boolean(selectedPermanentStatus?.connected);
  const showPermanentControlsForSelected =
    selectedProvider !== 'google_drive' || googleDriveAuthTab === 'permanent';

  const connectedPermanentCount = CLOUD_SOLUTIONS_CATALOG.filter(c => {
    return c.id === 'server_vault' || Boolean(statusMap?.[c.id]?.connected);
  }).length;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
      {/* Header + Master Sync All */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <Link2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr
                  ? 'مركز التكاملات الدائمة والنسخ الاحتياطي السحابي'
                  : 'Always-On Integrations & Cloud Backup Hub'}
              </h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-3 h-3" />
                {isAr
                  ? `${connectedPermanentCount} حلول دائمة مفتوحة على طول`
                  : `${connectedPermanentCount} Always-On Connected`}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {isAr
                ? 'اربط السيستم بأكثر من جهة سحابية أو سيرفر في نفس الوقت. التكاملات السيرفرية تعمل تلقائياً في الخلفية بدون جلسة مؤقتة أو تسجيل دخول متكرر.'
                : 'Connect multiple cloud & storage destinations at once. Server-backed integrations remain permanently active with no temporary browser session expiry.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => refreshStatus(false)}
            disabled={isLoadingStatus}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingStatus ? 'animate-spin' : ''}`} />
            <span>{isAr ? 'تحديث الحالة' : 'Refresh Status'}</span>
          </button>

          <button
            type="button"
            onClick={handleBackupAllConnected}
            disabled={isUploadingAll}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold shadow-xs transition-colors"
          >
            {isUploadingAll ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CloudUpload className="w-3.5 h-3.5" />
            )}
            <span>
              {isUploadingAll
                ? isAr
                  ? 'جاري النسخ للحلول المفعّلة...'
                  : 'Syncing all active...'
                : isAr
                ? 'نسخ احتياطي الآن لجميع الحلول المفعّلة'
                : 'Back Up Now to All Active Solutions'}
            </span>
          </button>
        </div>
      </div>

      {/* Global Auto-Sync Schedule Bar */}
      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div className="md:col-span-2">
            <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer pb-2">
              <input
                type="checkbox"
                disabled={!canEdit}
                checked={draft.cloudAutoBackupEnabled ?? true}
                onChange={e => {
                  const val = e.target.checked;
                  setField('cloudAutoBackupEnabled', val);
                  if (canEdit) updateSystemSettings({ ...draft, cloudAutoBackupEnabled: val });
                }}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>
                {isAr
                  ? 'تفعيل الحفظ التلقائي الدائم على الحلول المحددة بالأسفل'
                  : 'Enable Always-On Auto Backup to Checked Solutions'}
              </span>
            </label>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {systemSettings.cloudLastBackupAt ? (
                <>
                  {isAr ? 'آخر نسخة سحابية دائمة: ' : 'Last permanent backup: '}
                  <span className="font-mono text-slate-700 dark:text-slate-200">
                    {systemSettings.cloudLastBackupFileName || '—'}
                  </span>
                  {' • '}
                  <span dir="ltr">
                    {new Date(systemSettings.cloudLastBackupAt).toLocaleString(
                      isAr ? 'ar-EG' : 'en-US'
                    )}
                  </span>
                </>
              ) : isAr ? (
                'خزنة السيرفر الدائمة مفعّلة افتراضياً وتحتفظ بنسخك تلقائياً دون أي إعداد إضافي.'
              ) : (
                'Built-in Server Vault is active by default with zero configuration required.'
              )}
            </p>
          </div>

          <div>
            <label className={labelClass}>
              {isAr ? 'جدول النسخ التلقائي' : 'Auto-Sync Frequency'}
            </label>
            <select
              disabled={!canEdit}
              value={draft.cloudBackupFrequency || '1h'}
              onChange={e => {
                const freq = e.target.value as SystemSettings['cloudBackupFrequency'];
                setField('cloudBackupFrequency', freq);
                if (canEdit) updateSystemSettings({ ...draft, cloudBackupFrequency: freq });
              }}
              className={inputClass}
            >
              <option value="on_change">
                {isAr ? 'تلقائياً عند تعديل البيانات' : 'On every data change'}
              </option>
              <option value="15m">{isAr ? 'كل 15 دقيقة' : 'Every 15 minutes'}</option>
              <option value="30m">{isAr ? 'كل 30 دقيقة' : 'Every 30 minutes'}</option>
              <option value="1h">{isAr ? 'كل ساعة' : 'Every 1 hour'}</option>
              <option value="6h">{isAr ? 'كل 6 ساعات' : 'Every 6 hours'}</option>
              <option value="24h">{isAr ? 'يومياً (كل 24 ساعة)' : 'Daily (24h)'}</option>
            </select>
          </div>

          <div>
            <label className={labelClass}>
              {isAr ? 'بادئة اسم ملف النسخة' : 'File Name Prefix'}
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={draft.cloudBackupFilePrefix ?? 'erp_click_backup'}
              onChange={e => setField('cloudBackupFilePrefix', e.target.value)}
              onBlur={() => {
                if (canEdit) {
                  const clean = sanitizeFilePrefix(draft.cloudBackupFilePrefix);
                  setField('cloudBackupFilePrefix', clean);
                  updateSystemSettings({ ...draft, cloudBackupFilePrefix: clean });
                }
              }}
              placeholder="erp_click_backup"
              className={`${inputClass} font-mono`}
              dir="ltr"
            />
          </div>
        </div>
      </div>

      {/* Multi-Solution Selector Cards */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            {isAr
              ? 'اختر الحلول المطلوب ربطها أو إدارتها (يمكن تفعيل أكثر من حل في نفس الوقت):'
              : 'Select & manage cloud solutions (multi-destination supported):'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {CLOUD_SOLUTIONS_CATALOG.map(sol => {
            const state = getSolutionConnectionState(sol.id);
            const isSelected = selectedProvider === sol.id;

            return (
              <div
                key={sol.id}
                onClick={() => setSelectedProvider(sol.id)}
                role="button"
                tabIndex={0}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedProvider(sol.id);
                  }
                }}
                className={`rounded-xl border p-3.5 cursor-pointer transition-all flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/25 ring-1 ring-indigo-500/40'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-white dark:bg-slate-900 border-indigo-200 dark:border-indigo-800 shadow-xs'
                          : 'bg-white dark:bg-slate-800/90 border-slate-200/80 dark:border-slate-700'
                      }`}
                    >
                      <CloudSolutionBrandIcon id={sol.id} className="w-5.5 h-5.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {isAr ? sol.nameAr : sol.nameEn}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {isAr ? sol.alwaysOnLabelAr : sol.alwaysOnLabelEn}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0 ${
                      state.connected
                        ? 'bg-emerald-100/80 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {state.connected
                      ? state.alwaysOn
                        ? isAr
                          ? 'متصل دائماً'
                          : 'Always On'
                        : isAr
                        ? 'متصل'
                        : 'Connected'
                      : isAr
                      ? 'غير مهيأ'
                      : 'Setup'}
                  </span>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                  {isAr ? sol.subtitleAr : sol.subtitleEn}
                </p>

                <div
                  className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2"
                  onClick={e => e.stopPropagation()}
                >
                  <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={state.enabledInAuto}
                      onChange={() => handleToggleAutoProvider(sol.id)}
                      className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>{isAr ? 'مفعّل في التلقائي' : 'Auto-sync'}</span>
                  </label>

                  {sol.id === 'server_vault' && typeof state.backupsCount === 'number' && (
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      {state.backupsCount} {isAr ? 'نسخ' : 'files'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Provider Workspace */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0 shadow-xs">
              <CloudSolutionBrandIcon id={selectedProvider} className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                <span>{isAr ? selectedMeta.nameAr : selectedMeta.nameEn}</span>
                {showPermanentControlsForSelected && (
                  <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                    · {isAr ? 'ربط سيرفري دائم (لا ينتهي)' : 'Permanent Server Integration'}
                  </span>
                )}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr ? selectedMeta.subtitleAr : selectedMeta.subtitleEn}
              </p>
            </div>
          </div>

          {showPermanentControlsForSelected && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleTestPermanentConnection(selectedProvider)}
                disabled={isTesting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
              >
                {isTesting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                )}
                <span>{isAr ? 'اختبار الاتصال' : 'Test Connection'}</span>
              </button>

              {selectedIsPermanentConnected && (
                <button
                  type="button"
                  onClick={() => handleUploadPermanentNow(selectedProvider)}
                  disabled={isUploadingNow}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
                >
                  {isUploadingNow ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CloudUpload className="w-3.5 h-3.5" />
                  )}
                  <span>{isAr ? 'حفظ نسخة الآن' : 'Back Up Now'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* 1. SERVER VAULT */}
        {selectedProvider === 'server_vault' && (
          <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/60 p-3.5 text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
            {isAr
              ? 'خزنة السيرفر الدائمة تعمل مباشرة فور تشغيل النظام بدون الحاجة لأي حساب خارجي أو تسجيل دخول متكرر، وتحتفظ تلقائياً بآخر 25 نسخة احتياطية كاملة مع إمكانية التنزيل أو الاستعادة بنقرة واحدة.'
              : 'The Built-in Server Vault works out of the box with zero external credentials or session expiry, keeping up to 25 full snapshots ready for instant download or restore.'}
          </div>
        )}

        {/* 2. AMAZON S3 / R2 / MINIO */}
        {selectedProvider === 's3' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className={labelClass}>
                  {isAr ? 'رابط Endpoint (اختياري لـ AWS، مطلوب لـ R2/MinIO)' : 'Custom Endpoint URL (R2 / MinIO / Spaces)'}
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={s3Form.endpoint}
                  onChange={e => setS3Form(p => ({ ...p, endpoint: e.target.value }))}
                  placeholder="https://<account>.r2.cloudflarestorage.com"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>{isAr ? 'المنطقة (Region)' : 'Region'}</label>
                <input
                  type="text"
                  dir="ltr"
                  value={s3Form.region}
                  onChange={e => setS3Form(p => ({ ...p, region: e.target.value }))}
                  placeholder="auto or us-east-1"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>{isAr ? 'اسم Bucket *' : 'Bucket Name *'}</label>
                <input
                  type="text"
                  dir="ltr"
                  value={s3Form.bucket}
                  onChange={e => setS3Form(p => ({ ...p, bucket: e.target.value }))}
                  placeholder="my-erp-backups"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>{isAr ? 'المجلد الفرعي' : 'Folder Prefix'}</label>
                <input
                  type="text"
                  dir="ltr"
                  value={s3Form.folder}
                  onChange={e => setS3Form(p => ({ ...p, folder: e.target.value }))}
                  placeholder="erp-click-backups"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>Access Key ID *</label>
                <input
                  type="text"
                  dir="ltr"
                  value={s3Form.accessKeyId}
                  onChange={e => setS3Form(p => ({ ...p, accessKeyId: e.target.value }))}
                  placeholder="AKIA..."
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>
                  Secret Access Key {selectedPermanentStatus?.hasSecret ? (isAr ? '(محفوظ — اتركه فارغاً للإبقاء عليه)' : '(saved — leave blank to keep)') : '*'}
                </label>
                <input
                  type="password"
                  dir="ltr"
                  autoComplete="new-password"
                  value={s3Form.secretAccessKey}
                  onChange={e => setS3Form(p => ({ ...p, secretAccessKey: e.target.value }))}
                  placeholder={selectedPermanentStatus?.hasSecret ? '••••••••••••' : 'Secret key'}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>
          </div>
        )}

        {/* 3. WEBDAV / NEXTCLOUD / NAS */}
        {selectedProvider === 'webdav' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>
                {isAr ? 'رابط WebDAV الأساسي *' : 'WebDAV Base URL *'}
              </label>
              <input
                type="url"
                dir="ltr"
                value={webdavForm.url}
                onChange={e => setWebdavForm(p => ({ ...p, url: e.target.value }))}
                placeholder="https://cloud.example.com/remote.php/dav/files/admin"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className={labelClass}>{isAr ? 'اسم المجلد' : 'Backup Folder'}</label>
              <input
                type="text"
                dir="ltr"
                value={webdavForm.folder}
                onChange={e => setWebdavForm(p => ({ ...p, folder: e.target.value }))}
                placeholder="ERP_Click_Backups"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className={labelClass}>{isAr ? 'اسم المستخدم *' : 'Username *'}</label>
              <input
                type="text"
                dir="ltr"
                value={webdavForm.username}
                onChange={e => setWebdavForm(p => ({ ...p, username: e.target.value }))}
                placeholder="backup-user"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className={labelClass}>
                {isAr ? 'كلمة المرور / App Password' : 'Password / App Password'}{' '}
                {selectedPermanentStatus?.hasSecret
                  ? isAr
                    ? '(محفوظة — اتركها فارغة للإبقاء عليها)'
                    : '(saved — leave blank to keep)'
                  : '*'}
              </label>
              <input
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={webdavForm.password}
                onChange={e => setWebdavForm(p => ({ ...p, password: e.target.value }))}
                placeholder={selectedPermanentStatus?.hasSecret ? '••••••••••••' : 'App password'}
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>
        )}

        {/* 4. GITHUB PRIVATE REPO */}
        {selectedProvider === 'github' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>
                {isAr ? 'المستودع (owner/repo) *' : 'Repository (owner/repo) *'}
              </label>
              <input
                type="text"
                dir="ltr"
                value={githubForm.repo}
                onChange={e => setGithubForm(p => ({ ...p, repo: e.target.value }))}
                placeholder="my-company/erp-private-backups"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className={labelClass}>{isAr ? 'الفرع (Branch)' : 'Branch'}</label>
              <input
                type="text"
                dir="ltr"
                value={githubForm.branch}
                onChange={e => setGithubForm(p => ({ ...p, branch: e.target.value }))}
                placeholder="main"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className={labelClass}>{isAr ? 'مجلد الحفظ داخل المستودع' : 'Repo Folder'}</label>
              <input
                type="text"
                dir="ltr"
                value={githubForm.folder}
                onChange={e => setGithubForm(p => ({ ...p, folder: e.target.value }))}
                placeholder="erp-backups"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className={labelClass}>
                Personal Access Token{' '}
                {selectedPermanentStatus?.hasSecret
                  ? isAr
                    ? `(محفوظ ${selectedPermanentStatus.maskedHint || ''} — اتركه فارغاً للإبقاء عليه)`
                    : `(saved ${selectedPermanentStatus.maskedHint || ''})`
                  : '*'}
              </label>
              <input
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={githubForm.token}
                onChange={e => setGithubForm(p => ({ ...p, token: e.target.value }))}
                placeholder={selectedPermanentStatus?.hasSecret ? '••••••••••••' : 'github_pat_...'}
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>
        )}

        {/* 5. DROPBOX (PERMANENT REFRESH TOKEN) */}
        {selectedProvider === 'dropbox' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>{isAr ? 'اسم المجلد في Dropbox' : 'Dropbox Folder'}</label>
                <input
                  type="text"
                  dir="ltr"
                  value={dropboxForm.folder}
                  onChange={e => setDropboxForm(p => ({ ...p, folder: e.target.value }))}
                  placeholder="ERP Click Backups"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>{isAr ? 'نوع المصادقة' : 'Auth Mode'}</label>
                <select
                  value={dropboxForm.mode}
                  onChange={e =>
                    setDropboxForm(p => ({
                      ...p,
                      mode: e.target.value === 'access_token' ? 'access_token' : 'refresh_token'
                    }))
                  }
                  className={inputClass}
                >
                  <option value="refresh_token">
                    {isAr
                      ? 'Refresh Token دائم (تجديد تلقائي صامت)'
                      : 'Permanent Refresh Token (Recommended)'}
                  </option>
                  <option value="access_token">
                    {isAr ? 'Access Token مباشر' : 'Direct Access Token'}
                  </option>
                </select>
              </div>
            </div>

            {dropboxForm.mode === 'refresh_token' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>App Key *</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={dropboxForm.appKey}
                    onChange={e => setDropboxForm(p => ({ ...p, appKey: e.target.value }))}
                    placeholder="Dropbox App Key"
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    App Secret{' '}
                    {selectedPermanentStatus?.hasSecret
                      ? isAr
                        ? '(محفوظ)'
                        : '(saved)'
                      : '*'}
                  </label>
                  <input
                    type="password"
                    dir="ltr"
                    autoComplete="new-password"
                    value={dropboxForm.appSecret}
                    onChange={e => setDropboxForm(p => ({ ...p, appSecret: e.target.value }))}
                    placeholder={selectedPermanentStatus?.hasSecret ? '••••••••' : 'App Secret'}
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    Refresh Token{' '}
                    {selectedPermanentStatus?.hasSecret
                      ? isAr
                        ? '(محفوظ)'
                        : '(saved)'
                      : '*'}
                  </label>
                  <input
                    type="password"
                    dir="ltr"
                    autoComplete="new-password"
                    value={dropboxForm.refreshToken}
                    onChange={e => setDropboxForm(p => ({ ...p, refreshToken: e.target.value }))}
                    placeholder={selectedPermanentStatus?.hasSecret ? '••••••••' : 'sl.refresh...'}
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className={labelClass}>
                  Access Token{' '}
                  {selectedPermanentStatus?.hasSecret
                    ? isAr
                      ? '(محفوظ — اتركه فارغاً للإبقاء عليه)'
                      : '(saved)'
                    : '*'}
                </label>
                <input
                  type="password"
                  dir="ltr"
                  autoComplete="new-password"
                  value={dropboxForm.accessToken}
                  onChange={e => setDropboxForm(p => ({ ...p, accessToken: e.target.value }))}
                  placeholder={selectedPermanentStatus?.hasSecret ? '••••••••' : 'sl.u...'}
                  className={`${inputClass} font-mono`}
                />
              </div>
            )}
          </div>
        )}

        {/* 6. WEBHOOK / CUSTOM REST API */}
        {selectedProvider === 'webhook' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className={labelClass}>
                {isAr ? 'رابط Webhook / API *' : 'Webhook Endpoint URL *'}
              </label>
              <input
                type="url"
                dir="ltr"
                value={webhookForm.url}
                onChange={e => setWebhookForm(p => ({ ...p, url: e.target.value }))}
                placeholder="https://n8n.example.com/webhook/erp-backup"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className={labelClass}>{isAr ? 'طريقة التحقق' : 'Authentication'}</label>
              <select
                value={webhookForm.authType}
                onChange={e =>
                  setWebhookForm(p => ({
                    ...p,
                    authType: e.target.value as 'none' | 'bearer' | 'header_key'
                  }))
                }
                className={inputClass}
              >
                <option value="bearer">Authorization: Bearer</option>
                <option value="header_key">{isAr ? 'هيدر مخصص (API Key)' : 'Custom Header Key'}</option>
                <option value="none">{isAr ? 'بدون مصادقة' : 'None'}</option>
              </select>
            </div>
            {webhookForm.authType === 'header_key' && (
              <div>
                <label className={labelClass}>{isAr ? 'اسم الهيدر' : 'Header Name'}</label>
                <input
                  type="text"
                  dir="ltr"
                  value={webhookForm.headerName}
                  onChange={e => setWebhookForm(p => ({ ...p, headerName: e.target.value }))}
                  placeholder="X-API-Key"
                  className={`${inputClass} font-mono`}
                />
              </div>
            )}
            {webhookForm.authType !== 'none' && (
              <div className={webhookForm.authType === 'header_key' ? 'sm:col-span-2' : ''}>
                <label className={labelClass}>
                  {isAr ? 'التوكن السري' : 'Secret Token'}{' '}
                  {selectedPermanentStatus?.hasSecret ? (isAr ? '(محفوظ)' : '(saved)') : ''}
                </label>
                <input
                  type="password"
                  dir="ltr"
                  autoComplete="new-password"
                  value={webhookForm.secretToken}
                  onChange={e => setWebhookForm(p => ({ ...p, secretToken: e.target.value }))}
                  placeholder={selectedPermanentStatus?.hasSecret ? '••••••••' : 'Optional token'}
                  className={`${inputClass} font-mono`}
                />
              </div>
            )}
          </div>
        )}

        {/* Save & Disconnect bar for configurable permanent providers */}
        {selectedProvider !== 'server_vault' && showPermanentControlsForSelected && canEdit && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center gap-2">
              {selectedIsPermanentConnected && (
                confirmDisconnectProvider === selectedProvider ? (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs">
                    <span className="font-semibold text-rose-700 dark:text-rose-300">
                      {isAr ? 'حذف بيانات هذا الربط من السيرفر؟' : 'Disconnect & remove saved keys?'}
                    </span>
                    <button
                      type="button"
                      disabled={isActionBusy}
                      onClick={() => handleDisconnectPermanent(selectedProvider)}
                      className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white font-semibold"
                    >
                      {isAr ? 'تأكيد الفصل' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDisconnectProvider(null)}
                      className="px-2 py-1 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDisconnectProvider(selectedProvider)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-medium text-rose-600 dark:text-rose-400 transition-colors"
                  >
                    <Unplug className="w-3.5 h-3.5" />
                    <span>{isAr ? 'فصل التكامل' : 'Disconnect'}</span>
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              onClick={() => handleSavePermanentConfig(selectedProvider)}
              disabled={isSavingConfig}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
            >
              {isSavingConfig ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              <span>
                {isAr ? 'حفظ الربط الدائم على السيرفر' : 'Save Permanent Integration'}
              </span>
            </button>
          </div>
        )}

        {/* Permanent Provider Backups List */}
        {showPermanentControlsForSelected &&
          selectedProvider !== 'webhook' &&
          selectedIsPermanentConnected && (
            <div className="space-y-3 pt-3 border-t border-slate-200/80 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <FolderOpen className="w-4 h-4 text-indigo-500" />
                  <span>
                    {isAr ? 'النسخ الاحتياطية المحفوظة' : 'Saved Snapshots'} (
                    {providerFiles.length})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => loadPermanentBackups(selectedProvider)}
                  disabled={isLoadingFiles}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
                  <span>{isAr ? 'تحديث القائمة' : 'Refresh'}</span>
                </button>
              </div>

              {isLoadingFiles && providerFiles.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-indigo-500" />
                  <span>{isAr ? 'جاري تحميل النسخ الاحتياطية...' : 'Loading snapshots...'}</span>
                </div>
              ) : providerFiles.length === 0 ? (
                <div className="py-5 px-4 rounded-lg bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'لا توجد نسخ محفوظة هنا بعد. اضغط "حفظ نسخة الآن" لإنشاء أول نسخة.'
                    : 'No snapshots saved here yet. Click "Back Up Now" to create one.'}
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
                  <table className="w-full text-xs text-start">
                    <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold text-start">
                          {isAr ? 'اسم الملف' : 'File Name'}
                        </th>
                        <th className="py-2.5 px-3 font-semibold text-start">
                          {isAr ? 'تاريخ الحفظ' : 'Modified'}
                        </th>
                        <th className="py-2.5 px-3 font-semibold text-start">
                          {isAr ? 'الحجم' : 'Size'}
                        </th>
                        <th className="py-2.5 px-3 font-semibold text-end">
                          {isAr ? 'إجراءات' : 'Actions'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {providerFiles.map(file => (
                        <tr
                          key={file.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                        >
                          <td className="py-2.5 px-3 font-mono text-slate-800 dark:text-slate-200">
                            {file.name}
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400" dir="ltr">
                            {file.modifiedTime
                              ? new Date(file.modifiedTime).toLocaleString(isAr ? 'ar-EG' : 'en-US')
                              : '—'}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-500 dark:text-slate-400">
                            {formatBytes(file.size)}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                disabled={isActionBusy}
                                onClick={() =>
                                  setConfirmRestoreTarget({
                                    source: 'permanent',
                                    provider: selectedProvider,
                                    file
                                  })
                                }
                                className="px-2.5 py-1 rounded bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-semibold transition-colors"
                              >
                                {isAr ? 'استعادة' : 'Restore'}
                              </button>
                              <button
                                type="button"
                                disabled={isActionBusy}
                                onClick={() =>
                                  handleDownloadFile({
                                    source: 'permanent',
                                    provider: selectedProvider,
                                    file
                                  })
                                }
                                className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium transition-colors"
                              >
                                {isAr ? 'تنزيل' : 'Download'}
                              </button>
                              <button
                                type="button"
                                disabled={isActionBusy}
                                onClick={() =>
                                  setConfirmDeleteTarget({
                                    source: 'permanent',
                                    provider: selectedProvider,
                                    file
                                  })
                                }
                                className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                title={isAr ? 'حذف' : 'Delete'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

        {/* 7. GOOGLE DRIVE */}
        {selectedProvider === 'google_drive' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>
                  {isAr ? 'اسم المجلد في Google Drive' : 'Google Drive Folder'}
                </label>
                {googleDriveAuthTab === 'permanent' ? (
                  <input
                    type="text"
                    value={googleDriveForm.folder}
                    onChange={e => setGoogleDriveForm(p => ({ ...p, folder: e.target.value }))}
                    placeholder="ERP Click Backups"
                    className={inputClass}
                  />
                ) : (
                  <input
                    type="text"
                    value={draft.googleDriveBackupFolderName ?? 'ERP Click Backups'}
                    onChange={e => setField('googleDriveBackupFolderName', e.target.value)}
                    placeholder="ERP Click Backups"
                    className={inputClass}
                  />
                )}
              </div>
              <div>
                <label className={labelClass}>{isAr ? 'نوع المصادقة' : 'Auth Mode'}</label>
                <select
                  value={googleDriveAuthTab}
                  onChange={e =>
                    setGoogleDriveAuthTab(
                      e.target.value === 'google_oauth' ? 'google_oauth' : 'permanent'
                    )
                  }
                  className={inputClass}
                >
                  <option value="permanent">
                    {isAr
                      ? 'ربط دائم بالمفاتيح (Refresh Token)'
                      : 'Permanent Keys (Refresh Token)'}
                  </option>
                  <option value="google_oauth">
                    {isAr
                      ? 'جلسة واحدة عبر المتصفح (حساب Google)'
                      : 'Single Browser Session (Sign in with Google)'}
                  </option>
                </select>
              </div>
            </div>

            {googleDriveAuthTab === 'permanent' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>Client ID *</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={googleDriveForm.clientId}
                    onChange={e =>
                      setGoogleDriveForm(p => ({ ...p, clientId: e.target.value }))
                    }
                    placeholder="xxxx.apps.googleusercontent.com"
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    Client Secret{' '}
                    {selectedPermanentStatus?.hasSecret
                      ? isAr
                        ? '(محفوظ)'
                        : '(saved)'
                      : '*'}
                  </label>
                  <input
                    type="password"
                    dir="ltr"
                    autoComplete="new-password"
                    value={googleDriveForm.clientSecret}
                    onChange={e =>
                      setGoogleDriveForm(p => ({ ...p, clientSecret: e.target.value }))
                    }
                    placeholder={selectedPermanentStatus?.hasSecret ? '••••••••' : 'Client Secret'}
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    Refresh Token{' '}
                    {selectedPermanentStatus?.hasSecret
                      ? isAr
                        ? '(محفوظ)'
                        : '(saved)'
                      : '*'}
                  </label>
                  <input
                    type="password"
                    dir="ltr"
                    autoComplete="new-password"
                    value={googleDriveForm.refreshToken}
                    onChange={e =>
                      setGoogleDriveForm(p => ({ ...p, refreshToken: e.target.value }))
                    }
                    placeholder={selectedPermanentStatus?.hasSecret ? '••••••••' : '1//04...'}
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
            )}

            {googleDriveAuthTab === 'google_oauth' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
              {driveAuth.hasToken && driveAuth.user ? (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span
                      className="font-semibold text-emerald-800 dark:text-emerald-200 max-w-[220px] truncate"
                      dir="ltr"
                    >
                      {driveAuth.user.email || driveAuth.user.displayName}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleGoogleDriveSignIn()}
                    disabled={isDriveSigningIn}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 text-xs font-medium text-slate-700 dark:text-slate-200"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isDriveSigningIn ? 'animate-spin' : ''}`} />
                    <span>{isAr ? 'تبديل الحساب' : 'Switch Account'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleGoogleDriveSignOut}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 text-xs font-medium text-rose-600 dark:text-rose-400"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{isAr ? 'فصل الحساب' : 'Disconnect'}</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleGoogleDriveSignIn()}
                  disabled={isDriveSigningIn}
                  className="inline-flex items-center gap-2.5 px-4 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold shadow-xs transition-colors"
                >
                  <GoogleGLogo className="w-4 h-4 shrink-0" />
                  <span>
                    {isDriveSigningIn
                      ? isAr
                        ? 'جاري الاتصال بـ Google...'
                        : 'Connecting...'
                      : 'Sign in with Google'}
                  </span>
                </button>
              )}

              {driveAuth.hasToken && (
                <button
                  type="button"
                  onClick={handleUploadDriveNow}
                  disabled={isDriveUploading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                >
                  {isDriveUploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CloudUpload className="w-3.5 h-3.5" />
                  )}
                  <span>{isAr ? 'رفع نسخة الآن إلى Google Drive' : 'Back Up Now to Drive'}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>{isAr ? 'بادئة اسم الملف' : 'File Prefix'}</label>
                <input
                  type="text"
                  dir="ltr"
                  value={draft.googleDriveFilePrefix ?? 'erp_click_backup'}
                  onChange={e => setField('googleDriveFilePrefix', e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>
                  {isAr ? 'تكرار Google Drive' : 'Google Drive Schedule'}
                </label>
                <select
                  value={draft.googleDriveBackupFrequency || '1h'}
                  onChange={e => {
                    const freq = e.target.value as SystemSettings['googleDriveBackupFrequency'];
                    setField('googleDriveBackupFrequency', freq);
                    if (canEdit) updateSystemSettings({ ...draft, googleDriveBackupFrequency: freq });
                  }}
                  className={inputClass}
                >
                  <option value="on_change">{isAr ? 'عند تعديل البيانات' : 'On data changes'}</option>
                  <option value="15m">{isAr ? 'كل 15 دقيقة' : 'Every 15 minutes'}</option>
                  <option value="30m">{isAr ? 'كل 30 دقيقة' : 'Every 30 minutes'}</option>
                  <option value="1h">{isAr ? 'كل ساعة' : 'Every 1 hour'}</option>
                  <option value="6h">{isAr ? 'كل 6 ساعات' : 'Every 6 hours'}</option>
                  <option value="24h">{isAr ? 'يومياً' : 'Daily'}</option>
                </select>
              </div>
            </div>

            {canEdit && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveDriveConfig}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs font-semibold"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isAr ? 'حفظ إعدادات Google Drive' : 'Save Drive Settings'}</span>
                </button>
              </div>
            )}

            {driveAuth.hasToken && (
              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {isAr
                      ? `النسخ المحفوظة في Google Drive (${driveBackups.length})`
                      : `Google Drive Backups (${driveBackups.length})`}
                  </span>
                  <button
                    type="button"
                    onClick={() => loadDriveBackupsList()}
                    disabled={isDriveLoadingList}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isDriveLoadingList ? 'animate-spin' : ''}`}
                    />
                    <span>{isAr ? 'تحديث' : 'Refresh'}</span>
                  </button>
                </div>

                {driveBackups.length > 0 && (
                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
                    <table className="w-full text-xs text-start">
                      <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="py-2.5 px-3 font-semibold text-start">
                            {isAr ? 'اسم الملف' : 'File Name'}
                          </th>
                          <th className="py-2.5 px-3 font-semibold text-start">
                            {isAr ? 'تاريخ الرفع' : 'Modified'}
                          </th>
                          <th className="py-2.5 px-3 font-semibold text-start">
                            {isAr ? 'الحجم' : 'Size'}
                          </th>
                          <th className="py-2.5 px-3 font-semibold text-end">
                            {isAr ? 'إجراءات' : 'Actions'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {driveBackups.map(file => (
                          <tr key={file.id}>
                            <td className="py-2.5 px-3 font-mono text-slate-800 dark:text-slate-200">
                              {file.name}
                            </td>
                            <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400" dir="ltr">
                              {file.modifiedTime
                                ? new Date(file.modifiedTime).toLocaleString(
                                    isAr ? 'ar-EG' : 'en-US'
                                  )
                                : '—'}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-slate-500 dark:text-slate-400">
                              {formatBytes(file.size)}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={isActionBusy}
                                  onClick={() =>
                                    setConfirmRestoreTarget({ source: 'google_drive', file })
                                  }
                                  className="px-2.5 py-1 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold"
                                >
                                  {isAr ? 'استعادة' : 'Restore'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isActionBusy}
                                  onClick={() =>
                                    handleDownloadFile({ source: 'google_drive', file })
                                  }
                                  className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium"
                                >
                                  {isAr ? 'تنزيل' : 'Download'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isActionBusy}
                                  onClick={() =>
                                    setConfirmDeleteTarget({ source: 'google_drive', file })
                                  }
                                  className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Explicit Confirmation Modal: Restore Backup */}
      {confirmRestoreTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? 'تأكيد استعادة النسخة الاحتياطية' : 'Confirm Backup Restore'}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isAr
                    ? `سيتم استبدال بيانات النظام الحالية بمحتوى النسخة "${confirmRestoreTarget.file.name}". هل تريد المتابعة؟`
                    : `Current system data will be replaced by "${confirmRestoreTarget.file.name}". Continue?`}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isActionBusy}
                onClick={() => setConfirmRestoreTarget(null)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isActionBusy}
                onClick={handleConfirmRestore}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
              >
                {isActionBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isAr ? 'تأكيد الاستعادة' : 'Confirm Restore'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Modal: Delete Backup */}
      {confirmDeleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? 'تأكيد حذف ملف النسخة الاحتياطية' : 'Delete Backup File?'}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isAr
                    ? `هل أنت متأكد من حذف الملف "${confirmDeleteTarget.file.name}"؟ لا يمكن التراجع عن هذا الإجراء.`
                    : `Are you sure you want to permanently delete "${confirmDeleteTarget.file.name}"?`}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isActionBusy}
                onClick={() => setConfirmDeleteTarget(null)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isActionBusy}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              >
                {isActionBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isAr ? 'تأكيد الحذف النهائي' : 'Confirm Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
