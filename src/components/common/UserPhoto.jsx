import { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { cdnImage } from '../../utils/postOptions';
import PhotoViewer from './PhotoViewer';

/** Round photo of a person: tap to see it big. Without a photo: the first letter of the name. */
const UserPhoto = ({ src, name = '', size = 56 }) => {
    const { t } = useLanguage();
    const [open, setOpen] = useState(false);
    const [failed, setFailed] = useState(false);
    const box = 'rounded-full bg-primary-muted text-primary flex items-center justify-center font-bold overflow-hidden shrink-0';
    const style = { width: size, height: size, fontSize: size * 0.4 };

    if (!src || failed) return <div className={box} style={style} aria-hidden="true">{name.trim().charAt(0).toUpperCase()}</div>;
    return (
        <>
            <button type="button" onClick={() => setOpen(true)} aria-label={`${t.postPhotoBig || 'See photo'}: ${name}`} className={`${box} cursor-zoom-in`} style={style}>
                <img src={cdnImage(src, size * 2)} alt="" width={size} height={size} onError={() => setFailed(true)} className="w-full h-full object-cover" />
            </button>
            {open && <PhotoViewer photos={[src]} alt={name} onClose={() => setOpen(false)} />}
        </>
    );
};

export default UserPhoto;
