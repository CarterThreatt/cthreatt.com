// The brand icon: a navy Syne "T" on a gold tile (the small square version of the THREATT wordmark).
// The same drawing is in server/site-images as the site icons, and in the brand guide.
//   size    how wide it is, in pixels (it's square)
//   tile    the tile's color (gold unless given)
//   letter  the T's color (navy unless given)
const Mark = (props) => {
    return (
        <svg className={props.className} width={props.size || 36} height={props.size || 36} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
            <rect width="64" height="64" rx="6" fill={props.tile || "#B8975A"} />
            <path d="M18 19h28v6.5H35.5V47h-7V25.5H18z" fill={props.letter || "#0F1B2D"} />
        </svg>
    );
};

export default Mark;
