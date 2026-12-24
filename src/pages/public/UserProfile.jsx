import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, CalendarDays, MapPin, UserX, WifiOff } from 'lucide-react';
import api from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';
import SEO from '../../components/common/SEO';
import UserPhoto from '../../components/common/UserPhoto';
import { PageLoaderSkeleton } from '../../components/common/Skeletons';
import { EmptyState, Button } from '../../components/ui';
import PostFeed from '../../features/product/components/PostFeed';

/** What everyone can see about a person who posts: photo, name, place and live posts. */
const UserProfile = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { t, language } = useLanguage();
    const [person, setPerson] = useState(null);
    const [error, setError] = useState(''); // '' | 'gone' | 'failed'
    const [attempt, setAttempt] = useState(0);
    const [view, setView] = useState('sell');
    const filters = useMemo(() => ({ view, owner: id }), [view, id]);

    useEffect(() => {
        let alive = true;
        setPerson(null);
        setError('');
        api.get(`/users/${id}/public`)
            .then(({ data }) => { if (alive) { setView(data.posts.sell ? 'sell' : 'buy'); setPerson(data); } })
            .catch((err) => { if (alive) setError(err.response?.status === 404 ? 'gone' : 'failed'); });
        return () => { alive = false; };
    }, [id, attempt]);

    if (!person && !error) return <PageLoaderSkeleton />;

    const back = () => (window.history.length > 1 ? navigate(-1) : navigate('/'));
    if (error) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <EmptyState icon={error === 'gone' ? UserX : WifiOff}
                    title={error === 'gone' ? (t.personGone || 'This profile is not available.') : (t.personFailed || 'Could not load this profile.')}
                    action={error === 'gone'
                        ? <Button variant="secondary" onClick={back}>{t.back || 'Back'}</Button>
                        : <Button variant="secondary" onClick={() => setAttempt((n) => n + 1)}>{t.tryAgain || 'Try again'}</Button>} />
            </div>
        );
    }

    const place = [person.localDistrict, person.district].filter(Boolean).map((p) => t.districts?.[p] || p).join(', ');
    const since = new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' }).format(new Date(person.createdAt));
    const tabs = [['sell', t.tabForSale || 'For sale'], ['buy', t.homeBuyerRequests || 'Buyer requests']].filter(([k]) => person.posts[k] > 0);

    return (
        <div className="bg-white min-h-screen pb-28 md:pb-16">
            <SEO title={person.name} />
            <div className="max-w-[1100px] mx-auto px-4 pt-3 md:pt-8">
                <button type="button" onClick={back} aria-label={t.back || 'Back'}
                    className="w-12 h-12 -ml-2 rounded-full flex items-center justify-center text-text-primary hover:bg-surface-1">
                    <ArrowLeft size={24} strokeWidth={1.75} />
                </button>

                <div className="mt-2 flex items-center gap-4">
                    <UserPhoto src={person.profilePicture} name={person.name} size={96} />
                    <div className="min-w-0 space-y-1">
                        <h1 className="text-2xl font-bold text-text-primary break-words">
                            {person.name}
                            {person.verifiedStatus === true && <BadgeCheck size={20} className="inline ml-1.5 text-primary" />}
                        </h1>
                        {place && <p className="flex items-center gap-1.5 text-base text-text-secondary"><MapPin size={18} strokeWidth={1.75} className="shrink-0" /> {place}</p>}
                        <p className="flex items-center gap-1.5 text-sm text-text-tertiary"><CalendarDays size={18} strokeWidth={1.75} className="shrink-0" /> {t.memberSince || 'Member since'} {since}</p>
                    </div>
                </div>

                {tabs.length > 1 ? (
                    <div role="tablist" className="mt-6 mb-4 grid grid-cols-2 gap-1 p-1 rounded-lg bg-surface-1 md:max-w-sm">
                        {tabs.map(([k, label]) => (
                            <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => setView(k)}
                                className={`h-12 rounded-md text-base font-semibold ${view === k ? 'bg-primary text-white' : 'text-text-secondary'}`}>
                                {label}
                            </button>
                        ))}
                    </div>
                ) : <h2 className="mt-7 mb-3 text-lg font-bold text-text-primary">{tabs[0]?.[1]}</h2>}
                <PostFeed key={view} filters={filters} />
            </div>
        </div>
    );
};

export default UserProfile;
