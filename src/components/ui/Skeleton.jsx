/** A grey block that gently fades while content loads. */
const Skeleton = ({ className = '' }) => (
    <div aria-hidden="true" className={`bg-surface-2 rounded-md motion-safe:animate-pulse ${className}`} />
);

export default Skeleton;
