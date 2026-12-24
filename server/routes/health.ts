import { Router } from 'express';
import { checkDbHealth } from '../db/pool.js';

export const healthRouter = Router();

healthRouter.get('/health', async (_req, res) => {
  const db = await checkDbHealth();
  res.status(db.connected ? 200 : 503).json({
    ok: db.connected,
    service: 'icaur-studio-3d-api',
    database: db.connected ? 'connected' : 'disconnected',
    databaseError: db.error,
    uptimeSec: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});
