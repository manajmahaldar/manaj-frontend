/**
 * Shrink a photo in the browser before upload: longest side ≤ maxSide,
 * re-encoded as WebP (or JPEG where WebP encoding is unsupported).
 * Returns the original file if it is already small or cannot be decoded
 * (for example HEIC on browsers that cannot read it; the server accepts it).
 */
const MAX_SIDE = 1600;
const QUALITY = 0.8;
const SMALL_ENOUGH = 300 * 1024; // skip files under 300 KB that are already small
const SENDABLE = ['image/jpeg', 'image/png', 'image/webp']; // other types (GIF, BMP…) are always converted

const loadImage = async (file) => {
    if ('createImageBitmap' in window) {
        try {
            return await createImageBitmap(file, { imageOrientation: 'from-image' });
        } catch { /* fall through */ }
    }
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
        img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
        img.src = url;
    });
};

const toBlob = (canvas, type) => new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY));

export const compressImage = async (file, maxSide = MAX_SIDE) => {
    try {
        const img = await loadImage(file);
        const w = img.width;
        const h = img.height;
        const scale = Math.min(1, maxSide / Math.max(w, h));
        const sendable = SENDABLE.includes(file.type);
        if (scale === 1 && file.size <= SMALL_ENOUGH && sendable) return file;

        const canvas = document.createElement('canvas');
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        if (img.close) img.close();

        let blob = await toBlob(canvas, 'image/webp');
        let type = 'image/webp';
        if (!blob || blob.type !== 'image/webp') {
            blob = await toBlob(canvas, 'image/jpeg');
            type = 'image/jpeg';
        }
        if (!blob || (blob.size >= file.size && sendable)) return file;

        const name = file.name.replace(/\.[^.]+$/, '') + (type === 'image/webp' ? '.webp' : '.jpg');
        return new File([blob], name, { type, lastModified: Date.now() });
    } catch {
        return file;
    }
};

/** Several photos, one after the other: decoding many big photos at once can fail on phones with little memory. */
export const compressImages = async (files) => {
    const out = [];
    for (const file of files) out.push(await compressImage(file));
    return out;
};
