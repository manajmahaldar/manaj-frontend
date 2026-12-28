import { useLanguage } from '../../context/LanguageContext';
import { isNewPost } from '../../utils/postOptions';

/** "New" on posts from the last 24 hours. */
const NewBadge = ({ item, className = '' }) => {
    const { t } = useLanguage();
    if (!isNewPost(item)) return null;
    return (
        <span className={`inline-flex items-center px-2 h-6 rounded-full bg-primary text-white text-xs font-semibold ${className}`}>
            {t.newTag || 'New'}
        </span>
    );
};

export default NewBadge;
