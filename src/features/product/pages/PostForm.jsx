import { useState, useEffect, useContext, useMemo, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { X, Camera, Plus, Loader2, MapPin, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';
import { AuthContext } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { stateDistricts } from '../../../utils/districtsData';
import {
    CATEGORIES, UNITS, DEFAULT_UNIT, QUICK_PICKS, quickPickLabel, unitLabel, normalizeCategory
} from '../../../utils/postOptions';
import { compressImage } from '../../../utils/imageCompress';
import api from '../../../utils/api';

const MAX_PHOTOS = 5;
const STATES = Object.keys(stateDistricts);
const numberFrom = (v) => {
    const m = String(v ?? '').replace(/,/g, '').match(/\d+(\.\d+)?/);
    return m ? m[0] : '';
};

/**
 * One page for posting and editing:
 *   /post                 sell something      /post/:id/edit      edit a sell post
 *   /post/buy             I want to buy       /post/buy/:id/edit  edit a buy post
 * The AI assistant can prefill it via navigate(..., { state: { initialData } }).
 */
const PostForm = ({ kind = 'sell' }) => {
    const isSell = kind === 'sell';
    const { id } = useParams();
    const isEdit = Boolean(id);
    const { t, language } = useLanguage();
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const routerLocation = useLocation();
    const fileInput = useRef(null);

    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});

    const [photos, setPhotos] = useState([]); // { url, file?, existing? }
    const [category, setCategory] = useState('');
    const [subCategory, setSubCategory] = useState('');
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const [priceUnit, setPriceUnit] = useState('kg');
    const [quantity, setQuantity] = useState('');
    const [quantityUnit, setQuantityUnit] = useState('kg');
    const [qtyUnitTouched, setQtyUnitTouched] = useState(false);
    const [description, setDescription] = useState('');
    const [state, setState] = useState(user?.district || '');
    const [district, setDistrict] = useState(user?.localDistrict || '');
    const [editingPlace, setEditingPlace] = useState(false);

    // Prefill: existing post (edit) or AI assistant data (create)
    useEffect(() => {
        const fill = (d) => {
            const cat = normalizeCategory(d.category);
            setCategory(cat);
            setSubCategory(d.subCategory || '');
            setName(d.productName || d.fishName || '');
            setPrice(numberFrom(d.price ?? d.buyingPrice));
            setPriceUnit(UNITS.includes(d.priceUnit) ? d.priceUnit : DEFAULT_UNIT[cat]);
            setQuantity(numberFrom(d.quantity ?? d.requiredQuantity));
            setQuantityUnit(UNITS.includes(d.quantityUnit) ? d.quantityUnit : (UNITS.includes(d.priceUnit) ? d.priceUnit : DEFAULT_UNIT[cat]));
            setQtyUnitTouched(Boolean(d.quantityUnit));
            setDescription(d.description || d.additionalRequirement || '');
            if (d.district) setState(d.district);
            if (d.localDistrict) setDistrict(d.localDistrict);
            if (Array.isArray(d.photos)) setPhotos(d.photos.map((url) => ({ url, existing: true })));
        };

        if (isEdit) {
            api.get(isSell ? `/listings/${id}` : `/posts/${id}`)
                .then((res) => fill(res.data))
                .catch(() => { toast.error(t.postLoadFailed || 'Could not open this post.'); navigate(-1); })
                .finally(() => setLoading(false));
        } else if (routerLocation.state?.initialData) {
            fill(routerLocation.state.initialData);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, isSell]);

    // Free object URLs of new photos when leaving the page
    const photosRef = useRef(photos);
    photosRef.current = photos;
    useEffect(() => () => photosRef.current.forEach((p) => p.file && URL.revokeObjectURL(p.url)), []);

    const districts = useMemo(() => stateDistricts[state] || [], [state]);
    const picks = QUICK_PICKS[category] || [];
    const activePick = picks.find(([slug, english]) => slug === subCategory && english === name);
    const shownName = activePick ? quickPickLabel(t, activePick[0], activePick[1]) : name;

    const clearError = (key) => setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));

    const chooseCategory = (cat) => {
        if (cat === category) return;
        setCategory(cat);
        setSubCategory('');
        if (picks.some(([, label]) => label === name)) setName('');
        setPriceUnit(DEFAULT_UNIT[cat]);
        if (!qtyUnitTouched) setQuantityUnit(DEFAULT_UNIT[cat]);
        clearError('category');
    };

    const choosePick = (slug, label) => {
        setSubCategory(slug);
        setName(label);
        clearError('name');
    };

    const changePriceUnit = (u) => {
        setPriceUnit(u);
        if (!qtyUnitTouched) setQuantityUnit(u);
    };

    const addPhotos = async (fileList) => {
        const room = MAX_PHOTOS - photos.length;
        const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
        if (!files.length) return;
        if (files.length > room) toast(t.postMaxPhotos || `You can add up to ${MAX_PHOTOS} photos.`);
        const compressed = await Promise.all(files.slice(0, room).map((f) => compressImage(f)));
        setPhotos((prev) => [...prev, ...compressed.map((file) => ({ url: URL.createObjectURL(file), file }))]);
        clearError('photos');
    };

    const removePhoto = (index) => setPhotos((prev) => {
        const gone = prev[index];
        if (gone?.file) URL.revokeObjectURL(gone.url);
        return prev.filter((_, i) => i !== index);
    });

    const validate = () => {
        const e = {};
        if (isSell && photos.length === 0) e.photos = t.postErrPhoto || 'Add at least one photo.';
        if (!category) e.category = t.postErrCategory || 'Choose what kind of item it is.';
        if (name.trim().length < 2) e.name = t.postErrName || 'Write what it is.';
        if (!(Number(price) > 0)) e.price = t.postErrPrice || 'Enter the price.';
        if (!isSell && !(Number(quantity) > 0)) e.quantity = t.postErrQuantity || 'Enter how much you need.';
        if (!state || !district) e.place = t.postErrPlace || 'Choose your state and district.';
        return e;
    };

    const submit = async (ev) => {
        ev.preventDefault();
        const e = validate();
        setErrors(e);
        const first = Object.keys(e)[0];
        if (first) {
            document.getElementById(`field-${first}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }

        const fd = new FormData();
        fd.append('category', category);
        fd.append('subCategory', subCategory);
        fd.append(isSell ? 'productName' : 'fishName', name.trim());
        fd.append(isSell ? 'price' : 'buyingPrice', price);
        fd.append('priceUnit', priceUnit);
        if (quantity) fd.append(isSell ? 'quantity' : 'requiredQuantity', quantity);
        fd.append('quantityUnit', quantityUnit);
        fd.append(isSell ? 'description' : 'additionalRequirement', description.trim());
        fd.append('district', state);
        fd.append('localDistrict', district);
        const home = user?.location?.coordinates;
        if (home?.length === 2 && state === user?.district && district === user?.localDistrict) {
            fd.append('lng', home[0]);
            fd.append('lat', home[1]);
        }
        if (isEdit) fd.append('keepPhotos', JSON.stringify(photos.filter((p) => p.existing).map((p) => p.url)));
        photos.filter((p) => p.file).forEach((p) => fd.append('photos', p.file));

        setSaving(true);
        try {
            const base = isSell ? '/listings' : '/posts';
            const res = isEdit ? await api.put(`${base}/${id}`, fd) : await api.post(base, fd);
            toast.success(isEdit ? (t.postSaved || 'Saved') : (t.postLive || 'Your post is live'));
            navigate(`/product/${isSell ? 'selling' : 'buying'}/${res.data._id}`, { replace: true });
        } catch (err) {
            toast.error(err.response?.data?.msg || t.postFailed || 'Could not post. Please try again.');
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center bg-white">
                <Loader2 className="animate-spin text-secondary-dark" size={28} />
            </div>
        );
    }

    const title = isEdit ? (t.postEditTitle || 'Edit post')
        : isSell ? (t.postSellTitle || 'Sell something') : (t.postBuyTitle || 'I want to buy');
    const inputBase = 'h-14 rounded-xl border bg-white px-4 text-lg text-text-primary outline-none focus-visible:!outline-none transition-colors focus:border-secondary-dark focus:ring-2 focus:ring-secondary/20';
    const border = (key) => (errors[key] ? 'border-error' : 'border-surface-3');

    return (
        <form onSubmit={submit} noValidate className="min-h-screen bg-white pb-32">
            <div className="max-w-lg mx-auto px-5">
                {/* Header */}
                <div className="flex items-center gap-2 h-16">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        aria-label={t.close || 'Close'}
                        className="-ml-2 w-12 h-12 flex items-center justify-center rounded-full text-text-secondary hover:bg-surface-1"
                    >
                        <X size={24} />
                    </button>
                    <h1 className="text-xl font-bold text-text-primary">{title}</h1>
                </div>

                {/* Photos */}
                <Section id="photos" label={isSell ? (t.postPhotos || 'Photos') : (t.postPhotosOptional || 'Photos (optional)')} error={errors.photos}>
                    <input
                        ref={fileInput}
                        type="file"
                        accept="image/*,.heic,.heif"
                        multiple
                        hidden
                        onChange={(e) => { addPhotos(e.target.files); e.target.value = ''; }}
                    />
                    {photos.length === 0 ? (
                        <button
                            type="button"
                            onClick={() => fileInput.current?.click()}
                            className={`w-full h-40 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 text-text-secondary hover:bg-surface-1 transition-colors ${errors.photos ? 'border-error' : 'border-surface-3'}`}
                        >
                            <Camera size={32} className="text-secondary-dark" />
                            <span className="text-base font-semibold text-text-primary">{t.postAddPhotos || 'Add photos'}</span>
                            <span className="text-sm text-text-tertiary">{t.postPhotosHint || 'Up to 5. The first one is the cover.'}</span>
                        </button>
                    ) : (
                        <div className="grid grid-cols-3 gap-2">
                            {photos.map((p, i) => (
                                <div key={p.url} className="relative aspect-square rounded-xl overflow-hidden bg-surface-1">
                                    <img src={p.url} alt="" className="w-full h-full object-cover" />
                                    {i === 0 && (
                                        <span className="absolute left-1.5 bottom-1.5 px-2 py-0.5 rounded-md bg-black/60 text-white text-xs font-semibold">
                                            {t.postCover || 'Cover'}
                                        </span>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => removePhoto(i)}
                                        aria-label={t.postRemovePhoto || 'Remove photo'}
                                        className="absolute top-1 right-1 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center"
                                    >
                                        <X size={18} />
                                    </button>
                                </div>
                            ))}
                            {photos.length < MAX_PHOTOS && (
                                <button
                                    type="button"
                                    onClick={() => fileInput.current?.click()}
                                    aria-label={t.postAddPhotos || 'Add photos'}
                                    className="aspect-square rounded-xl border-2 border-dashed border-surface-3 flex items-center justify-center text-secondary-dark hover:bg-surface-1"
                                >
                                    <Plus size={28} />
                                </button>
                            )}
                        </div>
                    )}
                </Section>

                {/* Category */}
                <Section id="category" label={t.postCategory || 'Category'} error={errors.category}>
                    <div className="grid grid-cols-3 gap-2">
                        {CATEGORIES.map(({ id: cat, icon: Icon, label, key }) => {
                            const active = category === cat;
                            return (
                                <button
                                    key={cat}
                                    type="button"
                                    onClick={() => chooseCategory(cat)}
                                    aria-pressed={active}
                                    className={`h-[5.5rem] rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 px-1 transition-colors ${
                                        active ? 'border-secondary-dark bg-secondary-muted text-secondary-dark' : 'border-surface-2 text-text-primary hover:border-surface-3'
                                    }`}
                                >
                                    <Icon size={26} strokeWidth={1.75} />
                                    <span className="text-sm font-semibold leading-tight text-center">{t[key] || label}</span>
                                </button>
                            );
                        })}
                    </div>
                </Section>

                {/* What is it */}
                {category && (
                    <Section id="name" label={t.postWhat || 'What is it?'} error={errors.name}>
                        <div className="flex flex-wrap gap-2 mb-3">
                            {picks.map(([slug, english]) => {
                                const active = subCategory === slug;
                                return (
                                    <button
                                        key={slug}
                                        type="button"
                                        onClick={() => choosePick(slug, english)}
                                        aria-pressed={active}
                                        className={`h-11 px-4 rounded-full border text-base font-medium transition-colors ${
                                            active ? 'border-secondary-dark bg-secondary-dark text-white' : 'border-surface-3 text-text-primary hover:bg-surface-1'
                                        }`}
                                    >
                                        {quickPickLabel(t, slug, english)}
                                    </button>
                                );
                            })}
                        </div>
                        <input
                            type="text"
                            maxLength={80}
                            value={shownName}
                            onChange={(e) => { setName(e.target.value); setSubCategory(''); clearError('name'); }}
                            placeholder={t.postWhatPlaceholder || 'Or type the name'}
                            className={`w-full ${inputBase} ${border('name')} placeholder:text-text-disabled`}
                        />
                    </Section>
                )}

                {/* Price */}
                <Section id="price" label={isSell ? (t.postPrice || 'Price') : (t.postBuyPrice || 'Price you will pay')} error={errors.price}>
                    <div className="flex gap-2">
                        <div className={`flex-1 min-w-0 flex items-center ${inputBase} ${border('price')} px-0 focus-within:border-secondary-dark focus-within:ring-2 focus-within:ring-secondary/20`}>
                            <span className="pl-4 pr-1 text-lg font-semibold text-text-secondary">₹</span>
                            <input
                                type="text"
                                inputMode="decimal"
                                value={price}
                                onChange={(e) => { setPrice(e.target.value.replace(/[^\d.]/g, '')); clearError('price'); }}
                                placeholder="0"
                                aria-label={t.postPrice || 'Price'}
                                className="flex-1 min-w-0 h-full bg-transparent pr-3 text-lg font-semibold outline-none focus-visible:!outline-none placeholder:text-text-disabled"
                            />
                        </div>
                        <UnitSelect value={priceUnit} onChange={changePriceUnit} t={t} prefix="/ " className={inputBase} />
                    </div>
                </Section>

                {/* Quantity */}
                <Section id="quantity" label={isSell ? (t.postQuantity || 'Quantity available') : (t.postQuantityNeed || 'Quantity needed')} error={errors.quantity}>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            inputMode="decimal"
                            value={quantity}
                            onChange={(e) => { setQuantity(e.target.value.replace(/[^\d.]/g, '')); clearError('quantity'); }}
                            placeholder={isSell ? (t.postOptional || 'Optional') : '0'}
                            aria-label={isSell ? (t.postQuantity || 'Quantity') : (t.postQuantityNeed || 'Quantity needed')}
                            className={`flex-1 min-w-0 ${inputBase} ${border('quantity')} font-semibold placeholder:font-normal placeholder:text-text-disabled`}
                        />
                        <UnitSelect value={quantityUnit} onChange={(u) => { setQuantityUnit(u); setQtyUnitTouched(true); }} t={t} className={inputBase} />
                    </div>
                </Section>

                {/* Location */}
                <Section id="place" label={t.postLocation || 'Location'} error={errors.place}>
                    {!editingPlace && state && district ? (
                        <div className="flex items-center justify-between h-14 px-4 rounded-xl border border-surface-3">
                            <span className="flex items-center gap-2 text-base text-text-primary min-w-0">
                                <MapPin size={20} className="text-secondary-dark shrink-0" />
                                <span className="truncate">{t.districts?.[district] || district}, {t.districts?.[state] || state}</span>
                            </span>
                            <button type="button" onClick={() => setEditingPlace(true)} className="h-12 pl-3 font-semibold text-secondary-dark">
                                {t.postChange || 'Change'}
                            </button>
                        </div>
                    ) : (
                        <div className="grid gap-2">
                            <PlaceSelect value={state} onChange={(v) => { setState(v); setDistrict(''); clearError('place'); }}
                                placeholder={t.onbSelectState || 'Select state'} options={STATES} t={t} className={`${inputBase} ${border('place')}`} />
                            <PlaceSelect value={district} onChange={(v) => { setDistrict(v); clearError('place'); }} disabled={!state}
                                placeholder={t.onbSelectDistrict || 'Select district'} options={districts} t={t} className={`${inputBase} ${border('place')}`} />
                        </div>
                    )}
                </Section>

                {/* Description */}
                <Section id="description" label={t.postDescription || 'Details (optional)'}>
                    <textarea
                        rows={3}
                        maxLength={1000}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder={t.postDescriptionPlaceholder || 'Size, quality, when available…'}
                        className="w-full rounded-xl border border-surface-3 bg-white px-4 py-3 text-base text-text-primary outline-none focus-visible:!outline-none focus:border-secondary-dark focus:ring-2 focus:ring-secondary/20 placeholder:text-text-disabled resize-none"
                    />
                </Section>
            </div>

            {/* Sticky action */}
            <div className="fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur border-t border-surface-2 pb-safe">
                <div className="max-w-lg mx-auto px-5 py-3">
                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full h-14 rounded-xl bg-secondary-dark text-white text-lg font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {saving && <Loader2 size={22} className="animate-spin" />}
                        {saving ? (t.postSaving || 'Posting…') : isEdit ? (t.postSave || 'Save') : (t.postSubmit || 'Post')}
                    </button>
                </div>
            </div>
        </form>
    );
};

const Section = ({ id, label, error, children }) => (
    <section id={`field-${id}`} className="pt-6">
        <h2 className="mb-3 text-sm font-semibold text-text-secondary">{label}</h2>
        {children}
        {error && <p role="alert" className="mt-2 text-sm text-error">{error}</p>}
    </section>
);

const UnitSelect = ({ value, onChange, t, prefix = '', className }) => (
    <div className="relative shrink-0">
        <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-label={t.postUnit || 'Unit'}
            className={`${className} border-surface-3 appearance-none pr-10 font-medium w-[8.5rem]`}
        >
            {UNITS.map((u) => <option key={u} value={u}>{prefix}{unitLabel(t, u)}</option>)}
        </select>
        <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
    </div>
);

const PlaceSelect = ({ value, onChange, placeholder, options, t, disabled, className }) => (
    <div className="relative">
        <select
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
            aria-label={placeholder}
            className={`w-full ${className} appearance-none pr-12 disabled:bg-surface-1 disabled:text-text-disabled ${value ? '' : 'text-text-tertiary'}`}
        >
            <option value="">{placeholder}</option>
            {options.map((o) => <option key={o} value={o}>{t.districts?.[o] || o}</option>)}
        </select>
        <ChevronDown size={20} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-text-tertiary" />
    </div>
);

export default PostForm;
