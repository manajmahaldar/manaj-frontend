import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../utils/api';
import { compressImage } from '../utils/imageCompress';

const TRIES = 3;
const UPLOADS_AT_ONCE = 2;
const MAX_BYTES = 10 * 1024 * 1024; // the server's limit for one photo
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** A random id (also on pages without https, where randomUUID is missing). */
export const newKey = () => crypto.randomUUID?.()
    || `${Date.now()}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;

/** Runs tasks with at most `size` at the same time, in order. */
const makeQueue = (size) => {
    let active = 0;
    const waiting = [];
    const next = () => {
        if (active >= size || !waiting.length) return;
        active += 1;
        waiting.shift()().finally(() => { active -= 1; next(); });
    };
    return (task) => new Promise((resolve) => {
        waiting.push(() => task().then(resolve, resolve));
        next();
    });
};

/**
 * Photos of a post form. Each photo is made smaller and uploaded as soon as it
 * is chosen, while the person fills in the rest, so "Post" only has to save the text.
 *
 * photo: { id, url, status: 'preparing' | 'uploading' | 'done' | 'failed', reason?, remote? }
 *   remote is { url } for photos already on the post, { url, token } for new ones.
 */
const usePostPhotos = () => {
    const [photos, setPhotos] = useState([]);
    const list = useRef([]);          // same as photos, readable at any moment
    const jobs = useRef(new Map());   // id -> { file, controller, promise }
    const prepare = useRef(null);
    const send = useRef(null);
    if (!prepare.current) {
        prepare.current = makeQueue(1); // one at a time: big photos can use up a phone's memory
        send.current = makeQueue(UPLOADS_AT_ONCE);
    }

    const update = useCallback((change) => {
        list.current = change(list.current);
        setPhotos(list.current);
    }, []);
    const patch = useCallback((id, values) => update((all) => all.map((p) => (p.id === id ? { ...p, ...values } : p))), [update]);
    const exists = (id) => list.current.some((p) => p.id === id);

    const upload = useCallback((id) => send.current(async () => {
        const job = jobs.current.get(id);
        if (!job || !exists(id)) return;
        patch(id, { status: 'uploading', reason: undefined });
        for (let attempt = 1; attempt <= TRIES; attempt += 1) {
            try {
                const form = new FormData();
                form.append('photos', job.file);
                const { data } = await api.post('/uploads/post-photo', form, { signal: job.controller.signal, timeout: 120_000 });
                patch(id, { status: 'done', remote: data });
                return;
            } catch (err) {
                if (!exists(id)) return;
                const code = err.response?.status;
                const final = code >= 400 && code < 500 && code !== 429; // trying again will not help
                if (final || attempt === TRIES) {
                    patch(id, { status: 'failed', reason: final ? err.response.data?.msg : undefined });
                    return;
                }
                await wait(attempt * 1500);
            }
        }
    }), [patch]);

    /** ready: the files were just cropped, so they are already small. */
    const add = useCallback((files, { ready = false } = {}) => {
        const added = files.map((file) => ({ id: newKey(), url: '', status: 'preparing', file }));
        update((all) => [...all, ...added.map(({ file, ...photo }) => photo)]);
        added.forEach(({ id, file }) => {
            const job = { file, controller: new AbortController() };
            jobs.current.set(id, job);
            job.promise = prepare.current(async () => {
                if (!exists(id)) return;
                job.file = ready && file.size < 1024 * 1024 ? file : await compressImage(file);
                // Windows gives iPhone photos no type; the server needs one
                if (!job.file.type && /\.(heic|heif)$/i.test(file.name)) job.file = new File([job.file], file.name, { type: 'image/heic' });
                if (exists(id)) patch(id, { url: URL.createObjectURL(job.file) });
            }).then(() => {
                if (!exists(id)) return undefined;
                if (job.file.size > MAX_BYTES) return patch(id, { status: 'failed', reason: 'too-large' });
                return upload(id);
            });
        });
    }, [patch, update, upload]);

    const retry = useCallback((id) => {
        const job = jobs.current.get(id);
        if (!job || list.current.find((p) => p.id === id)?.status !== 'failed') return;
        patch(id, { status: 'uploading', reason: undefined });
        job.promise = upload(id);
    }, [patch, upload]);

    const remove = useCallback((id) => {
        const gone = list.current.find((p) => p.id === id);
        update((all) => all.filter((p) => p.id !== id));
        jobs.current.get(id)?.controller.abort();
        jobs.current.delete(id);
        if (gone?.url.startsWith('blob:')) URL.revokeObjectURL(gone.url);
    }, [update]);

    /** Show photos that are already on the post. */
    const setExisting = useCallback((urls) => update(() => urls.map((url) => ({ id: url, url, status: 'done', remote: { url } }))), [update]);

    /** Wait until nothing is preparing or uploading; returns the photos as they are then. */
    const settle = useCallback(async () => {
        while (list.current.some((p) => p.status === 'preparing' || p.status === 'uploading')) {
            await Promise.all([...jobs.current.values()].map((j) => j.promise));
        }
        return list.current;
    }, []);

    useEffect(() => {
        const all = jobs.current;
        return () => {
            // React's development double-mount runs this once with nothing chosen yet
            list.current.forEach((p) => p.url.startsWith('blob:') && URL.revokeObjectURL(p.url));
            all.forEach((j) => j.controller.abort());
        };
    }, []);

    return { photos, add, remove, retry, setExisting, settle };
};

export default usePostPhotos;
