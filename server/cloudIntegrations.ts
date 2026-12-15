import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type PermanentCloudProviderId =
  | 'server_vault'
  | 's3'
  | 'webdav'
  | 'github'
  | 'dropbox'
  | 'google_drive'
  | 'webhook';

export interface CloudBackupFileEntry {
  id: string;
  name: string;
  size?: number;
  modifiedTime?: string;
  provider: PermanentCloudProviderId;
  path?: string;
}

export interface S3ConfigStored {
  endpoint?: string;
  region?: string;
  bucket?: string;
  folder?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
}

export interface WebDavConfigStored {
  url?: string;
  username?: string;
  password?: string;
  folder?: string;
}

export interface GitHubConfigStored {
  repo?: string; // owner/repo
  branch?: string;
  folder?: string;
  token?: string;
}

export interface DropboxConfigStored {
  folder?: string;
  appKey?: string;
  appSecret?: string;
  refreshToken?: string;
  accessToken?: string;
}

export interface WebhookConfigStored {
  url?: string;
  authType?: 'none' | 'bearer' | 'header_key';
  headerName?: string;
  secretToken?: string;
}

export interface GoogleDriveConfigStored {
  authMode?: 'refresh_token' | 'service_account';
  folder?: string;
  folderId?: string;
  clientId?: string;
  clientSecret?: string;
  refreshToken?: string;
  serviceAccountEmail?: string;
  serviceAccountPrivateKey?: string;
}

interface IntegrationsVaultFile {
  s3?: S3ConfigStored;
  webdav?: WebDavConfigStored;
  github?: GitHubConfigStored;
  dropbox?: DropboxConfigStored;
  google_drive?: GoogleDriveConfigStored;
  webhook?: WebhookConfigStored;
  updatedAt?: string;
}

const INTEGRATIONS_VAULT_FILE = '/tmp/erp-click-integrations-vault.json';
const SERVER_BACKUP_DIR = path.resolve('/tmp/erp-click-backups');

// Cached short-lived Dropbox access token minted from permanent refresh_token
let dropboxTokenCache: { token: string; expiresAt: number; cacheKey: string } | null = null;
// Cached short-lived Google Drive access token minted from permanent refresh_token or service_account JWT
let googleDriveTokenCache: { token: string; expiresAt: number; cacheKey: string } | null = null;

function ensureServerBackupDir(): string {
  if (!fs.existsSync(SERVER_BACKUP_DIR)) {
    fs.mkdirSync(SERVER_BACKUP_DIR, { recursive: true, mode: 0o700 });
  }
  return SERVER_BACKUP_DIR;
}

function readVault(): IntegrationsVaultFile {
  try {
    if (fs.existsSync(INTEGRATIONS_VAULT_FILE)) {
      const raw = fs.readFileSync(INTEGRATIONS_VAULT_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed as IntegrationsVaultFile;
      }
    }
  } catch {
    // Ignore invalid file and start clean
  }
  return {};
}

function writeVault(vault: IntegrationsVaultFile): void {
  vault.updatedAt = new Date().toISOString();
  try {
    fs.writeFileSync(INTEGRATIONS_VAULT_FILE, JSON.stringify(vault), { mode: 0o600 });
  } catch {
    // Non-fatal if /tmp is read-only
  }
}

function maskSecret(val?: string): string {
  const s = (val || '').trim();
  if (!s) return '';
  if (s.length <= 8) return '••••••••';
  return `${s.slice(0, 4)}••••${s.slice(-4)}`;
}

function isBlockedPrivateHost(rawHost: string): boolean {
  const host = String(rawHost || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  return (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.internal') ||
    host.endsWith('.local') ||
    /^127\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  );
}

export function validateExternalUrl(rawUrl: string): { ok: true; url: URL } | { ok: false; error: string } {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return { ok: false, error: 'URL is required.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Invalid URL format.' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'URL must use HTTPS or HTTP.' };
  }
  if (isBlockedPrivateHost(parsed.hostname)) {
    return { ok: false, error: 'Blocked private or local host URL.' };
  }
  return { ok: true, url: parsed };
}

export function sanitizeBackupFilename(rawName: string): string {
  const base = path.basename(String(rawName || '').trim());
  const cleaned = base.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^\.+/, '');
  if (!cleaned) {
    return `erp_click_backup_${Date.now()}.json`;
  }
  return cleaned.endsWith('.json') ? cleaned : `${cleaned}.json`;
}

export function sanitizeFolderSegment(rawFolder?: string, fallback = 'erp-click-backups'): string {
  const cleaned = String(rawFolder || '')
    .trim()
    .replace(/\\/g, '/')
    .split('/')
    .map(seg => seg.trim())
    .filter(seg => seg && seg !== '.' && seg !== '..')
    .join('/');
  return cleaned || fallback;
}

function resolveVaultBackupPath(fileName: string): string {
  const dir = ensureServerBackupDir();
  const safeName = sanitizeBackupFilename(fileName);
  const resolved = path.resolve(dir, safeName);
  if (!resolved.startsWith(dir + path.sep)) {
    throw new Error('Invalid backup filename path.');
  }
  return resolved;
}

function getEffectiveS3(vault: IntegrationsVaultFile): S3ConfigStored {
  const v = vault.s3 || {};
  return {
    endpoint: (v.endpoint ?? process.env.CLOUD_S3_ENDPOINT ?? '').trim(),
    region: (v.region ?? process.env.CLOUD_S3_REGION ?? 'us-east-1').trim() || 'us-east-1',
    bucket: (v.bucket ?? process.env.CLOUD_S3_BUCKET ?? '').trim(),
    folder: sanitizeFolderSegment(v.folder ?? 'erp-click-backups', 'erp-click-backups'),
    accessKeyId: (v.accessKeyId ?? process.env.CLOUD_S3_ACCESS_KEY_ID ?? '').trim(),
    secretAccessKey: (v.secretAccessKey ?? process.env.CLOUD_S3_SECRET_ACCESS_KEY ?? '').trim(),
  };
}

function getEffectiveWebDav(vault: IntegrationsVaultFile): WebDavConfigStored {
  const v = vault.webdav || {};
  return {
    url: (v.url ?? process.env.CLOUD_WEBDAV_URL ?? '').trim().replace(/\/+$/, ''),
    username: (v.username ?? process.env.CLOUD_WEBDAV_USERNAME ?? '').trim(),
    password: v.password ?? process.env.CLOUD_WEBDAV_PASSWORD ?? '',
    folder: sanitizeFolderSegment(v.folder ?? 'ERP_Click_Backups', 'ERP_Click_Backups'),
  };
}

function getEffectiveGitHub(vault: IntegrationsVaultFile): GitHubConfigStored {
  const v = vault.github || {};
  return {
    repo: (v.repo ?? process.env.CLOUD_GITHUB_REPO ?? '').trim(),
    branch: (v.branch ?? 'main').trim() || 'main',
    folder: sanitizeFolderSegment(v.folder ?? 'erp-backups', 'erp-backups'),
    token: (v.token ?? process.env.CLOUD_GITHUB_TOKEN ?? '').trim(),
  };
}

function getEffectiveDropbox(vault: IntegrationsVaultFile): DropboxConfigStored {
  const v = vault.dropbox || {};
  return {
    folder: sanitizeFolderSegment(v.folder ?? 'ERP Click Backups', 'ERP Click Backups'),
    appKey: (v.appKey ?? process.env.CLOUD_DROPBOX_APP_KEY ?? '').trim(),
    appSecret: (v.appSecret ?? process.env.CLOUD_DROPBOX_APP_SECRET ?? '').trim(),
    refreshToken: (v.refreshToken ?? process.env.CLOUD_DROPBOX_REFRESH_TOKEN ?? '').trim(),
    accessToken: (v.accessToken ?? process.env.CLOUD_DROPBOX_ACCESS_TOKEN ?? '').trim(),
  };
}

function getEffectiveWebhook(vault: IntegrationsVaultFile): WebhookConfigStored {
  const v = vault.webhook || {};
  return {
    url: (v.url ?? process.env.CLOUD_WEBHOOK_URL ?? '').trim(),
    authType: v.authType || 'bearer',
    headerName: (v.headerName || 'X-API-Key').trim() || 'X-API-Key',
    secretToken: (v.secretToken ?? process.env.CLOUD_WEBHOOK_SECRET ?? '').trim(),
  };
}

function getEffectiveGoogleDrive(vault: IntegrationsVaultFile): GoogleDriveConfigStored {
  const v = vault.google_drive || {};
  const authMode =
    v.authMode === 'service_account' || process.env.CLOUD_GDRIVE_SA_EMAIL
      ? ('service_account' as const)
      : ('refresh_token' as const);
  return {
    authMode: v.authMode || authMode,
    folder: sanitizeFolderSegment(v.folder ?? 'ERP Click Backups', 'ERP Click Backups'),
    folderId: (v.folderId ?? process.env.CLOUD_GDRIVE_FOLDER_ID ?? '').trim(),
    clientId: (v.clientId ?? process.env.CLOUD_GDRIVE_CLIENT_ID ?? '').trim(),
    clientSecret: (v.clientSecret ?? process.env.CLOUD_GDRIVE_CLIENT_SECRET ?? '').trim(),
    refreshToken: (v.refreshToken ?? process.env.CLOUD_GDRIVE_REFRESH_TOKEN ?? '').trim(),
    serviceAccountEmail: (v.serviceAccountEmail ?? process.env.CLOUD_GDRIVE_SA_EMAIL ?? '').trim(),
    serviceAccountPrivateKey: (v.serviceAccountPrivateKey ?? process.env.CLOUD_GDRIVE_SA_PRIVATE_KEY ?? '')
      .replace(/\\n/g, '\n')
      .trim(),
  };
}

export function getIntegrationsStatus() {
  const vault = readVault();
  const s3 = getEffectiveS3(vault);
  const webdav = getEffectiveWebDav(vault);
  const github = getEffectiveGitHub(vault);
  const dropbox = getEffectiveDropbox(vault);
  const googleDrive = getEffectiveGoogleDrive(vault);
  const webhook = getEffectiveWebhook(vault);

  const serverVaultFiles = listServerVaultBackups();

  return {
    server_vault: {
      id: 'server_vault' as const,
      connected: true,
      alwaysOn: true,
      source: 'built_in' as const,
      backupsCount: serverVaultFiles.length,
      config: {
        folder: 'server-vault',
      },
    },
    s3: {
      id: 's3' as const,
      connected: Boolean(s3.bucket && s3.accessKeyId && s3.secretAccessKey),
      alwaysOn: true,
      source: vault.s3?.secretAccessKey ? ('vault' as const) : process.env.CLOUD_S3_SECRET_ACCESS_KEY ? ('env' as const) : ('none' as const),
      hasSecret: Boolean(s3.secretAccessKey),
      maskedHint: maskSecret(s3.accessKeyId),
      config: {
        endpoint: s3.endpoint || '',
        region: s3.region || 'us-east-1',
        bucket: s3.bucket || '',
        folder: s3.folder || 'erp-click-backups',
        accessKeyId: s3.accessKeyId || '',
      },
    },
    webdav: {
      id: 'webdav' as const,
      connected: Boolean(webdav.url && webdav.username && webdav.password),
      alwaysOn: true,
      source: vault.webdav?.password ? ('vault' as const) : process.env.CLOUD_WEBDAV_PASSWORD ? ('env' as const) : ('none' as const),
      hasSecret: Boolean(webdav.password),
      maskedHint: webdav.username || '',
      config: {
        url: webdav.url || '',
        username: webdav.username || '',
        folder: webdav.folder || 'ERP_Click_Backups',
      },
    },
    github: {
      id: 'github' as const,
      connected: Boolean(github.repo && github.token),
      alwaysOn: true,
      source: vault.github?.token ? ('vault' as const) : process.env.CLOUD_GITHUB_TOKEN ? ('env' as const) : ('none' as const),
      hasSecret: Boolean(github.token),
      maskedHint: maskSecret(github.token),
      config: {
        repo: github.repo || '',
        branch: github.branch || 'main',
        folder: github.folder || 'erp-backups',
      },
    },
    dropbox: {
      id: 'dropbox' as const,
      connected: Boolean(
        (dropbox.refreshToken && dropbox.appKey && dropbox.appSecret) || dropbox.accessToken
      ),
      alwaysOn: true,
      source:
        vault.dropbox?.refreshToken || vault.dropbox?.accessToken
          ? ('vault' as const)
          : process.env.CLOUD_DROPBOX_REFRESH_TOKEN || process.env.CLOUD_DROPBOX_ACCESS_TOKEN
          ? ('env' as const)
          : ('none' as const),
      hasSecret: Boolean(dropbox.refreshToken || dropbox.accessToken || dropbox.appSecret),
      maskedHint: maskSecret(dropbox.refreshToken || dropbox.accessToken),
      config: {
        folder: dropbox.folder || 'ERP Click Backups',
        appKey: dropbox.appKey || '',
        mode: dropbox.refreshToken ? 'refresh_token' : 'access_token',
      },
    },
    google_drive: {
      id: 'google_drive' as const,
      connected: Boolean(
        googleDrive.authMode === 'service_account'
          ? googleDrive.serviceAccountEmail && googleDrive.serviceAccountPrivateKey
          : googleDrive.clientId && googleDrive.clientSecret && googleDrive.refreshToken
      ),
      alwaysOn: true,
      source:
        vault.google_drive?.refreshToken || vault.google_drive?.serviceAccountPrivateKey
          ? ('vault' as const)
          : process.env.CLOUD_GDRIVE_REFRESH_TOKEN || process.env.CLOUD_GDRIVE_SA_PRIVATE_KEY
          ? ('env' as const)
          : ('none' as const),
      hasSecret: Boolean(
        googleDrive.clientSecret || googleDrive.refreshToken || googleDrive.serviceAccountPrivateKey
      ),
      maskedHint: maskSecret(
        googleDrive.refreshToken || googleDrive.serviceAccountEmail || googleDrive.clientId
      ),
      config: {
        authMode: googleDrive.authMode || 'refresh_token',
        folder: googleDrive.folder || 'ERP Click Backups',
        folderId: googleDrive.folderId || '',
        clientId: googleDrive.clientId || '',
        serviceAccountEmail: googleDrive.serviceAccountEmail || '',
      },
    },
    webhook: {
      id: 'webhook' as const,
      connected: Boolean(webhook.url),
      alwaysOn: true,
      source: vault.webhook?.url ? ('vault' as const) : process.env.CLOUD_WEBHOOK_URL ? ('env' as const) : ('none' as const),
      hasSecret: Boolean(webhook.secretToken),
      maskedHint: maskSecret(webhook.secretToken),
      config: {
        url: webhook.url || '',
        authType: webhook.authType || 'bearer',
        headerName: webhook.headerName || 'X-API-Key',
      },
    },
  };
}

export function saveIntegrationConfig(
  provider: PermanentCloudProviderId,
  payload: Record<string, unknown>
) {
  const vault = readVault();

  if (provider === 's3') {
    const existing = vault.s3 || {};
    const nextEndpoint = typeof payload.endpoint === 'string' ? payload.endpoint.trim() : existing.endpoint || '';
    if (nextEndpoint) {
      const check = validateExternalUrl(nextEndpoint);
      if (!check.ok) throw new Error(check.error);
    }
    vault.s3 = {
      endpoint: nextEndpoint,
      region: (typeof payload.region === 'string' ? payload.region.trim() : existing.region) || 'us-east-1',
      bucket: typeof payload.bucket === 'string' ? payload.bucket.trim() : existing.bucket || '',
      folder: sanitizeFolderSegment(
        typeof payload.folder === 'string' ? payload.folder : existing.folder,
        'erp-click-backups'
      ),
      accessKeyId:
        typeof payload.accessKeyId === 'string' ? payload.accessKeyId.trim() : existing.accessKeyId || '',
      secretAccessKey:
        typeof payload.secretAccessKey === 'string' && payload.secretAccessKey.trim()
          ? payload.secretAccessKey.trim()
          : existing.secretAccessKey,
    };
  } else if (provider === 'webdav') {
    const existing = vault.webdav || {};
    const nextUrl =
      typeof payload.url === 'string' ? payload.url.trim().replace(/\/+$/, '') : existing.url || '';
    if (nextUrl) {
      const check = validateExternalUrl(nextUrl);
      if (!check.ok) throw new Error(check.error);
    }
    vault.webdav = {
      url: nextUrl,
      username: typeof payload.username === 'string' ? payload.username.trim() : existing.username || '',
      password:
        typeof payload.password === 'string' && payload.password.length > 0
          ? payload.password
          : existing.password,
      folder: sanitizeFolderSegment(
        typeof payload.folder === 'string' ? payload.folder : existing.folder,
        'ERP_Click_Backups'
      ),
    };
  } else if (provider === 'github') {
    const existing = vault.github || {};
    const rawRepo = typeof payload.repo === 'string' ? payload.repo.trim() : existing.repo || '';
    if (rawRepo && !/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(rawRepo)) {
      throw new Error('GitHub repository must follow "owner/repo" format.');
    }
    vault.github = {
      repo: rawRepo,
      branch: (typeof payload.branch === 'string' ? payload.branch.trim() : existing.branch) || 'main',
      folder: sanitizeFolderSegment(
        typeof payload.folder === 'string' ? payload.folder : existing.folder,
        'erp-backups'
      ),
      token:
        typeof payload.token === 'string' && payload.token.trim()
          ? payload.token.trim()
          : existing.token,
    };
  } else if (provider === 'dropbox') {
    const existing = vault.dropbox || {};
    vault.dropbox = {
      folder: sanitizeFolderSegment(
        typeof payload.folder === 'string' ? payload.folder : existing.folder,
        'ERP Click Backups'
      ),
      appKey: typeof payload.appKey === 'string' ? payload.appKey.trim() : existing.appKey || '',
      appSecret:
        typeof payload.appSecret === 'string' && payload.appSecret.trim()
          ? payload.appSecret.trim()
          : existing.appSecret,
      refreshToken:
        typeof payload.refreshToken === 'string' && payload.refreshToken.trim()
          ? payload.refreshToken.trim()
          : existing.refreshToken,
      accessToken:
        typeof payload.accessToken === 'string' && payload.accessToken.trim()
          ? payload.accessToken.trim()
          : existing.accessToken,
    };
    dropboxTokenCache = null;
  } else if (provider === 'google_drive') {
    const existing = vault.google_drive || {};
    const rawMode =
      typeof payload.authMode === 'string' ? payload.authMode : existing.authMode || 'refresh_token';
    const authMode =
      rawMode === 'service_account' ? ('service_account' as const) : ('refresh_token' as const);
    const rawPrivateKey =
      typeof payload.serviceAccountPrivateKey === 'string' && payload.serviceAccountPrivateKey.trim()
        ? payload.serviceAccountPrivateKey.replace(/\\n/g, '\n').trim()
        : existing.serviceAccountPrivateKey;
    vault.google_drive = {
      authMode,
      folder: sanitizeFolderSegment(
        typeof payload.folder === 'string' ? payload.folder : existing.folder,
        'ERP Click Backups'
      ),
      folderId:
        typeof payload.folderId === 'string' ? payload.folderId.trim() : existing.folderId || '',
      clientId:
        typeof payload.clientId === 'string' ? payload.clientId.trim() : existing.clientId || '',
      clientSecret:
        typeof payload.clientSecret === 'string' && payload.clientSecret.trim()
          ? payload.clientSecret.trim()
          : existing.clientSecret,
      refreshToken:
        typeof payload.refreshToken === 'string' && payload.refreshToken.trim()
          ? payload.refreshToken.trim()
          : existing.refreshToken,
      serviceAccountEmail:
        typeof payload.serviceAccountEmail === 'string'
          ? payload.serviceAccountEmail.trim()
          : existing.serviceAccountEmail || '',
      serviceAccountPrivateKey: rawPrivateKey,
    };
    googleDriveTokenCache = null;
  } else if (provider === 'webhook') {
    const existing = vault.webhook || {};
    const nextUrl = typeof payload.url === 'string' ? payload.url.trim() : existing.url || '';
    if (nextUrl) {
      const check = validateExternalUrl(nextUrl);
      if (!check.ok) throw new Error(check.error);
    }
    const authRaw = typeof payload.authType === 'string' ? payload.authType : existing.authType || 'bearer';
    const authType =
      authRaw === 'none' || authRaw === 'header_key' ? authRaw : ('bearer' as const);
    vault.webhook = {
      url: nextUrl,
      authType,
      headerName:
        (typeof payload.headerName === 'string' ? payload.headerName.trim() : existing.headerName) ||
        'X-API-Key',
      secretToken:
        typeof payload.secretToken === 'string' && payload.secretToken.trim()
          ? payload.secretToken.trim()
          : existing.secretToken,
    };
  }

  writeVault(vault);
  return getIntegrationsStatus();
}

export function disconnectIntegration(provider: PermanentCloudProviderId) {
  if (provider === 'server_vault') {
    return getIntegrationsStatus();
  }
  const vault = readVault();
  delete vault[provider];
  if (provider === 'dropbox') {
    dropboxTokenCache = null;
  }
  if (provider === 'google_drive') {
    googleDriveTokenCache = null;
  }
  writeVault(vault);
  return getIntegrationsStatus();
}

// ---------------------------------------------------------------------------
// 1. SERVER VAULT (Built-in Permanent Server Storage)
// ---------------------------------------------------------------------------
export function listServerVaultBackups(): CloudBackupFileEntry[] {
  const dir = ensureServerBackupDir();
  const names = fs.readdirSync(dir).filter(name => name.endsWith('.json'));
  const entries: CloudBackupFileEntry[] = [];
  for (const name of names) {
    try {
      const filePath = resolveVaultBackupPath(name);
      const stat = fs.statSync(filePath);
      if (!stat.isFile()) continue;
      entries.push({
        id: name,
        name,
        size: stat.size,
        modifiedTime: stat.mtime.toISOString(),
        provider: 'server_vault',
      });
    } catch {
      // skip invalid file
    }
  }
  return entries.sort((a, b) => Date.parse(b.modifiedTime || '') - Date.parse(a.modifiedTime || ''));
}

function uploadServerVaultBackup(
  fileName: string,
  jsonContent: string,
  retentionLimit = 25
): CloudBackupFileEntry {
  const safeName = sanitizeBackupFilename(fileName);
  const filePath = resolveVaultBackupPath(safeName);
  fs.writeFileSync(filePath, jsonContent, { encoding: 'utf8', mode: 0o600 });
  const stat = fs.statSync(filePath);

  const maxKeep = Math.max(1, Math.min(200, Number(retentionLimit) || 25));
  const all = listServerVaultBackups();
  if (all.length > maxKeep) {
    for (const old of all.slice(maxKeep)) {
      try {
        fs.unlinkSync(resolveVaultBackupPath(old.name));
      } catch {
        // ignore
      }
    }
  }

  return {
    id: safeName,
    name: safeName,
    size: stat.size,
    modifiedTime: stat.mtime.toISOString(),
    provider: 'server_vault',
  };
}

// ---------------------------------------------------------------------------
// 2. S3-COMPATIBLE OBJECT STORAGE (AWS SigV4 via node:crypto)
// ---------------------------------------------------------------------------
function sha256Hex(data: string | Buffer): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac('sha256', key).update(data, 'utf8').digest();
}

function encodeRfc3986Path(rawPath: string): string {
  return rawPath
    .split('/')
    .map(seg => encodeURIComponent(seg).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase()))
    .join('/');
}

function buildS3RequestInfo(cfg: S3ConfigStored, objectKey = '') {
  if (!cfg.bucket || !cfg.accessKeyId || !cfg.secretAccessKey) {
    throw new Error('S3 Bucket, Access Key ID, and Secret Access Key are required.');
  }
  const region = (cfg.region || 'us-east-1').trim() || 'us-east-1';
  let baseUrl: URL;
  let pathPrefix = `/${encodeURIComponent(cfg.bucket)}`;
  if (cfg.endpoint) {
    const check = validateExternalUrl(cfg.endpoint);
    if (!check.ok) throw new Error(check.error);
    baseUrl = check.url;
    const basePath = baseUrl.pathname.replace(/\/+$/, '');
    pathPrefix = `${basePath}/${encodeURIComponent(cfg.bucket)}`;
  } else {
    baseUrl = new URL(`https://s3.${encodeURIComponent(region)}.amazonaws.com`);
  }

  const cleanKey = objectKey.replace(/^\/+/, '');
  const fullPath = cleanKey ? `${pathPrefix}/${encodeRfc3986Path(cleanKey)}` : `${pathPrefix}/`;
  return { baseUrl, region, fullPath };
}

async function signedS3Fetch(
  cfg: S3ConfigStored,
  method: 'GET' | 'PUT' | 'DELETE',
  objectKey: string,
  queryParams: Record<string, string> = {},
  body = ''
) {
  const { baseUrl, region, fullPath } = buildS3RequestInfo(cfg, objectKey);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(body);

  const sortedQuery = Object.keys(queryParams)
    .sort()
    .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(queryParams[k])}`)
    .join('&');

  const hostHeader = baseUrl.host;
  const canonicalHeaders =
    `host:${hostHeader}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';

  const canonicalRequest = [
    method,
    fullPath,
    sortedQuery,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${cfg.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, 's3');
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign, 'utf8').digest('hex');

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const targetUrl = `${baseUrl.origin}${fullPath}${sortedQuery ? `?${sortedQuery}` : ''}`;
  const res = await fetch(targetUrl, {
    method,
    headers: {
      Host: hostHeader,
      'x-amz-date': amzDate,
      'x-amz-content-sha256': payloadHash,
      Authorization: authorization,
      ...(method === 'PUT' ? { 'Content-Type': 'application/json' } : {}),
    },
    body: method === 'PUT' ? body : undefined,
    signal: AbortSignal.timeout(25000),
  });

  const text = await res.text();
  if (!res.ok) {
    const msgMatch = text.match(/<Message>([^<]+)<\/Message>/i);
    throw new Error(msgMatch?.[1] || `S3 error (HTTP ${res.status})`);
  }
  return text;
}

async function listS3Backups(cfg: S3ConfigStored): Promise<CloudBackupFileEntry[]> {
  const folder = sanitizeFolderSegment(cfg.folder, 'erp-click-backups');
  const xml = await signedS3Fetch(cfg, 'GET', '', {
    'list-type': '2',
    'max-keys': '50',
    prefix: `${folder}/`,
  });

  const entries: CloudBackupFileEntry[] = [];
  const blockRe = /<Contents>([\s\S]*?)<\/Contents>/gi;
  let m: RegExpExecArray | null;
  while ((m = blockRe.exec(xml)) !== null) {
    const block = m[1];
    const key = block.match(/<Key>([^<]+)<\/Key>/i)?.[1] || '';
    if (!key || key.endsWith('/')) continue;
    const size = Number(block.match(/<Size>(\d+)<\/Size>/i)?.[1] || 0);
    const modifiedTime = block.match(/<LastModified>([^<]+)<\/LastModified>/i)?.[1];
    const name = key.split('/').pop() || key;
    if (!name.endsWith('.json')) continue;
    entries.push({
      id: key,
      name,
      size: Number.isFinite(size) ? size : undefined,
      modifiedTime,
      provider: 's3',
      path: key,
    });
  }
  return entries.sort((a, b) => Date.parse(b.modifiedTime || '') - Date.parse(a.modifiedTime || ''));
}

// ---------------------------------------------------------------------------
// 3. WEBDAV (Nextcloud / ownCloud / Synology / Storage Box)
// ---------------------------------------------------------------------------
function webDavAuthHeaders(cfg: WebDavConfigStored): Record<string, string> {
  if (!cfg.url || !cfg.username || !cfg.password) {
    throw new Error('WebDAV URL, username, and password are required.');
  }
  const check = validateExternalUrl(cfg.url);
  if (!check.ok) throw new Error(check.error);
  const basic = Buffer.from(`${cfg.username}:${cfg.password}`, 'utf8').toString('base64');
  return { Authorization: `Basic ${basic}` };
}

async function ensureWebDavFolder(cfg: WebDavConfigStored): Promise<string> {
  const headers = webDavAuthHeaders(cfg);
  const baseUrl = cfg.url!.replace(/\/+$/, '');
  const folder = sanitizeFolderSegment(cfg.folder, 'ERP_Click_Backups');
  const folderUrl = `${baseUrl}/${encodeRfc3986Path(folder)}`;

  // Create folder if missing (405/200/201/204 all mean exists or created)
  const mkRes = await fetch(folderUrl, {
    method: 'MKCOL',
    headers,
    signal: AbortSignal.timeout(15000),
  });
  if (!mkRes.ok && mkRes.status !== 405 && mkRes.status !== 301) {
    throw new Error(`WebDAV folder setup failed (HTTP ${mkRes.status})`);
  }
  return folderUrl;
}

async function listWebDavBackups(cfg: WebDavConfigStored): Promise<CloudBackupFileEntry[]> {
  const headers = webDavAuthHeaders(cfg);
  const baseUrl = cfg.url!.replace(/\/+$/, '');
  const folder = sanitizeFolderSegment(cfg.folder, 'ERP_Click_Backups');
  const folderUrl = `${baseUrl}/${encodeRfc3986Path(folder)}/`;

  const res = await fetch(folderUrl, {
    method: 'PROPFIND',
    headers: {
      ...headers,
      Depth: '1',
      'Content-Type': 'application/xml',
    },
    signal: AbortSignal.timeout(20000),
  });
  if (res.status === 404) return [];
  if (!res.ok) {
    throw new Error(`WebDAV list failed (HTTP ${res.status})`);
  }

  const xml = await res.text();
  const entries: CloudBackupFileEntry[] = [];
  const respRe = /<(?:[a-z0-9]+:)?response\b[^>]*>([\s\S]*?)<\/(?:[a-z0-9]+:)?response>/gi;
  let match: RegExpExecArray | null;
  while ((match = respRe.exec(xml)) !== null) {
    const block = match[1];
    const hrefRaw = block.match(/<(?:[a-z0-9]+:)?href>([^<]+)<\/(?:[a-z0-9]+:)?href>/i)?.[1] || '';
    const decodedHref = decodeURIComponent(hrefRaw.replace(/\/+$/, ''));
    const name = decodedHref.split('/').pop() || '';
    if (!name || !name.endsWith('.json')) continue;
    const sizeMatch = block.match(/<(?:[a-z0-9]+:)?getcontentlength>(\d+)<\/(?:[a-z0-9]+:)?getcontentlength>/i);
    const modMatch = block.match(/<(?:[a-z0-9]+:)?getlastmodified>([^<]+)<\/(?:[a-z0-9]+:)?getlastmodified>/i);
    const parsedMod = modMatch?.[1] ? new Date(modMatch[1]).toISOString() : undefined;
    entries.push({
      id: name,
      name,
      size: sizeMatch ? Number(sizeMatch[1]) : undefined,
      modifiedTime: parsedMod,
      provider: 'webdav',
      path: `${folder}/${name}`,
    });
  }
  return entries.sort((a, b) => Date.parse(b.modifiedTime || '') - Date.parse(a.modifiedTime || ''));
}

// ---------------------------------------------------------------------------
// 4. GITHUB PRIVATE REPOSITORY
// ---------------------------------------------------------------------------
function githubHeaders(cfg: GitHubConfigStored): Record<string, string> {
  if (!cfg.repo || !cfg.token) {
    throw new Error('GitHub repository (owner/repo) and Personal Access Token are required.');
  }
  return {
    Authorization: `Bearer ${cfg.token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'ERP-Click-Cloud-Backup',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

async function listGitHubBackups(cfg: GitHubConfigStored): Promise<CloudBackupFileEntry[]> {
  const headers = githubHeaders(cfg);
  const folder = sanitizeFolderSegment(cfg.folder, 'erp-backups');
  const branch = encodeURIComponent(cfg.branch || 'main');
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${encodeRfc3986Path(folder)}?ref=${branch}`;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
  if (res.status === 404) return [];
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { message?: string })?.message || `GitHub error (HTTP ${res.status})`);
  }
  const items = (await res.json()) as Array<{ name: string; path: string; size?: number; type?: string }>;
  if (!Array.isArray(items)) return [];
  return items
    .filter(item => item.type === 'file' && item.name.endsWith('.json'))
    .map(item => ({
      id: item.path,
      name: item.name,
      size: item.size,
      provider: 'github' as const,
      path: item.path,
    }))
    .sort((a, b) => b.name.localeCompare(a.name));
}

// ---------------------------------------------------------------------------
// 5. DROPBOX (Auto-refreshing permanent Refresh Token or Access Token)
// ---------------------------------------------------------------------------
async function resolveDropboxAccessToken(cfg: DropboxConfigStored): Promise<string> {
  if (cfg.refreshToken && cfg.appKey && cfg.appSecret) {
    const cacheKey = `${cfg.appKey}:${cfg.refreshToken.slice(-8)}`;
    if (dropboxTokenCache && dropboxTokenCache.cacheKey === cacheKey && Date.now() < dropboxTokenCache.expiresAt) {
      return dropboxTokenCache.token;
    }
    const form = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: cfg.refreshToken,
      client_id: cfg.appKey,
      client_secret: cfg.appSecret,
    });
    const res = await fetch('https://api.dropboxapi.com/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: AbortSignal.timeout(15000),
    });
    const data = (await res.json()) as { access_token?: string; expires_in?: number; error_description?: string };
    if (!res.ok || !data.access_token) {
      throw new Error(data.error_description || `Dropbox token refresh failed (HTTP ${res.status})`);
    }
    dropboxTokenCache = {
      token: data.access_token,
      expiresAt: Date.now() + Math.max(300, (Number(data.expires_in) || 14400) - 120) * 1000,
      cacheKey,
    };
    return data.access_token;
  }
  if (cfg.accessToken) {
    return cfg.accessToken;
  }
  throw new Error('Dropbox credentials are required (Refresh Token + App Key/Secret, or Access Token).');
}

async function listDropboxBackups(cfg: DropboxConfigStored): Promise<CloudBackupFileEntry[]> {
  const token = await resolveDropboxAccessToken(cfg);
  const folder = '/' + sanitizeFolderSegment(cfg.folder, 'ERP Click Backups');
  const res = await fetch('https://api.dropboxapi.com/2/files/list_folder', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ path: folder, limit: 50 }),
    signal: AbortSignal.timeout(20000),
  });
  if (res.status === 409) {
    return [];
  }
  const data = (await res.json()) as {
    entries?: Array<{ '.tag'?: string; id?: string; name: string; path_lower?: string; path_display?: string; size?: number; server_modified?: string }>;
    error_summary?: string;
  };
  if (!res.ok) {
    throw new Error(data.error_summary || `Dropbox list failed (HTTP ${res.status})`);
  }
  return (data.entries || [])
    .filter(e => e['.tag'] === 'file' && e.name.endsWith('.json'))
    .map(e => ({
      id: e.path_lower || e.path_display || `${folder}/${e.name}`,
      name: e.name,
      size: e.size,
      modifiedTime: e.server_modified,
      provider: 'dropbox' as const,
      path: e.path_display || `${folder}/${e.name}`,
    }))
    .sort((a, b) => Date.parse(b.modifiedTime || '') - Date.parse(a.modifiedTime || ''));
}

// ---------------------------------------------------------------------------
// 5B. GOOGLE DRIVE PERMANENT (Client ID + Secret + Refresh Token OR Service Account)
// ---------------------------------------------------------------------------
function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function validateGoogleDriveId(rawId: string): string {
  const clean = String(rawId || '').trim();
  if (!clean || !/^[a-zA-Z0-9_-]{3,200}$/.test(clean)) {
    throw new Error('Invalid Google Drive file or folder ID.');
  }
  return clean;
}

async function resolveGoogleDriveAccessToken(cfg: GoogleDriveConfigStored): Promise<string> {
  if (cfg.authMode === 'service_account') {
    if (!cfg.serviceAccountEmail || !cfg.serviceAccountPrivateKey) {
      throw new Error('Service Account Email and Private Key are required.');
    }
    const cacheKey = `sa:${cfg.serviceAccountEmail}:${cfg.serviceAccountPrivateKey.slice(-16)}`;
    if (googleDriveTokenCache && googleDriveTokenCache.cacheKey === cacheKey && Date.now() < googleDriveTokenCache.expiresAt) {
      return googleDriveTokenCache.token;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const headerB64 = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claimB64 = base64UrlEncode(
      JSON.stringify({
        iss: cfg.serviceAccountEmail,
        scope: 'https://www.googleapis.com/auth/drive',
        aud: 'https://oauth2.googleapis.com/token',
        exp: nowSec + 3600,
        iat: nowSec,
      })
    );
    const signingInput = `${headerB64}.${claimB64}`;
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(signingInput, 'utf8');
    const signature = signer.sign(cfg.serviceAccountPrivateKey);
    const jwt = `${signingInput}.${base64UrlEncode(signature)}`;

    const form = new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    });
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: AbortSignal.timeout(15000),
    });
    const data = (await res.json()) as { access_token?: string; expires_in?: number; error_description?: string; error?: string };
    if (!res.ok || !data.access_token) {
      throw new Error(data.error_description || data.error || `Google Service Account auth failed (HTTP ${res.status})`);
    }
    googleDriveTokenCache = {
      token: data.access_token,
      expiresAt: Date.now() + Math.max(300, (Number(data.expires_in) || 3600) - 120) * 1000,
      cacheKey,
    };
    return data.access_token;
  }

  if (!cfg.clientId || !cfg.clientSecret || !cfg.refreshToken) {
    throw new Error('Google Drive Client ID, Client Secret, and Refresh Token are required.');
  }
  const cacheKey = `rt:${cfg.clientId}:${cfg.refreshToken.slice(-8)}`;
  if (googleDriveTokenCache && googleDriveTokenCache.cacheKey === cacheKey && Date.now() < googleDriveTokenCache.expiresAt) {
    return googleDriveTokenCache.token;
  }
  const form = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: cfg.refreshToken,
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
  });
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
    signal: AbortSignal.timeout(15000),
  });
  const data = (await res.json()) as { access_token?: string; expires_in?: number; error_description?: string; error?: string };
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || `Google Drive token refresh failed (HTTP ${res.status})`);
  }
  googleDriveTokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + Math.max(300, (Number(data.expires_in) || 3600) - 120) * 1000,
    cacheKey,
  };
  return data.access_token;
}

async function resolveOrCreateGoogleDriveFolder(
  token: string,
  cfg: GoogleDriveConfigStored,
  createIfMissing: boolean
): Promise<string | null> {
  if (cfg.folderId) {
    return validateGoogleDriveId(cfg.folderId);
  }
  const folderName = sanitizeFolderSegment(cfg.folder, 'ERP Click Backups').split('/').pop() || 'ERP Click Backups';
  const safeName = folderName.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const q = `name='${safeName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)&spaces=drive&supportsAllDrives=true&includeItemsFromAllDrives=true`,
    {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(15000),
    }
  );
  const searchData = (await searchRes.json()) as { files?: Array<{ id: string }>; error?: { message?: string } };
  if (!searchRes.ok) {
    throw new Error(searchData.error?.message || `Google Drive folder lookup failed (HTTP ${searchRes.status})`);
  }
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }
  if (!createIfMissing) return null;

  const createRes = await fetch(
    'https://www.googleapis.com/drive/v3/files?fields=id&supportsAllDrives=true',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: folderName,
        mimeType: 'application/vnd.google-apps.folder',
      }),
      signal: AbortSignal.timeout(15000),
    }
  );
  const created = (await createRes.json()) as { id?: string; error?: { message?: string } };
  if (!createRes.ok || !created.id) {
    throw new Error(created.error?.message || `Google Drive folder create failed (HTTP ${createRes.status})`);
  }
  return created.id;
}

async function listGoogleDriveBackups(cfg: GoogleDriveConfigStored): Promise<CloudBackupFileEntry[]> {
  const token = await resolveGoogleDriveAccessToken(cfg);
  const folderId = await resolveOrCreateGoogleDriveFolder(token, cfg, false);
  if (!folderId) return [];

  const q = `'${folderId}' in parents and trashed=false and (mimeType='application/json' or name contains '.json')`;
  const url =
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}` +
    `&orderBy=modifiedTime desc&pageSize=50&fields=files(id,name,size,modifiedTime)&supportsAllDrives=true&includeItemsFromAllDrives=true`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(20000),
  });
  const data = (await res.json()) as {
    files?: Array<{ id: string; name: string; size?: string; modifiedTime?: string }>;
    error?: { message?: string };
  };
  if (!res.ok) {
    throw new Error(data.error?.message || `Google Drive list failed (HTTP ${res.status})`);
  }
  return (data.files || []).map(f => ({
    id: f.id,
    name: f.name,
    size: f.size ? Number(f.size) : undefined,
    modifiedTime: f.modifiedTime,
    provider: 'google_drive' as const,
  }));
}

// ---------------------------------------------------------------------------
// UNIFIED OPERATIONS FOR ALL PERMANENT CLOUD PROVIDERS
// ---------------------------------------------------------------------------
export async function testIntegrationConnection(provider: PermanentCloudProviderId): Promise<{
  ok: boolean;
  message: string;
}> {
  const vault = readVault();
  if (provider === 'server_vault') {
    const files = listServerVaultBackups();
    return {
      ok: true,
      message: `Server Storage Vault is active and permanent (${files.length} backup(s) stored).`,
    };
  }
  if (provider === 's3') {
    const cfg = getEffectiveS3(vault);
    await listS3Backups(cfg);
    return { ok: true, message: `Connected to S3 bucket "${cfg.bucket}" permanently.` };
  }
  if (provider === 'webdav') {
    const cfg = getEffectiveWebDav(vault);
    await ensureWebDavFolder(cfg);
    return { ok: true, message: `Connected to WebDAV "${cfg.url}" permanently.` };
  }
  if (provider === 'github') {
    const cfg = getEffectiveGitHub(vault);
    const headers = githubHeaders(cfg);
    const res = await fetch(`https://api.github.com/repos/${cfg.repo}`, {
      headers,
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string })?.message || `GitHub error (HTTP ${res.status})`);
    }
    return { ok: true, message: `Connected to GitHub repo "${cfg.repo}" permanently.` };
  }
  if (provider === 'dropbox') {
    const cfg = getEffectiveDropbox(vault);
    const token = await resolveDropboxAccessToken(cfg);
    const res = await fetch('https://api.dropboxapi.com/2/users/get_current_account', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      throw new Error(`Dropbox auth failed (HTTP ${res.status})`);
    }
    const acct = (await res.json()) as { email?: string; name?: { display_name?: string } };
    return {
      ok: true,
      message: `Connected to Dropbox (${acct.email || acct.name?.display_name || 'Account'}) permanently.`,
    };
  }
  if (provider === 'google_drive') {
    const cfg = getEffectiveGoogleDrive(vault);
    const token = await resolveGoogleDriveAccessToken(cfg);
    const aboutRes = await fetch('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress,displayName)', {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(15000),
    });
    const aboutData = (await aboutRes.json()) as {
      user?: { emailAddress?: string; displayName?: string };
      error?: { message?: string };
    };
    if (!aboutRes.ok) {
      throw new Error(aboutData.error?.message || `Google Drive auth failed (HTTP ${aboutRes.status})`);
    }
    if (cfg.folderId) {
      const fId = validateGoogleDriveId(cfg.folderId);
      const folderRes = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fId)}?fields=id,name,mimeType&supportsAllDrives=true`,
        {
          headers: { Authorization: `Bearer ${token}` },
          signal: AbortSignal.timeout(15000),
        }
      );
      if (!folderRes.ok) {
        const fErr = (await folderRes.json().catch(() => ({}))) as { error?: { message?: string } };
        throw new Error(
          fErr.error?.message ||
            `Folder ID "${fId}" is not accessible (ensure it is shared with the connected Google/Service account).`
        );
      }
    }
    const acct = aboutData.user?.emailAddress || aboutData.user?.displayName || cfg.serviceAccountEmail || 'Google Drive';
    return {
      ok: true,
      message: `Connected to Google Drive (${acct}) permanently.`,
    };
  }
  if (provider === 'webhook') {
    const cfg = getEffectiveWebhook(vault);
    if (!cfg.url) throw new Error('Webhook URL is required.');
    const check = validateExternalUrl(cfg.url);
    if (!check.ok) throw new Error(check.error);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (cfg.secretToken) {
      if (cfg.authType === 'header_key') {
        headers[cfg.headerName || 'X-API-Key'] = cfg.secretToken;
      } else if (cfg.authType === 'bearer') {
        headers.Authorization = `Bearer ${cfg.secretToken}`;
      }
    }
    const res = await fetch(check.url.toString(), {
      method: 'POST',
      headers,
      body: JSON.stringify({
        event: 'erp_backup_ping',
        timestamp: new Date().toISOString(),
        source: 'ERP Click Cloud Integrations',
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      throw new Error(`Webhook endpoint returned HTTP ${res.status}`);
    }
    return { ok: true, message: `Webhook endpoint responded with HTTP ${res.status}.` };
  }
  throw new Error('Unknown integration provider.');
}

export async function listProviderBackups(
  provider: PermanentCloudProviderId
): Promise<CloudBackupFileEntry[]> {
  const vault = readVault();
  if (provider === 'server_vault') return listServerVaultBackups();
  if (provider === 's3') return listS3Backups(getEffectiveS3(vault));
  if (provider === 'webdav') return listWebDavBackups(getEffectiveWebDav(vault));
  if (provider === 'github') return listGitHubBackups(getEffectiveGitHub(vault));
  if (provider === 'dropbox') return listDropboxBackups(getEffectiveDropbox(vault));
  if (provider === 'google_drive') return listGoogleDriveBackups(getEffectiveGoogleDrive(vault));
  return [];
}

export async function uploadProviderBackup(
  provider: PermanentCloudProviderId,
  fileName: string,
  jsonContent: string,
  retentionLimit = 25
): Promise<CloudBackupFileEntry> {
  const vault = readVault();
  const safeName = sanitizeBackupFilename(fileName);

  if (provider === 'server_vault') {
    return uploadServerVaultBackup(safeName, jsonContent, retentionLimit);
  }
  if (provider === 's3') {
    const cfg = getEffectiveS3(vault);
    const folder = sanitizeFolderSegment(cfg.folder, 'erp-click-backups');
    const key = `${folder}/${safeName}`;
    await signedS3Fetch(cfg, 'PUT', key, {}, jsonContent);
    return {
      id: key,
      name: safeName,
      size: Buffer.byteLength(jsonContent, 'utf8'),
      modifiedTime: new Date().toISOString(),
      provider: 's3',
      path: key,
    };
  }
  if (provider === 'webdav') {
    const cfg = getEffectiveWebDav(vault);
    const folderUrl = await ensureWebDavFolder(cfg);
    const headers = webDavAuthHeaders(cfg);
    const res = await fetch(`${folderUrl}/${encodeURIComponent(safeName)}`, {
      method: 'PUT',
      headers: {
        ...headers,
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: jsonContent,
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok && res.status !== 201 && res.status !== 204) {
      throw new Error(`WebDAV upload failed (HTTP ${res.status})`);
    }
    return {
      id: safeName,
      name: safeName,
      size: Buffer.byteLength(jsonContent, 'utf8'),
      modifiedTime: new Date().toISOString(),
      provider: 'webdav',
    };
  }
  if (provider === 'github') {
    const cfg = getEffectiveGitHub(vault);
    const headers = githubHeaders(cfg);
    const folder = sanitizeFolderSegment(cfg.folder, 'erp-backups');
    const filePath = `${folder}/${safeName}`;
    const url = `https://api.github.com/repos/${cfg.repo}/contents/${encodeRfc3986Path(filePath)}`;
    const res = await fetch(url, {
      method: 'PUT',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: `ERP Click automated backup: ${safeName}`,
        content: Buffer.from(jsonContent, 'utf8').toString('base64'),
        branch: cfg.branch || 'main',
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string })?.message || `GitHub upload failed (HTTP ${res.status})`);
    }
    return {
      id: filePath,
      name: safeName,
      size: Buffer.byteLength(jsonContent, 'utf8'),
      modifiedTime: new Date().toISOString(),
      provider: 'github',
      path: filePath,
    };
  }
  if (provider === 'dropbox') {
    const cfg = getEffectiveDropbox(vault);
    const token = await resolveDropboxAccessToken(cfg);
    const folder = '/' + sanitizeFolderSegment(cfg.folder, 'ERP Click Backups');
    const fullPath = `${folder}/${safeName}`;
    const res = await fetch('https://content.dropboxapi.com/2/files/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/octet-stream',
        'Dropbox-API-Arg': JSON.stringify({
          path: fullPath,
          mode: 'overwrite',
          autorename: false,
          mute: true,
        }),
      },
      body: jsonContent,
      signal: AbortSignal.timeout(30000),
    });
    const data = (await res.json()) as { id?: string; path_lower?: string; size?: number; server_modified?: string; error_summary?: string };
    if (!res.ok) {
      throw new Error(data.error_summary || `Dropbox upload failed (HTTP ${res.status})`);
    }
    return {
      id: data.path_lower || fullPath,
      name: safeName,
      size: data.size || Buffer.byteLength(jsonContent, 'utf8'),
      modifiedTime: data.server_modified || new Date().toISOString(),
      provider: 'dropbox',
      path: fullPath,
    };
  }
  if (provider === 'google_drive') {
    const cfg = getEffectiveGoogleDrive(vault);
    const token = await resolveGoogleDriveAccessToken(cfg);
    const folderId = await resolveOrCreateGoogleDriveFolder(token, cfg, true);
    if (!folderId) throw new Error('Unable to resolve target Google Drive folder.');

    const boundary = `erp_gdrive_boundary_${Date.now()}`;
    const metadata = {
      name: safeName,
      mimeType: 'application/json',
      parents: [folderId],
    };
    const body =
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${jsonContent}\r\n` +
      `--${boundary}--`;

    const res = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size,modifiedTime&supportsAllDrives=true',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body,
        signal: AbortSignal.timeout(30000),
      }
    );
    const data = (await res.json()) as {
      id?: string;
      name?: string;
      size?: string;
      modifiedTime?: string;
      error?: { message?: string };
    };
    if (!res.ok || !data.id) {
      throw new Error(data.error?.message || `Google Drive upload failed (HTTP ${res.status})`);
    }
    return {
      id: data.id,
      name: data.name || safeName,
      size: data.size ? Number(data.size) : Buffer.byteLength(jsonContent, 'utf8'),
      modifiedTime: data.modifiedTime || new Date().toISOString(),
      provider: 'google_drive',
    };
  }
  if (provider === 'webhook') {
    const cfg = getEffectiveWebhook(vault);
    if (!cfg.url) throw new Error('Webhook URL is required.');
    const check = validateExternalUrl(cfg.url);
    if (!check.ok) throw new Error(check.error);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (cfg.secretToken) {
      if (cfg.authType === 'header_key') {
        headers[cfg.headerName || 'X-API-Key'] = cfg.secretToken;
      } else if (cfg.authType === 'bearer') {
        headers.Authorization = `Bearer ${cfg.secretToken}`;
      }
    }
    let parsedSnapshot: unknown = null;
    try {
      parsedSnapshot = JSON.parse(jsonContent);
    } catch {
      parsedSnapshot = jsonContent;
    }
    const res = await fetch(check.url.toString(), {
      method: 'POST',
      headers,
      body: JSON.stringify({
        event: 'erp_backup_snapshot',
        fileName: safeName,
        createdAt: new Date().toISOString(),
        backup: parsedSnapshot,
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) {
      throw new Error(`Webhook delivery failed (HTTP ${res.status})`);
    }
    return {
      id: safeName,
      name: safeName,
      size: Buffer.byteLength(jsonContent, 'utf8'),
      modifiedTime: new Date().toISOString(),
      provider: 'webhook',
    };
  }
  throw new Error('Unknown integration provider.');
}

export async function downloadProviderBackup(
  provider: PermanentCloudProviderId,
  fileId: string
): Promise<string> {
  const vault = readVault();
  if (provider === 'server_vault') {
    const filePath = resolveVaultBackupPath(fileId);
    if (!fs.existsSync(filePath)) {
      throw new Error('Backup file not found in Server Vault.');
    }
    return fs.readFileSync(filePath, 'utf8');
  }
  if (provider === 's3') {
    const cfg = getEffectiveS3(vault);
    const folder = sanitizeFolderSegment(cfg.folder, 'erp-click-backups');
    const safeName = sanitizeBackupFilename(path.basename(fileId));
    return await signedS3Fetch(cfg, 'GET', `${folder}/${safeName}`);
  }
  if (provider === 'webdav') {
    const cfg = getEffectiveWebDav(vault);
    const headers = webDavAuthHeaders(cfg);
    const baseUrl = cfg.url!.replace(/\/+$/, '');
    const folder = sanitizeFolderSegment(cfg.folder, 'ERP_Click_Backups');
    const safeName = sanitizeBackupFilename(fileId);
    const res = await fetch(`${baseUrl}/${encodeRfc3986Path(folder)}/${encodeURIComponent(safeName)}`, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) throw new Error(`WebDAV download failed (HTTP ${res.status})`);
    return await res.text();
  }
  if (provider === 'github') {
    const cfg = getEffectiveGitHub(vault);
    const headers = githubHeaders(cfg);
    const folder = sanitizeFolderSegment(cfg.folder, 'erp-backups');
    const safeName = sanitizeBackupFilename(path.basename(fileId));
    const safePath = `${folder}/${safeName}`;
    const branch = encodeURIComponent(cfg.branch || 'main');
    const url = `https://api.github.com/repos/${cfg.repo}/contents/${encodeRfc3986Path(safePath)}?ref=${branch}`;
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(25000) });
    if (!res.ok) throw new Error(`GitHub download failed (HTTP ${res.status})`);
    const data = (await res.json()) as { content?: string; download_url?: string };
    if (data.content) {
      return Buffer.from(data.content.replace(/\n/g, ''), 'base64').toString('utf8');
    }
    if (data.download_url) {
      const dlRes = await fetch(data.download_url, { headers, signal: AbortSignal.timeout(25000) });
      if (dlRes.ok) return await dlRes.text();
    }
    throw new Error('Unable to read backup content from GitHub.');
  }
  if (provider === 'dropbox') {
    const cfg = getEffectiveDropbox(vault);
    const token = await resolveDropboxAccessToken(cfg);
    const folder = '/' + sanitizeFolderSegment(cfg.folder, 'ERP Click Backups');
    const safeName = sanitizeBackupFilename(path.basename(fileId));
    const res = await fetch('https://content.dropboxapi.com/2/files/download', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Dropbox-API-Arg': JSON.stringify({ path: `${folder}/${safeName}` }),
      },
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) throw new Error(`Dropbox download failed (HTTP ${res.status})`);
    return await res.text();
  }
  if (provider === 'google_drive') {
    const cfg = getEffectiveGoogleDrive(vault);
    const token = await resolveGoogleDriveAccessToken(cfg);
    const safeId = validateGoogleDriveId(fileId);
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(safeId)}?alt=media&supportsAllDrives=true`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(25000),
      }
    );
    if (!res.ok) throw new Error(`Google Drive download failed (HTTP ${res.status})`);
    return await res.text();
  }
  throw new Error('Download is not supported for this provider.');
}

export async function deleteProviderBackup(
  provider: PermanentCloudProviderId,
  fileId: string
): Promise<void> {
  const vault = readVault();
  if (provider === 'server_vault') {
    const filePath = resolveVaultBackupPath(fileId);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    return;
  }
  if (provider === 's3') {
    const cfg = getEffectiveS3(vault);
    const folder = sanitizeFolderSegment(cfg.folder, 'erp-click-backups');
    const safeName = sanitizeBackupFilename(path.basename(fileId));
    await signedS3Fetch(cfg, 'DELETE', `${folder}/${safeName}`);
    return;
  }
  if (provider === 'webdav') {
    const cfg = getEffectiveWebDav(vault);
    const headers = webDavAuthHeaders(cfg);
    const baseUrl = cfg.url!.replace(/\/+$/, '');
    const folder = sanitizeFolderSegment(cfg.folder, 'ERP_Click_Backups');
    const safeName = sanitizeBackupFilename(fileId);
    const res = await fetch(`${baseUrl}/${encodeRfc3986Path(folder)}/${encodeURIComponent(safeName)}`, {
      method: 'DELETE',
      headers,
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok && res.status !== 204 && res.status !== 404) {
      throw new Error(`WebDAV delete failed (HTTP ${res.status})`);
    }
    return;
  }
  if (provider === 'github') {
    const cfg = getEffectiveGitHub(vault);
    const headers = githubHeaders(cfg);
    const folder = sanitizeFolderSegment(cfg.folder, 'erp-backups');
    const safeName = sanitizeBackupFilename(path.basename(fileId));
    const safePath = `${folder}/${safeName}`;
    const branch = cfg.branch || 'main';
    const metaUrl = `https://api.github.com/repos/${cfg.repo}/contents/${encodeRfc3986Path(safePath)}?ref=${encodeURIComponent(branch)}`;
    const metaRes = await fetch(metaUrl, { headers, signal: AbortSignal.timeout(15000) });
    if (!metaRes.ok) throw new Error(`GitHub lookup failed (HTTP ${metaRes.status})`);
    const meta = (await metaRes.json()) as { sha?: string };
    if (!meta.sha) throw new Error('Missing GitHub file SHA for deletion.');
    const delUrl = `https://api.github.com/repos/${cfg.repo}/contents/${encodeRfc3986Path(safePath)}`;
    const delRes = await fetch(delUrl, {
      method: 'DELETE',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: `Delete backup ${safeName}`,
        sha: meta.sha,
        branch,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!delRes.ok) throw new Error(`GitHub delete failed (HTTP ${delRes.status})`);
    return;
  }
  if (provider === 'dropbox') {
    const cfg = getEffectiveDropbox(vault);
    const token = await resolveDropboxAccessToken(cfg);
    const folder = '/' + sanitizeFolderSegment(cfg.folder, 'ERP Click Backups');
    const safeName = sanitizeBackupFilename(path.basename(fileId));
    const res = await fetch('https://api.dropboxapi.com/2/files/delete_v2', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ path: `${folder}/${safeName}` }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`Dropbox delete failed (HTTP ${res.status})`);
    return;
  }
  if (provider === 'google_drive') {
    const cfg = getEffectiveGoogleDrive(vault);
    const token = await resolveGoogleDriveAccessToken(cfg);
    const safeId = validateGoogleDriveId(fileId);
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(safeId)}?supportsAllDrives=true`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(20000),
      }
    );
    if (!res.ok && res.status !== 204 && res.status !== 404) {
      throw new Error(`Google Drive delete failed (HTTP ${res.status})`);
    }
    return;
  }
  throw new Error('Delete is not supported for this provider.');
}
