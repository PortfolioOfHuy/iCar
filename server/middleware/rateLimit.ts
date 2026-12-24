import type { NextFunction, Request, Response } from 'express';

interface Bucket {
  count: number;
  resetAt: number;
}

/**
 * Lightweight sliding-window rate limiter with bounded memory.
 * Note: For offline events where 200+ guests share one venue Wi-Fi NAT IP,
 * public limits are kept generous while /api/admin/login stays strict.
 */
export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  message: string;
}) {
  const buckets = new Map<string, Bucket>();

  // Periodic cleanup every 5 minutes so long-running VPS process never leaks memory
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, b] of buckets.entries()) {
      if (b.resetAt <= now) buckets.delete(key);
    }
  }, 5 * 60 * 1000);
  cleanupTimer.unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = (req.ip || req.socket.remoteAddress || 'unknown').trim();
    const now = Date.now();
    const existing = buckets.get(ip);

    if (!existing || existing.resetAt <= now) {
      if (buckets.size > 20_000) buckets.clear();
      buckets.set(ip, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    existing.count += 1;
    if (existing.count > options.maxRequests) {
      const retrySec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      res.status(429).json({ error: options.message });
      return;
    }

    next();
  };
}
