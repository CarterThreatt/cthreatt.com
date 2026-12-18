import "./SectionHeading.css";

// A section's title, with an optional line under it. left puts it on the left instead of centered.
const SectionHeading = (props) => {
    return (
        <div className={props.left ? "section-heading" : "section-heading centered"}>
            {props.eyebrow && <p className="eyebrow">{props.eyebrow}</p>}
            <h2>{props.title}</h2>
            {props.intro && <p className="lead">{props.intro}</p>}
        </div>
    );
};

export default SectionHeading;
