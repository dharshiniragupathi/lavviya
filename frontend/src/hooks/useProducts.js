import { useEffect, useState } from 'react';
import { getProducts } from '../services/api';

const CACHE_TTL_MS = 30 * 1000;
const MAX_CACHE_ENTRIES = 30;
const productCache = new Map();
const inflightRequests = new Map();

const fetchProductsShared = (key, params) => {
  const cached = productCache.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return Promise.resolve(cached.data);
  }

  if (inflightRequests.has(key)) {
    return inflightRequests.get(key);
  }

  const req = getProducts(params)
    .then((res) => {
      if (productCache.size >= MAX_CACHE_ENTRIES) {
        const oldest = productCache.keys().next().value;
        if (oldest !== undefined) productCache.delete(oldest);
      }
      productCache.set(key, { data: res.data, ts: Date.now() });
      return res.data;
    })
    .finally(() => {
      inflightRequests.delete(key);
    });

  inflightRequests.set(key, req);
  return req;
};

export const invalidateProductsCache = () => {
  productCache.clear();
};

export const useProducts = (params = {}) => {
  const key = JSON.stringify(params);
  const cached = productCache.get(key);
  const isFresh = Boolean(cached && Date.now() - cached.ts < CACHE_TTL_MS);

  const [data, setData] = useState(isFresh ? cached.data : null);
  const [loading, setLoading] = useState(!isFresh);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const hit = productCache.get(key);
    if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
      setData(hit.data);
      setLoading(false);
      setError(null);
      return undefined;
    }

    setLoading(true);
    setError(null);
    fetchProductsShared(key, params)
      .then((resData) => {
        if (!cancelled) setData(resData);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { data, loading, error };
};
