import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { serverConfig } from './config.js';
import { closePool, initDatabase } from './db/pool.js';
import { healthRouter } from './routes/health.js';
import { publicRouter } from './routes/public.js';
import { adminRouter } from './routes/admin.js';

const app = express();

if (serverConfig.trustProxy) {
  app.set('trust proxy', 1);
}

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  compression({
    threshold: 1024,
    filter(req, res) {
      // Tuyệt đối không nén lại file nhị phân đã nén sẵn (.glb, .png, .webp, .woff2) để tránh tốn CPU Node.js
      if (/\.(glb|png|jpe?g|webp|woff2?|ico)$/i.test(req.path)) {
        return false;
      }
      return compression.filter(req, res);
    },
  })
);
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));

// Ensure upload directory exists on VPS disk
fs.mkdirSync(path.join(serverConfig.uploadDir, 'exports'), { recursive: true });

// Serve exported transparent PNGs with immutable long-term caching for fast QR downloads
app.use(
  '/uploads',
  express.static(serverConfig.uploadDir, {
    maxAge: '365d',
    immutable: true,
    index: false,
    setHeaders(res) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  })
);

// Backend REST API routes
app.use('/api', healthRouter);
app.use('/api', publicRouter);
app.use('/api/admin', adminRouter);

// Any unknown /api/* route must return JSON 404 (never fall through to SPA HTML)
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint không tồn tại.' });
});

// Serve built Vite Frontend (dist/) directly for 1-process VPS deployment
const distIndexHtml = path.join(serverConfig.distDir, 'index.html');
if (fs.existsSync(distIndexHtml)) {
  app.use(
    '/assets',
    express.static(path.join(serverConfig.distDir, 'assets'), {
      maxAge: '365d',
      immutable: true,
    })
  );
  app.use(
    '/models',
    express.static(path.join(serverConfig.distDir, 'models'), {
      setHeaders(res, filePath) {
        if (filePath.endsWith('.json')) {
          res.setHeader('Cache-Control', 'public, max-age=300');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    })
  );
  app.use(
    '/draco',
    express.static(path.join(serverConfig.distDir, 'draco'), {
      maxAge: '365d',
      immutable: true,
    })
  );
  app.use(
    express.static(serverConfig.distDir, {
      index: false,
      maxAge: '1h',
    })
  );

  // SPA fallback for /, /download, /admin
  app.get('*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(distIndexHtml);
  });
}

async function bootstrap() {
  if (!serverConfig.hasConfiguredSecret) {
    console.warn(
      '[Security] Chưa đặt SESSION_SECRET trong .env — đang dùng khóa tạm theo tiến trình (phiên Admin sẽ reset khi khởi động lại).'
    );
  }

  await initDatabase();

  const server = app.listen(serverConfig.port, '0.0.0.0', () => {
    console.log('====================================================================');
    console.log(` iCAUR Studio 3D Backend + VPS Server running on port ${serverConfig.port}`);
    console.log(` -> Local:   http://localhost:${serverConfig.port}/`);
    console.log(` -> Admin:   http://localhost:${serverConfig.port}/admin`);
    console.log(` -> Health:  http://localhost:${serverConfig.port}/api/health`);
    console.log(` -> Uploads: ${serverConfig.uploadDir}`);
    console.log(` -> Static:  ${fs.existsSync(distIndexHtml) ? 'dist/ READY' : 'dist/ chưa build (chạy npm run build)'}`);
    console.log('====================================================================');
  });

  // Đồng bộ Keep-Alive với Nginx (65s) để triệt tiêu lỗi 502 Bad Gateway khi >200 kết nối đồng thời
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  server.requestTimeout = 30_000;

  const shutdown = (signal: string) => {
    console.log(`\n[Server] Nhận tín hiệu ${signal}, đang đóng kết nối an toàn...`);
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[Server] Lỗi khởi động nghiêm trọng:', err);
  process.exit(1);
});
