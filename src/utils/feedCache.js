/**
 * Lightweight in-memory stale-while-revalidate cache for public feed and
 * product detail responses. Eliminates skeleton flashes on back-navigation
 * and repeat visits without persisting sensitive data.
 */
const FEED_TTL_MS = 60_000;
const PRODUCT_TTL_MS = 120_000;
const MAX_FEED_ENTRIES = 30;
const MAX_PRODUCT_ENTRIES = 60;

const feedCache = new Map();
const productCache = new Map();

export const getFeedCache = (key) => {
    const hit = feedCache.get(key);
    if (!hit) return null;
    return { ...hit.data, isStale: Date.now() - hit.ts > FEED_TTL_MS };
};

export const setFeedCache = (key, data) => {
    if (feedCache.size >= MAX_FEED_ENTRIES) {
        feedCache.delete(feedCache.keys().next().value);
    }
    feedCache.set(key, { data, ts: Date.now() });
};

export const getProductCache = (kind, id) => {
    const hit = productCache.get(`${kind}:${id}`);
    if (!hit) return null;
    return { data: hit.data, isStale: Date.now() - hit.ts > PRODUCT_TTL_MS };
};

export const setProductCache = (kind, id, data) => {
    const key = `${kind}:${id}`;
    if (productCache.size >= MAX_PRODUCT_ENTRIES) {
        productCache.delete(productCache.keys().next().value);
    }
    productCache.set(key, { data, ts: Date.now() });
};
