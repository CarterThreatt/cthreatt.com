import "./BrowserFrame.css";
import Mark from "../brand/Mark";

// A screenshot inside a simple browser window, with the site's address in the bar.
//   src       the screenshot (shows from the top). Without one, a branded placeholder shows.
//   address   the words in the address bar, like marliedrusullivan.org
//   label     the placeholder's words when there's no screenshot (like the project's kind)
//   alt       describes the screenshot
const BrowserFrame = (props) => {
    return (
        <div className={"browser" + (props.className ? " " + props.className : "")}>
            <div className="browser-bar" aria-hidden="true">
                <span className="browser-dots"><i></i><i></i><i></i></span>
                <span className="browser-address">{props.address || "private · sign in required"}</span>
            </div>
            <div className="browser-view">
                {props.src ? (
                    <img src={props.src} alt={props.alt || ""} loading={props.eager ? "eager" : "lazy"} />
                ) : (
                    <div className="browser-placeholder">
                        <Mark size={52} />
                        <span>{props.label}</span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default BrowserFrame;
