import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = ['https://www.googleapis.com/auth/drive.file'] as const;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const createGoogleProvider = (loginHint?: string) => {
  const provider = new GoogleAuthProvider();
  SCOPES.forEach(scope => provider.addScope(scope));
  // Always allow selecting any Google account AND explicitly request Drive permission consent
  const params: Record<string, string> = {
    prompt: loginHint ? 'consent' : 'select_account consent',
    include_granted_scopes: 'true'
  };
  if (loginHint) {
    params.login_hint = loginHint;
  }
  provider.setCustomParameters(params);
  return provider;
};

let isSigningIn = false;
// In-memory cache ONLY (never store OAuth access tokens in localStorage or sessionStorage)
let cachedAccessToken: string | null = null;
let tokenExpiresAtMs = 0;
let currentUserRef: User | null = auth.currentUser;

export interface DriveAuthState {
  user: User | null;
  hasToken: boolean;
  needsAuth: boolean;
}

type AuthListener = (state: DriveAuthState) => void;
const listeners = new Set<AuthListener>();

const isTokenValid = (): boolean => {
  if (!cachedAccessToken) return false;
  if (tokenExpiresAtMs > 0 && Date.now() >= tokenExpiresAtMs) {
    cachedAccessToken = null;
    tokenExpiresAtMs = 0;
    return false;
  }
  return true;
};

const getCurrentState = (): DriveAuthState => ({
  user: currentUserRef,
  hasToken: isTokenValid(),
  needsAuth: !isTokenValid()
});

const notifyListeners = () => {
  const snapshot = getCurrentState();
  listeners.forEach(listener => listener(snapshot));
};

let authListenerStarted = false;
export const ensureDriveAuthListener = () => {
  if (authListenerStarted) return;
  authListenerStarted = true;
  onAuthStateChanged(auth, (user: User | null) => {
    currentUserRef = user;
    if (!user) {
      cachedAccessToken = null;
      tokenExpiresAtMs = 0;
    } else if (!cachedAccessToken && !isSigningIn) {
      cachedAccessToken = null;
      tokenExpiresAtMs = 0;
    }
    notifyListeners();
  });
};

export const subscribeDriveAuth = (listener: AuthListener): (() => void) => {
  ensureDriveAuthListener();
  listeners.add(listener);
  listener(getCurrentState());
  return () => {
    listeners.delete(listener);
  };
};

export const initDriveAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  ensureDriveAuthListener();
  return onAuthStateChanged(auth, (user: User | null) => {
    currentUserRef = user;
    if (user && cachedAccessToken) {
      onAuthSuccess?.(user, cachedAccessToken);
    } else if (!isSigningIn) {
      if (!user) cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export class DriveScopeMissingError extends Error {
  constructor(
    message = 'Google Drive permission was not granted in the Google sign-in consent screen.'
  ) {
    super(message);
    this.name = 'DriveScopeMissingError';
  }
}

export const signInWithGoogleDrive = async (
  loginHint?: string
): Promise<{ user: User; accessToken: string }> => {
  ensureDriveAuthListener();
  try {
    isSigningIn = true;
    const provider = createGoogleProvider(loginHint);
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to retrieve Google Drive access token');
    }

    // Default to 55 minutes in memory if tokeninfo omits expires_in
    let expiresAt = Date.now() + 55 * 60 * 1000;

    // Verify that the granted OAuth token actually includes the required Google Drive scope
    // (Google granular consent screens can complete login with the Drive checkbox unchecked).
    try {
      const tokenInfoRes = await fetch(
        `https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${encodeURIComponent(
          credential.accessToken
        )}`
      );
      if (tokenInfoRes.ok) {
        const tokenInfo = (await tokenInfoRes.json()) as {
          scope?: string;
          expires_in?: string | number;
        };
        const grantedScopes = (tokenInfo.scope || '').split(/\s+/);
        const hasDriveScope = SCOPES.every(s => grantedScopes.includes(s));
        if (!hasDriveScope) {
          cachedAccessToken = null;
          tokenExpiresAtMs = 0;
          currentUserRef = null;
          await auth.signOut();
          notifyListeners();
          throw new DriveScopeMissingError();
        }
        const expiresInSec = Number(tokenInfo.expires_in);
        if (Number.isFinite(expiresInSec) && expiresInSec > 120) {
          expiresAt = Date.now() + (expiresInSec - 90) * 1000;
        }
      }
    } catch (verifyErr) {
      if (verifyErr instanceof DriveScopeMissingError) {
        throw verifyErr;
      }
      // Ignore transient tokeninfo network failures; Drive API calls still check 401/403 below
    }

    cachedAccessToken = credential.accessToken;
    tokenExpiresAtMs = expiresAt;
    currentUserRef = result.user;
    notifyListeners();
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const signOutGoogleDrive = async (): Promise<void> => {
  cachedAccessToken = null;
  tokenExpiresAtMs = 0;
  currentUserRef = null;
  await auth.signOut();
  notifyListeners();
};

export const getDriveAccessToken = (): string | null => {
  if (!isTokenValid()) {
    notifyListeners();
    return null;
  }
  return cachedAccessToken;
};
export const getDriveUser = (): User | null => currentUserRef;

export class DriveAuthError extends Error {
  constructor(message = 'Google Drive session expired or unauthorized') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

export interface DriveBackupFile {
  id: string;
  name: string;
  size?: string;
  modifiedTime?: string;
  createdTime?: string;
  webViewLink?: string;
}

const escapeDriveQueryValue = (value: string) =>
  value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

const handleDriveResponseError = async (res: Response): Promise<never> => {
  if (res.status === 401) {
    cachedAccessToken = null;
    tokenExpiresAtMs = 0;
    notifyListeners();
    throw new DriveAuthError('Google Drive access token expired');
  }
  let detail = `HTTP ${res.status}`;
  let reason = '';
  try {
    const errJson = await res.json();
    detail = errJson?.error?.message || detail;
    reason = errJson?.error?.errors?.[0]?.reason || errJson?.error?.status || '';
  } catch {
    // ignore parse failure
  }
  if (
    res.status === 403 &&
    (/insufficient\s+authentication\s+scopes/i.test(detail) ||
      /insufficientPermissions/i.test(reason) ||
      /PERMISSION_DENIED/i.test(reason))
  ) {
    cachedAccessToken = null;
    tokenExpiresAtMs = 0;
    notifyListeners();
    throw new DriveScopeMissingError(detail);
  }
  throw new Error(detail);
};

export const sanitizeFolderName = (name?: string): string => {
  const trimmed = (name || '').trim();
  return trimmed.length > 0 ? trimmed : 'ERP Click Backups';
};

export const sanitizeFilePrefix = (prefix?: string): string => {
  const cleaned = (prefix || '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_');
  return cleaned.length > 0 ? cleaned : 'erp_click_backup';
};

export const findBackupFolderId = async (
  accessToken: string,
  folderName?: string
): Promise<string | null> => {
  const targetName = sanitizeFolderName(folderName);
  const query = `mimeType = 'application/vnd.google-apps.folder' and name = '${escapeDriveQueryValue(
    targetName
  )}' and trashed = false`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
    query
  )}&fields=files(id,name)&spaces=drive&pageSize=10`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok) return handleDriveResponseError(res);

  const data = (await res.json()) as { files?: Array<{ id: string; name: string }> };
  return data.files && data.files.length > 0 ? data.files[0].id : null;
};

export const ensureBackupFolder = async (
  accessToken: string,
  folderName?: string
): Promise<string> => {
  const existingId = await findBackupFolderId(accessToken, folderName);
  if (existingId) return existingId;

  const targetName = sanitizeFolderName(folderName);
  const res = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name: targetName,
      mimeType: 'application/vnd.google-apps.folder'
    })
  });
  if (!res.ok) return handleDriveResponseError(res);

  const created = (await res.json()) as { id: string };
  return created.id;
};

export const listDriveBackups = async (
  accessToken: string,
  folderName?: string
): Promise<{ folderId: string | null; files: DriveBackupFile[] }> => {
  const folderId = await findBackupFolderId(accessToken, folderName);
  if (!folderId) {
    return { folderId: null, files: [] };
  }

  const query = `'${escapeDriveQueryValue(
    folderId
  )}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
    query
  )}&orderBy=modifiedTime desc&pageSize=50&fields=files(id,name,size,modifiedTime,createdTime,webViewLink)`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok) return handleDriveResponseError(res);

  const data = (await res.json()) as { files?: DriveBackupFile[] };
  return {
    folderId,
    files: data.files || []
  };
};

export const buildBackupFileName = (prefix?: string): string => {
  const cleanPrefix = sanitizeFilePrefix(prefix);
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate()
  )}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
  return `${cleanPrefix}_${stamp}.json`;
};

export const uploadDriveBackup = async (
  accessToken: string,
  folderName: string | undefined,
  fileName: string,
  jsonContent: string
): Promise<DriveBackupFile> => {
  const folderId = await ensureBackupFolder(accessToken, folderName);
  const boundary = `erp_backup_boundary_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const metadata = {
    name: fileName,
    mimeType: 'application/json',
    parents: [folderId]
  };

  const multipartBody = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    jsonContent,
    `--${boundary}--`,
    ''
  ].join('\r\n');

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size,modifiedTime,createdTime,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`
      },
      body: multipartBody
    }
  );
  if (!res.ok) return handleDriveResponseError(res);

  return (await res.json()) as DriveBackupFile;
};

export const downloadDriveBackup = async (
  accessToken: string,
  fileId: string
): Promise<string> => {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` }
    }
  );
  if (!res.ok) return handleDriveResponseError(res);
  return await res.text();
};

export const deleteDriveBackup = async (
  accessToken: string,
  fileId: string
): Promise<void> => {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` }
    }
  );
  if (!res.ok && res.status !== 204) {
    return handleDriveResponseError(res);
  }
};
