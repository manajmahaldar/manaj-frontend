import { useSyncExternalStore, useCallback, useContext, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { AuthContext } from '../context/AuthContext';
import { toCardItem } from '../utils/postOptions';

/**
 * Saved (hearted) posts. Each entry is the card data, so the Saved list shows at once.
 *
 * - Signed in: kept in the person's account (GET/PUT/DELETE /favorites), with a copy on
 *   the phone under their own id.
 * - Not signed in: kept on the phone, and moved into the account at the next sign-in.
 */
const GUEST_KEY = 'favorites';
const MAX_KEPT = 300;
const listeners = new Set();
let uid = null;      // whose list is shown; null = not signed in
let cache = null;
let changes = 0;     // goes up with every tap, so an older answer never undoes a newer tap

const storageKey = () => (uid ? `${GUEST_KEY}:${uid}` : GUEST_KEY);
const readKey = (key) => {
    try { const list = JSON.parse(localStorage.getItem(key)); return Array.isArray(list) ? list : []; } catch { return []; }
};
const read = () => { cache ??= readKey(storageKey()); return cache; };
const tell = () => listeners.forEach((l) => l());
const write = (next) => {
    cache = next.slice(0, MAX_KEPT);
    try { localStorage.setItem(storageKey(), JSON.stringify(cache)); } catch { /* storage full or blocked */ }
    tell();
};

const subscribe = (l) => {
    listeners.add(l);
    const onStorage = (e) => { if (e.key === storageKey()) { cache = null; l(); } };
    window.addEventListener('storage', onStorage);
    return () => { listeners.delete(l); window.removeEventListener('storage', onStorage); };
};

const keyOf = (item) => `${item.kind}:${item._id}`;
const has = (list, item) => list.some((x) => keyOf(x) === keyOf(item));

/** Load the account's list, first adding hearts given on this phone before signing in. */
const sync = async () => {
    const who = uid;
    const before = changes;
    const guest = readKey(GUEST_KEY);
    const { data } = guest.length
        ? await api.post('/favorites/sync', { items: guest.map((x) => ({ kind: x.kind, id: x._id, at: x.savedAt })) })
        : await api.get('/favorites');
    if (guest.length) localStorage.removeItem(GUEST_KEY);
    if (who !== uid) return;
    if (before !== changes) { await queue; if (who === uid) await sync(); return; }
    write(data.items.map(({ kind, post }) => toCardItem(post, kind)));
};

// Taps are sent one after the other, so quick double taps end in the right state
let queue = Promise.resolve();
const send = (item, saved) => {
    const who = uid;
    queue = queue.then(async () => {
        if (who !== uid) return;
        try {
            await api[saved ? 'put' : 'delete'](`/favorites/${item.kind}/${item._id}`);
        } catch (e) {
            if (who !== uid) return;
            const list = read();
            if (saved) write(list.filter((x) => keyOf(x) !== keyOf(item)));
            else if (!has(list, item)) write([item, ...list]);
            toast.error(e.response?.data?.msg || 'Could not save. Please try again.', { id: 'fav' });
        }
    });
};

/** Keeps the list in step with who is signed in. Rendered once, in App. */
export const FavoritesSync = () => {
    const { user, loading } = useContext(AuthContext);
    const id = user?._id || user?.id || null;
    useEffect(() => {
        if (loading && !id) return;
        if (id !== uid) { uid = id; cache = null; changes += 1; tell(); }
        if (id) sync().catch(() => { /* offline: the copy on the phone is shown */ });
    }, [id, loading]);
    return null;
};

export default function useFavorites() {
    const items = useSyncExternalStore(subscribe, read, () => []);
    const isSaved = useCallback((item) => has(items, item), [items]);
    const toggle = useCallback((item) => {
        const list = read();
        const saved = !has(list, item);
        const entry = { ...item, km: undefined, kmApprox: undefined, savedAt: Date.now() };
        changes += 1;
        write(saved ? [entry, ...list] : list.filter((x) => keyOf(x) !== keyOf(item)));
        if (uid) send(entry, saved);
        return saved;
    }, []);
    return { items, isSaved, toggle };
}
