/**
 * The colourful water edge under the header (phones only): the logo's green,
 * teal and blue as one thin wave with a lighter line below it. 22px tall.
 * It overlaps the white bar above by 1px, and the coloured shapes start just
 * below the top edge; otherwise some zoom levels show a thin line at the join.
 */
const WaterWave = () => (
    <svg viewBox="0 0 360 26" preserveAspectRatio="none" aria-hidden="true" className="md:hidden block -mt-px w-full h-[22px] pointer-events-none">
        <defs>
            <linearGradient id="wave-water" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#3DA71F" />
                <stop offset="0.38" stopColor="#0E7F78" />
                <stop offset="0.72" stopColor="#0B74C0" />
                <stop offset="1" stopColor="#01305F" />
            </linearGradient>
            <linearGradient id="wave-foam" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#A9DFC4" />
                <stop offset="0.5" stopColor="#8FD3DD" />
                <stop offset="1" stopColor="#7DBCE8" />
            </linearGradient>
        </defs>
        <path d="M0 2V11C70 21 120 26 200 18S300 10 360 22V2Z" fill="url(#wave-foam)" />
        <path d="M0 2V7.5C60 17 130 20 200 13.5S310 7 360 16V2Z" fill="url(#wave-water)" />
        <path d="M0 0V3C60 14 130 18 200 11.5S310 2 360 6V0Z" fill="#fff" />
    </svg>
);

export default WaterWave;
