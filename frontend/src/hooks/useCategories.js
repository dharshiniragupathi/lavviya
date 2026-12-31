import { useEffect, useState } from 'react';
import { getCategories } from '../services/api';

const CACHE_TTL_MS = 60 * 1000;
let cachedCategories = null;
let cacheTimestamp = 0;
let inflightRequest = null;

const fetchCategoriesShared = () => {
  const now = Date.now();
  if (cachedCategories && now - cacheTimestamp < CACHE_TTL_MS) {
    return Promise.resolve(cachedCategories);
  }
  if (inflightRequest) {
    return inflightRequest;
  }

  inflightRequest = getCategories({ withCounts: true })
    .then((d) => {
      const list = d.data?.categories || [];
      cachedCategories = list;
      cacheTimestamp = Date.now();
      return list;
    })
    .finally(() => {
      inflightRequest = null;
    });

  return inflightRequest;
};

export const invalidateCategoriesCache = () => {
  cachedCategories = null;
  cacheTimestamp = 0;
};

export const useCategories = () => {
  const [categories, setCategories] = useState(
    () => (cachedCategories && Date.now() - cacheTimestamp < CACHE_TTL_MS ? cachedCategories : [])
  );
  const [loading, setLoading] = useState(
    () => !(cachedCategories && Date.now() - cacheTimestamp < CACHE_TTL_MS)
  );

  useEffect(() => {
    let cancelled = false;
    fetchCategoriesShared()
      .then((list) => {
        if (!cancelled) setCategories(list);
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { categories, loading };
};
