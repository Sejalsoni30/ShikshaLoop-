import { useCallback, useEffect, useState } from 'react';

export function useAsyncData(fetcher, deps = [], options = {}) {
  const { immediate = true } = options;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(immediate));
  const [error, setError] = useState(null);

  const execute = useCallback(
    async (...args) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetcher(...args);
        const payload = res?.data !== undefined ? res.data : res;
        setData(payload);
        return payload;
      } catch (err) {
        setError(err?.message || 'Failed to load data');
        return null;
      } finally {
        setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    deps
  );

  useEffect(() => {
    if (immediate) {
      execute();
    }
  }, [execute, immediate]);

  return { data, setData, loading, error, refetch: execute };
}
