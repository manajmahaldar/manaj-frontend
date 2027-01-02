import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Fish, Sprout, UserRound, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import api from '../../utils/api';
import { cdnImage } from '../../utils/postOptions';
import { ORIGINAL_PHOTOS } from '../../utils/homeBanner';

const AUTO_MS = 5000;

/**
 * What the admin changed: { [slide]: { hidden, photo } }. The last answer is kept on
 * the phone, so the banner is right from the first moment of the next visit.
 */
const KEY = 'homeBanner';
const readSaved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const useBannerSettings = () => {
    const [settings, setSettings] = useState(readSaved);
    useEffect(() => {
        let alive = true;
        api.get('/home-banner').then(({ data }) => {
            const next = Object.fromEntries((data.slides || []).map(({ slide, hidden, photo }) => [slide, { hidden, photo }]));
            const text = JSON.stringify(next);
            if (!alive || text === JSON.stringify(readSaved())) return;
            try { localStorage.setItem(KEY, text); } catch { /* storage full or blocked */ }
            setSettings(next);
        }).catch(() => { /* keep what we have */ });
        return () => { alive = false; };
    }, []);
    return settings;
};

/** The year in gold, in any of the app's digits. */
const GoldYear = ({ text }) => text.split(/([0-9০-৯୦-୯]{4})/).map((part, i) => (i % 2 ? <span key={part} className="text-[#F3C969]">{part}</span> : part));

/**
 * Farmer ⇄ farmer: stock goes over the top, money comes back below, straight
 * between the two. The middleman in the middle fades out with a cross.
 */
const FarmerToFarmer = ({ t }) => (
    <div className="relative w-full max-w-[300px] md:max-w-[400px] h-[96px] md:h-[124px]" aria-hidden="true">
        <svg viewBox="0 0 300 100" className="absolute inset-0 w-full h-full overflow-visible" preserveAspectRatio="none">
            <path d="M40 30 C 100 -10, 200 -10, 260 30" fill="none" stroke="rgba(243,201,105,.75)" strokeWidth="2" strokeDasharray="5 6" className="ff-path" />
            <path d="M260 52 C 200 112, 100 112, 40 52" fill="none" stroke="rgba(255,255,255,.5)" strokeWidth="2" strokeDasharray="5 6" className="ff-path" />
        </svg>
        <span className="ff-dot-a absolute z-10 w-6 h-6 rounded-full bg-[#F3C969] text-ocean-deep flex items-center justify-center shadow-[0_0_12px_rgba(243,201,105,.8)]">
            <Fish size={13} strokeWidth={2.5} />
        </span>
        <span className="ff-dot-b absolute z-10 w-6 h-6 rounded-full bg-white text-ocean-deep text-xs font-bold flex items-center justify-center">₹</span>

        {[
            { icon: Fish, label: t.bnBigFarmer || 'Hatchery / big farmer', cls: 'left-0', ring: 'bg-white text-primary' },
            { icon: UserRound, label: t.bnMiddleman || 'Middleman', cls: 'left-1/2 -translate-x-1/2', ring: 'bg-white/10 text-white/70 ff-mid' },
            { icon: Sprout, label: t.bnPondFarmer || 'Pond farmer', cls: 'right-0', ring: 'bg-white text-primary' },
        ].map(({ icon: Icon, label, cls, ring }, i) => (
            <div key={label} className={`absolute top-[41%] -translate-y-1/2 ${cls} flex flex-col items-center w-[84px] md:w-[104px]`}>
                <span className={`relative w-10 h-10 md:w-14 md:h-14 rounded-full flex items-center justify-center ${ring}`}>
                    <Icon size={20} strokeWidth={1.75} />
                    {i === 1 && (
                        <span className="ff-x absolute inset-0 rounded-full border-2 border-[#FF7A6B] bg-[#FF7A6B]/15 flex items-center justify-center">
                            <X size={22} strokeWidth={2.5} className="text-[#FF7A6B]" />
                        </span>
                    )}
                </span>
                <span className={`absolute top-full mt-1 w-full text-[10px] md:text-xs font-semibold text-center leading-tight ${i === 1 ? 'text-white/50 line-through' : 'text-white'}`}>{label}</span>
            </div>
        ))}
    </div>
);

/**
 * Home banner: slides move sideways every 5 seconds, can be swiped (touch or
 * mouse drag), and have arrows on desktop. Pauses while the pointer is on it.
 * An admin can change the photos and hide slides (Admin > Home banner).
 */
const HeroBanner = () => {
    const { t } = useLanguage();
    const settings = useBannerSettings();
    const slides = [
        {
            id: 'newyear',
            eyebrow: t.bnNyEyebrow || 'To every fish farmer',
            title: t.bnNyTitle || 'Happy New Year 2027',
            text: t.bnNyText || 'May your nets be full and your prices fair.',
            cta: t.bnCta2b || 'Sell now',
            to: '/post',
        },
        {
            id: 'market',
            eyebrow: t.bnEyebrow1b || 'Direct from farmers & hatcheries',
            title: t.bnTitle1b || 'Buy & sell fish, seed and feed in bulk',
            cta: t.bnCta1 || 'Explore now',
            to: '/listings',
        },
        {
            id: 'bulk',
            eyebrow: t.bnEyebrow2b || 'Have stock to sell?',
            title: t.bnTitle2b || 'Post 2,000 kg or 10,000 pcs for free',
            cta: t.bnCta2b || 'Sell now',
            to: '/post',
        },
        {
            id: 'direct',
            art: true,
            eyebrow: t.bnEyebrow3b || 'Buy & sell directly',
            title: t.bnTitle3b || 'Farmer to farmer. No middleman.',
            cta: t.bnCta3b || 'Post a buy request',
            to: '/post/buy',
        },
    ].filter((s) => !settings[s.id]?.hidden).map((s) => {
        const photo = settings[s.id]?.photo;
        if (!photo) return { ...s, ...ORIGINAL_PHOTOS[s.id] };
        return { ...s, img: cdnImage(photo, 1600), srcSet: `${cdnImage(photo, 800)} 800w, ${cdnImage(photo, 1600)} 1600w` };
    });
    const count = slides.length;

    const [at, setIndex] = useState(0);
    const index = Math.min(at, Math.max(0, count - 1)); // a slide may have just been hidden
    // The second photo waits until just before its turn, so posts load first
    const [later, setLater] = useState(false);
    useEffect(() => { const id = setTimeout(() => setLater(true), AUTO_MS - 1500); return () => clearTimeout(id); }, []);
    const [paused, setPaused] = useState(false);
    const [drag, setDrag] = useState(0);          // px moved while swiping
    const start = useRef(null);
    const width = useRef(1);
    const root = useRef(null);
    const go = useCallback((i) => setIndex(((i % count) + count) % count), [count]);

    // Auto-rotate; stops while hovered/touched or while the tab is hidden.
    // `index` restarts the timer after a manual change.
    useEffect(() => {
        if (paused || count < 2) return undefined;
        const id = setInterval(() => { if (!document.hidden) setIndex((i) => (i + 1) % count); }, AUTO_MS);
        return () => clearInterval(id);
    }, [paused, count, index]);

    const onPointerDown = (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.target.closest('button')) return;
        start.current = { x: e.clientX, y: e.clientY, moved: false };
        width.current = root.current?.offsetWidth || 1;
        setPaused(true);
    };
    const onPointerMove = (e) => {
        if (!start.current) return;
        const dx = e.clientX - start.current.x;
        const dy = e.clientY - start.current.y;
        if (!start.current.moved && Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { // page scroll, not a swipe
            start.current = null; setDrag(0); setPaused(false); return;
        }
        if (Math.abs(dx) > 6) start.current.moved = true;
        if (start.current.moved) setDrag(dx);
    };
    const onPointerUp = () => {
        if (!start.current) return;
        const threshold = Math.min(80, width.current * 0.18);
        if (drag < -threshold) go(index + 1);
        else if (drag > threshold) go(index - 1);
        const wasDrag = start.current.moved;
        start.current = null;
        setDrag(0);
        setPaused(false);
        // A swipe must not also open the slide's link
        if (wasDrag) root.current?.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); }, { capture: true, once: true });
    };

    if (!count) return null;

    return (
        <section
            ref={root}
            aria-roledescription="carousel"
            aria-label={t.bnLabel || 'Highlights'}
            className="group/banner relative overflow-hidden rounded-2xl bg-ocean-deep text-white h-[188px] md:h-[300px] select-none touch-pan-y"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => { onPointerUp(); setPaused(false); }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
        >
            <div
                className={`flex h-full ${drag ? '' : 'transition-transform duration-500 ease-[cubic-bezier(.22,.8,.3,1)]'}`}
                style={{ transform: `translateX(calc(${-index * 100}% + ${drag}px))` }}
            >
                {slides.map((s, i) => (
                    <div
                        key={s.id}
                        role="group"
                        aria-roledescription="slide"
                        aria-label={`${i + 1} / ${count}`}
                        aria-hidden={i !== index}
                        className="relative shrink-0 w-full h-full overflow-hidden"
                    >
                        {s.img ? (
                            <>
                                {(i === 0 || later || i === index) && <img
                                    src={s.img}
                                    srcSet={s.srcSet}
                                    sizes="(min-width: 768px) 760px, 100vw"
                                    alt=""
                                    className={`absolute inset-y-0 right-0 h-full w-full md:w-[66%] object-cover ${i === index ? 'hero-zoom' : ''}`}
                                    fetchpriority={i === 0 ? 'high' : 'low'}
                                    loading={i === 0 ? 'eager' : 'lazy'}
                                    draggable="false"
                                />}
                                <div className={`absolute inset-0 bg-gradient-to-r ${s.darkLeft ? 'from-ocean-deep/80 via-ocean-deep/30 to-transparent' : 'from-ocean-deep/95 via-ocean-deep/65 to-ocean-deep/5'} md:from-ocean-deep md:from-[34%] md:via-ocean-deep/35 md:via-[56%] md:to-transparent`} />
                            </>
                        ) : (
                            <div className="absolute inset-0 bg-[radial-gradient(120%_120%_at_100%_0%,#13606E_0%,#0B3C49_45%,#072A33_100%)]">
                                <svg className="absolute bottom-0 left-0 w-full h-16 md:h-24 opacity-15" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
                                    <path d="M0 60 C 200 10, 400 110, 600 60 S 1000 10, 1200 60 V120 H0Z" fill="#fff" />
                                </svg>
                                <div className="absolute right-6 md:right-14 top-1/2 -translate-y-1/2 hidden sm:block w-[44%] max-w-[400px]">
                                    {i === index && <FarmerToFarmer t={t} />}
                                </div>
                            </div>
                        )}

                        <div className={`relative h-full flex flex-col justify-center px-5 md:px-10 ${s.art ? 'max-w-full sm:max-w-[50%]' : `${s.text ? 'max-w-[62%]' : 'max-w-[80%]'} sm:max-w-[52%]`} md:max-w-[46%]`}>
                            <p className="hidden md:block text-xs font-semibold uppercase tracking-[0.14em] text-[#F3C969]">{s.eyebrow}</p>
                            <h2 className="md:mt-1.5 text-[22px] leading-[1.2] md:text-[34px] md:leading-[1.15] font-bold">{s.id === 'newyear' ? <GoldYear text={s.title} /> : s.title}</h2>
                            {s.text && <p className="mt-1 md:mt-2 text-sm md:text-lg leading-snug text-white/85">{s.text}</p>}
                            {s.art && <div className="sm:hidden mt-3 mx-auto w-full max-w-[290px]">{i === index && <FarmerToFarmer t={t} />}</div>}
                            <Link
                                to={s.to}
                                tabIndex={i === index ? 0 : -1}
                                draggable="false"
                                className={`${s.art ? 'hidden sm:inline-flex' : 'inline-flex'} mt-3 md:mt-5 self-start items-center gap-1.5 h-11 px-[18px] md:px-5 rounded-lg md:rounded-full bg-white text-ocean text-base font-semibold hover:bg-[#F3C969] transition-colors`}
                            >
                                {s.cta} <ArrowRight size={16} strokeWidth={2} />
                            </Link>
                        </div>
                    </div>
                ))}
            </div>

            {/* Arrows (desktop, on hover) */}
            {[[-1, ChevronLeft, 'left-3', t.previous || 'Previous'], [1, ChevronRight, 'right-3', t.next || 'Next']].map(([dir, Icon, pos, label]) => (
                <button key={dir} type="button" aria-label={label} onClick={() => go(index + dir)}
                    className={`hidden ${count > 1 ? 'md:flex' : ''} absolute z-20 top-1/2 -translate-y-1/2 ${pos} w-10 h-10 rounded-full bg-white/15 backdrop-blur-sm text-white items-center justify-center opacity-0 group-hover/banner:opacity-100 focus-visible:opacity-100 hover:bg-white/30 transition-opacity`}>
                    <Icon size={22} />
                </button>
            ))}

            {/* Dots */}
            <div className="absolute z-20 bottom-3 right-5 md:right-auto md:left-10 flex gap-1.5">
                {count > 1 && slides.map((s, i) => (
                    <button key={s.id} type="button" aria-label={`${t.bnSlide || 'Slide'} ${i + 1}`} aria-current={i === index}
                        onClick={() => go(i)} className="p-1 -m-1">
                        <span className={`block h-1.5 rounded-full transition-all duration-300 ${i === index ? 'w-6 bg-white' : 'w-1.5 bg-white/45'}`} />
                    </button>
                ))}
            </div>
        </section>
    );
};

export default HeroBanner;
