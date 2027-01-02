import { useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { AuthContext } from '../context/AuthContext';
import { getViewerLocation, refreshViewerLocation, subscribeViewerLocation } from '../utils/viewerLocation';

/**
 * Where to measure distance from: this device's position, else the position saved in
 * the profile, else the district of the profile, else unknown.
 * at:     { lat, lng } | null   exact position
 * params: what GET /api/feed needs to add the km, or to sort by nearest ({} when unknown)
 */
export default function useNearby() {
    const { user } = useContext(AuthContext);
    const device = useSyncExternalStore(subscribeViewerLocation, getViewerLocation, () => null);
    useEffect(() => { refreshViewerLocation(); }, []);

    const [lng, lat] = user?.location?.coordinates || [];
    const state = user?.district || '';
    const area = user?.localDistrict || '';

    return useMemo(() => {
        const at = device || (Number.isFinite(lat) && Number.isFinite(lng)
            ? { lat: Number(lat.toFixed(2)), lng: Number(lng.toFixed(2)) } : null);
        const params = at || (state ? { state, area } : {});
        return { at, params, known: Boolean(at || state) };
    }, [device, lat, lng, state, area]);
}
