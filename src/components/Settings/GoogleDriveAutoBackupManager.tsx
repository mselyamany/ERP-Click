import React, { useEffect, useRef, useState } from 'react';
import { useErp } from '../../context/ErpContext';
import {
  buildBackupFileName,
  DriveAuthError,
  DriveAuthState,
  DriveScopeMissingError,
  getDriveAccessToken,
  subscribeDriveAuth,
  uploadDriveBackup
} from '../../utils/googleDriveBackup';
import {
  fetchIntegrationsStatus,
  PermanentCloudProviderId,
  uploadIntegrationBackup
} from '../../utils/cloudIntegrationsClient';

const FREQUENCY_MS: Record<string, number> = {
  '15m': 15 * 60 * 1000,
  '30m': 30 * 60 * 1000,
  '1h': 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000
};

const normalizeBackupSnapshot = (json: string): string =>
  json.replace(
    /"(exportedAt|googleDriveLastBackupAt|googleDriveLastBackupFileName|cloudLastBackupAt|cloudLastBackupFileName|cloudLastBackupProvider)"\s*:\s*"[^"]*"\s*,?/g,
    ''
  );

export const GoogleDriveAutoBackupManager: React.FC = () => {
  const { systemSettings, updateSystemSettings, getBackupDataJSON } = useErp();

  const [authState, setAuthState] = useState<DriveAuthState>({
    user: null,
    hasToken: false,
    needsAuth: true
  });

  const isDriveUploadingRef = useRef(false);
  const lastDriveDigestRef = useRef<string | null>(null);
  const pendingDriveChangeSinceRef = useRef<number | null>(null);

  const isCloudUploadingRef = useRef(false);
  const lastCloudDigestRef = useRef<string | null>(null);
  const pendingCloudChangeSinceRef = useRef<number | null>(null);
  const permanentGoogleDriveActiveRef = useRef(false);

  const systemSettingsRef = useRef(systemSettings);
  systemSettingsRef.current = systemSettings;

  const getBackupDataJSONRef = useRef(getBackupDataJSON);
  getBackupDataJSONRef.current = getBackupDataJSON;

  const updateSystemSettingsRef = useRef(updateSystemSettings);
  updateSystemSettingsRef.current = updateSystemSettings;

  useEffect(() => {
    return subscribeDriveAuth(state => {
      setAuthState(state);
    });
  }, []);

  // 1. Always-On Permanent Cloud Solutions Auto-Backup (Server Vault, S3, WebDAV, GitHub, Dropbox, Webhook)
  useEffect(() => {
    const enabled = systemSettings.cloudAutoBackupEnabled ?? true;
    const providersList = Array.isArray(systemSettings.cloudEnabledProviders)
      ? systemSettings.cloudEnabledProviders
      : ['server_vault'];

    if (!enabled || providersList.length === 0) {
      pendingCloudChangeSinceRef.current = null;
      return;
    }

    if (lastCloudDigestRef.current === null) {
      try {
        lastCloudDigestRef.current = normalizeBackupSnapshot(getBackupDataJSONRef.current());
      } catch {
        // ignore
      }
    }

    const runCloudBackup = async (normalizedSnapshot?: string) => {
      if (isCloudUploadingRef.current) return;
      isCloudUploadingRef.current = true;
      try {
        const currentSettings = systemSettingsRef.current;
        const jsonPayload = getBackupDataJSONRef.current();
        const fileName = buildBackupFileName(
          currentSettings.cloudBackupFilePrefix || currentSettings.googleDriveFilePrefix
        );
        const statusMap = await fetchIntegrationsStatus();
        permanentGoogleDriveActiveRef.current = Boolean(statusMap.google_drive?.connected);
        const candidateProviders = new Set<string>(
          Array.isArray(currentSettings.cloudEnabledProviders)
            ? currentSettings.cloudEnabledProviders
            : ['server_vault']
        );
        if (currentSettings.googleDriveAutoBackupEnabled && statusMap.google_drive?.connected) {
          candidateProviders.add('google_drive');
        }
        const selected = Array.from(candidateProviders).filter(
          (id): id is PermanentCloudProviderId =>
            Boolean((statusMap as Record<string, { connected?: boolean }>)[id]?.connected)
        );

        if (selected.length === 0) return;

        const succeeded: string[] = [];
        await Promise.all(
          selected.map(async pid => {
            try {
              await uploadIntegrationBackup(pid, fileName, jsonPayload, currentSettings.backupLimit || 25);
              succeeded.push(pid);
            } catch (err) {
              console.warn(`Automatic backup failed for ${pid}:`, (err as Error)?.message || err);
            }
          })
        );

        if (succeeded.length > 0) {
          lastCloudDigestRef.current =
            normalizedSnapshot || normalizeBackupSnapshot(jsonPayload);
          pendingCloudChangeSinceRef.current = null;

          updateSystemSettingsRef.current({
            ...currentSettings,
            cloudLastBackupAt: new Date().toISOString(),
            cloudLastBackupFileName: fileName,
            cloudLastBackupProvider: succeeded.join(', ')
          });
          window.dispatchEvent(new CustomEvent('erp-cloud-backup-updated'));
        }
      } catch {
        // ignore transient network failures
      } finally {
        isCloudUploadingRef.current = false;
      }
    };

    const tickCloud = () => {
      const currentSettings = systemSettingsRef.current;
      if ((currentSettings.cloudAutoBackupEnabled ?? true) === false || isCloudUploadingRef.current) {
        return;
      }
      const frequency = currentSettings.cloudBackupFrequency || '1h';
      if (frequency === 'on_change') {
        try {
          const currentDigest = normalizeBackupSnapshot(getBackupDataJSONRef.current());
          if (!currentSettings.cloudLastBackupAt) {
            void runCloudBackup(currentDigest);
            return;
          }
          if (currentDigest !== lastCloudDigestRef.current) {
            const now = Date.now();
            if (pendingCloudChangeSinceRef.current === null) {
              pendingCloudChangeSinceRef.current = now;
            } else if (now - pendingCloudChangeSinceRef.current >= 10000) {
              void runCloudBackup(currentDigest);
            }
          } else {
            pendingCloudChangeSinceRef.current = null;
          }
        } catch {
          // ignore
        }
        return;
      }

      const intervalMs = FREQUENCY_MS[frequency] || FREQUENCY_MS['1h'];
      const lastAt = currentSettings.cloudLastBackupAt
        ? Date.parse(currentSettings.cloudLastBackupAt)
        : 0;
      const elapsed = Number.isFinite(lastAt) ? Date.now() - lastAt : Infinity;
      if (elapsed >= intervalMs) {
        void runCloudBackup();
      }
    };

    tickCloud();
    const timer = window.setInterval(tickCloud, 15000);
    return () => window.clearInterval(timer);
  }, [
    systemSettings.cloudAutoBackupEnabled,
    systemSettings.cloudBackupFrequency,
    systemSettings.cloudEnabledProviders
  ]);

  // 2. Google Drive Dynamic Auto-Backup (when signed in)
  useEffect(() => {
    if (!systemSettings.googleDriveAutoBackupEnabled || !authState.hasToken) {
      pendingDriveChangeSinceRef.current = null;
      return;
    }

    if (lastDriveDigestRef.current === null) {
      try {
        lastDriveDigestRef.current = normalizeBackupSnapshot(getBackupDataJSONRef.current());
      } catch {
        // ignore serialization error
      }
    }

    const runBackup = async (normalizedSnapshot?: string) => {
      const token = getDriveAccessToken();
      if (!token || isDriveUploadingRef.current) return;

      isDriveUploadingRef.current = true;
      try {
        const currentSettings = systemSettingsRef.current;
        const jsonPayload = getBackupDataJSONRef.current();
        const fileName = buildBackupFileName(currentSettings.googleDriveFilePrefix);
        await uploadDriveBackup(
          token,
          currentSettings.googleDriveBackupFolderName,
          fileName,
          jsonPayload
        );
        lastDriveDigestRef.current =
          normalizedSnapshot || normalizeBackupSnapshot(jsonPayload);
        pendingDriveChangeSinceRef.current = null;

        updateSystemSettingsRef.current({
          ...currentSettings,
          googleDriveLastBackupAt: new Date().toISOString(),
          googleDriveLastBackupFileName: fileName
        });

        window.dispatchEvent(new CustomEvent('erp-gdrive-backup-updated'));
      } catch (err) {
        if (!(err instanceof DriveAuthError) && !(err instanceof DriveScopeMissingError)) {
          console.warn('Automatic Google Drive backup skipped:', (err as Error)?.message || err);
        }
      } finally {
        isDriveUploadingRef.current = false;
      }
    };

    const tick = () => {
      if (permanentGoogleDriveActiveRef.current) return;
      const currentSettings = systemSettingsRef.current;
      if (!currentSettings.googleDriveAutoBackupEnabled || isDriveUploadingRef.current) return;
      const activeToken = getDriveAccessToken();
      if (!activeToken) return;

      const frequency = currentSettings.googleDriveBackupFrequency || '1h';

      if (frequency === 'on_change') {
        try {
          const currentDigest = normalizeBackupSnapshot(getBackupDataJSONRef.current());
          if (!currentSettings.googleDriveLastBackupAt) {
            void runBackup(currentDigest);
            return;
          }
          if (currentDigest !== lastDriveDigestRef.current) {
            const now = Date.now();
            if (pendingDriveChangeSinceRef.current === null) {
              pendingDriveChangeSinceRef.current = now;
            } else if (now - pendingDriveChangeSinceRef.current >= 10000) {
              void runBackup(currentDigest);
            }
          } else {
            pendingDriveChangeSinceRef.current = null;
          }
        } catch {
          // ignore
        }
        return;
      }

      const intervalMs = FREQUENCY_MS[frequency] || FREQUENCY_MS['1h'];
      const lastAt = currentSettings.googleDriveLastBackupAt
        ? Date.parse(currentSettings.googleDriveLastBackupAt)
        : 0;
      const elapsed = Number.isFinite(lastAt) ? Date.now() - lastAt : Infinity;

      if (elapsed >= intervalMs) {
        void runBackup();
      }
    };

    tick();
    const timer = window.setInterval(tick, 10000);
    return () => window.clearInterval(timer);
  }, [
    systemSettings.googleDriveAutoBackupEnabled,
    systemSettings.googleDriveBackupFrequency,
    authState.hasToken
  ]);

  return null;
};
