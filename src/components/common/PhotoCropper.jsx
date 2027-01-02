import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Move, Check, Loader2, ZoomIn, ZoomOut } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import useBackToClose from '../../hooks/useBackToClose';
import { cropPhoto } from '../../utils/imageCompress';

const MAX_ZOOM = 4;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const START = { zoom: 1, x: 0, y: 0 };

/**
 * Choose the part of each photo to use. The frame stays still and the photo moves
 * under it (drag; pinch, wheel or slider to zoom), so every photo has the same shape.
 * The middle is already chosen: one tap on the button is enough.
 *
 * @param {File[]} files     shown one after the other
 * @param {(file: File) => void} onPhoto  called for each photo as soon as it is cropped
 * @param {() => void} onClose            after the last one, or when closed early
 * @param {boolean} round    show the square as a circle (profile photo)
 * @param {number} size      width of the result in pixels
 * @param {number} aspect    width / height of the frame (1 = square)
 * @param {node} overlay     shown over the frame, e.g. the words that will be on the photo
 */
const PhotoCropper = ({ files, onPhoto, onClose, round = false, size = 1200, aspect = 1, overlay = null }) => {
    const { t } = useLanguage();
    const [index, setIndex] = useState(0);
    const [url, setUrl] = useState('');
    const [natural, setNatural] = useState(null); // { w, h } once the photo is loaded
    const [frame, setFrame] = useState(0);        // width of the frame on screen
    const [view, setView] = useState(START);
    const [busy, setBusy] = useState(false);
    const close = useBackToClose(onClose);
    const box = useRef(null);
    const square = useRef(null);
    const image = useRef(null);
    const fingers = useRef(new Map());
    const gesture = useRef(null);
    const working = useRef(false);
    const now = useRef(view);
    now.current = view;
    const file = files[index];

    useEffect(() => {
        const next = URL.createObjectURL(file);
        setUrl(next);
        setNatural(null);
        setView(START);
        return () => URL.revokeObjectURL(next);
    }, [file]);

    useEffect(() => {
        const watch = new ResizeObserver(() => setFrame(square.current.clientWidth));
        watch.observe(square.current);
        box.current.focus();
        return () => watch.disconnect();
    }, []);

    const frameH = frame / aspect;
    // At zoom 1 the photo just covers the frame
    const base = natural && frame ? Math.max(frame / natural.w, frameH / natural.h) : 0;

    /** The frame is always completely covered by the photo. */
    const fit = useCallback(({ zoom, x, y }) => {
        const z = clamp(zoom, 1, MAX_ZOOM);
        if (!natural) return START;
        const mx = Math.max(0, (natural.w * base * z - frame) / 2);
        const my = Math.max(0, (natural.h * base * z - frameH) / 2);
        return { zoom: z, x: clamp(x, -mx, mx), y: clamp(y, -my, my) };
    }, [natural, base, frame, frameH]);
    const zoomTo = useCallback((from, zoom) => {
        const k = clamp(zoom, 1, MAX_ZOOM) / from.zoom;
        return fit({ zoom, x: from.x * k, y: from.y * k });
    }, [fit]);

    useEffect(() => { setView((v) => fit(v)); }, [fit]);

    useEffect(() => {
        const el = box.current;
        const onWheel = (e) => { e.preventDefault(); setView((v) => zoomTo(v, v.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1))); };
        const onKey = (e) => {
            if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); return; } // not the form underneath
            const step = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
            if (!step || e.target.type === 'range') return;
            e.preventDefault();
            setView((v) => fit({ ...v, x: v.x + step[0], y: v.y + step[1] }));
        };
        el.addEventListener('wheel', onWheel, { passive: false });
        window.addEventListener('keydown', onKey, true);
        return () => { el.removeEventListener('wheel', onWheel); window.removeEventListener('keydown', onKey, true); };
    }, [fit, zoomTo, close]);

    const next = () => {
        if (index + 1 < files.length) setIndex(index + 1);
        else close();
    };

    const use = async () => {
        if (working.current || !natural) return;
        working.current = true;
        setBusy(true);
        const { zoom, x, y } = now.current;
        const shown = base * zoom;               // screen pixels per photo pixel
        const w = frame / shown;
        const h = frameH / shown;
        const result = await cropPhoto(image.current, file, {
            w,
            h,
            x: (natural.w - w) / 2 - x / shown,
            y: (natural.h - h) / 2 - y / shown
        }, size);
        onPhoto(result);
        next();
    };

    // This browser cannot show the photo (HEIC on some phones): use it as it is
    const cannotShow = () => { onPhoto(file); next(); };

    const begin = () => {
        const [a, b] = [...fingers.current.values()];
        gesture.current = { view: now.current, x: b ? (a.x + b.x) / 2 : a.x, y: b ? (a.y + b.y) / 2 : a.y, d: b ? Math.hypot(a.x - b.x, a.y - b.y) || 1 : 0 };
    };
    const onDown = (e) => {
        if (busy) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        begin();
    };
    const onMove = (e) => {
        const f = fingers.current.get(e.pointerId);
        if (!f || busy) return;
        f.x = e.clientX;
        f.y = e.clientY;
        const g = gesture.current;
        const [a, b] = [...fingers.current.values()];
        const cx = b ? (a.x + b.x) / 2 : a.x;
        const cy = b ? (a.y + b.y) / 2 : a.y;
        const from = b && g.d ? zoomTo(g.view, g.view.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / g.d)) : g.view;
        setView(fit({ ...from, x: from.x + cx - g.x, y: from.y + cy - g.y }));
    };
    const onUp = (e) => {
        fingers.current.delete(e.pointerId);
        if (fingers.current.size) begin();
    };

    return createPortal(
        <div ref={box} role="dialog" aria-modal="true" aria-label={t.cropHint || 'Move the photo to choose the part to show'} tabIndex={-1}
            className="fixed inset-0 z-[90] bg-black text-white flex flex-col overflow-hidden select-none outline-none focus-visible:!outline-none">
            <div className="relative z-10 flex items-center justify-between h-16 px-3 pt-[env(safe-area-inset-top)] box-content shrink-0">
                <button type="button" onClick={close} aria-label={t.close || 'Close'} className="w-12 h-12 rounded-full bg-black/50 flex items-center justify-center">
                    <X size={26} />
                </button>
                {files.length > 1 && <span className="px-3 py-1 rounded-full bg-black/50 text-base font-semibold tabular-nums">{index + 1} / {files.length}</span>}
                <span className="w-12" />
            </div>

            <div className="relative flex-1 min-h-0 flex items-center justify-center touch-none cursor-move"
                onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
                <div ref={square} className="relative" style={{ aspectRatio: aspect, width: `min(100vw - 32px, (100dvh - 260px) * ${aspect}, ${aspect > 1 ? 760 : 520}px)` }}>
                    {url && (
                        <img ref={image} src={url} alt="" draggable={false} onError={cannotShow}
                            onLoad={(e) => {
                                setNatural({ w: e.target.naturalWidth, h: e.target.naturalHeight });
                                working.current = false; // stays set after the last photo, so a double tap adds it once
                                setBusy(false);
                            }}
                            className="absolute left-1/2 top-1/2 max-w-none"
                            style={natural ? {
                                width: natural.w * base,
                                height: natural.h * base,
                                transform: `translate(-50%, -50%) translate(${view.x}px, ${view.y}px) scale(${view.zoom})`
                            } : { visibility: 'hidden' }} />
                    )}
                    {!natural && <Loader2 size={32} className="absolute inset-0 m-auto animate-spin" />}
                    {natural && overlay && <div className="absolute inset-0 overflow-hidden rounded-lg pointer-events-none">{overlay}</div>}
                    <div className={`absolute inset-0 border-2 border-white pointer-events-none shadow-[0_0_0_200vmax_rgba(0,0,0,0.65)] ${round ? 'rounded-full' : 'rounded-lg'}`} />
                </div>
            </div>

            <div className="relative z-10 w-full max-w-lg mx-auto px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shrink-0">
                <p className="flex items-center justify-center gap-2 text-base font-medium">
                    <Move size={20} className="shrink-0" /> {t.cropHint || 'Move the photo to choose the part to show'}
                </p>
                <label className="mt-1 flex items-center gap-3 h-12">
                    <ZoomOut size={20} className="shrink-0" />
                    <input type="range" min={1} max={MAX_ZOOM} step={0.01} value={view.zoom} disabled={!natural || busy}
                        onChange={(e) => { const z = Number(e.target.value); setView((v) => zoomTo(v, z)); }}
                        aria-label={t.cropZoom || 'Zoom'} className="flex-1 min-w-0 h-12 accent-white" />
                    <ZoomIn size={20} className="shrink-0" />
                </label>
                <button type="button" onClick={use} disabled={!natural || busy}
                    className="mt-1 w-full h-14 rounded-lg bg-primary text-white text-lg font-semibold flex items-center justify-center gap-2 disabled:opacity-60">
                    {busy ? <Loader2 size={22} className="animate-spin" /> : <Check size={22} />} {t.cropUse || 'Use this photo'}
                </button>
            </div>
        </div>,
        document.body
    );
};

export default PhotoCropper;
