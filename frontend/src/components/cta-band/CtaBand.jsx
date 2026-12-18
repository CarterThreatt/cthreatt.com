import "./CtaBand.css";

// The closing band at the bottom of most pages: one big line and its buttons (passed in as children)
const CtaBand = (props) => {
    return (
        <section className="cta-band">
            <div className="inner">
                {props.eyebrow && <p className="eyebrow">{props.eyebrow}</p>}
                <h2>{props.title}</h2>
                {props.text && <p className="lead">{props.text}</p>}
                <div className="button-row centered">{props.children}</div>
            </div>
        </section>
    );
};

export default CtaBand;
