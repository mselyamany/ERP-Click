export type PermanentCloudProviderId =
  | 'server_vault'
  | 's3'
  | 'webdav'
  | 'github'
  | 'dropbox'
  | 'google_drive'
  | 'webhook';

export type CloudSolutionId = PermanentCloudProviderId;

export interface CloudBackupFileEntry {
  id: string;
  name: string;
  size?: number;
  modifiedTime?: string;
  provider: PermanentCloudProviderId;
  path?: string;
}

export interface ProviderStatusInfo {
  id: PermanentCloudProviderId;
  connected: boolean;
  alwaysOn: boolean;
  source: 'built_in' | 'vault' | 'env' | 'none';
  hasSecret?: boolean;
  maskedHint?: string;
  backupsCount?: number;
  config: Record<string, string>;
}

export type CloudIntegrationsStatusMap = Record<PermanentCloudProviderId, ProviderStatusInfo>;

export interface CloudSolutionMeta {
  id: CloudSolutionId;
  nameAr: string;
  nameEn: string;
  subtitleAr: string;
  subtitleEn: string;
  alwaysOnLabelAr: string;
  alwaysOnLabelEn: string;
  supportsFileList: boolean;
}

export const CLOUD_SOLUTIONS_CATALOG: CloudSolutionMeta[] = [
  {
    id: 'server_vault',
    nameAr: 'خزنة السيرفر الدائمة',
    nameEn: 'Server Storage Vault',
    subtitleAr: 'جاهزة فوراً بدون حساب خارجي وتعمل دائماً',
    subtitleEn: 'Ready immediately with zero setup & zero expiry',
    alwaysOnLabelAr: 'مفتوح على طول',
    alwaysOnLabelEn: 'Always On',
    supportsFileList: true
  },
  {
    id: 's3',
    nameAr: 'Amazon S3 / R2 / MinIO',
    nameEn: 'S3 / R2 / MinIO',
    subtitleAr: 'مفاتيح دائمة متوافقة مع S3 و Cloudflare R2 و Wasabi',
    subtitleEn: 'Permanent keys for AWS S3, Cloudflare R2 & MinIO',
    alwaysOnLabelAr: 'مفتاح دائم',
    alwaysOnLabelEn: 'Permanent Key',
    supportsFileList: true
  },
  {
    id: 'webdav',
    nameAr: 'سحابة WebDAV / Nextcloud',
    nameEn: 'WebDAV / Nextcloud / NAS',
    subtitleAr: 'ربط مباشر مع Nextcloud أو ownCloud أو Synology NAS',
    subtitleEn: 'Direct permanent link to Nextcloud, ownCloud or NAS',
    alwaysOnLabelAr: 'اتصال دائم',
    alwaysOnLabelEn: 'Always Connected',
    supportsFileList: true
  },
  {
    id: 'github',
    nameAr: 'مستودع GitHub خاص',
    nameEn: 'GitHub Private Repo',
    subtitleAr: 'حفظ النسخ كملفات مؤرخة داخل مستودع GitHub خاص',
    subtitleEn: 'Versioned JSON snapshots inside a private GitHub repo',
    alwaysOnLabelAr: 'توكن دائم',
    alwaysOnLabelEn: 'Permanent Token',
    supportsFileList: true
  },
  {
    id: 'dropbox',
    nameAr: 'Dropbox (اتصال دائم)',
    nameEn: 'Dropbox Cloud',
    subtitleAr: 'تجديد تلقائي صامت بدون الحاجة لتسجيل دخول متكرر',
    subtitleEn: 'Silent server refresh without browser session expiry',
    alwaysOnLabelAr: 'تجديد تلقائي',
    alwaysOnLabelEn: 'Auto-Refresh',
    supportsFileList: true
  },
  {
    id: 'webhook',
    nameAr: 'Webhook / API مخصص',
    nameEn: 'Webhook / Custom API',
    subtitleAr: 'إرسال فوري إلى n8n أو Make أو سيرفرك الخاص',
    subtitleEn: 'Push snapshots automatically to n8n, Make or REST API',
    alwaysOnLabelAr: 'ربط فوري',
    alwaysOnLabelEn: 'Live Push',
    supportsFileList: false
  },
  {
    id: 'google_drive',
    nameAr: 'Google Drive (اتصال دائم)',
    nameEn: 'Google Drive',
    subtitleAr: 'تجديد تلقائي صامت لحفظ النسخ الاحتياطية في Google Drive',
    subtitleEn: 'Silent server refresh for automatic Google Drive backups',
    alwaysOnLabelAr: 'تجديد تلقائي',
    alwaysOnLabelEn: 'Auto-Refresh',
    supportsFileList: true
  }
];

async function apiJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.ok === false) {
    throw new Error(data?.error || `Request failed (HTTP ${res.status})`);
  }
  return data as T;
}

export async function fetchIntegrationsStatus(): Promise<CloudIntegrationsStatusMap> {
  const data = await apiJson<{ ok: true; providers: CloudIntegrationsStatusMap }>(
    '/api/integrations/status'
  );
  return data.providers;
}

export async function saveIntegrationConfig(
  provider: PermanentCloudProviderId,
  config: Record<string, unknown>
): Promise<CloudIntegrationsStatusMap> {
  const data = await apiJson<{ ok: true; providers: CloudIntegrationsStatusMap }>(
    '/api/integrations/save',
    {
      method: 'POST',
      body: JSON.stringify({ provider, config })
    }
  );
  return data.providers;
}

export async function disconnectIntegration(
  provider: PermanentCloudProviderId
): Promise<CloudIntegrationsStatusMap> {
  const data = await apiJson<{ ok: true; providers: CloudIntegrationsStatusMap }>(
    '/api/integrations/disconnect',
    {
      method: 'POST',
      body: JSON.stringify({ provider })
    }
  );
  return data.providers;
}

export async function testIntegrationConnection(
  provider: PermanentCloudProviderId,
  config?: Record<string, unknown>
): Promise<{ ok: boolean; message: string; providers: CloudIntegrationsStatusMap }> {
  return apiJson<{ ok: boolean; message: string; providers: CloudIntegrationsStatusMap }>(
    '/api/integrations/test',
    {
      method: 'POST',
      body: JSON.stringify({ provider, config })
    }
  );
}

export async function listIntegrationBackups(
  provider: PermanentCloudProviderId
): Promise<CloudBackupFileEntry[]> {
  const data = await apiJson<{ ok: true; files: CloudBackupFileEntry[] }>(
    `/api/integrations/backups?provider=${encodeURIComponent(provider)}`
  );
  return data.files || [];
}

export async function uploadIntegrationBackup(
  provider: PermanentCloudProviderId,
  fileName: string,
  jsonContent: string,
  retentionLimit = 25
): Promise<CloudBackupFileEntry> {
  const data = await apiJson<{ ok: true; file: CloudBackupFileEntry }>(
    '/api/integrations/backups/upload',
    {
      method: 'POST',
      body: JSON.stringify({ provider, fileName, jsonContent, retentionLimit })
    }
  );
  return data.file;
}

export async function downloadIntegrationBackup(
  provider: PermanentCloudProviderId,
  fileId: string
): Promise<string> {
  const data = await apiJson<{ ok: true; content: string }>(
    '/api/integrations/backups/download',
    {
      method: 'POST',
      body: JSON.stringify({ provider, fileId })
    }
  );
  return data.content;
}

export async function deleteIntegrationBackup(
  provider: PermanentCloudProviderId,
  fileId: string
): Promise<void> {
  await apiJson<{ ok: true }>('/api/integrations/backups/delete', {
    method: 'POST',
    body: JSON.stringify({ provider, fileId })
  });
}
