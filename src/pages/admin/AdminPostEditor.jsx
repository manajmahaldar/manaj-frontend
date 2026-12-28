import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Plus, Star, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';
import { stateDistricts } from '../../utils/districtsData';
import { compressImage } from '../../utils/imageCompress';
import PhotoCropper from '../../components/common/PhotoCropper';
import { mobileDigits, isMobile } from '../../utils/phone';
import {
    CATEGORIES, CATEGORY_UNITS, DEFAULT_UNIT, QUICK_PICKS, cdnImage, isSeedStage, normalizeCategory, unitFor, unitLabel,
} from '../../utils/postOptions';
import { Button, Field, Input, Select, fieldClass } from '../../components/ui';

const MAX_PHOTOS = 5;
const text = (v) => (v === null || v === undefined ? '' : String(v));
const decimal = (v) => v.replace(/[^\d.]/g, '');

const initialForm = (post) => {
    const category = normalizeCategory(post.category);
    const call = mobileDigits(post.callNumber || post.phoneNumber || post.owner?.phone);
    return {
        kind: post.kind,
        category,
        subCategory: text(post.subCategory),
        title: text(post.title),
        price: post.amount > 0 ? text(post.amount) : '',
        priceUnit: unitFor(category, post.priceUnit),
        mrp: text(post.mrp),
        quantity: text(post.stockQty),
        quantityUnit: unitFor(category, post.quantityUnit),
        size: text(post.size),
        minOrder: text(post.minOrder),
        when: text(post.when).slice(0, 10),
        details: text(post.details),
        state: text(post.district),
        district: text(post.localDistrict),
        policeStation: text(post.policeStation),
        village: text(post.village),
        callNumber: call,
        whatsappNumber: mobileDigits(post.whatsappNumber) || call,
        keepPin: Boolean(post.location?.coordinates?.length),
        keepVideo: Boolean(post.video),
        cleanCover: true,
    };
};

const Group = ({ title, children }) => (
    <fieldset className="py-5 border-b border-border last:border-b-0">
        <legend className="float-left w-full mb-3 text-base font-semibold text-text-primary">{title}</legend>
        <div className="clear-both grid grid-cols-2 gap-x-3 gap-y-4">{children}</div>
    </fieldset>
);

const Toggle = ({ checked, onChange, children }) => (
    <label className="col-span-2 flex items-center gap-3 min-h-[44px] text-base text-text-primary cursor-pointer">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="w-5 h-5 accent-primary shrink-0" />
        {children}
    </label>
);

/**
 * Edit every field of a post. A panel from the right on wide screens, the whole
 * screen on phones. onSaved gets the saved post (its kind may have changed).
 */
const AdminPostEditor = ({ post, onClose, onSaved }) => {
    const { t } = useLanguage();
    const [form, setForm] = useState(() => initialForm(post));
    const [photos, setPhotos] = useState(() => (post.photos || []).map((url) => ({ url })));
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const [cropping, setCropping] = useState(null); // files waiting to be cropped
    const fileInput = useRef(null);
    const panel = useRef(null);
    const photosRef = useRef(photos);
    photosRef.current = photos;

    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        panel.current?.focus();
        return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
    }, [onClose]);
    useEffect(() => () => photosRef.current.forEach((p) => p.file && URL.revokeObjectURL(p.url)), []);

    const set = (change) => {
        setForm((f) => ({ ...f, ...change }));
        setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in change))));
    };
    const bind = (key, clean = (v) => v) => ({ value: form[key], error: errors[key], onChange: (e) => set({ [key]: clean(e.target.value) }) });

    const isSell = form.kind === 'sell';
    const units = CATEGORY_UNITS[form.category];
    const picks = QUICK_PICKS[form.category] || [];
    const knownPick = !form.subCategory || picks.some(([slug]) => slug === form.subCategory);
    const districts = stateDistricts[form.state] || [];

    const chooseCategory = (category) => set({ category, subCategory: '', priceUnit: DEFAULT_UNIT[category], quantityUnit: DEFAULT_UNIT[category] });
    const choosePick = (slug) => {
        const pick = picks.find(([s]) => s === slug);
        // Keep a title someone wrote; replace one that is just a quick-pick name
        // Keep a seed post's fish name ("Rohu") when only its size changes
        const isPickName = form.category === 'seed' ? isSeedStage(form.title)
            : Object.values(QUICK_PICKS).flat().some(([, name]) => name === form.title);
        set({ subCategory: slug, ...(pick && (!form.title || isPickName) && { title: pick[1] }) });
    };

    const addPhotos = (list) => {
        const files = Array.from(list || []).filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
        const room = MAX_PHOTOS - photos.length;
        if (files.length > room) toast(`Up to ${MAX_PHOTOS} photos.`);
        if (files.length && room > 0) setCropping(files.slice(0, room));
    };
    const addCropped = async (cropped) => {
        const file = cropped.size < 1024 * 1024 ? cropped : await compressImage(cropped);
        setPhotos((prev) => [...prev, { url: URL.createObjectURL(file), file }]);
    };
    const removePhoto = (i) => setPhotos((prev) => {
        if (prev[i].file) URL.revokeObjectURL(prev[i].url);
        return prev.filter((_, j) => j !== i);
    });
    const makeCover = (i) => setPhotos((prev) => [prev[i], ...prev.filter((_, j) => j !== i)]);

    const validate = () => {
        const e = {};
        if (form.title.trim().length < 2) e.title = 'Enter a title.';
        if (isSell ? !(Number(form.price) > 0) : Number.isNaN(Number(form.price))) e.price = 'Enter a price.';
        if (!isSell && !(Number(form.quantity) > 0)) e.quantity = 'Enter the quantity needed.';
        if (!form.state) e.state = 'Choose a state.';
        if (!form.district) e.district = 'Choose a district.';
        if (!isMobile(form.callNumber)) e.callNumber = 'Enter a 10-digit mobile number.';
        if (!isMobile(form.whatsappNumber)) e.whatsappNumber = 'Enter a 10-digit mobile number.';
        return e;
    };

    const save = async (ev) => {
        ev.preventDefault();
        const e = validate();
        setErrors(e);
        if (Object.keys(e).length) {
            requestAnimationFrame(() => panel.current?.querySelector('[role="alert"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
            return;
        }
        const fd = new FormData();
        const fields = {
            toKind: form.kind,
            category: form.category,
            subCategory: form.subCategory,
            [isSell ? 'productName' : 'fishName']: form.title.trim(),
            [isSell ? 'price' : 'buyingPrice']: form.price || '0',
            priceUnit: form.priceUnit,
            [isSell ? 'quantity' : 'requiredQuantity']: form.quantity,
            quantityUnit: form.quantityUnit,
            size: form.size.trim(),
            [isSell ? 'availableFrom' : 'neededBy']: form.when,
            [isSell ? 'description' : 'additionalRequirement']: form.details.trim(),
            district: form.state,
            localDistrict: form.district,
            policeStation: form.policeStation.trim(),
            village: form.village.trim(),
            callNumber: form.callNumber,
            whatsappNumber: form.whatsappNumber,
            ...(isSell && { mrp: form.mrp, minOrder: form.minOrder }),
            ...(!form.keepPin && { clearLocation: '1' }),
            ...(post.video && !form.keepVideo && { removeVideo: '1' }),
            ...(!form.cleanCover && { originalCover: '1' }),
            keepPhotos: JSON.stringify(photos.filter((p) => !p.file).map((p) => p.url)),
        };
        Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
        photos.filter((p) => p.file).forEach((p) => fd.append('photos', p.file));

        setSaving(true);
        try {
            const { data } = await api.put(`/admin/all-posts/${post.kind}/${post._id}`, fd);
            toast.success('Post saved');
            onSaved(data.post);
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Could not save the post');
            setSaving(false);
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-[60] flex justify-end" role="dialog" aria-modal="true" aria-label="Edit post">
            <button type="button" aria-label="Close" tabIndex={-1} onClick={onClose} className="absolute inset-0 bg-black/40 motion-safe:animate-[backdrop-in_150ms_ease-out]" />
            <form ref={panel} tabIndex={-1} onSubmit={save} noValidate className="relative w-full md:max-w-[34rem] h-full bg-white shadow-lg flex flex-col outline-none focus-visible:!outline-none">
                <div className="flex items-center justify-between gap-3 px-5 h-16 border-b border-border shrink-0">
                    <h2 className="text-lg font-semibold text-text-primary">Edit post</h2>
                    <button type="button" onClick={onClose} aria-label="Close" className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center text-text-secondary hover:bg-surface-1">
                        <X size={22} strokeWidth={1.75} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-5">
                    <Group title="Photos">
                        <div className="col-span-2 grid grid-cols-3 sm:grid-cols-5 gap-2">
                            {photos.map((p, i) => (
                                <div key={p.url} className="relative aspect-square rounded-lg overflow-hidden bg-surface-1">
                                    <img src={p.file ? p.url : cdnImage(p.url, 240)} alt="" className="w-full h-full object-cover" />
                                    <button type="button" onClick={() => removePhoto(i)} aria-label={`Remove photo ${i + 1}`}
                                        className="absolute top-1 right-1 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center"><X size={16} /></button>
                                    {i === 0
                                        ? <span className="absolute left-1 bottom-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-xs font-semibold">Cover</span>
                                        : !p.file && (
                                            <button type="button" onClick={() => makeCover(i)} aria-label={`Use photo ${i + 1} as cover`} title="Use as cover"
                                                className="absolute left-1 bottom-1 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center"><Star size={15} /></button>
                                        )}
                                </div>
                            ))}
                            {photos.length < MAX_PHOTOS && (
                                <button type="button" onClick={() => fileInput.current?.click()} aria-label="Add photos"
                                    className="aspect-square rounded-lg border border-dashed border-border-strong text-primary flex items-center justify-center hover:bg-surface-1"><Plus size={24} strokeWidth={1.75} /></button>
                            )}
                            <input ref={fileInput} type="file" accept="image/*,.heic,.heif" multiple hidden onChange={(e) => { addPhotos(e.target.files); e.target.value = ''; }} />
                        </div>
                        {post.photos?.includes(post.cleanCover?.url) && (
                            <Toggle checked={form.cleanCover} onChange={(cleanCover) => set({ cleanCover })}>Use the clean first photo (untick to put the seller&apos;s own photo back)</Toggle>
                        )}
                        {post.video && isSell && <Toggle checked={form.keepVideo} onChange={(keepVideo) => set({ keepVideo })}>Keep the video</Toggle>}
                    </Group>

                    <Group title="Item">
                        <Select label="Post type" value={form.kind} onChange={(e) => set({ kind: e.target.value })}
                            hint={form.kind !== post.kind ? 'The post gets a new link when its type changes.' : undefined}>
                            <option value="sell">Selling</option>
                            <option value="buy">Wants to buy</option>
                        </Select>
                        <Select label="Category" value={form.category} onChange={(e) => chooseCategory(e.target.value)}>
                            {CATEGORIES.map(({ id, key, label }) => <option key={id} value={id}>{t[key] || label}</option>)}
                        </Select>
                        <Input label={form.category === 'seed' ? 'Fish (e.g. Rohu)' : 'Title'} maxLength={80} {...bind('title')} />
                        <Select label={form.category === 'seed' ? 'Seed size' : 'Kind of item'} value={form.subCategory} onChange={(e) => choosePick(e.target.value)}>
                            <option value="">Other</option>
                            {!knownPick && <option value={form.subCategory}>{form.subCategory}</option>}
                            {picks.map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}
                        </Select>
                        <Input label={isSell ? 'Price (₹)' : 'Target price (₹)'} placeholder={isSell ? undefined : 'Optional'} inputMode="decimal" {...bind('price', decimal)} />
                        <Select label="Price per" {...bind('priceUnit')}>{units.map((u) => <option key={u} value={u}>{unitLabel(t, u)}</option>)}</Select>
                        <Input label={isSell ? 'Quantity' : 'Quantity needed'} inputMode="decimal" {...bind('quantity', decimal)} />
                        <Select label="Quantity in" {...bind('quantityUnit')}>{units.map((u) => <option key={u} value={u}>{unitLabel(t, u)}</option>)}</Select>
                        {isSell && <Input label="Old price (₹)" inputMode="decimal" {...bind('mrp', decimal)} />}
                        {isSell && <Input label="Minimum order" inputMode="decimal" {...bind('minOrder', decimal)} />}
                        <Input label="Size / grade" maxLength={60} {...bind('size')} />
                        <Input label={isSell ? 'Available from' : 'Needed by'} type="date" {...bind('when')} />
                        <Field label="Details" htmlFor="admin-post-details" className="col-span-2">
                            <textarea id="admin-post-details" rows={4} maxLength={1000} value={form.details} onChange={(e) => set({ details: e.target.value })}
                                className={`${fieldClass} !h-auto py-3 resize-y`} />
                        </Field>
                    </Group>

                    <Group title="Contact">
                        <Input label="Call number" type="tel" inputMode="numeric" {...bind('callNumber', mobileDigits)} />
                        <Input label="WhatsApp number" type="tel" inputMode="numeric" {...bind('whatsappNumber', mobileDigits)} />
                    </Group>

                    <Group title="Location">
                        <Select label="State" value={form.state} error={errors.state} onChange={(e) => set({ state: e.target.value, district: '' })}>
                            <option value="">Select state</option>
                            {form.state && !stateDistricts[form.state] && <option value={form.state}>{form.state}</option>}
                            {Object.keys(stateDistricts).map((s) => <option key={s} value={s}>{t.districts?.[s] || s}</option>)}
                        </Select>
                        <Select label="District" {...bind('district')} disabled={!form.state}>
                            <option value="">Select district</option>
                            {form.district && !districts.includes(form.district) && <option value={form.district}>{form.district}</option>}
                            {districts.map((d) => <option key={d} value={d}>{t.districts?.[d] || d}</option>)}
                        </Select>
                        <Input label="Village / area" maxLength={80} {...bind('village')} />
                        <Input label="Police station" maxLength={80} {...bind('policeStation')} />
                        {post.location?.coordinates?.length === 2 && (
                            <Toggle checked={form.keepPin} onChange={(keepPin) => set({ keepPin })}>Keep the exact map pin</Toggle>
                        )}
                    </Group>
                </div>

                <div className="grid grid-cols-2 gap-2 px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] border-t border-border shrink-0">
                    <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
                    <Button type="submit" disabled={saving}>{saving && <Loader2 size={18} className="animate-spin" />} {saving ? 'Saving…' : 'Save changes'}</Button>
                </div>
            </form>
            {cropping && <PhotoCropper files={cropping} onPhoto={addCropped} onClose={() => setCropping(null)} />}
        </div>,
        document.body,
    );
};

export default AdminPostEditor;
