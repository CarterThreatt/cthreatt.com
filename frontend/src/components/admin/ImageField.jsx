import "./ImageField.css";
import { useState, useEffect } from "react";
import { imageUrl } from "../../api";

// The photo box on the admin forms. It shows the photo the item has now (value),
// or a preview of the new one that was picked (file). The form sends the file when it saves.
const ImageField = (props) => {
    const [preview, setPreview] = useState("");

    // a picked file gets a short-lived link so it can be previewed before it is uploaded
    useEffect(() => {
        if (!props.file) {
            setPreview("");
            return;
        }
        const link = URL.createObjectURL(props.file);
        setPreview(link);
        return () => URL.revokeObjectURL(link);
    }, [props.file]);

    const shown = preview || imageUrl(props.value);

    const pickFile = (e) => {
        if (e.target.files.length > 0) {
            props.onPick(e.target.files[0]);
        }
        // lets the same file be picked again after Remove
        e.target.value = "";
    };

    return (
        <div className="form-field image-field">
            <span>{props.label}</span>
            <div className="image-field-row">
                <div className="image-field-preview">
                    {shown ? <img src={shown} alt="" /> : <span>No photo</span>}
                </div>
                <div className="image-field-buttons">
                    <label className="admin-btn image-field-pick">
                        {shown ? "Choose a different photo" : "Choose a photo"}
                        <input type="file" accept=".jpg,.jpeg,.png,.gif,.webp,.avif" onChange={pickFile} />
                    </label>
                    {shown && <button type="button" className="admin-btn" onClick={props.onRemove}>Remove photo</button>}
                    {props.file && <span className="image-field-note">New photo. It uploads when you save.</span>}
                </div>
            </div>
            {props.hint && <span className="form-field-hint">{props.hint}</span>}
        </div>
    );
};

export default ImageField;
