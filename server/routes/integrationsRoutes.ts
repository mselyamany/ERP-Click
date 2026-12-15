import type express from 'express';
import {
  deleteProviderBackup,
  disconnectIntegration,
  downloadProviderBackup,
  getIntegrationsStatus,
  listProviderBackups,
  PermanentCloudProviderId,
  saveIntegrationConfig,
  testIntegrationConnection,
  uploadProviderBackup,
} from '../cloudIntegrations';

const resolveCloudProvider = (raw: unknown): PermanentCloudProviderId | null => {
  const val = String(raw || '').trim();
  if (
    val === 'server_vault' ||
    val === 's3' ||
    val === 'webdav' ||
    val === 'github' ||
    val === 'dropbox' ||
    val === 'google_drive' ||
    val === 'webhook'
  ) {
    return val;
  }
  return null;
};

export function registerIntegrationsRoutes(app: express.Express) {
  app.get('/api/integrations/status', (_req, res) => {
    try {
      return res.json({ ok: true, providers: getIntegrationsStatus() });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to read integration status.',
      });
    }
  });

  app.post('/api/integrations/save', (req, res) => {
    try {
      const b = (req.body || {}) as Record<string, unknown>;
      const provider = resolveCloudProvider(b.provider);
      if (!provider) {
        return res.status(400).json({ ok: false, error: 'Unsupported integration provider.' });
      }
      const configPayload = (b.config && typeof b.config === 'object' ? b.config : b) as Record<string, unknown>;
      const providers = saveIntegrationConfig(provider, configPayload);
      return res.json({ ok: true, providers });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to save integration configuration.',
      });
    }
  });

  app.post('/api/integrations/disconnect', (req, res) => {
    try {
      const b = (req.body || {}) as Record<string, unknown>;
      const provider = resolveCloudProvider(b.provider);
      if (!provider) {
        return res.status(400).json({ ok: false, error: 'Unsupported integration provider.' });
      }
      const providers = disconnectIntegration(provider);
      return res.json({ ok: true, providers });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to disconnect integration.',
      });
    }
  });

  app.post('/api/integrations/test', async (req, res) => {
    try {
      const b = (req.body || {}) as Record<string, unknown>;
      const provider = resolveCloudProvider(b.provider);
      if (!provider) {
        return res.status(400).json({ ok: false, error: 'Unsupported integration provider.' });
      }
      if (b.config && typeof b.config === 'object') {
        saveIntegrationConfig(provider, b.config as Record<string, unknown>);
      }
      const result = await testIntegrationConnection(provider);
      return res.json({ ...result, providers: getIntegrationsStatus() });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Connection test failed.',
      });
    }
  });

  app.get('/api/integrations/backups', async (req, res) => {
    try {
      const provider = resolveCloudProvider(req.query.provider);
      if (!provider) {
        return res.status(400).json({ ok: false, error: 'Unsupported integration provider.' });
      }
      const files = await listProviderBackups(provider);
      return res.json({ ok: true, provider, files });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to list cloud backups.',
      });
    }
  });

  app.post('/api/integrations/backups/upload', async (req, res) => {
    try {
      const b = (req.body || {}) as Record<string, unknown>;
      const provider = resolveCloudProvider(b.provider);
      if (!provider) {
        return res.status(400).json({ ok: false, error: 'Unsupported integration provider.' });
      }
      const fileName = typeof b.fileName === 'string' ? b.fileName : `erp_click_backup_${Date.now()}.json`;
      const jsonContent = typeof b.jsonContent === 'string' ? b.jsonContent : '';
      if (!jsonContent) {
        return res.status(400).json({ ok: false, error: 'Backup payload is required.' });
      }
      const retentionLimit = Number(b.retentionLimit) || 25;
      const file = await uploadProviderBackup(provider, fileName, jsonContent, retentionLimit);
      return res.json({ ok: true, provider, file });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to upload backup.',
      });
    }
  });

  app.post('/api/integrations/backups/download', async (req, res) => {
    try {
      const b = (req.body || {}) as Record<string, unknown>;
      const provider = resolveCloudProvider(b.provider);
      if (!provider) {
        return res.status(400).json({ ok: false, error: 'Unsupported integration provider.' });
      }
      const fileId = typeof b.fileId === 'string' ? b.fileId : '';
      if (!fileId) {
        return res.status(400).json({ ok: false, error: 'File identifier is required.' });
      }
      const content = await downloadProviderBackup(provider, fileId);
      return res.json({ ok: true, provider, content });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to download backup.',
      });
    }
  });

  app.post('/api/integrations/backups/delete', async (req, res) => {
    try {
      const b = (req.body || {}) as Record<string, unknown>;
      const provider = resolveCloudProvider(b.provider);
      if (!provider) {
        return res.status(400).json({ ok: false, error: 'Unsupported integration provider.' });
      }
      const fileId = typeof b.fileId === 'string' ? b.fileId : '';
      if (!fileId) {
        return res.status(400).json({ ok: false, error: 'File identifier is required.' });
      }
      await deleteProviderBackup(provider, fileId);
      return res.json({ ok: true, provider });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to delete backup.',
      });
    }
  });
}
