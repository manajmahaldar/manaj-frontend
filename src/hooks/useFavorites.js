import { useSyncExternalStore, useCallback } from 'react';

/**
 * Saved (hearted) posts, kept on this device. Each entry is the card data at
 * the time it was saved, so the Saved list shows without another request.
 */
const KEY = 'favorites';
const listeners = new Set();
let cache = null;

const read = () => {
    if (cache) return cache;
    try { cache = JSON.parse(localStorage.getItem(KEY)) || []; } catch { cache = []; }
    return cache;
};

const write = (next) => {
    cache = next;
    try { localStorage.setItem(KEY, JSON.stringify(next.slice(0, 200))); } catch { /* storage full or blocked */ }
    listeners.forEach((l) => l());
};

const subscribe = (l) => {
    listeners.add(l);
    const onStorage = (e) => { if (e.key === KEY) { cache = null; l(); } };
    window.addEventListener('storage', onStorage);
    return () => { listeners.delete(l); window.removeEventListener('storage', onStorage); };
};

const keyOf = (item) => `${item.kind}:${item._id}`;

export default function useFavorites() {
    const items = useSyncExternalStore(subscribe, read, () => []);
    const isSaved = useCallback((item) => items.some((x) => keyOf(x) === keyOf(item)), [items]);
    const toggle = useCallback((item) => {
        const list = read();
        const exists = list.some((x) => keyOf(x) === keyOf(item));
        write(exists ? list.filter((x) => keyOf(x) !== keyOf(item)) : [{ ...item, km: undefined, savedAt: Date.now() }, ...list]);
        return !exists;
    }, []);
    return { items, isSaved, toggle };
}
