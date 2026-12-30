import { useState, useEffect, useContext, useMemo, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { X, Camera, Plus, Loader2, MapPin, ChevronDown, LocateFixed, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { AuthContext } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { stateDistricts } from '../../../utils/districtsData';
import {
    CATEGORIES, DEFAULT_UNIT, CATEGORY_UNITS, unitFor, QUICK_PICKS, quickPickLabel, unitLabel, normalizeCategory
} from '../../../utils/postOptions';
import { compressImage } from '../../../utils/imageCompress';
import { mobileDigits, isMobile } from '../../../utils/phone';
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
    const { user, updateUser } = useContext(AuthContext);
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
    const [size, setSize] = useState('');
    const [minOrder, setMinOrder] = useState('');
    const [whenDate, setWhenDate] = useState(''); // available from (sell) / needed by (buy)
    const [village, setVillage] = useState(user?.policeStation || '');
    const [coords, setCoords] = useState(null);   // [lng, lat] from "Use my exact location"
    const [locating, setLocating] = useState(false);
    // Numbers for the Call / WhatsApp buttons: those used on the last post, else the login phone
    const usualCall = mobileDigits(user?.defaultCallNumber || user?.phone);
    const usualWhatsapp = mobileDigits(user?.defaultWhatsappNumber) || usualCall;
    const [callNumber, setCallNumber] = useState(usualCall);
    const [whatsappNumber, setWhatsappNumber] = useState(usualWhatsapp === usualCall ? '' : usualWhatsapp);
    const [sameWhatsapp, setSameWhatsapp] = useState(usualWhatsapp === usualCall);

    // Prefill: existing post (edit) or AI assistant data (create)
    useEffect(() => {
        const fill = (d) => {
            const cat = normalizeCategory(d.category);
            setCategory(cat);
            setSubCategory(d.subCategory || '');
            setName(d.productName || d.fishName || '');
            setPrice(numberFrom(d.price ?? d.buyingPrice));
            setPriceUnit(unitFor(cat, d.priceUnit));
            setQuantity(numberFrom(d.quantity ?? d.requiredQuantity));
            setQuantityUnit(unitFor(cat, d.quantityUnit || d.priceUnit));
            setQtyUnitTouched(Boolean(d.quantityUnit));
            setDescription(d.description || d.additionalRequirement || '');
            if (d.district) setState(d.district);
            if (d.localDistrict) setDistrict(d.localDistrict);
            if (d.size) setSize(d.size);
            if (d.minOrder) setMinOrder(String(d.minOrder));
            const when = d.availableFrom || d.neededBy;
            if (when) setWhenDate(String(when).slice(0, 10));
            if (d.village) setVillage(d.village);
            if (d.location?.coordinates?.length === 2) setCoords(d.location.coordinates);
            const call = mobileDigits(d.callNumber || d.phoneNumber);
            // The AI assistant sends the login phone unless told otherwise: keep the usual numbers then
            if (isMobile(call) && (isEdit || call !== mobileDigits(user?.phone))) {
                const wa = mobileDigits(d.whatsappNumber) || call;
                setCallNumber(call);
                setSameWhatsapp(wa === call);
                setWhatsappNumber(wa === call ? '' : wa);
            }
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
        setQuantityUnit(DEFAULT_UNIT[cat]);
        setQtyUnitTouched(false);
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
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        const all = Array.from(fileList || []);
        const validFiles = all.filter((f) => allowedTypes.includes(f.type));
        if (validFiles.length < all.length) {
            toast.error('Only JPG, JPEG, PNG, and WebP images are supported.');
        }
        if (!validFiles.length) return;
        if (validFiles.length > room) toast(t.postMaxPhotos || `You can add up to ${MAX_PHOTOS} photos.`);
        const compressed = await Promise.all(validFiles.slice(0, room).map((f) => compressImage(f)));
        setPhotos((prev) => [...prev, ...compressed.map((file) => ({ url: URL.createObjectURL(file), file }))]);
        clearError('photos');
    };

    const useExactLocation = () => {
        if (!navigator.geolocation) { toast.error(t.postGpsUnsupported || 'Location is not available on this device.'); return; }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => { setCoords([pos.coords.longitude, pos.coords.latitude]); setLocating(false); },
            () => { toast.error(t.postGpsDenied || 'Could not get your location. Please allow location and try again.'); setLocating(false); },
            { enableHighAccuracy: true, timeout: 15000 }
        );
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
        if (isSell && !(Number(price) > 0)) e.price = t.postErrPrice || 'Enter the price.';
        if (!(Number(quantity) > 0)) e.quantity = isSell ? (t.postErrQuantitySell || 'Enter how much you have.') : (t.postErrQuantity || 'Enter how much you need.');
        if (!state || !district) e.place = t.postErrPlace || 'Choose your state and district.';
        if (!isMobile(callNumber) || (!sameWhatsapp && !isMobile(whatsappNumber))) e.contact = t.postErrMobile || 'Enter a valid 10-digit mobile number.';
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
        fd.append(isSell ? 'price' : 'buyingPrice', price || '0');
        fd.append('priceUnit', priceUnit);
        if (quantity) fd.append(isSell ? 'quantity' : 'requiredQuantity', quantity);
        fd.append('quantityUnit', quantityUnit);
        fd.append(isSell ? 'description' : 'additionalRequirement', description.trim());
        fd.append('district', state);
        fd.append('localDistrict', district);
        fd.append('village', village.trim());
        const contact = { callNumber, whatsappNumber: sameWhatsapp ? callNumber : whatsappNumber };
        fd.append('callNumber', contact.callNumber);
        fd.append('whatsappNumber', contact.whatsappNumber);
        fd.append('size', size.trim());
        if (isSell) fd.append('minOrder', minOrder);
        fd.append(isSell ? 'availableFrom' : 'neededBy', whenDate);
        const home = user?.location?.coordinates;
        if (coords) {
            fd.append('lng', coords[0]);
            fd.append('lat', coords[1]);
        } else if (home?.length === 2 && state === user?.district && district === user?.localDistrict) {
            fd.append('lng', home[0]);
            fd.append('lat', home[1]);
        }
        if (isEdit) fd.append('keepPhotos', JSON.stringify(photos.filter((p) => p.existing).map((p) => p.url)));
        photos.filter((p) => p.file).forEach((p) => fd.append('photos', p.file));

        setSaving(true);
        try {
            const base = isSell ? '/listings' : '/posts';
            const res = isEdit ? await api.put(`${base}/${id}`, fd) : await api.post(base, fd);
            updateUser((u) => ({ ...u, defaultCallNumber: contact.callNumber, defaultWhatsappNumber: contact.whatsappNumber }));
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
                <Loader2 className="animate-spin text-primary" size={28} />
            </div>
        );
    }

    const title = isEdit ? (t.postEditTitle || 'Edit post')
        : isSell ? (t.postSellStockTitle || 'Sell stock') : (t.postBuyRequestTitle || 'Post a buy request');
    const inputBase = 'h-14 rounded-lg border bg-white px-4 text-lg text-text-primary outline-none focus-visible:!outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15';
    const border = (key) => (errors[key] ? 'border-error' : 'border-border-strong');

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
                        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                        multiple
                        hidden
                        onChange={(e) => { addPhotos(e.target.files); e.target.value = ''; }}
                    />
                    {photos.length === 0 ? (
                        <button
                            type="button"
                            onClick={() => fileInput.current?.click()}
                            className={`w-full h-40 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 text-text-secondary hover:bg-surface-1 transition-colors ${errors.photos ? 'border-error' : 'border-border-strong'}`}
                        >
                            <Camera size={32} className="text-primary" />
                            <span className="text-base font-semibold text-text-primary">{t.postAddPhotos || 'Add photos'}</span>
                            <span className="text-sm text-text-tertiary">{t.postPhotosHint || 'Up to 5. The first one is the cover.'}</span>
                        </button>
                    ) : (
                        <div className="grid grid-cols-3 gap-2">
                            {photos.map((p, i) => (
                                <div key={p.url} className="relative aspect-square rounded-lg overflow-hidden bg-surface-1">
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
                                    className="aspect-square rounded-lg border-2 border-dashed border-border-strong flex items-center justify-center text-primary hover:bg-surface-1"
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
                                    className={`h-[5.5rem] rounded-xl border-2 flex flex-col items-center justify-center gap-1.5 px-1 transition-colors ${
                                        active ? 'border-primary bg-primary-muted text-primary' : 'border-border text-text-primary hover:border-border-strong'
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
                                        className={`h-12 px-4 rounded-full border text-base font-medium transition-colors ${
                                            active ? 'border-primary bg-primary text-white' : 'border-border-strong text-text-primary hover:bg-surface-1'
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
                <Section id="price" label={isSell ? (t.postPrice || 'Price') : (t.postTargetPrice || 'Target price (optional)')} error={errors.price}>
                    <div className="flex gap-2">
                        <div className={`flex-1 min-w-0 flex items-center ${inputBase} ${border('price')} px-0 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15`}>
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
                        <UnitSelect value={priceUnit} onChange={changePriceUnit} t={t} prefix="/ " className={inputBase} units={CATEGORY_UNITS[category || 'fish']} />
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
                            placeholder={isSell ? (t.postQtyExample || 'e.g. 2000') : (t.postQtyNeedExample || 'e.g. 10000')}
                            aria-label={isSell ? (t.postQuantity || 'Quantity') : (t.postQuantityNeed || 'Quantity needed')}
                            className={`flex-1 min-w-0 ${inputBase} ${border('quantity')} font-semibold placeholder:font-normal placeholder:text-text-disabled`}
                        />
                        <UnitSelect value={quantityUnit} onChange={(u) => { setQuantityUnit(u); setQtyUnitTouched(true); }} t={t} className={inputBase} units={CATEGORY_UNITS[category || 'fish']} />
                    </div>
                </Section>

                {/* Bulk details */}
                <Section id="details" label={t.postBulkDetails || 'More details (optional)'}>
                    <div className="grid gap-3">
                        <label className="block">
                            <span className="block mb-1 text-sm text-text-secondary">{t.postSize || 'Size / grade'}</span>
                            <input type="text" maxLength={60} value={size} onChange={(e) => setSize(e.target.value)}
                                placeholder={category === 'seed' ? (t.postSizeSeedEx || 'e.g. 2–3 inch') : category === 'fish' ? (t.postSizeFishEx || 'e.g. 500 g – 1 kg each') : (t.postSizeEx || 'e.g. 50 kg bag, 1 HP')}
                                className={`w-full ${inputBase} border-border-strong text-base placeholder:text-text-disabled`} />
                        </label>
                        {isSell && (
                            <label className="block">
                                <span className="block mb-1 text-sm text-text-secondary">{t.postMinOrder || 'Minimum order'} ({unitLabel(t, quantityUnit)})</span>
                                <input type="text" inputMode="decimal" value={minOrder} onChange={(e) => setMinOrder(e.target.value.replace(/[^\d.]/g, ''))}
                                    placeholder={t.postMinOrderEx || 'e.g. 100'}
                                    className={`w-full ${inputBase} border-border-strong text-base placeholder:text-text-disabled`} />
                            </label>
                        )}
                        <label className="block">
                            <span className="block mb-1 text-sm text-text-secondary">{isSell ? (t.postAvailableFrom || 'Available from') : (t.postNeededBy || 'Needed by')}</span>
                            <input type="date" value={whenDate} onChange={(e) => setWhenDate(e.target.value)}
                                min={new Date().toISOString().slice(0, 10)}
                                className={`w-full ${inputBase} border-border-strong text-base`} />
                        </label>
                    </div>
                </Section>

                {/* Location */}
                <Section id="place" label={t.postLocation || 'Location'} error={errors.place}>
                    {!editingPlace && state && district ? (
                        <div className="flex items-center justify-between h-14 px-4 rounded-lg border border-border-strong">
                            <span className="flex items-center gap-2 text-base text-text-primary min-w-0">
                                <MapPin size={20} className="text-primary shrink-0" />
                                <span className="truncate">{t.districts?.[district] || district}, {t.districts?.[state] || state}</span>
                            </span>
                            <button type="button" onClick={() => setEditingPlace(true)} className="h-12 pl-3 font-semibold text-primary">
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
                    <input type="text" maxLength={80} value={village} onChange={(e) => setVillage(e.target.value)}
                        placeholder={t.postVillage || 'Village / area (e.g. Ratua, near the bus stand)'}
                        aria-label={t.postVillageLabel || 'Village / area'}
                        className={`mt-2 w-full ${inputBase} border-border-strong text-base placeholder:text-text-disabled`} />
                    <button type="button" onClick={useExactLocation} disabled={locating}
                        className={`mt-2 w-full h-12 rounded-lg border flex items-center justify-center gap-2 text-base font-semibold transition-colors ${coords ? 'border-primary bg-primary-muted text-primary' : 'border-border-strong text-text-primary hover:bg-surface-1'}`}>
                        {locating ? <Loader2 size={18} className="animate-spin" /> : coords ? <Check size={18} /> : <LocateFixed size={18} />}
                        {coords ? (t.postGpsSaved || 'Exact location added') : (t.postGpsUse || 'Use my exact location')}
                    </button>
                </Section>

                {/* Contact */}
                <Section id="contact" label={t.postContact || 'Contact'} error={errors.contact}>
                    <PhoneField label={t.postCallNumber || 'Call number'} value={callNumber} autoComplete="tel-national"
                        onChange={(v) => { setCallNumber(v); clearError('contact'); }}
                        className={`${inputBase} ${errors.contact && !isMobile(callNumber) ? 'border-error' : 'border-border-strong'}`} />
                    <label className="mt-1 flex items-center gap-3 min-h-[52px] text-base text-text-primary cursor-pointer">
                        <input type="checkbox" checked={sameWhatsapp} onChange={(e) => { setSameWhatsapp(e.target.checked); clearError('contact'); }}
                            className="w-6 h-6 accent-primary shrink-0" />
                        {t.postWhatsappSame || 'WhatsApp number is the same'}
                    </label>
                    {!sameWhatsapp && (
                        <PhoneField label={t.postWhatsappNumber || 'WhatsApp number'} value={whatsappNumber}
                            onChange={(v) => { setWhatsappNumber(v); clearError('contact'); }}
                            className={`${inputBase} ${errors.contact && !isMobile(whatsappNumber) ? 'border-error' : 'border-border-strong'}`} />
                    )}
                </Section>

                {/* Description */}
                <Section id="description" label={t.postDescription || 'Details (optional)'}>
                    <textarea
                        rows={3}
                        maxLength={1000}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder={t.postDescriptionPlaceholder2 || 'Quality, packing, transport, anything else…'}
                        className="w-full rounded-lg border border-border-strong bg-white px-4 py-3 text-base text-text-primary outline-none focus-visible:!outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 placeholder:text-text-disabled resize-none"
                    />
                </Section>
            </div>

            {/* Sticky action */}
            <div className="fixed inset-x-0 bottom-0 z-40 bg-white border-t border-border pb-safe">
                <div className="max-w-lg mx-auto px-5 py-3">
                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full h-14 rounded-lg bg-primary text-white text-lg font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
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

const PhoneField = ({ label, value, onChange, className, autoComplete = 'off' }) => (
    <label className="block">
        <span className="block mb-1 text-sm text-text-secondary">{label}</span>
        <span className={`flex items-center ${className} !px-0 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15`}>
            <span className="pl-4 pr-2 text-lg text-text-tertiary">+91</span>
            <input type="tel" inputMode="numeric" autoComplete={autoComplete} value={value} onChange={(e) => onChange(mobileDigits(e.target.value))}
                className="flex-1 min-w-0 h-full bg-transparent pr-4 text-lg font-semibold tabular-nums outline-none focus-visible:!outline-none" />
        </span>
    </label>
);

const UnitSelect = ({ value, onChange, t, prefix = '', className, units }) => (
    <div className="relative shrink-0">
        <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-label={t.postUnit || 'Unit'}
            className={`${className} border-border-strong appearance-none pr-10 font-medium w-[8.5rem]`}
        >
            {units.map((u) => <option key={u} value={u}>{prefix}{unitLabel(t, u)}</option>)}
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
