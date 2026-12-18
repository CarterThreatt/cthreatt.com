import { createContext, useContext } from "react";

// Every photo focus box from the server, by photo name. Layout loads them once and
// shares them with every SmartImage through this context.
export const FocusContext = createContext({ boxes: {}, setBox: () => {} });

export const useFocus = () => useContext(FocusContext);

// The name a focus box is saved under: the file name for photos on our server
// ("https://.../images/site-header.jpg" -> "site-header.jpg", and a small copy
// "thumb-x.jpg" uses the same box as "x.jpg"). Photos from anywhere else use their full link.
export const focusKey = (src) => {
    if (!src) {
        return "";
    }
    const at = src.lastIndexOf("/images/");
    if (at < 0) {
        return src;
    }
    return src.slice(at + 8).replace(/^thumb-/, "");
};

// Where to put a photo inside its frame so the focus box stays in view.
// The photo always fills its frame (object-fit: cover), slid so the middle of the box sits in the
// middle of the frame. If a frame is so differently shaped that the whole box can't fit, the box's
// outer edges are trimmed evenly, but the frame is never left with empty space.
// box.z is the zoom set with "Move photo" on the page (1 = no zoom, the photo just fills the frame).
// A zoomed photo is scaled up around that same point and trimmed back to its frame (clipPath),
// so the frame keeps its size and rounded corners. radius is the frame's corner radius in pixels.
// Returns the CSS for the <img>.
export const MAX_ZOOM = 4;

export const placePhoto = (box, frameWidth, frameHeight, photoWidth, photoHeight, radius) => {
    if (!box || !frameWidth || !frameHeight || !photoWidth || !photoHeight) {
        return {};
    }
    const zoom = Math.min(Math.max(Number(box.z) || 1, 1), MAX_ZOOM);
    // how much the photo is scaled to fill the frame (what object-fit: cover does), then zoomed
    const scale = Math.max(frameWidth / photoWidth, frameHeight / photoHeight) * zoom;

    // slide the photo so the middle of the box sits in the middle of the frame, without
    // ever showing past the photo's edges
    const extraX = photoWidth * scale - frameWidth;
    const extraY = photoHeight * scale - frameHeight;
    const centerX = ((box.x + box.w / 2) / 100) * photoWidth * scale;
    const centerY = ((box.y + box.h / 2) / 100) * photoHeight * scale;
    const x = extraX > 0 ? Math.min(Math.max((centerX - frameWidth / 2) / extraX, 0), 1) : 0.5;
    const y = extraY > 0 ? Math.min(Math.max((centerY - frameHeight / 2) / extraY, 0), 1) : 0.5;
    return zoomStyle(x, y, zoom, radius);
};

// the CSS for a photo at x, y (0 to 1 across and down) and a zoom (1 or more)
export const zoomStyle = (x, y, zoom, radius) => {
    const position = (x * 100).toFixed(2) + "% " + (y * 100).toFixed(2) + "%";
    const style = { objectFit: "cover", objectPosition: position };
    if (zoom > 1.001) {
        // scaled up around the same point the photo is positioned on, so that point stays put
        const cut = 1 - 1 / zoom;
        const inset = [y * cut, (1 - x) * cut, (1 - y) * cut, x * cut].map((part) => (part * 100).toFixed(3) + "%").join(" ");
        style.transform = "scale(" + zoom.toFixed(3) + ")";
        style.transformOrigin = position;
        style.clipPath = "inset(" + inset + (radius ? " round " + (radius / zoom).toFixed(2) + "px" : "") + ")";
    }
    return style;
};
