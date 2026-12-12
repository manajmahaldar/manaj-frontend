import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sprout, Store, UserRound, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const AUTO_MS = 5500;
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Farmer → buyer, with the middleman crossed out, drawn in CSS. */
const NoMiddleman = ({ t }) => (
    <div className="nm relative w-full max-w-[300px] md:max-w-[380px] h-[96px] md:h-[120px]" aria-hidden="true">
        {/* Dashed path that goes around the middleman */}
        <svg viewBox="0 0 300 100" className="absolute inset-0 w-full h-full overflow-visible" preserveAspectRatio="none">
            <path d="M42 62 C 100 6, 200 6, 258 62" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="2" strokeDasharray="5 6" className="nm-path" />
        </svg>
        {/* A parcel travels straight from farmer to buyer */}
        <span className="nm-dot absolute w-3.5 h-3.5 rounded-full bg-[#F3C969] shadow-[0_0_12px_#F3C969]" />
        {[
            { icon: Sprout, label: t.bnFarmer || 'Farmer', cls: 'left-0', ring: 'bg-white text-primary' },
            { icon: Store, label: t.bnMiddleman || 'Middleman', cls: 'left-1/2 -translate-x-1/2', ring: 'bg-white/15 text-white/70 nm-mid' },
            { icon: UserRound, label: t.bnBuyer || 'Buyer', cls: 'right-0', ring: 'bg-white text-primary' },
        ].map(({ icon: Icon, label, cls, ring }, i) => (
            <div key={label} className={`absolute bottom-0 ${cls} flex flex-col items-center gap-1 w-[84px]`}>
                <span className={`relative w-11 h-11 md:w-14 md:h-14 rounded-full flex items-center justify-center ${ring}`}>
                    <Icon size={22} strokeWidth={1.75} />
                    {i === 1 && (
                        <span className="nm-x absolute inset-0 flex items-center justify-center">
                            <span className="w-full h-full rounded-full border-2 border-[#FF6B5B] flex items-center justify-center bg-[#FF6B5B]/15">
                                <X size={26} strokeWidth={2.5} className="text-[#FF6B5B]" />
                            </span>
                        </span>
                    )}
                </span>
                <span className={`text-[11px] md:text-xs font-semibold ${i === 1 ? 'text-white/60 line-through decoration-[#FF6B5B] decoration-2' : 'text-white'}`}>{label}</span>
            </div>
        ))}
    </div>
);

/**
 * Home banner: three slides that rotate (swipe on phones). Real photos for
 * "straight from farmers" and "sell for free", and a small animation that
 * shows the middleman taken out.
 */
const HeroBanner = () => {
    const { t } = useLanguage();
    const slides = [
        {
            img: '/about-hero-1.png',
            eyebrow: t.bnEyebrow1 || 'Direct from the pond',
            title: t.bnTitle1 || 'Fresh fish, seed & feed straight from farmers',
            cta: t.bnCta1 || 'Explore now',
            to: '/listings',
        },
        {
            img: '/about-hero-2.png',
            eyebrow: t.bnEyebrow2 || 'Sell in one minute',
            title: t.bnTitle2 || 'Post for free. Buyers call you directly.',
            cta: t.bnCta2 || 'Post for free',
            to: '/post',
        },
        {
            art: true,
            eyebrow: t.bnEyebrow3 || 'Buy & sell directly',
            title: t.bnTitle3 || 'No middleman. Better price for both.',
            cta: t.bnCta3 || 'Start buying',
            to: '/listings',
        },
    ];

    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const touch = useRef(null);
    const go = useCallback((i) => setIndex((i + slides.length) % slides.length), [slides.length]);

    useEffect(() => {
        if (paused || reduceMotion()) return undefined;
        const id = setTimeout(() => go(index + 1), AUTO_MS);
        return () => clearTimeout(id);
    }, [index, paused, go]);

    // Warm the next photo so the change is instant
    useEffect(() => {
        const next = slides[(index + 1) % slides.length];
        if (next.img) { const im = new Image(); im.src = next.img; }
    }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <section
            aria-roledescription="carousel"
            aria-label={t.bnLabel || 'Highlights'}
            className="relative overflow-hidden rounded-2xl bg-ocean-deep text-white h-[196px] md:h-[300px] select-none"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onTouchStart={(e) => { touch.current = e.touches[0].clientX; setPaused(true); }}
            onTouchEnd={(e) => {
                const dx = e.changedTouches[0].clientX - (touch.current ?? 0);
                if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
                touch.current = null;
                setPaused(false);
            }}
        >
            {slides.map((s, i) => (
                <div
                    key={s.title}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={`${i + 1} / ${slides.length}`}
                    aria-hidden={i !== index}
                    className={`absolute inset-0 transition-opacity duration-700 ease-out ${i === index ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
                >
                    {s.img ? (
                        <>
                            <img
                                src={s.img}
                                alt=""
                                className={`absolute inset-y-0 right-0 h-full w-full md:w-[64%] object-cover ${i === index ? 'hero-zoom' : ''}`}
                                fetchpriority={i === 0 ? 'high' : 'low'}
                                loading={i === 0 ? 'eager' : 'lazy'}
                                draggable="false"
                            />
                            <div className="absolute inset-0 bg-gradient-to-r from-ocean-deep/95 via-ocean-deep/65 to-ocean-deep/5 md:from-ocean-deep md:from-[36%] md:via-ocean-deep/35 md:via-[56%] md:to-transparent" />
                        </>
                    ) : (
                        <div className="absolute inset-0 bg-[radial-gradient(120%_120%_at_100%_0%,#13606E_0%,#0B3C49_45%,#072A33_100%)]">
                            <svg className="absolute bottom-0 left-0 w-full h-16 md:h-24 opacity-20" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
                                <path d="M0 60 C 200 10, 400 110, 600 60 S 1000 10, 1200 60 V120 H0Z" fill="#fff" />
                            </svg>
                            <div className="absolute right-4 md:right-12 top-1/2 -translate-y-1/2 hidden sm:block w-[46%] max-w-[380px]">
                                {i === index && <NoMiddleman t={t} />}
                            </div>
                        </div>
                    )}

                    <div className={`relative h-full flex flex-col justify-center px-5 md:px-10 ${s.art ? "max-w-[300px] sm:max-w-[52%]" : "max-w-[78%] sm:max-w-[52%]"} md:max-w-[46%]`}>
                        <p className="text-[11px] md:text-xs font-semibold uppercase tracking-[0.14em] text-[#F3C969]">{s.eyebrow}</p>
                        <h2 className="mt-1.5 text-xl leading-tight md:text-[34px] md:leading-[1.15] font-bold">{s.title}</h2>
                        {s.art && <div className="sm:hidden mt-2 -mb-1">{i === index && <NoMiddleman t={t} />}</div>}
                        <Link
                            to={s.to}
                            tabIndex={i === index ? 0 : -1}
                            className={`${s.art ? 'hidden sm:inline-flex' : 'inline-flex'} mt-3 md:mt-5 self-start items-center gap-1.5 h-9 md:h-11 px-4 md:px-5 rounded-full bg-white text-ocean text-sm md:text-base font-semibold hover:bg-[#F3C969] transition-colors`}
                        >
                            {s.cta} <ArrowRight size={16} strokeWidth={2} />
                        </Link>
                    </div>
                </div>
            ))}

            {/* Dots */}
            <div className="absolute z-20 bottom-3 right-5 md:right-auto md:left-10 flex gap-1.5">
                {slides.map((s, i) => (
                    <button
                        key={s.title}
                        type="button"
                        aria-label={`${t.bnSlide || 'Slide'} ${i + 1}`}
                        aria-current={i === index}
                        onClick={() => go(i)}
                        className="p-1 -m-1"
                    >
                        <span className={`block h-1.5 rounded-full transition-all duration-300 ${i === index ? 'w-6 bg-white' : 'w-1.5 bg-white/45'}`} />
                    </button>
                ))}
            </div>
        </section>
    );
};

export default HeroBanner;
