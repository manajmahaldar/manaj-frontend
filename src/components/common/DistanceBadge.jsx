import { Navigation } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { distanceText } from '../../utils/postOptions';

/** "12 km" on the photo of a post. Nothing when the distance is not known. */
const DistanceBadge = ({ item, className = '' }) => {
    const { t, language } = useLanguage();
    const text = distanceText(t, language, item);
    if (!text) return null;
    return (
        <span className={`inline-flex items-center gap-1 px-2 h-6 rounded-full bg-black/60 text-white text-xs font-semibold tabular-nums ${className}`}>
            <Navigation size={11} strokeWidth={2.5} className="shrink-0" aria-hidden="true" /> {text}
        </span>
    );
};

export default DistanceBadge;
