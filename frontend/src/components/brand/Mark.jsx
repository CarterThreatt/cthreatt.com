// The brand mark: a lowercase "ct" with a sweetgrass-gold period, on an indigo tile.
// The same drawing is in server/site-images as the site icons, and in the brand guide.
//   size    how wide it is, in pixels (it's square)
//   tile    the tile's color (indigo unless given)
const Mark = (props) => {
    return (
        <svg className={props.className} width={props.size || 36} height={props.size || 36} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
            <rect width="64" height="64" rx="15" fill={props.tile || "#2E3A8C"} />
            <path d="M28.5 28.2A9.6 9.6 0 1 0 28.5 41.8" fill="none" stroke="#ffffff" strokeWidth="5.6" strokeLinecap="round" />
            <path d="M39.5 17.5V38.5a6 6 0 0 0 6 6h0.6M34.2 26.5h11.6" fill="none" stroke="#ffffff" strokeWidth="5.6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="52.6" cy="44.5" r="3.3" fill="#D4A852" />
        </svg>
    );
};

export default Mark;
