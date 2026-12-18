import { useState, useEffect } from "react";
import { createPortal } from "react-dom";

// The little menu that floats over a photo while editing a page:
// "Move or zoom photo" (then drag it around in its frame and zoom with the slider) or "Replace photo".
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
    // a zoomed photo is scaled up past its frame (and trimmed back), so work out where the frame itself is
    const element = props.photo.current;
    const box = element.getBoundingClientRect();
    const origin = String(element.style.transformOrigin || "50% 50%").split(" ").map((part) => (parseFloat(part) || 50) / 100);
    const width = element.offsetWidth || box.width;
    const height = element.offsetHeight || box.height;
    const rect = { left: box.left + origin[0] * (box.width - width), top: box.top + origin[1] * (box.height - height), width: width };
    const style = { top: Math.max(rect.top + 12, 8), left: rect.left + rect.width / 2 };

    return createPortal(
        <div className={"photo-controls photo-controls-" + props.mode} style={style}>
            {props.mode == "menu" && (
                <>
                    {props.canMove && <button type="button" onClick={props.onMove}>Move or zoom photo</button>}
                    <button type="button" onClick={props.onReplace}>Replace photo</button>
                </>
            )}
            {props.mode == "move" && (
                <>
                    <span>Drag to position</span>
                    <span className="photo-controls-zoom">
                        <button type="button" aria-label="Zoom out" disabled={props.zoom <= 1} onClick={() => props.onZoom(props.zoom - 0.1)}>&minus;</button>
                        <input type="range" min="1" max={props.maxZoom} step="0.01" value={props.zoom} aria-label="Zoom" onChange={(e) => props.onZoom(Number(e.target.value))} />
                        <button type="button" aria-label="Zoom in" disabled={props.zoom >= props.maxZoom} onClick={() => props.onZoom(props.zoom + 0.1)}>+</button>
                        <b>{Math.round(props.zoom * 100)}%</b>
                    </span>
                    <button type="button" onClick={props.onCenter}>Reset</button>
                    <button type="button" onClick={props.onClose}>Cancel</button>
                    <button type="button" className="photo-controls-done" disabled={props.saving} onClick={props.onDone}>{props.saving ? "Saving..." : "Save position"}</button>
                </>
            )}
        </div>,
        document.body
    );
};

export default PhotoControls;
