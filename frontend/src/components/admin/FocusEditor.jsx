import "./FocusEditor.css";
import axios from "axios";
import { useState, useRef } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import SmartImage from "../smart-image/SmartImage";
import { useFocus, focusKey } from "../smart-image/focus";
import FormResult from "../form-result/FormResult";
import { authOptions } from "./auth";

// the shapes the site crops photos into, to preview the box in
const previews = [
    { label: "Phone banner", ratio: "9 / 14" },
    { label: "Computer banner", ratio: "21 / 9" },
    { label: "Card", ratio: "4 / 3" },
    { label: "Square", ratio: "1 / 1" },
    { label: "Tall", ratio: "3 / 4" }
];

const clamp = (number, low, high) => Math.min(Math.max(number, low), high);

// Drag a box over the part of the photo that should always show.
// Drag inside the box to move it, a corner to resize it, or anywhere else to draw a new one.
const FocusEditor = (props) => {
    const { boxes, setBox } = useFocus();
    const key = focusKey(props.src);
    const [box, setDraft] = useState(boxes[key] || { x: 25, y: 20, w: 50, h: 60 });
    const [result, setResult] = useState({ type: "", text: "" });
    const [saving, setSaving] = useState(false);
    const stage = useRef(null);
    // what is being dragged: "move", a corner like "nw", or "draw"
    const drag = useRef(null);

    // the pointer's spot on the photo, in percents
    const pointAt = (e) => {
        const rect = stage.current.getBoundingClientRect();
        return {
            x: clamp(((e.clientX - rect.left) / rect.width) * 100, 0, 100),
            y: clamp(((e.clientY - rect.top) / rect.height) * 100, 0, 100)
        };
    };

    const startDrag = (e, mode) => {
        e.preventDefault();
        e.stopPropagation();
        stage.current.setPointerCapture(e.pointerId);
        const start = pointAt(e);
        drag.current = { mode: mode, start: start, box: { ...box } };
        if (mode == "draw") {
            setDraft({ x: start.x, y: start.y, w: 1, h: 1 });
        }
    };

    const moveDrag = (e) => {
        if (!drag.current) {
            return;
        }
        const point = pointAt(e);
        const { mode, start, box: was } = drag.current;
        const dx = point.x - start.x;
        const dy = point.y - start.y;

        if (mode == "move") {
            setDraft({ ...was, x: clamp(was.x + dx, 0, 100 - was.w), y: clamp(was.y + dy, 0, 100 - was.h) });
            return;
        }

        // drawing and resizing both stretch the box between a fixed corner and the pointer
        let fixedX = start.x;
        let fixedY = start.y;
        if (mode != "draw") {
            fixedX = mode.includes("w") ? was.x + was.w : was.x;
            fixedY = mode.includes("n") ? was.y + was.h : was.y;
        }
        const left = Math.min(fixedX, point.x);
        const top = Math.min(fixedY, point.y);
        setDraft({ x: left, y: top, w: Math.max(Math.abs(point.x - fixedX), 3), h: Math.max(Math.abs(point.y - fixedY), 3) });
    };

    const endDrag = () => {
        drag.current = null;
    };

    const save = async () => {
        setSaving(true);
        setResult({ type: "pending", text: "Saving..." });
        const clean = { x: Math.round(box.x * 10) / 10, y: Math.round(box.y * 10) / 10, w: Math.round(box.w * 10) / 10, h: Math.round(box.h * 10) / 10 };
        try {
            await axios.put(API_URL + "/api/focus", { image: key, ...clean }, authOptions(props.token));
            setBox(key, clean);
            props.onDone("Saved the focus for " + props.label + ".");
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "Sorry, it could not be saved. Please try again.") });
            setSaving(false);
        }
    };

    const reset = async () => {
        setSaving(true);
        try {
            await axios.post(API_URL + "/api/focus/reset", { image: key }, authOptions(props.token));
            setBox(key, null);
            props.onDone(props.label + " is back to being cropped from the middle.");
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "Sorry, it could not be reset. Please try again.") });
            setSaving(false);
        }
    };

    return (
        <div className="focus-editor">
            <p className="focus-help">Drag a box around the part that should <b>never be cut off</b>, like faces. Drag inside the box to move it, or a corner to resize it. Tip: keep the box snug. A box that is much wider or taller than a frame gets its edges trimmed there.</p>

            <div className="focus-main">
                <div
                    className="focus-stage"
                    ref={stage}
                    onPointerDown={(e) => startDrag(e, "draw")}
                    onPointerMove={moveDrag}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}>
                    <img src={props.src} alt="" draggable="false" />
                    <div
                        className="focus-box"
                        style={{ left: box.x + "%", top: box.y + "%", width: box.w + "%", height: box.h + "%" }}
                        onPointerDown={(e) => startDrag(e, "move")}>
                        {["nw", "ne", "sw", "se"].map((corner) => (
                            <span key={corner} className={"focus-handle focus-" + corner} onPointerDown={(e) => startDrag(e, corner)}></span>
                        ))}
                    </div>
                </div>

                <div className="focus-previews">
                    <p className="focus-previews-title">How it crops</p>
                    <div className="focus-preview-grid">
                        {previews.map((preview) => (
                            <figure key={preview.label}>
                                <div style={{ aspectRatio: preview.ratio }}>
                                    <SmartImage src={props.src} focus={box} alt="" />
                                </div>
                                <figcaption>{preview.label}</figcaption>
                            </figure>
                        ))}
                    </div>
                </div>
            </div>

            <FormResult type={result.type} text={result.text} />
            <div className="item-form-actions">
                <button type="button" className="button button-solid" disabled={saving} onClick={save}>Save</button>
                {boxes[key] && <button type="button" className="button button-line" disabled={saving} onClick={reset}>Crop from the middle</button>}
                <button type="button" className="button button-line" disabled={saving} onClick={props.onCancel}>Cancel</button>
            </div>
        </div>
    );
};

export default FocusEditor;
