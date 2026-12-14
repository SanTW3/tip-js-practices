export function createShutdown({ server, pool, logger, timeoutMs = 10000 } = {}) {
  let pending = null;

  return function shutdown(signal = 'SIGTERM') {
    if (pending) {
      return pending;
    }

    pending = (async () => {
      let timer;
      const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Превышен таймаут завершения работы (${timeoutMs} мс).`));
        }, timeoutMs);
        timer.unref?.();
      });

      const closeResources = async () => {
        if (server) {
          await new Promise((resolve, reject) => {
            server.close((error) => (error ? reject(error) : resolve()));
          });
        }
        if (pool) {
          await pool.end();
        }
        logger?.info('shutdown_complete', { signal });
      };

      try {
        await Promise.race([closeResources(), timeoutPromise]);
      } finally {
        clearTimeout(timer);
      }
    })();

    return pending;
  };
}
