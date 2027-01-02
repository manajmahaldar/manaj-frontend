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

/** The canvas as a WebP file (JPEG where the browser cannot write WebP), or null. */
const encode = async (canvas, fileName) => {
    let blob = await toBlob(canvas, 'image/webp');
    if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg');
    if (!blob) return null;
    const name = fileName.replace(/\.[^.]+$/, '') + (blob.type === 'image/webp' ? '.webp' : '.jpg');
    return new File([blob], name, { type: blob.type, lastModified: Date.now() });
};

/**
 * Cut a part out of a photo that is on the page: { x, y, w, h } in photo pixels.
 * The result is at most maxWidth wide and ready to upload. Falls back to the whole file.
 */
export const cropPhoto = async (img, file, { x, y, w, h }, maxWidth) => {
    try {
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(Math.min(w, maxWidth)));
        canvas.height = Math.max(1, Math.round(canvas.width * (h / w)));
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, x, y, w, h, 0, 0, canvas.width, canvas.height);
        return (await encode(canvas, file.name)) || file;
    } catch {
        return file;
    }
};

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

        const small = await encode(canvas, file.name);
        return !small || (small.size >= file.size && sendable) ? file : small;
    } catch {
        return file;
    }
};
