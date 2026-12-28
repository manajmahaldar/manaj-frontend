/**
 * Where the visitor is, for "nearest posts first" and the km on each post.
 * Kept on this device only and rounded to about 1 km, which is all the feed needs.
 */
const KEY = 'viewerLocation';
const listeners = new Set();
let current; // { lat, lng } | null, undefined until first read
let checked = false;

const round = (n) => Math.round(n * 100) / 100;

export const getViewerLocation = () => {
    if (current === undefined) {
        try { current = JSON.parse(localStorage.getItem(KEY)) || null; } catch { current = null; }
        if (current && !(Number.isFinite(current.lat) && Number.isFinite(current.lng))) current = null;
    }
    return current;
};

const save = (next) => {
    current = next;
    try {
        if (next) localStorage.setItem(KEY, JSON.stringify(next));
        else localStorage.removeItem(KEY);
    } catch { /* storage full or blocked: kept until the page closes */ }
    listeners.forEach((l) => l());
};

export const subscribeViewerLocation = (l) => {
    listeners.add(l);
    return () => listeners.delete(l);
};

const rad = (deg) => (deg * Math.PI) / 180;

/** Straight-line km between two { lat, lng } positions. */
export const kmBetween = (a, b) => {
    const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2
        + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
};

/** Ask the phone where it is (it shows its own permission question). Resolves true when found. */
export const askViewerLocation = () => new Promise((resolve) => {
    if (!('geolocation' in navigator)) { resolve(false); return; }
    navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
            const next = { lat: round(coords.latitude), lng: round(coords.longitude) };
            const old = getViewerLocation();
            // Small GPS wobbles must not reload the feed
            if (!old || kmBetween(old, next) > 2) save(next);
            resolve(true);
        },
        () => resolve(false),
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
    );
});

/** Once per visit: people who already said yes get a fresh position without being asked again. */
export const refreshViewerLocation = async () => {
    if (checked) return;
    checked = true;
    try {
        const { state } = await navigator.permissions.query({ name: 'geolocation' });
        if (state === 'granted') askViewerLocation();
        else if (state === 'denied' && getViewerLocation()) save(null);
    } catch { /* older browsers cannot tell: keep what we have */ }
};
