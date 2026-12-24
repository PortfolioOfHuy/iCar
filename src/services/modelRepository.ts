import type { ModelAssetStatus, ModelId } from '../domain/types';

interface ManifestModelEntry {
  candidates: string[];
  realLengthMeters: number;
}

interface ModelsManifest {
  version: string;
  models: Record<ModelId, ManifestModelEntry>;
}

const DEFAULT_MANIFEST: ModelsManifest = {
  version: '20261224-r1',
  models: {
    V23: {
      candidates: [
        '/models/iCAUR_V23_Ready_v17.glb',
        '/models/V23.glb',
        '/models/v23.glb',
        '/models/iCAUR_V23_Ready_v16.glb',
      ],
      realLengthMeters: 4.32,
    },
    V27: {
      candidates: [
        '/models/iCAUR_V27_Ready_v17.glb',
        '/models/V27.glb',
        '/models/v27.glb',
        '/models/iCAUR_V27_Ready_v16.glb',
      ],
      realLengthMeters: 5.05,
    },
  },
};

const CACHE_NAME = 'icaur-glb-cache-v1';
let manifestPromise: Promise<ModelsManifest> | null = null;
const inFlightLoads = new Map<ModelId, Promise<{ buffer: ArrayBuffer; fileName: string; url: string } | null>>();

export function getModelsManifest(): Promise<ModelsManifest> {
  if (!manifestPromise) {
    manifestPromise = fetch('/models/manifest.json')
      .then(async (res) => {
        if (!res.ok) return DEFAULT_MANIFEST;
        const json = (await res.json()) as ModelsManifest;
        if (!json?.models?.V23 || !json?.models?.V27) return DEFAULT_MANIFEST;
        return json;
      })
      .catch(() => DEFAULT_MANIFEST);
  }
  return manifestPromise;
}

function isGlbResponseValid(res: Response): boolean {
  if (!res.ok) return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  // Vite SPA fallback returns text/html for missing files — reject HTML immediately!
  if (ct.includes('text/html')) return false;
  return true;
}

async function readResponseWithProgress(
  res: Response,
  onProgress?: (pct: number) => void
): Promise<ArrayBuffer> {
  const contentLength = Number(res.headers.get('content-length') || '0');
  if (!res.body || !contentLength || !onProgress) {
    const buf = await res.arrayBuffer();
    onProgress?.(90);
    return buf;
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      received += value.byteLength;
      const pct = Math.min(88, Math.max(18, Math.round((received / contentLength) * 88)));
      onProgress(pct);
    }
  }

  const combined = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return combined.buffer;
}

function hasValidGlbMagic(buf: ArrayBuffer): boolean {
  if (buf.byteLength < 12) return false;
  const view = new Uint8Array(buf, 0, 4);
  // "glTF" magic header: 0x67 0x6C 0x54 0x46
  return view[0] === 0x67 && view[1] === 0x6c && view[2] === 0x54 && view[3] === 0x46;
}

/**
 * Tải mô hình .glb có kiểm soát cache chuẩn CDN (version tĩnh từ manifest.json)
 * + Cache Storage trên trình duyệt + chống tải trùng khi đổi tab nhanh.
 */
export function fetchModelBufferWithCache(
  modelCode: ModelId,
  onProgress?: (pct: number) => void
): Promise<{ buffer: ArrayBuffer; fileName: string; url: string } | null> {
  const existing = inFlightLoads.get(modelCode);
  if (existing) return existing;

  const task = (async () => {
    const manifest = await getModelsManifest();
    const candidates = manifest.models[modelCode]?.candidates || DEFAULT_MANIFEST.models[modelCode].candidates;
    const ver = encodeURIComponent(manifest.version || 'r1');

    let cacheStorage: Cache | null = null;
    if (typeof caches !== 'undefined') {
      try {
        cacheStorage = await caches.open(CACHE_NAME);
      } catch {
        cacheStorage = null;
      }
    }

    for (const rawUrl of candidates) {
      const versionedUrl = `${rawUrl}?v=${ver}`;
      const fileName = rawUrl.split('/').pop() || `${modelCode}.glb`;

      try {
        if (cacheStorage) {
          const cachedRes = await cacheStorage.match(versionedUrl);
          if (cachedRes && isGlbResponseValid(cachedRes)) {
            onProgress?.(85);
            const buf = await cachedRes.arrayBuffer();
            if (hasValidGlbMagic(buf)) {
              return { buffer: buf, fileName, url: rawUrl };
            }
          }
        }

        const res = await fetch(versionedUrl, { cache: 'force-cache' });
        if (!isGlbResponseValid(res)) continue;

        const cloneForCache = res.clone();
        const buf = await readResponseWithProgress(res, onProgress);
        if (!hasValidGlbMagic(buf)) continue;

        if (cacheStorage) {
          cacheStorage.put(versionedUrl, cloneForCache).catch(() => {});
        }

        return { buffer: buf, fileName, url: rawUrl };
      } catch {
        // try next candidate
      }
    }

    return null;
  })();

  inFlightLoads.set(modelCode, task);
  task.finally(() => {
    inFlightLoads.delete(modelCode);
  });

  return task;
}

export async function checkModelsAvailability(): Promise<ModelAssetStatus[]> {
  const manifest = await getModelsManifest();
  const ver = encodeURIComponent(manifest.version || 'r1');
  const results: ModelAssetStatus[] = [];

  for (const model of ['V23', 'V27'] as ModelId[]) {
    const candidates = manifest.models[model]?.candidates || DEFAULT_MANIFEST.models[model].candidates;
    let foundUrl: string | null = null;
    let foundName = `${model}.glb`;

    for (const rawUrl of candidates) {
      try {
        const res = await fetch(`${rawUrl}?v=${ver}`, { method: 'HEAD', cache: 'no-cache' });
        if (isGlbResponseValid(res)) {
          foundUrl = rawUrl;
          foundName = rawUrl.split('/').pop() || `${model}.glb`;
          break;
        }
      } catch {
        // continue
      }
    }

    results.push({
      model,
      available: Boolean(foundUrl),
      resolvedUrl: foundUrl,
      fileName: foundName,
      isFallbackProcedural: !foundUrl,
    });
  }

  return results;
}
