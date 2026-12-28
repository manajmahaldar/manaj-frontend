import { useState, useContext, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { MapPin, Check, Loader2, ChevronDown, Camera } from 'lucide-react';
import toast from 'react-hot-toast';
import { AuthContext } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { stateDistricts } from '../../../utils/districtsData';
import { placeFromCoords, withCurrent } from '../../../utils/geocode';
import { cdnImage } from '../../../utils/postOptions';
import PhotoCropper from '../../../components/common/PhotoCropper';
import api from '../../../utils/api';

const STATES = Object.keys(stateDistricts);

/**
 * Onboarding: photo (optional), full name + location. Shown once after the first OTP login
 * (or whenever the profile is missing these).
 */
const Onboarding = () => {
    const { t } = useLanguage();
    const { user, updateUser } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();

    const [name, setName] = useState(user?.name || '');
    const [state, setState] = useState(user?.district || '');
    const [district, setDistrict] = useState(user?.localDistrict || '');
    const [coords, setCoords] = useState(null);
    const [locStatus, setLocStatus] = useState('idle'); // idle | locating | found | noplace | failed
    const [choosing, setChoosing] = useState(false); // the person asked to pick the place by hand
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    // The photo uploads in the background: it never holds up or stops the sign-up
    const [cropping, setCropping] = useState(null);
    const [preview, setPreview] = useState('');
    const [photoBusy, setPhotoBusy] = useState(false);
    const lastPhoto = useRef(0);
    const photoUrl = useRef('');
    useEffect(() => () => URL.revokeObjectURL(preview), [preview]);

    const savePhoto = async (file) => {
        const mine = ++lastPhoto.current;
        setPreview(URL.createObjectURL(file));
        setPhotoBusy(true);
        const send = () => {
            const body = new FormData();
            body.append('image', file);
            return api.post('/users/profile-picture', body, { headers: { 'Content-Type': 'multipart/form-data' } });
        };
        try {
            const { data } = await send().catch(send); // one more try on a weak connection
            if (mine !== lastPhoto.current) return;
            photoUrl.current = data.profilePicture;
            updateUser((prev) => (prev ? { ...prev, profilePicture: data.profilePicture } : prev));
        } catch {
            if (mine !== lastPhoto.current) return;
            setPreview('');
            toast.error(t.onbPhotoFailed || 'Your photo was not saved. You can add it later in your profile.');
        } finally {
            if (mine === lastPhoto.current) setPhotoBusy(false);
        }
    };

    // Another place chosen by hand: the GPS position no longer fits it
    const placeChanged = () => { if (locStatus === 'found') { setCoords(null); setLocStatus('idle'); } setError(''); };

    const districts = useMemo(() => stateDistricts[state] || [], [state]);

    const detectLocation = () => {
        if (!('geolocation' in navigator)) {
            setLocStatus('failed');
            return;
        }
        setLocStatus('locating');
        navigator.geolocation.getCurrentPosition(
            async ({ coords: c }) => {
                const lat = Number(c.latitude.toFixed(5));
                const lng = Number(c.longitude.toFixed(5));
                setCoords({ lat, lng });
                const place = await placeFromCoords(lat, lng);
                if (place.state) {
                    setState(place.state);
                    setDistrict(place.district);
                    setError('');
                }
                setChoosing(false);
                setLocStatus(place.state && place.district ? 'found' : 'noplace');
            },
            () => setLocStatus('failed'),
            { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
        );
    };

    const submit = async (e) => {
        e.preventDefault();
        const cleanName = name.trim().replace(/\s+/g, ' ');
        if (cleanName.length < 2) return setError(t.onbNameRequired || 'Please enter your full name');
        if (!state || !district) return setError(t.onbLocationRequired || 'Please choose your state and district');

        setBusy(true);
        setError('');
        try {
            const res = await api.put('/users/profile', {
                name: cleanName,
                district: state,
                localDistrict: district,
                ...(coords || {})
            });
            updateUser(photoUrl.current ? { ...res.data.user, profilePicture: photoUrl.current } : res.data.user);
            navigate(location.state?.from?.pathname ? location.state.from.pathname + (location.state.from.search || '') : '/', { replace: true });
        } catch (err) {
            setError(err.response?.data?.msg || t.onbSaveFailed || 'Could not save. Please try again.');
            setBusy(false);
        }
    };

    const fieldClass = 'w-full h-14 rounded-lg border border-border-strong bg-white px-4 text-lg text-text-primary outline-none focus-visible:!outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15';

    return (
        <div className="water-top min-h-[calc(100vh-4rem)] bg-white flex justify-center px-5 pt-12 pb-16 sm:pt-20">
            <form onSubmit={submit} className="w-full max-w-sm" noValidate>
                <h1 className="text-[1.75rem] leading-tight font-bold text-text-primary tracking-tight">
                    {t.onbTitle || 'Tell us about you'}
                </h1>

                <label className="mt-6 flex items-center gap-4 cursor-pointer">
                    <input type="file" accept="image/*" className="sr-only peer"
                        onChange={(e) => { if (e.target.files[0]) setCropping([e.target.files[0]]); e.target.value = ''; }} />
                    <span className="relative w-24 h-24 shrink-0 rounded-full border-2 border-dashed border-border-strong bg-surface-1 text-primary flex items-center justify-center overflow-hidden peer-focus-visible:ring-2 peer-focus-visible:ring-primary">
                        <Camera size={32} strokeWidth={1.75} />
                        {(preview || user?.profilePicture) && (
                            <img key={preview || user.profilePicture} src={preview || cdnImage(user.profilePicture, 192)} alt=""
                                onError={(e) => { e.target.style.display = 'none'; }} className="absolute inset-0 w-full h-full object-cover" />
                        )}
                        {photoBusy && <span className="absolute inset-0 bg-black/40 text-white flex items-center justify-center"><Loader2 size={24} className="animate-spin" /></span>}
                    </span>
                    <span className="min-w-0">
                        <span className="block text-base font-semibold text-text-primary">{t.onbPhoto || 'Your photo'} <span className="font-normal text-text-tertiary">({t.optional || 'Optional'})</span></span>
                        <span className="block mt-1 text-sm text-text-tertiary">{t.onbPhotoHint || 'Everyone can see it on your posts.'}</span>
                    </span>
                </label>
                {cropping && <PhotoCropper files={cropping} round size={600} onPhoto={savePhoto} onClose={() => setCropping(null)} />}

                <label htmlFor="fullName" className="block mt-8 mb-2 text-sm font-semibold text-text-secondary">
                    {t.onbName || 'Full name'}
                </label>
                <input
                    id="fullName"
                    type="text"
                    autoComplete="name"
                    autoFocus
                    maxLength={60}
                    value={name}
                    onChange={(e) => { setName(e.target.value); setError(''); }}
                    placeholder={t.onbNamePlaceholder || 'Your full name'}
                    className={`${fieldClass} placeholder:text-text-disabled`}
                />

                <p className="mt-8 mb-2 text-sm font-semibold text-text-secondary">{t.onbLocation || 'Location'}</p>
                <button
                    type="button"
                    onClick={detectLocation}
                    disabled={locStatus === 'locating'}
                    className={`w-full h-14 rounded-lg border flex items-center justify-center gap-2 text-base font-semibold transition-colors ${
                        locStatus === 'found'
                            ? 'border-primary bg-primary-muted text-primary'
                            : 'border-border-strong text-text-primary hover:bg-surface-1'
                    }`}
                >
                    {locStatus === 'locating' ? <Loader2 size={20} className="animate-spin" />
                        : locStatus === 'found' ? <Check size={20} />
                        : <MapPin size={20} />}
                    {locStatus === 'locating' ? (t.onbLocating || 'Finding your location…')
                        : locStatus === 'found' ? (t.onbLocationFound || 'Location added')
                        : (t.onbUseLocation || 'Use my location')}
                </button>
                {locStatus === 'failed' && (
                    <p className="mt-2 text-sm text-text-tertiary">{t.onbLocationDenied || 'Could not get your location. Choose below.'}</p>
                )}
                {locStatus === 'noplace' && (
                    <p className="mt-2 text-sm text-text-tertiary">{t.onbLocationNoPlace || 'We found you, but not your district. Choose below.'}</p>
                )}

                {locStatus === 'found' && !choosing && state && district ? (
                    <div className="mt-2 flex items-center justify-between gap-3 min-h-[3rem]">
                        <span className="min-w-0 text-base font-medium text-text-primary">{t.districts?.[district] || district}, {t.districts?.[state] || state}</span>
                        <button type="button" onClick={() => setChoosing(true)} className="h-12 px-2 -mr-2 font-semibold text-primary shrink-0">
                            {t.postChange || 'Change'}
                        </button>
                    </div>
                ) : (
                <div className="mt-4 grid grid-cols-1 gap-3">
                    <SelectField
                        id="state"
                        label={t.onbState || 'State'}
                        value={state}
                        onChange={(v) => { setState(v); setDistrict(''); placeChanged(); }}
                        placeholder={t.onbSelectState || 'Select state'}
                        options={withCurrent(STATES, state)}
                        labelFor={(s) => t.districts?.[s] || s}
                        className={fieldClass}
                    />
                    <SelectField
                        id="district"
                        label={t.onbDistrict || 'District'}
                        value={district}
                        onChange={(v) => { setDistrict(v); placeChanged(); }}
                        placeholder={t.onbSelectDistrict || 'Select district'}
                        options={withCurrent(districts, district)}
                        labelFor={(d) => t.districts?.[d] || d}
                        disabled={!state}
                        className={fieldClass}
                    />
                </div>
                )}

                {error && <p role="alert" className="mt-4 text-sm text-error">{error}</p>}

                <button
                    type="submit"
                    disabled={busy}
                    className="mt-8 w-full h-14 rounded-lg bg-primary text-white text-lg font-semibold transition-opacity hover:opacity-90 disabled:opacity-40"
                >
                    {busy ? <Loader2 size={22} className="mx-auto animate-spin" /> : (t.onbContinue || 'Continue')}
                </button>
            </form>
        </div>
    );
};

const SelectField = ({ id, label, value, onChange, placeholder, options, labelFor, disabled, className }) => (
    <div className="relative">
        <label htmlFor={id} className="sr-only">{label}</label>
        <select
            id={id}
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
            className={`${className} appearance-none pr-12 disabled:bg-surface-1 disabled:text-text-disabled ${value ? '' : 'text-text-tertiary'}`}
        >
            <option value="">{placeholder}</option>
            {options.map((o) => <option key={o} value={o}>{labelFor(o)}</option>)}
        </select>
        <ChevronDown size={20} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-text-tertiary" />
    </div>
);

export default Onboarding;
