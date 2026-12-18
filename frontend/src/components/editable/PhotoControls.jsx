import { useState, useEffect } from "react";
import { createPortal } from "react-dom";

// The little menu that floats over a photo while editing a page:
// "Move photo" (then drag it around in its frame) or "Replace photo".
// It's drawn on top of the page (a portal), so it never changes the page's layout.
const PhotoControls = (props) => {
    const [, redraw] = useState(0);

    // keep it lined up with the photo when the page scrolls or the window changes size
    useEffect(() => {
        const update = () => redraw((count) => count + 1);
        window.addEventListener("scroll", update, true);
        window.addEventListener("resize", update);
        return () => {
            window.removeEventListener("scroll", update, true);
            window.removeEventListener("resize", update);
        };
    }, []);

    // clicking anywhere else closes the menu (not while moving, that has its own buttons)
    useEffect(() => {
        if (props.mode != "menu") {
            return;
        }
        const close = (e) => {
            if (!e.target.closest(".photo-controls") && e.target != props.photo.current) {
                props.onClose();
            }
        };
        document.addEventListener("pointerdown", close);
        return () => document.removeEventListener("pointerdown", close);
    }, [props]);

    if (!props.photo.current) {
        return null;
    }
    const rect = props.photo.current.getBoundingClientRect();
    const style = { top: Math.max(rect.top + 12, 8), left: rect.left + rect.width / 2 };

    return createPortal(
        <div className={"photo-controls photo-controls-" + props.mode} style={style}>
            {props.mode == "menu" && (
                <>
                    {props.canMove && <button type="button" onClick={props.onMove}>Move photo</button>}
                    <button type="button" onClick={props.onReplace}>Replace photo</button>
                </>
            )}
            {props.mode == "move" && (
                <>
                    <span>Drag the photo to position it</span>
                    <button type="button" onClick={props.onCenter}>Center</button>
                    <button type="button" onClick={props.onClose}>Cancel</button>
                    <button type="button" className="photo-controls-done" disabled={props.saving} onClick={props.onDone}>{props.saving ? "Saving..." : "Save position"}</button>
                </>
            )}
        </div>,
        document.body
    );
};

export default PhotoControls;
