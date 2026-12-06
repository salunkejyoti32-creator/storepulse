import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { env } from './backend/config/env.ts';
import authRoutes from './backend/routes/authRoutes.ts';
import adminRoutes from './backend/routes/adminRoutes.ts';
import userRoutes from './backend/routes/userRoutes.ts';
import ownerRoutes from './backend/routes/ownerRoutes.ts';
import { errorHandler, notFoundHandler } from './backend/middleware/errorMiddleware.ts';

function buildAllowedOrigins(): Set<string> {
  const origins = new Set<string>([
    `http://localhost:${env.port}`,
    `http://127.0.0.1:${env.port}`,
  ]);

  if (env.appUrl && env.appUrl.startsWith('http')) {
    try {
      origins.add(new URL(env.appUrl).origin);
    } catch {
      // Ignore invalid APP_URL placeholder
    }
  }

  if (env.corsOrigin) {
    for (const raw of env.corsOrigin.split(',')) {
      const trimmed = raw.trim();
      if (trimmed) {
        origins.add(trimmed);
      }
    }
  }

  return origins;
}

async function startServer(): Promise<void> {
  const app = express();
  const allowedOrigins = buildAllowedOrigins();

  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin) || origin.endsWith('.run.app')) {
          callback(null, true);
          return;
        }
        callback(new Error('Origin not allowed by CORS policy'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '100kb' }));

  // REST API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/user', userRoutes);
  app.use('/api/owner', ownerRoutes);

  // Centralized API 404 & error handlers
  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  if (env.nodeEnv !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build artifacts not found. Run npm run build first.');
      }
    });
  }

  app.listen(env.port, '0.0.0.0', () => {
    console.log(`StorePulse server running on http://0.0.0.0:${env.port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
