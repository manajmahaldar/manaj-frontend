import { stateDistricts } from './districtsData';
import api from './api';

const STATES = Object.keys(stateDistricts);

// Compare place names loosely: "Purba Medinipur" ~ "purba-medinipur district"
const norm = (s) => String(s || '').toLowerCase().replace(/district|division/g, '').replace(/[^a-z]/g, '');

// Other spellings on the map → our list
const OTHER_NAMES = {
    orissa: 'Odisha',
    maldah: 'Malda', haora: 'Howrah', hugli: 'Hooghly', darjiling: 'Darjeeling', kochbihar: 'Cooch Behar', koochbehar: 'Cooch Behar',
    puruliya: 'Purulia', barddhaman: 'Purba Bardhaman', burdwan: 'Purba Bardhaman',
    midnapore: 'Paschim Medinipur', westmidnapore: 'Paschim Medinipur', eastmidnapore: 'Purba Medinipur',
    northtwentyfourparganas: 'North 24 Parganas', southtwentyfourparganas: 'South 24 Parganas'
};

const findMatch = (options, candidates) => {
    for (const candidate of candidates) {
        const c = norm(candidate);
        if (!c) continue;
        const exact = options.find((o) => norm(o) === c || o === OTHER_NAMES[c]);
        if (exact) return exact;
        // "Medinipur" fits two districts: only accept a partial match that fits one
        const partial = options.filter((o) => norm(o).includes(c) || c.includes(norm(o)));
        if (partial.length === 1) return partial[0];
    }
    return '';
};

const lookUp = async (lat, lng) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
        const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&accept-language=en&lat=${lat}&lon=${lng}`,
            { signal: controller.signal }
        );
        if (!res.ok) throw new Error(`Map lookup ${res.status}`);
        return (await res.json()).address || {};
    } finally {
        clearTimeout(timer);
    }
};

/** Google, through our server (the key stays there). Null when it is not set up or fails. */
const placeFromGoogle = async (lat, lng) => {
    try {
        const { data } = await api.post('/places/lookup', { lat, lng }, { timeout: 8000 });
        if (data.country && data.country !== 'IN') return { state: '', district: '' };
        if (!data.state) return null;
        const state = findMatch(STATES, [data.state]);
        const district = state ? findMatch(stateDistricts[state], [data.district]) : data.district;
        return district ? { state: state || data.state, district, village: data.village || '', fromGoogle: true } : null;
    } catch { return null; }
};

/**
 * State, district and village for a GPS position. Google first, then OpenStreetMap
 * (free, no key, no village), which is tried twice.
 * Places outside the states in our list keep the names from the map, so nobody has
 * to pick a state that is not theirs. Returns { state: '', district: '' } on failure.
 */
export const placeFromCoords = async (lat, lng) => {
    const google = await placeFromGoogle(lat, lng);
    if (google) return google;
    let address = null;
    for (let attempt = 0; attempt < 2 && !address; attempt += 1) {
        try {
            if (attempt) await new Promise((r) => setTimeout(r, 1200));
            address = await lookUp(lat, lng);
        } catch { /* try again, then give up */ }
    }
    if (!address || (address.country_code && address.country_code !== 'in')) return { state: '', district: '' };

    const names = [address.state_district, address.county, address.city_district, address.district, address.city, address.town];
    const state = findMatch(STATES, [address.state]);
    if (state) return { state, district: findMatch(stateDistricts[state], names) };
    return {
        state: address.state || '',
        district: String(names.find(Boolean) || '').replace(/ district$/i, '')
    };
};

/** The options of a select, plus the current value when it is not one of them. */
export const withCurrent = (options, value) => (value && !options.includes(value) ? [value, ...options] : options);
