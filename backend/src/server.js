import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { getBackendDb } from './db.js';
import authRouter from './routes/auth.js';
import vehiclesRouter from './routes/vehicles.js';
import expensesRouter from './routes/expenses.js';
import remindersRouter from './routes/reminders.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

// Build and configure the Express application with auth and protected API routes
export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Root endpoint returning service status and API entry paths
  app.get('/', (_req, res) => {
    res.json({
      ok: true,
      service: 'rydex-backend',
      health: '/api/health',
      endpoints: ['/api/auth', '/api/vehicles', '/api/expenses', '/api/reminders'],
    });
  });

  // Health check endpoint to verify backend connectivity from mobile devices
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'rydex-backend' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/vehicles', vehiclesRouter);
  app.use('/api/expenses', expensesRouter);
  app.use('/api/reminders', remindersRouter);

  app.use((req, res) => {
    res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
  });

  return app;
}

const PORT = Number(process.env.PORT) || 4005;
const HOST = process.env.HOST || '0.0.0.0';

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  getBackendDb();
  const app = createApp();
  app.listen(PORT, HOST, () => {
    console.log(`Rydex backend running at http://${HOST}:${PORT}`);
  });
}
