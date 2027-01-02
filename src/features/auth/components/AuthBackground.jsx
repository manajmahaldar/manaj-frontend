/**
 * Quiet water behind the login screens: one rohu on the side, a few bubbles and two
 * waves, in pale shades of the app's teal. Drawn as SVG, so there is no image to download.
 * Phones and tablets: the fish rests at the bottom right. Wider screens: beside the form.
 */
const AuthBackground = () => (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none select-none">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(217,239,244,0.55)_0%,rgba(255,255,255,0)_38%,rgba(221,241,239,0.7)_100%)] max-md:bg-[linear-gradient(180deg,rgba(255,255,255,0)_45%,rgba(221,241,239,0.75)_100%)]" />

        {/* Waves along the bottom */}
        <svg viewBox="0 0 1440 220" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full h-28 md:h-44">
            <path d="M0 110C220 40 420 40 700 100S1180 180 1440 90V220H0Z" fill="#CFE9EA" opacity="0.55" />
            <path d="M0 160C260 100 520 120 780 160S1240 200 1440 140V220H0Z" fill="#B9DEE0" opacity="0.5" />
        </svg>

        <svg viewBox="0 0 640 400" className="absolute w-[300px] -right-16 bottom-4 opacity-60 lg:opacity-100 lg:w-[38vw] lg:max-w-[560px] lg:-right-10 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2">
            <defs>
                <linearGradient id="auth-fish" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#8CC7C9" />
                    <stop offset="0.55" stopColor="#BFE1E1" />
                    <stop offset="1" stopColor="#E6F4F3" />
                </linearGradient>
                <linearGradient id="auth-fin" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#86C2C5" />
                    <stop offset="1" stopColor="#B7DCDD" />
                </linearGradient>
                <pattern id="auth-scales" width="26" height="22" patternUnits="userSpaceOnUse">
                    <path d="M26 0A13 11 0 0 0 26 22M13 -11A13 11 0 0 0 13 11M13 11A13 11 0 0 0 13 33" fill="none" stroke="#fff" strokeWidth="1.6" opacity="0.75" />
                </pattern>
                <clipPath id="auth-body"><path d="M188 110C290 88 420 128 512 186C520 192 520 206 512 212C420 268 290 300 186 280C172 240 172 150 188 110Z" /></clipPath>
            </defs>
            <g transform="rotate(-7 320 200)">
                {/* Fins and tail, behind the body */}
                <path d="M222 112C250 62 300 40 336 48C330 74 350 104 392 132Z" fill="url(#auth-fin)" />
                <path d="M500 190C540 168 570 128 606 104C600 150 590 178 582 199C592 222 604 250 612 296C574 270 540 232 500 208Z" fill="url(#auth-fin)" />
                <path d="M250 284C262 312 284 330 312 334C312 312 306 296 300 280Z" fill="url(#auth-fin)" />
                <path d="M404 262C416 284 434 298 458 300C456 280 448 258 440 244Z" fill="url(#auth-fin)" />
                {/* Body */}
                <path d="M62 204C92 150 150 112 222 106C330 98 430 138 512 186C520 192 520 206 512 212C430 264 330 300 222 290C150 284 92 252 62 222C56 216 56 210 62 204Z" fill="url(#auth-fish)" />
                <rect x="160" y="80" width="380" height="230" fill="url(#auth-scales)" clipPath="url(#auth-body)" />
                <path d="M196 196C300 184 410 190 508 199" fill="none" stroke="#7DBBBE" strokeWidth="2" strokeDasharray="7 7" opacity="0.7" />
                {/* Head: gill, side fin, eye, mouth */}
                <path d="M176 116C206 150 208 240 172 280" fill="none" stroke="#6FB2B6" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
                <path d="M198 232C226 226 258 238 276 264C246 272 214 262 198 232Z" fill="#8FC9CB" />
                <circle cx="122" cy="186" r="13" fill="#fff" />
                <circle cx="120" cy="186" r="7.5" fill="#3E8C90" />
                <circle cx="117" cy="183" r="2.4" fill="#fff" />
                <path d="M60 213C74 220 86 222 98 219" fill="none" stroke="#6FB2B6" strokeWidth="3.5" strokeLinecap="round" />
            </g>
            <g fill="none" stroke="#9CCFD1" strokeWidth="2.5">
                <circle cx="42" cy="150" r="9" /><circle cx="20" cy="112" r="6" /><circle cx="48" cy="82" r="12" /><circle cx="26" cy="42" r="5" />
            </g>
        </svg>
    </div>
);

export default AuthBackground;
