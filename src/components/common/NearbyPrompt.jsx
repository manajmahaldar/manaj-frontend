import { useState } from 'react';
import { LocateFixed, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '../../context/LanguageContext';
import useNearby from '../../hooks/useNearby';
import { askViewerLocation } from '../../utils/viewerLocation';

/** One line that turns on "nearest posts first". Hidden once an exact position is known. */
const NearbyPrompt = () => {
    const { t } = useLanguage();
    const { at } = useNearby();
    const [busy, setBusy] = useState(false);
    if (at) return null;

    const ask = async () => {
        setBusy(true);
        const found = await askViewerLocation();
        setBusy(false);
        if (!found) toast.error(t.postGpsDenied || 'Could not get your location. Please allow location and try again.');
    };

    return (
        <button type="button" onClick={ask} disabled={busy}
            className="w-full min-h-12 px-4 py-2 rounded-xl border border-primary/30 bg-primary-muted text-primary text-sm font-semibold flex items-center gap-2.5 text-left">
            {busy ? <Loader2 size={18} className="animate-spin shrink-0" /> : <LocateFixed size={18} className="shrink-0" />}
            {t.nearbyTurnOn || 'Turn on location to see the nearest posts first'}
        </button>
    );
};

export default NearbyPrompt;
