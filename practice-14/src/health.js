import { Router } from 'express';

export function createHealthRouter({ store, releaseVersion = '0.0.0-local' } = {}) {
  if (!store || typeof store.ping !== 'function') {
    throw new TypeError('Для health router требуется store с методом ping.');
  }
  const router = Router({ caseSensitive: true });

  router.get('/live', (req, res) => {
    res.json({ status: 'ok' });
  });

  router.get('/ready', async (req, res) => {
    try {
      const ok = await store.ping();
      if (!ok) {
        return res.status(503).json({ status: 'not_ready', version: releaseVersion });
      }
      return res.json({ status: 'ready', version: releaseVersion });
    } catch {
      return res.status(503).json({ status: 'not_ready', version: releaseVersion });
    }
  });

  return router;
}
