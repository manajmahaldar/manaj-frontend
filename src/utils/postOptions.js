/**
 * Categories, units, quick-pick items and display helpers shared by the
 * post form, cards and detail pages. Labels come from the locale files
 * (keys below) with English fallbacks.
 */
import { Fish, Sprout, Wheat, Pill, Wrench } from 'lucide-react';

export const CATEGORIES = [
    { id: 'fish',      icon: Fish,   label: 'Fish',      key: 'catFish' },
    { id: 'seed',      icon: Sprout, label: 'Fish seed', key: 'catSeed' },
    { id: 'feed',      icon: Wheat,  label: 'Feed',      key: 'catFeed' },
    { id: 'medicine',  icon: Pill,   label: 'Medicine',  key: 'catMedicine' },
    { id: 'equipment', icon: Wrench, label: 'Equipment', key: 'catEquipment' }
];

export const UNITS = ['piece', 'kg', 'quintal', 'ton', '1000pcs', 'packet', 'bottle', 'bag', 'litre', 'unit'];

// Units that make sense for each category (bulk trade); the first is the default.
// Equipment is never sold by weight. Same list as the backend (utils/listingFields.js).
export const CATEGORY_UNITS = {
    fish:      ['kg', 'quintal', 'ton', 'piece'],
    seed:      ['1000pcs', 'piece', 'kg'],
    feed:      ['bag', 'kg', 'ton'],
    medicine:  ['packet', 'bottle', 'litre', 'kg'],
    equipment: ['piece', 'unit']
};

/** The unit to use for a category: the given one if it fits, else the category default. */
export const unitFor = (category, unit) => {
    const allowed = CATEGORY_UNITS[normalizeCategory(category)] || CATEGORY_UNITS.fish;
    return allowed.includes(unit) ? unit : allowed[0];
};

// Unit shown after a price ("₹10 / piece") and after a quantity ("200 pieces")
const UNIT_LABELS = {
    piece:   ['piece', 'pieces'],
    kg:      ['kg', 'kg'],
    quintal: ['quintal', 'quintal'],
    ton:     ['ton', 'tons'],
    bottle:  ['bottle', 'bottles'],
    '1000pcs': ['1000 pcs', 'pieces'],
    packet:  ['packet', 'packets'],
    bag:     ['bag', 'bags'],
    litre:   ['litre', 'litres'],
    unit:    ['unit', 'units']
};

export const DEFAULT_UNIT = Object.fromEntries(Object.entries(CATEGORY_UNITS).map(([c, u]) => [c, u[0]]));

// Quick picks per category: slug is stored as subCategory, label is the English name
export const QUICK_PICKS = {
    fish: [
        ['rohu', 'Rohu'], ['katla', 'Katla'], ['mrigal', 'Mrigal'], ['pangas', 'Pangas'], ['tilapia', 'Tilapia'],
        ['prawn', 'Prawn'], ['koi', 'Koi'], ['magur', 'Magur'], ['shing', 'Shing'], ['crab', 'Crab']
    ],
    seed: [['spawn', 'Spawn'], ['fry', 'Fry'], ['fingerling', 'Fingerling'], ['yearling', 'Yearling']],
    feed: [
        ['floating feed', 'Floating feed'], ['sinking feed', 'Sinking feed'], ['starter feed', 'Starter feed'],
        ['mustard cake', 'Mustard cake'], ['rice bran', 'Rice bran']
    ],
    medicine: [
        ['lime', 'Lime'], ['potash', 'Potash (KMnO₄)'], ['probiotic', 'Probiotic'], ['antibiotic', 'Antibiotic'],
        ['vitamin', 'Vitamin'], ['disinfectant', 'Disinfectant']
    ],
    equipment: [
        ['aerator', 'Aerator'], ['water pump', 'Water pump'], ['net', 'Net'], ['pipe', 'Pipe'], ['oxygen cylinder', 'Oxygen cylinder']
    ]
};

const qpKey = (slug) => `qp_${slug.replace(/[^a-z]/g, '')}`;

/** Label for a quick pick in the current language. */
export const quickPickLabel = (t, slug, english) => t[qpKey(slug)] || english;

// Old category names that may still exist in data → new category
const LEGACY = {
    fish: 'fish', 'fresh fish': 'fish', prawns: 'fish', crabs: 'fish', 'dry fish': 'fish', shellfish: 'fish',
    seed: 'seed', spawn: 'seed', fingerling: 'seed',
    feed: 'feed', medicine: 'medicine', equipment: 'equipment'
};
export const normalizeCategory = (value) => LEGACY[String(value || '').toLowerCase()] || 'fish';

export const categoryLabel = (t, id) => {
    const cat = CATEGORIES.find((c) => c.id === normalizeCategory(id));
    return t[cat.key] || cat.label;
};

/** Local placeholder art when a post has no photo. */
export const placeholderFor = (category) => `/placeholders/${normalizeCategory(category)}.svg`;

// Seed posts say which fish it is: these are the usual ones, the seller can type any other
export const SEED_FISH = QUICK_PICKS.fish.filter(([slug]) => slug !== 'crab');

/** Is this seed name only a size ("Fingerling")? Seed posts made before the fish was asked look like that. */
export const isSeedStage = (name) =>
    QUICK_PICKS.seed.some(([, label]) => label.toLowerCase() === String(name || '').trim().toLowerCase());

/** A fish name in the current language when it is one of our quick picks. */
const fishName = (t, name) => {
    const pick = QUICK_PICKS.fish.find(([, label]) => label.toLowerCase() === name.trim().toLowerCase());
    return pick ? quickPickLabel(t, pick[0], pick[1]) : name;
};

/**
 * Name to show for a post: the translated quick-pick name when the seller
 * picked one without changing it, otherwise what they typed.
 * Fish seed: the fish and the size, e.g. "Rohu Fingerling".
 */
export const postTitle = (t, item) => {
    const name = item.title || item.productName || item.fishName || '';
    const cat = normalizeCategory(item.category);
    const pick = (QUICK_PICKS[cat] || []).find(([slug]) => slug === String(item.subCategory || '').toLowerCase());
    if (pick && name.trim().toLowerCase() === pick[1].toLowerCase()) return quickPickLabel(t, pick[0], pick[1]);
    if (cat === 'seed' && name) {
        const fish = fishName(t, name);
        return pick && !name.toLowerCase().includes(pick[1].toLowerCase()) ? `${fish} ${quickPickLabel(t, pick[0], pick[1])}` : fish;
    }
    return name;
};

const unitText = (t, unit, plural) => {
    const u = UNIT_LABELS[unit] ? unit : 'unit';
    const key = `unit_${u.replace(/[^a-z0-9]/g, '')}${plural ? '_pl' : ''}`;
    return t[key] || UNIT_LABELS[u][plural ? 1 : 0];
};
export const unitLabel = (t, unit) => unitText(t, unit, false);

const LOCAL_DIGITS = {
    bn: '০১২৩৪৫৬৭৮৯',
    or: '୦୧୨୩୪୫୬୭୮୯'
};
/** Indian grouping (10,000 / 1,00,000) with local digits for Bengali and Odia. */
export const formatNumber = (n, language) => {
    const text = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(Number(n) || 0);
    const digits = LOCAL_DIGITS[language];
    return digits ? text.replace(/\d/g, (d) => digits[d]) : text;
};

/** "₹10 / piece" — or "Ask for price" when no price was given. */
export const formatPrice = (t, language, price, unit, category) => {
    const value = Number(price);
    if (!Number.isFinite(value) || value <= 0) return t.askForPrice || 'Ask for price';
    const u = category ? unitFor(category, unit) : unit;
    return `₹${formatNumber(value, language)} / ${unitText(t, u, false)}`;
};

/** "10,000 pieces" — counts of 1000 pieces are shown as plain pieces. Empty when unknown. */
export const formatQuantity = (t, language, quantity, unit, category) => {
    const value = Number(quantity);
    if (!Number.isFinite(value) || value <= 0) return '';
    if (category) unit = unitFor(category, unit);
    const amount = unit === '1000pcs' ? value * 1000 : value;
    return `${formatNumber(amount, language)} ${unitText(t, unit, amount !== 1)}`;
};

/** Width of the photo on a post card. The post page shows this same file first, already on the phone. */
export const CARD_WIDTH = 480;

/**
 * Cloudinary URL resized on the fly (w_400 for cards, w_1200 for the detail
 * page), with a light and colour fix for post photos. Clean covers (another
 * folder) already have it. Other URLs are returned unchanged.
 */
export const cdnImage = (url, width) => {
    if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
    const fix = url.includes('/fish_marketplace/listings/') ? 'e_improve,' : '';
    const t = `${fix}f_auto,q_auto,c_limit,w_${width}`;
    return url.includes('/upload/f_auto,q_auto/')
        ? url.replace('/upload/f_auto,q_auto/', `/upload/${t}/`)
        : url.replace('/upload/', `/upload/${t}/`);
};

/** "2 hours ago" in the reader's language (Intl handles Bengali/Hindi/Odia words and digits). */
export const timeAgo = (language, date) => {
    if (!date) return '';
    const seconds = Math.round((new Date(date).getTime() - Date.now()) / 1000);
    const rtf = new Intl.RelativeTimeFormat(language || 'en', { numeric: 'auto', style: 'short' });
    const steps = [[60, 'second'], [60, 'minute'], [24, 'hour'], [30, 'day'], [12, 'month'], [Infinity, 'year']];
    let value = seconds;
    for (const [size, unit] of steps) {
        if (Math.abs(value) < size) return unit === 'second' ? rtf.format(0, 'minute') : rtf.format(Math.round(value), unit);
        value /= size;
    }
    return '';
};

/** Card data from either a feed item or a full listing / buying post. */
export const toCardItem = (raw, kind) => {
    if (raw.kind) return raw; // already a feed item
    const sell = kind !== 'buy';
    return {
        _id: raw._id,
        kind: sell ? 'sell' : 'buy',
        title: sell ? raw.productName : raw.fishName,
        category: raw.category,
        subCategory: raw.subCategory || '',
        price: sell ? raw.price : raw.buyingPrice,
        priceUnit: raw.priceUnit,
        quantity: sell ? raw.quantity : raw.requiredQuantity,
        quantityUnit: raw.quantityUnit,
        cover: raw.photos?.[0] || null,
        state: raw.district,
        district: raw.localDistrict || '',
        createdAt: raw.createdAt,
        sellerName: (sell ? raw.sellerId : raw.traderId)?.name || '',
        status: raw.status,
        rejectionReason: raw.rejectionReason,
        size: raw.size || '',
        minOrder: raw.minOrder || null,
        views: raw.views || 0,
        contactTaps: raw.contactTaps || 0,
        favorites: raw.favorites || 0
    };
};

/** Posted in the last 24 hours. */
export const isNewPost = (item) => Date.now() - new Date(item.createdAt).getTime() < 24 * 3600 * 1000;

/** "12 km", "~12 km" when a place is known only by its district, '' when unknown. */
export const distanceText = (t, language, { km, kmApprox } = {}) => {
    if (!Number.isFinite(km)) return '';
    if (kmApprox && km < 10) return t.nearbyShort || 'Nearby';
    const unit = t.kmUnit || 'km';
    if (km < 1) return `< ${formatNumber(1, language)} ${unit}`;
    return `${kmApprox ? '~' : ''}${formatNumber(Math.round(km), language)} ${unit}`;
};

/** Path of a post's detail page. */
export const postPath = (kind, id) => `/product/${kind === 'buy' ? 'buying' : 'selling'}/${id}`;
