const STORAGE_PREFIX = 'pv_cache:';
const memoryCache = new Map();
const inflightRequests = new Map();

const SELLER_ROLES = [
  'Individual Owner',
  'Individual Agent',
  'Agency',
  'Channel Partner',
  'Builder',
];

const readEntry = (key) => {
  if (!key) return null;
  if (memoryCache.has(key)) {
    return memoryCache.get(key);
  }
  try {
    const raw = sessionStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && 'data' in parsed) {
      memoryCache.set(key, parsed);
      return parsed;
    }
  } catch {
    // Ignore storage read / JSON parse errors
  }
  return null;
};

/**
 * Retrieve cached data synchronously if present.
 */
export const getCached = (key) => {
  const entry = readEntry(key);
  return entry ? entry.data : null;
};

/**
 * Persist data into in-memory Map and sessionStorage backup.
 */
export const setCached = (key, data) => {
  if (!key) return data;
  const entry = { data, updatedAt: Date.now() };
  memoryCache.set(key, entry);
  try {
    sessionStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(entry));
  } catch {
    // Ignore quota errors; in-memory cache still holds the entry
  }
  return data;
};

/**
 * Remove all cached entries whose key starts with prefix.
 */
export const invalidateCachePrefix = (prefix) => {
  for (const k of Array.from(memoryCache.keys())) {
    if (k.startsWith(prefix)) {
      memoryCache.delete(k);
    }
  }
  try {
    const storagePrefix = `${STORAGE_PREFIX}${prefix}`;
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const storageKey = sessionStorage.key(i);
      if (storageKey && storageKey.startsWith(storagePrefix)) {
        sessionStorage.removeItem(storageKey);
      }
    }
  } catch {
    // Ignore storage errors
  }
};

/**
 * Clear all user-scoped cache entries (called on logout or account switch).
 */
export const clearUserScopedCache = () => {
  invalidateCachePrefix('user:');
};

/**
 * Deduplicate concurrent requests for the same key and update cache on completion.
 */
export const fetchWithCache = (key, fetcher) => {
  if (inflightRequests.has(key)) {
    return inflightRequests.get(key);
  }

  const promise = Promise.resolve()
    .then(fetcher)
    .then((result) => {
      setCached(key, result);
      return result;
    })
    .finally(() => {
      inflightRequests.delete(key);
    });

  inflightRequests.set(key, promise);
  return promise;
};

/**
 * Warm a cache key in the background if missing or older than maxAgeMs.
 */
export const prefetchWithCache = (key, fetcher, maxAgeMs = 15000) => {
  const existing = readEntry(key);
  if (existing && Date.now() - existing.updatedAt < maxAgeMs) {
    return Promise.resolve(existing.data);
  }
  return fetchWithCache(key, fetcher).catch(() => null);
};

export const normalizePropertyParams = (filters = {}) => {
  const params = {};
  Object.keys(filters)
    .sort()
    .forEach((key) => {
      const value = filters[key];
      if (value && value !== 'All') {
        params[key] = value;
      }
    });
  return params;
};

export const buildHomePropertiesKey = (filters = {}) => {
  const params = normalizePropertyParams(filters);
  // Default unfiltered catalogue maps to 'properties:list:{}' (even if sort defaults to 'newest')
  if (Object.keys(params).length === 1 && params.sort === 'newest') {
    return 'properties:list:{}';
  }
  return `properties:list:${JSON.stringify(params)}`;
};

export const fetchHomeProperties = (api, filters = {}) => {
  const params = normalizePropertyParams(filters);
  const key = buildHomePropertiesKey(filters);
  return fetchWithCache(key, async () => {
    const { data } = await api.get('/properties', { params });
    return data.properties || [];
  });
};

export const prefetchHomeProperties = (api) =>
  prefetchWithCache(
    'properties:list:{}',
    async () => {
      const { data } = await api.get('/properties');
      return data.properties || [];
    },
    20000
  );

export const findPropertyInListCache = (id) => {
  if (!id) return null;
  const defaultList = getCached('properties:list:{}');
  if (Array.isArray(defaultList)) {
    const match = defaultList.find((p) => p._id === id);
    if (match) return match;
  }
  for (const [key, entry] of memoryCache.entries()) {
    if (key.startsWith('properties:list:') && Array.isArray(entry?.data)) {
      const match = entry.data.find((p) => p._id === id);
      if (match) return match;
    }
  }
  return null;
};

export const fetchPropertyDetailBundle = (api, id) => {
  const detailKey = `property:detail:${id}`;
  const reviewsKey = `property:reviews:${id}`;
  const relatedKey = `property:related:${id}`;

  return Promise.all([
    fetchWithCache(detailKey, async () => {
      const { data } = await api.get(`/properties/${id}`);
      return data.property;
    }),
    fetchWithCache(reviewsKey, async () => {
      const { data } = await api.get(`/reviews/property/${id}`);
      return data.reviews || [];
    }),
    fetchWithCache(relatedKey, async () => {
      const { data } = await api
        .get(`/properties/${id}/related`)
        .catch(() => ({ data: { properties: [] } }));
      return data.properties || [];
    }),
  ]).then(([property, reviews, relatedProperties]) => ({
    property,
    reviews,
    relatedProperties,
  }));
};

export const prefetchPropertyDetail = (api, id) => {
  if (!id) return Promise.resolve(null);
  return Promise.all([
    prefetchWithCache(
      `property:detail:${id}`,
      async () => {
        const { data } = await api.get(`/properties/${id}`);
        return data.property;
      },
      20000
    ),
    prefetchWithCache(
      `property:reviews:${id}`,
      async () => {
        const { data } = await api.get(`/reviews/property/${id}`);
        return data.reviews || [];
      },
      20000
    ),
  ]);
};

export const getDashboardCacheKey = (user) =>
  user?._id ? `user:${user._id}:dashboard:${user.role}:${user.approvalStatus}` : null;

const loadDashboardBundleRaw = async (api, user) => {
  const isSeller = SELLER_ROLES.includes(user.role);
  const isBuyer = user.role === 'Buyer';
  const isAgency = user.role === 'Agency';
  const isChannelPartner = user.role === 'Channel Partner';

  const requests = [
    api.get('/dashboard/stats'),
    api.get('/leads'),
    api.get('/visits'),
  ];
  if (isSeller) requests.push(api.get('/properties/my/listings'));
  if (isBuyer) requests.push(api.get('/reviews/my'));
  if (isAgency && user.approvalStatus === 'Approved') {
    requests.push(api.get('/agency/agents'));
  }
  if (isChannelPartner) {
    requests.push(api.get('/properties', { params: { sellerType: 'Builder' } }));
  }

  const results = await Promise.all(requests);
  const bundle = {
    stats: results[0].data.stats || {},
    leads: results[1].data.leads || [],
    visits: results[2].data.visits || [],
    properties: [],
    myReviews: [],
    subAgents: [],
    agencyCode: user.agencyCode || '',
    builderProjects: [],
  };

  let idx = 3;
  if (isSeller && results[idx]) {
    bundle.properties = results[idx].data.properties || [];
    idx++;
  }
  if (isBuyer && results[idx]) {
    bundle.myReviews = results[idx].data.reviews || [];
    idx++;
  }
  if (isAgency && user.approvalStatus === 'Approved' && results[idx]) {
    bundle.agencyCode = results[idx].data.agencyCode || user.agencyCode || '';
    bundle.subAgents = results[idx].data.agents || [];
    idx++;
  }
  if (isChannelPartner && results[idx]) {
    bundle.builderProjects = results[idx].data.properties || [];
  }

  return bundle;
};

export const fetchDashboardBundle = (api, user) => {
  const key = getDashboardCacheKey(user);
  if (!key) return Promise.resolve(null);
  return fetchWithCache(key, () => loadDashboardBundleRaw(api, user));
};

export const prefetchDashboardBundle = (api, user) => {
  const key = getDashboardCacheKey(user);
  if (!key) return Promise.resolve(null);
  return prefetchWithCache(key, () => loadDashboardBundleRaw(api, user), 15000);
};

export const getAdminCacheKey = (user) =>
  user?._id
    ? `user:${user._id}:admin:${user.role === 'Super Admin' ? 'super' : 'admin'}`
    : null;

const loadAdminBundleRaw = async (api, user) => {
  const isSuperAdmin = user.role === 'Super Admin';
  const requests = [
    api.get('/dashboard/stats'),
    api.get('/admin/sellers'),
    api.get('/admin/properties'),
    api.get('/contact'),
  ];
  if (isSuperAdmin) {
    requests.push(api.get('/admin/users'));
  }

  const results = await Promise.all(requests);
  return {
    stats: results[0].data.stats,
    sellers: results[1].data.sellers || [],
    properties: results[2].data.properties || [],
    contactMessages: results[3].data.messages || [],
    allUsers: isSuperAdmin && results[4] ? results[4].data.users || [] : [],
  };
};

export const fetchAdminBundle = (api, user) => {
  const key = getAdminCacheKey(user);
  if (!key) return Promise.resolve(null);
  return fetchWithCache(key, () => loadAdminBundleRaw(api, user));
};

export const prefetchAdminBundle = (api, user) => {
  if (!user || !['Admin', 'Super Admin'].includes(user.role)) {
    return Promise.resolve(null);
  }
  const key = getAdminCacheKey(user);
  return prefetchWithCache(key, () => loadAdminBundleRaw(api, user), 15000);
};
