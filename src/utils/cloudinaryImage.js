/**
 * Reusable Cloudinary image URL & responsive srcset utilities for MatsyaLink.
 *
 * Profiles (preserving aspect ratio via c_limit):
 * - thumbnail: 200 x 200
 * - card:      400 x 400
 * - detail:    800 x 800
 * - highRes:   1200 x 1200
 *
 * Transformations applied on delivery:
 * - f_auto (automatic WebP/AVIF/JPEG selection)
 * - q_auto (automatic perceptual compression)
 * - c_limit (resize without cropping or upscaling)
 * - e_sharpen:40 (conservative sharpening for fish scales, packaging labels & equipment)
 */

export const CLOUDINARY_PROFILES = Object.freeze({
    thumbnail: { width: 200, height: 200, crop: 'limit' },
    card: { width: 400, height: 400, crop: 'limit' },
    detail: { width: 800, height: 800, crop: 'limit' },
    highRes: { width: 1200, height: 1200, crop: 'limit' },
});

const DEFAULT_SHARPEN = 40;

/**
 * Resolve a profile name, number, or options object into { width, height, crop, sharpen }.
 */
const resolveProfile = (profileOrWidth, options = {}) => {
    let base;
    if (typeof profileOrWidth === 'string' && CLOUDINARY_PROFILES[profileOrWidth]) {
        base = CLOUDINARY_PROFILES[profileOrWidth];
    } else if (typeof profileOrWidth === 'number' && profileOrWidth > 0) {
        base = { width: profileOrWidth, height: profileOrWidth, crop: 'limit' };
    } else if (profileOrWidth && typeof profileOrWidth === 'object') {
        base = {
            width: Number(profileOrWidth.width) || 800,
            height: Number(profileOrWidth.height) || Number(profileOrWidth.width) || 800,
            crop: profileOrWidth.crop || 'limit',
        };
    } else {
        base = CLOUDINARY_PROFILES.detail;
    }

    return {
        ...base,
        sharpen: options.sharpen !== undefined ? options.sharpen : DEFAULT_SHARPEN,
    };
};

/**
 * Check whether a URL is a transformable Cloudinary image delivery URL.
 */
export const isCloudinaryImageUrl = (url) =>
    typeof url === 'string' &&
    url.includes('res.cloudinary.com') &&
    url.includes('/image/upload/');

/**
 * Build an optimized Cloudinary delivery URL for a profile or target width.
 * Safely strips any previously injected transformation segment so parameters
 * are never duplicated, and returns non-Cloudinary URLs unchanged.
 *
 * @param {string} url
 * @param {'thumbnail'|'card'|'detail'|'highRes'|number|object} [profileOrWidth='detail']
 * @param {object} [options]
 * @returns {string}
 */
export const getCloudinaryUrl = (url, profileOrWidth = 'detail', options = {}) => {
    if (!isCloudinaryImageUrl(url)) return url;

    const { width, height, crop, sharpen } = resolveProfile(profileOrWidth, options);
    const parts = ['f_auto', 'q_auto', `c_${crop}`, `w_${width}`, `h_${height}`];
    if (sharpen && Number(sharpen) > 0) {
        parts.push(`e_sharpen:${Number(sharpen)}`);
    }
    const segment = parts.join(',');

    const marker = '/image/upload/';
    const idx = url.indexOf(marker);
    if (idx === -1) return url;

    const prefix = url.slice(0, idx + marker.length);
    const rest = url.slice(idx + marker.length);

    const pathSegments = rest.split('/');
    const first = pathSegments[0] || '';
    const hasExistingTransform =
        first.includes(',') ||
        /^(?:[a-z]{1,3}_[^/]+)$/.test(first);

    const assetPath = hasExistingTransform ? pathSegments.slice(1).join('/') : rest;
    return `${prefix}${segment}/${assetPath}`;
};

/**
 * Generate a responsive srcSet string for Cloudinary URLs.
 *
 * @param {string} url
 * @param {Array<'thumbnail'|'card'|'detail'|'highRes'|number>} [sizes=[200, 400, 800, 1200]]
 * @param {object} [options]
 * @returns {string|undefined}
 */
export const getCloudinarySrcSet = (url, sizes = [200, 400, 800, 1200], options = {}) => {
    if (!isCloudinaryImageUrl(url)) return undefined;
    return sizes
        .map((s) => {
            const { width } = resolveProfile(s, options);
            return `${getCloudinaryUrl(url, s, options)} ${width}w`;
        })
        .join(', ');
};

/**
 * Check if an <img> element already has its current source loaded from browser cache.
 */
export const isImageElementCached = (imgEl) =>
    Boolean(imgEl && imgEl.complete && imgEl.naturalWidth > 0);
