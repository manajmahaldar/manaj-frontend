import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Check, ExternalLink, Loader2, WifiOff } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';
import { cdnImage } from '../../utils/postOptions';
import { BANNER_ASPECT, ORIGINAL_PHOTOS } from '../../utils/homeBanner';
import PhotoCropper from '../../components/common/PhotoCropper';
import { Button, Card, EmptyState, Skeleton } from '../../components/ui';
import { Pill, formatDate } from './adminUi';

const PHOTO_WIDTH = 1600;
const SMALL_PHOTO = 1000; // narrower than this looks soft on a computer screen

const NAMES = {
    newyear: 'Happy New Year 2027',
    market: 'Buy & sell in bulk',
    bulk: 'Have stock to sell?',
    direct: 'Farmer to farmer',
};

/** The words as they sit on the banner, so the crop can keep faces clear of them. */
const Words = ({ title }) => (
    <div className="absolute inset-0 flex items-center bg-gradient-to-r from-ocean-deep/95 via-ocean-deep/60 to-transparent">
        <p className="w-1/2 pl-[5%] text-base sm:text-2xl font-bold leading-tight text-white">{title}</p>
    </div>
);

const Switch = ({ on, label, disabled, onChange }) => (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onChange}
        className="h-11 flex items-center gap-2.5 text-sm font-semibold text-text-primary disabled:opacity-60">
        <span className={`w-11 h-6 p-0.5 rounded-full transition-colors ${on ? 'bg-primary' : 'bg-surface-3'}`}>
            <span className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${on ? 'translate-x-5' : ''}`} />
        </span>
        {on ? 'Showing' : 'Hidden'}
    </button>
);

const BannerCard = ({ item, title, busy, onChange, onPick }) => {
    const input = useRef(null);
    const original = ORIGINAL_PHOTOS[item.slide]?.img;
    const choices = item.canChangePhoto
        ? [...item.photos.map((p) => ({ id: p._id, url: cdnImage(p.url, 400), label: formatDate(p.at) })), { id: null, url: original, label: 'Original' }]
        : [];
    const current = item.photos.find((p) => p._id === item.photoId);

    return (
        <Card padded={false} className="overflow-hidden">
            <div className={`relative aspect-[2/1] bg-ocean-deep text-white ${item.hidden ? 'opacity-50' : ''}`}>
                {item.canChangePhoto && <img src={current ? cdnImage(current.url, 800) : original} alt="" className="absolute inset-0 w-full h-full object-cover" />}
                <Words title={title} />
                {busy && <div className="absolute inset-0 bg-black/40 flex items-center justify-center"><Loader2 size={32} className="animate-spin" /></div>}
            </div>

            <div className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                    <h2 className="text-base font-semibold text-text-primary">{NAMES[item.slide]}</h2>
                    <Switch on={!item.hidden} disabled={busy} label={`Show "${NAMES[item.slide]}" on the home page`} onChange={() => onChange(item, { hidden: !item.hidden })} />
                </div>

                {item.canChangePhoto ? (
                    <>
                        <input ref={input} type="file" accept="image/*" className="hidden"
                            onChange={(e) => { const [file] = e.target.files; e.target.value = ''; if (file) onPick(item, file); }} />
                        <Button block variant="secondary" disabled={busy} onClick={() => input.current.click()}><Camera size={18} strokeWidth={1.75} /> Change photo</Button>

                        {choices.length > 1 && (
                            <div>
                                <p className="text-sm text-text-secondary">Photos for this banner. Tap one to use it.</p>
                                <div className="mt-2 flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 py-0.5">
                                    {choices.map((c) => {
                                        const on = (item.photoId || null) === c.id;
                                        return (
                                            <button key={c.id || 'original'} type="button" disabled={busy} aria-pressed={on} onClick={() => !on && onChange(item, { photoId: c.id })} className="shrink-0 w-28 text-left">
                                                <span className={`relative block aspect-[2/1] rounded-md overflow-hidden ring-2 ${on ? 'ring-primary' : 'ring-transparent'}`}>
                                                    <img src={c.url} alt="" loading="lazy" className="w-full h-full object-cover" />
                                                    {on && <span className="absolute right-1 top-1 w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center"><Check size={13} strokeWidth={3} /></span>}
                                                </span>
                                                <span className="mt-1 block text-xs text-text-secondary">{c.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </>
                ) : <p className="text-sm text-text-secondary">This one is a moving drawing, so it has no photo to change.</p>}
            </div>
        </Card>
    );
};

/** Home banner: change each slide's photo (cropped to one fixed shape), go back to an earlier one, show or hide. */
const AdminBanner = () => {
    const { t } = useLanguage();
    const [slides, setSlides] = useState(null);
    const [error, setError] = useState(false);
    const [busy, setBusy] = useState('');       // the slide being saved
    const [cropping, setCropping] = useState(null); // { item, files }

    const load = useCallback(async () => {
        setError(false);
        try { setSlides((await api.get('/admin/home-banner')).data.slides); } catch { setError(true); }
    }, []);
    useEffect(() => { load(); }, [load]);

    const titles = {
        newyear: t.bnNyTitle || 'Happy New Year 2027',
        market: t.bnTitle1b || 'Buy & sell fish, seed and feed in bulk',
        bulk: t.bnTitle2b || 'Post 2,000 kg or 10,000 pcs for free',
        direct: t.bnTitle3b || 'Farmer to farmer. No middleman.',
    };

    const save = async (item, request, message) => {
        setBusy(item.slide);
        try {
            setSlides((await request()).data.slides);
            toast.success(message);
        } catch (e) { toast.error(e.response?.data?.msg || 'Could not save. Please try again.'); }
        finally { setBusy(''); }
    };

    const change = (item, body) => save(item, () => api.put(`/admin/home-banner/${item.slide}`, body),
        body.hidden === undefined ? 'Photo changed' : body.hidden ? 'Banner hidden' : 'Banner is showing');

    const upload = async (item, file) => {
        const form = new FormData();
        form.append('photo', file);
        const width = await createImageBitmap(file).then((b) => b.width).catch(() => PHOTO_WIDTH);
        await save(item, () => api.post(`/admin/home-banner/${item.slide}/photo`, form), 'New photo is on the home page');
        if (width < SMALL_PHOTO) toast('This photo is small and may look blurry on big screens. A larger one is better.', { duration: 6000 });
    };

    const showing = slides?.filter((s) => !s.hidden).length;

    return (
        <div className="space-y-4">
            <div>
                <div className="flex items-center justify-between gap-3">
                    <h1 className="text-2xl font-bold text-text-primary">Home banner</h1>
                    <Link to="/" className="inline-flex items-center gap-1.5 h-11 text-sm font-semibold text-primary">See home page <ExternalLink size={16} /></Link>
                </div>
                <p className="text-sm text-text-secondary">Banners show on the home page in this order. Old photos are kept, so you can go back any time.</p>
                {showing === 0 && <Pill className="mt-2 bg-accent-muted text-accent">All banners are hidden</Pill>}
            </div>

            {error ? (
                <EmptyState icon={WifiOff} title="Could not load the banner" action={<Button variant="secondary" onClick={load}>Try again</Button>} />
            ) : (
                <div className="grid md:grid-cols-2 gap-4 items-start">
                    {slides
                        ? slides.map((s) => (
                            <BannerCard key={s.slide} item={s} title={titles[s.slide]} busy={busy === s.slide} onChange={change}
                                onPick={(item, file) => setCropping({ item, files: [file] })} />
                        ))
                        : [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-72 rounded-xl" />)}
                </div>
            )}

            {cropping && (
                <PhotoCropper files={cropping.files} aspect={BANNER_ASPECT} size={PHOTO_WIDTH} overlay={<Words title={titles[cropping.item.slide]} />}
                    onPhoto={(file) => upload(cropping.item, file)} onClose={() => setCropping(null)} />
            )}
        </div>
    );
};

export default AdminBanner;
