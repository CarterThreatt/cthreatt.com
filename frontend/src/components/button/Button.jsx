import "./Button.css";

// A button that opens a page outside of this site in a new tab.
// kind is "solid" (purple), "line" (outlined) or "light" (outlined, for dark backgrounds)
const Button = (props) => {
    return (
        <a className={"button button-" + (props.kind || "solid")} href={props.href} target="_blank" rel="noreferrer">{props.text}</a>
    );
};

export default Button;
