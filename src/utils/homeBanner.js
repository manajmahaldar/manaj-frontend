/**
 * The slides of the home banner that carry a photo, with their original pictures.
 * An admin can put another photo on a slide or hide it (Admin > Home banner); the
 * original always stays here, so it can be put back. Same names as the backend
 * (models/HomeBanner.js).
 */

// Bulk catch being unloaded, Chennai: photo by Naveena V on Unsplash (see /CREDITS.md)
const BULK_PHOTO = 'https://images.unsplash.com/photo-1766998112401-9d1edf2180ff?auto=format&fit=crop&q=70';

/** Width / height of every banner photo. */
export const BANNER_ASPECT = 2;

export const ORIGINAL_PHOTOS = {
    newyear: {
        img: '/banners/new-year-2027.webp',
        srcSet: '/banners/new-year-2027-800.webp 800w, /banners/new-year-2027.webp 1536w',
        darkLeft: true, // already dark behind the words, so it needs less shading
    },
    market: { img: '/about-hero-1.webp' },
    bulk: {
        img: `${BULK_PHOTO}&w=1600`,
        srcSet: `${BULK_PHOTO}&w=800 800w, ${BULK_PHOTO}&w=1600 1600w`,
    },
};
