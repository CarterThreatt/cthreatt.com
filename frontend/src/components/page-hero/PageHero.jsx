import "./PageHero.css";
import SmartImage from "../smart-image/SmartImage";

// The title at the top of every page except the home page.
// With image, the title sits on that photo (photoKey lets "Edit this page" move or replace it).
// Without one, it sits on the brand's ink panel with an indigo glow and a fine grid (PageHero.css).
const PageHero = (props) => {
    return (
        <section className={props.image ? "page-hero page-hero-photo" : "page-hero"}>
            {props.image && (
                <div className="page-hero-media" aria-hidden="true">
                    <SmartImage src={props.image} editKey={props.photoKey} alt="" />
                </div>
            )}
            <div className="inner page-hero-text">
                {props.eyebrow && <p className="eyebrow">{props.eyebrow}</p>}
                <h1>{props.title}</h1>
                {props.intro && <p className="lead page-hero-intro">{props.intro}</p>}
                {props.children}
            </div>
        </section>
    );
};

export default PageHero;
