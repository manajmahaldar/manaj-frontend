import { SearchX } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Button, EmptyState } from '../../components/ui';

const NotFound = () => {
    const { t } = useLanguage();
    return (
        <div className="max-w-[1100px] mx-auto px-4 py-16">
            <EmptyState
                icon={SearchX}
                title={t.notFoundTitle || 'Page not found'}
                text={t.notFoundText || 'The link may be old or mistyped.'}
                action={<Button to="/">{t.backHome || 'Go to home'}</Button>}
            />
        </div>
    );
};

export default NotFound;
