import { useState, useEffect, useRef } from "react";
import { useFocus, focusKey, placePhoto, zoomStyle, MAX_ZOOM } from "./focus";
import { useContent } from "../editable/content";
import { imageUrl } from "../../api";
import PhotoControls from "../editable/PhotoControls";

// An <img> that keeps its photo's focus box in view, whatever shape the page makes it.
// It is used anywhere a photo is cropped (banners, cards, headshots). Its size still comes
// from the page's CSS; this only decides which part of the photo shows.
// focus can be passed in to preview a box before it is saved (the admin Photos tab does this).
// editKey (like "about.photo") lets "Edit this page" move or replace the photo.
const SmartImage = (props) => {
    const { boxes } = useFocus();
    const { saved, pending, editing, pickPhoto, savePhotoBox } = useContent();
    const replaced = props.editKey ? (pending[props.editKey] ? pending[props.editKey].value : saved[props.editKey]) : "";
    const src = replaced ? imageUrl(replaced) : props.src;
    const canReplace = editing && props.editKey;
    const img = useRef(null);
    const [frame, setFrame] = useState({ width: 0, height: 0 });
    const [photo, setPhoto] = useState({ width: 0, height: 0 });
    // the frame's rounded corners, so a zoomed photo keeps them
    const [radius, setRadius] = useState(0);
    // while editing: "menu" (Move / Replace) or "move" (dragging and zooming it in its frame)
    const [mode, setMode] = useState("");
    // where it sits while being moved: x and y from 0 to 1 across and down, z the zoom (1 = fills the frame)
    const [draft, setDraft] = useState(null);
    const [drag, setDrag] = useState(null);
    const [savingBox, setSavingBox] = useState(false);

    // leaving edit mode closes the menu
    useEffect(() => {
        if (!canReplace) {
            setMode("");
            setDraft(null);
        }
    }, [canReplace]);

    const box = props.focus !== undefined ? props.focus : boxes[focusKey(src)];

    // watch the frame's size, so the crop updates when the window changes size
    useEffect(() => {
        const element = img.current;
        if (!element || !window.ResizeObserver) {
            return;
        }
        const watcher = new ResizeObserver(() => {
            setFrame({ width: element.clientWidth, height: element.clientHeight });
            setRadius(parseFloat(window.getComputedStyle(element).borderTopLeftRadius) || 0);
        });
        // a photo that was already in the browser's memory can finish loading before React is listening
        if (element.complete && element.naturalWidth) {
            setPhoto({ width: element.naturalWidth, height: element.naturalHeight });
        }
        watcher.observe(element);
        return () => watcher.disconnect();
    }, []);

    const loaded = (e) => {
        setPhoto({ width: e.target.naturalWidth, height: e.target.naturalHeight });
        if (props.onLoad) {
            props.onLoad(e);
        }
    };

    const placement = placePhoto(box, frame.width, frame.height, photo.width, photo.height, radius);

    // ----- moving and zooming the photo inside its frame -----
    // the photo is scaled to fill the frame, then zoomed. "extra" is how much of it hangs outside the frame.
    const zoom = draft ? draft.z : 1;
    const cover = photo.width && frame.width ? Math.max(frame.width / photo.width, frame.height / photo.height) : 0;
    const scale = cover * zoom;
    const extraX = photo.width * scale - frame.width;
    const extraY = photo.height * scale - frame.height;

    const startMove = () => {
        const parts = String(placement.objectPosition || "50% 50%").split(" ");
        const savedZoom = box && box.z ? Math.min(Math.max(box.z, 1), MAX_ZOOM) : 1;
        setDraft({ x: parseFloat(parts[0]) / 100, y: parseFloat(parts[1]) / 100, z: savedZoom });
        setMode("move");
    };

    // the zoom slider and buttons: the point in the middle of the frame stays in the middle
    const setZoom = (value) => {
        const next = Math.min(Math.max(value, 1), MAX_ZOOM);
        if (!draft || !cover) {
            return;
        }
        const keep = (position, photoSize, frameSize) => {
            const before = photoSize * cover * draft.z - frameSize;
            const after = photoSize * cover * next - frameSize;
            if (after <= 0) {
                return 0.5;
            }
            // where the middle of the frame is, as a share of the zoomed photo
            const middle = (position * Math.max(before, 0) + frameSize / 2) / (photoSize * cover * draft.z);
            return Math.min(Math.max((middle * photoSize * cover * next - frameSize / 2) / after, 0), 1);
        };
        setDraft({ x: keep(draft.x, photo.width, frame.width), y: keep(draft.y, photo.height, frame.height), z: next });
    };

    const pointerDown = (e) => {
        if (mode != "move") {
            return;
        }
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag({ pointerX: e.clientX, pointerY: e.clientY, x: draft.x, y: draft.y });
    };

    const pointerMove = (e) => {
        if (mode != "move" || !drag) {
            return;
        }
        const clamp = (number) => Math.min(Math.max(number, 0), 1);
        setDraft({
            x: extraX > 1 ? clamp(drag.x - (e.clientX - drag.pointerX) / extraX) : 0.5,
            y: extraY > 1 ? clamp(drag.y - (e.clientY - drag.pointerY) / extraY) : 0.5,
            z: draft.z
        });
    };

    // what shows in the frame becomes the photo's focus box, so every screen size keeps it in view
    const finishMove = async () => {
        const width = photo.width * scale;
        const height = photo.height * scale;
        const round = (number) => Math.round(number * 100) / 100;
        const newBox = {
            x: round(((draft.x * Math.max(extraX, 0)) / width) * 100),
            y: round(((draft.y * Math.max(extraY, 0)) / height) * 100),
            w: round((frame.width / width) * 100),
            h: round((frame.height / height) * 100),
            z: round(draft.z)
        };
        setSavingBox(true);
        const done = await savePhotoBox(focusKey(src), newBox);
        setSavingBox(false);
        if (done) {
            setMode("");
            setDraft(null);
        }
    };

    const shown = mode == "move" && draft ? zoomStyle(draft.x, draft.y, draft.z, radius) : placement;

    const photoClick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (mode == "") {
            setMode("menu");
        }
    };

    return (
        <>
        <img
            ref={img}
            src={src}
            alt={props.alt || ""}
            className={canReplace ? (props.className ? props.className + " " : "") + "editable-photo" + (mode == "move" ? " is-moving" : "") : props.className}
            title={canReplace && mode == "" ? "Click to move or replace this photo" : undefined}
            onClick={canReplace ? photoClick : props.onClick}
            onPointerDown={canReplace ? pointerDown : undefined}
            onPointerMove={canReplace ? pointerMove : undefined}
            onPointerUp={canReplace ? () => setDrag(null) : undefined}
            draggable={canReplace ? false : undefined}
            loading={props.loading}
            onLoad={loaded}
            onError={props.onError}
            style={{ ...shown, ...(props.style || {}) }} />
        {canReplace && mode && (
            <PhotoControls
                photo={img}
                mode={mode}
                canMove={Boolean(cover)}
                zoom={zoom}
                maxZoom={MAX_ZOOM}
                onZoom={setZoom}
                saving={savingBox}
                onMove={startMove}
                onReplace={() => {
                    setMode("");
                    pickPhoto(props.editKey);
                }}
                onCenter={() => setDraft({ x: 0.5, y: 0.5, z: 1 })}
                onDone={finishMove}
                onClose={() => {
                    setMode("");
                    setDraft(null);
                }} />
        )}
        </>
    );
};

export default SmartImage;
