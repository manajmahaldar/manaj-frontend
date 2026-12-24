import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { cdnImage } from '../../utils/postOptions';

const MAX_ZOOM = 5;
const TAP_ZOOM = 2.5;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const START = { scale: 1, x: 0, y: 0 };

/**
 * A post's photos on the whole screen. Swipe or use the arrows for the next one,
 * pinch, double-tap or use the mouse wheel to zoom, drag to look around.
 * The phone's back button closes it.
 */
const PhotoViewer = ({ photos, start = 0, alt, onClose }) => {
    const { t } = useLanguage();
    const [index, setIndex] = useState(start);
    const [view, setView] = useState(START);
    const [drag, setDrag] = useState(0);        // sideways movement while swiping
    const [moving, setMoving] = useState(false);
    const box = useRef(null);
    const image = useRef(null);
    const fingers = useRef(new Map());
    const gesture = useRef(null);
    const lastTap = useRef({ time: 0, x: 0, y: 0 });
    const now = useRef(view);
    now.current = view;
    const closeRef = useRef(onClose);
    closeRef.current = onClose;

    // Keep the photo covering the middle of the screen: it cannot be dragged away
    const fit = useCallback(({ scale, x, y }) => {
        const s = clamp(scale, 1, MAX_ZOOM);
        const b = box.current;
        const i = image.current;
        if (s === 1 || !b || !i) return START;
        const mx = Math.max(0, (i.offsetWidth * s - b.clientWidth) / 2);
        const my = Math.max(0, (i.offsetHeight * s - b.clientHeight) / 2);
        return { scale: s, x: clamp(x, -mx, mx), y: clamp(y, -my, my) };
    }, []);

    /** Zoom to `scale` keeping the point under (cx, cy) in place. */
    const zoomAt = useCallback((from, scale, cx, cy) => {
        const r = box.current.getBoundingClientRect();
        const px = cx - r.left - r.width / 2;
        const py = cy - r.top - r.height / 2;
        const s = clamp(scale, 1, MAX_ZOOM);
        const k = s / from.scale;
        return fit({ scale: s, x: px - (px - from.x) * k, y: py - (py - from.y) * k });
    }, [fit]);

    const go = useCallback((step) => {
        setView(START);
        setIndex((i) => clamp(i + step, 0, photos.length - 1));
    }, [photos.length]);

    // Back button / back swipe closes the viewer instead of leaving the post
    useEffect(() => {
        const { state } = window.history;
        if (!state?.photoViewer) window.history.pushState({ ...state, photoViewer: true }, '');
        const onPop = () => closeRef.current();
        window.addEventListener('popstate', onPop);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        box.current?.focus();
        return () => {
            window.removeEventListener('popstate', onPop);
            document.body.style.overflow = overflow;
        };
    }, []);
    const close = useCallback(() => {
        if (window.history.state?.photoViewer) window.history.back(); // → popstate → onClose
        else closeRef.current();
    }, []);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') close();
            if (e.key === 'ArrowLeft') go(-1);
            if (e.key === 'ArrowRight') go(1);
        };
        const el = box.current;
        const onWheel = (e) => {
            e.preventDefault();
            setView((v) => zoomAt(v, v.scale * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX, e.clientY));
        };
        document.addEventListener('keydown', onKey);
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => { document.removeEventListener('keydown', onKey); el.removeEventListener('wheel', onWheel); };
    }, [close, go, zoomAt]);

    const begin = () => {
        const pts = [...fingers.current.values()];
        const [a, b] = pts;
        gesture.current = {
            view: now.current,
            x: a.x, y: a.y,
            pinch: b ? { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 } : null
        };
    };

    const onDown = (e) => {
        if (e.target.closest('button')) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
        setMoving(true);
        setDrag(0);
        begin();
    };

    const onMove = (e) => {
        const f = fingers.current.get(e.pointerId);
        if (!f || !gesture.current) return;
        f.x = e.clientX;
        f.y = e.clientY;
        const g = gesture.current;
        const [a, b] = [...fingers.current.values()];
        if (g.pinch && b) {
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            const zoomed = zoomAt(g.view, g.view.scale * (d / g.pinch.d), g.pinch.cx, g.pinch.cy);
            setView(fit({ ...zoomed, x: zoomed.x + (a.x + b.x) / 2 - g.pinch.cx, y: zoomed.y + (a.y + b.y) / 2 - g.pinch.cy }));
        } else if (g.view.scale > 1) {
            setView(fit({ ...g.view, x: g.view.x + a.x - g.x, y: g.view.y + a.y - g.y }));
        } else {
            setDrag(a.x - g.x);
        }
    };

    const onUp = (e) => {
        const f = fingers.current.get(e.pointerId);
        if (!f) return;
        fingers.current.delete(e.pointerId);
        if (fingers.current.size) { begin(); return; }
        const wasPinch = gesture.current?.pinch;
        gesture.current = null;
        setMoving(false);
        setDrag(0);
        const dx = f.x - f.x0;
        const dy = f.y - f.y0;
        if (e.type === 'pointercancel' || wasPinch) return;

        if (Math.hypot(dx, dy) < 10) {
            const last = lastTap.current;
            const double = e.timeStamp - last.time < 300 && Math.hypot(f.x - last.x, f.y - last.y) < 40;
            lastTap.current = double ? { time: 0, x: 0, y: 0 } : { time: e.timeStamp, x: f.x, y: f.y };
            if (double) setView((v) => (v.scale > 1 ? START : zoomAt(v, TAP_ZOOM, f.x, f.y)));
        } else if (now.current.scale === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
            go(dx < 0 ? 1 : -1);
        }
    };

    const round = 'absolute w-12 h-12 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70';
    return createPortal(
        <div
            ref={box}
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            tabIndex={-1}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="fixed inset-0 z-[80] bg-black overflow-hidden touch-none select-none outline-none focus-visible:!outline-none flex items-center justify-center"
        >
            <img
                key={photos[index]}
                ref={image}
                src={cdnImage(photos[index], 1600)}
                alt={alt}
                draggable={false}
                className="max-w-full max-h-full object-contain"
                style={{
                    transform: `translate(${view.x + drag}px, ${view.y}px) scale(${view.scale})`,
                    transition: moving ? 'none' : 'transform 180ms ease-out'
                }}
            />
            <button type="button" onClick={close} aria-label={t.close || 'Close'} className={`${round} right-3 top-[calc(0.75rem+env(safe-area-inset-top))]`}>
                <X size={26} />
            </button>
            {photos.length > 1 && (
                <>
                    <span className="absolute left-4 top-[calc(1.25rem+env(safe-area-inset-top))] px-3 py-1 rounded-full bg-black/50 text-white text-sm font-semibold tabular-nums">
                        {index + 1} / {photos.length}
                    </span>
                    {index > 0 && (
                        <button type="button" onClick={() => go(-1)} aria-label={t.previousPhoto || 'Previous photo'} className={`${round} left-3 top-1/2 -translate-y-1/2 hidden md:flex`}>
                            <ChevronLeft size={26} />
                        </button>
                    )}
                    {index < photos.length - 1 && (
                        <button type="button" onClick={() => go(1)} aria-label={t.nextPhoto || 'Next photo'} className={`${round} right-3 top-1/2 -translate-y-1/2 hidden md:flex`}>
                            <ChevronRight size={26} />
                        </button>
                    )}
                </>
            )}
        </div>,
        document.body
    );
};

export default PhotoViewer;
