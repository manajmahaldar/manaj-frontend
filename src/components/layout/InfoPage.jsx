/**
 * Simple, readable layout for About, Contact and the legal pages:
 * one column, comfortable line length, plain headings.
 */
export const InfoPage = ({ title, intro, updated, children }) => (
    <div className="water-top bg-white min-h-screen">
        <article className="max-w-2xl mx-auto px-5 pt-14 pb-16 md:pt-14">
            <h1 className="text-[1.75rem] md:text-4xl leading-tight font-bold text-text-primary">{title}</h1>
            {intro && <p className="mt-3 text-lg text-text-secondary">{intro}</p>}
            {updated && <p className="mt-2 text-sm text-text-tertiary">{updated}</p>}
            <div className="mt-8 space-y-8">{children}</div>
        </article>
    </div>
);

export const InfoSection = ({ title, children }) => (
    <section>
        {title && <h2 className="text-xl font-semibold text-text-primary mb-2">{title}</h2>}
        <div className="text-base text-text-secondary space-y-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_strong]:text-text-primary">{children}</div>
    </section>
);

export default InfoPage;
