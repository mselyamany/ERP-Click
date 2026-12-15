import 'dotenv/config';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { registerWaPilotRoutes } from './server/routes/waPilotRoutes';
import { registerCommunicationsRoutes } from './server/routes/communicationsRoutes';
import { registerAiRoutes } from './server/routes/aiRoutes';
import { registerBiometricRoutes } from './server/routes/biometricRoutes';
import { registerZatcaRoutes } from './server/routes/zatcaRoutes';
import { registerIntegrationsRoutes } from './server/routes/integrationsRoutes';

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  const publicWebhookCors = cors({ origin: '*', methods: ['GET', 'POST', 'OPTIONS'] });
  app.use('/api/wa-pilot/webhook', publicWebhookCors);
  app.use('/api/whatsapp/webhook', publicWebhookCors);
  app.use('/api/biometric/iclock', publicWebhookCors);
  app.use('/iclock', publicWebhookCors);
  app.use('/api/biometric/webhook', publicWebhookCors);

  app.use(cors({ origin: false }));
  app.use(express.json({ limit: '16mb' }));
  app.use(express.urlencoded({ extended: true, limit: '16mb' }));

  registerWaPilotRoutes(app);
  registerCommunicationsRoutes(app);
  registerAiRoutes(app);
  registerBiometricRoutes(app);
  registerZatcaRoutes(app);
  registerIntegrationsRoutes(app);

  // Ensure any API middleware error (e.g. malformed JSON or oversized payload) returns JSON rather than HTML
  app.use('/api', (err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (!err) return next();
    const errObj = err as { status?: number; type?: string; message?: string };
    const status = Number(errObj?.status) || 400;
    const message =
      errObj?.type === 'entity.too.large'
        ? 'Request payload is too large for the API server.'
        : errObj?.message || 'Unexpected server API error.';
    return res.status(status).json({ ok: false, error: message });
  });

  // Mount Vite middleware in dev, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
