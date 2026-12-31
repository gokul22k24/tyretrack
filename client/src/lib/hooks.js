import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Declarative data fetching helper.
 * `fetcher` must return the unwrapped envelope (api methods already do).
 * The returned `data` is the envelope's `data` payload.
 */
export function useFetch(fetcher, deps = []) {
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    setLoading(true);
    setError('');
    Promise.resolve()
      .then(() => fetcher())
      .then((res) => {
        if (!aliveRef.current) return;
        setData(res?.data ?? null);
        setMeta(res?.meta ?? null);
      })
      .catch((err) => {
        if (aliveRef.current) setError(err.message || 'Failed to load data');
      })
      .finally(() => {
        if (aliveRef.current) setLoading(false);
      });
    return () => {
      aliveRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey, ...deps]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return { data, meta, loading, error, reload, setData };
}

export function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
