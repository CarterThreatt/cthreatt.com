import "./SiteImagesAdmin.css";
import "./ImageField.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { API_URL } from "../../config";
import { imageUrl, serverMessage } from "../../api";
import StatusMessage from "../status-message/StatusMessage";
import FormResult from "../form-result/FormResult";
import { authOptions } from "./auth";

// The Site Images tab: upload a picture under a name you choose and get its link right away.
// The pictures are saved on the server next to every other photo, at /images/<name>, with no time stamp
// in front, so the link never changes. That link can go straight into the code (src/images.js) or an email.
// Uploading again with the same name replaces the picture everywhere it's used (the server asks first).

// "Site Logo White.PNG" -> "site-logo-white" (the server cleans names the same way)
const cleanName = (name) => name.toLowerCase().trim().replace(/\.[a-z0-9]{2,5}$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
const extension = (fileName) => (fileName.match(/\.[a-z0-9]+$/i) || [""])[0].toLowerCase();
const PHOTO_TYPES = ".jpg,.jpeg,.png,.gif,.webp,.avif";

const sizeText = (bytes) => (bytes > 1048576 ? (bytes / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(bytes / 1024)) + " KB");
const dateText = (time) => new Date(time).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

// copies a link, and says so on the button for a moment
const CopyButton = (props) => {
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(props.text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch (error) {
            // some browsers block copying; the link is right there to select by hand
            window.prompt("Copy the link:", props.text);
        }
    };

    return <button type="button" className={props.solid ? "button button-solid" : "admin-btn"} onClick={copy}>{copied ? "Copied" : (props.label || "Copy link")}</button>;
};

const SiteImagesAdmin = (props) => {
    const [images, setImages] = useState(null);
    const [failed, setFailed] = useState(false);
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState("");
    const [name, setName] = useState("");
    const [uploading, setUploading] = useState(false);
    // set when the name is already taken, so the admin can choose to replace it
    const [taken, setTaken] = useState("");
    const [done, setDone] = useState(null);
    const [result, setResult] = useState({ type: "", text: "" });
    const [search, setSearch] = useState("");
    // after a replace, the browser would show its saved copy; this makes the previews load the new one
    const [version, setVersion] = useState(Date.now());

    const load = async () => {
        try {
            const response = await axios.get(API_URL + "/api/site-images", authOptions(props.token));
            setImages(response.data);
        } catch (error) {
            setFailed(true);
        }
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.token]);

    const finalName = cleanName(name) + (file ? extension(file.name) : "");

    const pick = (e) => {
        const picked = e.target.files[0];
        e.target.value = "";
        if (!picked) {
            return;
        }
        setFile(picked);
        setPreview(URL.createObjectURL(picked));
        setName(cleanName(picked.name));
        setTaken("");
        setDone(null);
        setResult({ type: "", text: "" });
    };

    const clear = () => {
        setFile(null);
        setPreview("");
        setName("");
        setTaken("");
    };

    const send = async (picked, pickedName, replace) => {
        setUploading(true);
        setResult({ type: "pending", text: "Uploading..." });
        const formData = new FormData();
        formData.append("name", pickedName);
        formData.append("replace", replace ? "yes" : "no");
        formData.append("image", picked);
        try {
            const response = await axios.post(API_URL + "/api/site-images", formData, authOptions(props.token));
            setDone(response.data);
            setVersion(Date.now());
            setResult({ type: "", text: "" });
            clear();
            load();
        } catch (error) {
            if (error.response && error.response.status == 409) {
                setTaken(pickedName);
                setResult({ type: "", text: "" });
            } else {
                setResult({ type: "error", text: serverMessage(error, "The picture did not upload. Please try again.") });
            }
        }
        setUploading(false);
    };

    const upload = (e) => {
        e.preventDefault();
        if (!cleanName(name)) {
            setResult({ type: "error", text: "Give the picture a name first, like site-logo-white." });
            return;
        }
        send(file, name, false);
    };

    // Replace on a picture in the list: a new file under the same name
    const replaceOne = (image, e) => {
        const picked = e.target.files[0];
        e.target.value = "";
        if (!picked) {
            return;
        }
        if (extension(picked.name) != extension(image.name)) {
            setResult({ type: "error", text: image.name + " is a " + extension(image.name) + " file, so its replacement has to be one too (this one is " + (extension(picked.name) || "something else") + "). Upload it under a new name instead." });
            return;
        }
        if (!window.confirm("Replace " + image.name + "? The new picture shows everywhere the website uses this one.")) {
            return;
        }
        setDone(null);
        send(picked, image.name, true);
    };

    const words = search.toLowerCase().split(" ").filter((word) => word);
    const shown = (images || []).filter((image) => words.every((word) => image.name.includes(word)));

    return (
        <section className="admin-section">
            <div className="admin-section-head">
                <h2>Site Images</h2>
            </div>
            <p className="admin-hint">Pictures the website uses by name, like its logos. Upload one, give it a name, and its link is ready to copy right away. Uploading again with the same name replaces it everywhere it’s used.</p>

            <form className="si-upload" onSubmit={upload}>
                {!file && (
                    <label className="si-drop image-field-pick">
                        <b>Choose a picture</b>
                        <span>JPG, PNG, GIF, WebP or AVIF. Use a PNG for logos so the background stays see-through.</span>
                        <input type="file" accept={PHOTO_TYPES} onChange={pick} />
                    </label>
                )}
                {file && (
                    <div className="si-new">
                        <span className="si-thumb"><img src={preview} alt="" /></span>
                        <div className="si-new-fields">
                            <label className="form-field">
                                Name
                                <input type="text" value={name} onChange={(e) => { setName(e.target.value); setTaken(""); }} autoCapitalize="none" spellCheck="false" />
                                <span className="form-field-hint">Lowercase words with dashes. Start site pictures with site-, like site-logo-white.</span>
                            </label>
                            <p className="si-will-be">Saved as <code>{finalName || "…"}</code></p>
                            {taken ? (
                                <div className="si-taken">
                                    <p>There’s already a picture named <b>{finalName}</b>. Replacing it changes it everywhere the website uses it.</p>
                                    <div className="button-row">
                                        <button type="button" className="button button-solid" disabled={uploading} onClick={() => send(file, name, true)}>Replace it</button>
                                        <button type="button" className="admin-btn" onClick={() => setTaken("")}>Pick another name</button>
                                    </div>
                                </div>
                            ) : (
                                <div className="button-row">
                                    <button type="submit" className="button button-solid" disabled={uploading}>{uploading ? "Uploading..." : "Upload"}</button>
                                    <button type="button" className="admin-btn" onClick={clear}>Cancel</button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
                <FormResult type={result.type} text={result.text} />
            </form>

            {done && (
                <div className="si-done">
                    <span className="si-thumb"><img src={imageUrl(done.name) + "?v=" + version} alt="" /></span>
                    <div className="si-done-text">
                        <p><b>{done.replaced ? "Replaced " : "Uploaded "}{done.name}.</b>{done.replaced ? " Visitors may see the old one for up to an hour while their browsers catch up." : ""}</p>
                        <label className="form-field">
                            Link
                            <input type="text" readOnly value={imageUrl(done.name)} onFocus={(e) => e.target.select()} />
                        </label>
                        <div className="button-row">
                            <CopyButton text={imageUrl(done.name)} solid />
                            <CopyButton text={done.name} label="Copy name" />
                        </div>
                    </div>
                </div>
            )}

            <div className="si-list-head">
                <h3>On the server</h3>
                {images && images.length > 6 && (
                    <input type="search" className="si-search" value={search} placeholder="Find a picture" aria-label="Find a picture" onChange={(e) => setSearch(e.target.value)} />
                )}
            </div>
            {failed && <StatusMessage kind="error" title="The pictures did not load" text="Refresh the page to try again." />}
            {!images && !failed && <StatusMessage kind="loading" title="Loading..." text="Getting the pictures." />}
            {images && shown.length == 0 && <p className="admin-hint">{images.length == 0 ? "No named pictures yet." : "Nothing matches “" + search + "”."}</p>}
            {images && shown.length > 0 && (
                <ul className="si-list">
                    {shown.map((image) => (
                        <li key={image.name} className="si-item">
                            <a className="si-thumb" href={imageUrl(image.name)} target="_blank" rel="noreferrer" title="Open full size">
                                <img src={imageUrl(image.name) + "?v=" + version} alt="" loading="lazy" />
                            </a>
                            <div className="si-item-text">
                                <b>{image.name}</b>
                                <span>{sizeText(image.size)} · {dateText(image.updated)}</span>
                            </div>
                            <div className="si-item-buttons">
                                <CopyButton text={imageUrl(image.name)} />
                                <label className="admin-btn image-field-pick">
                                    Replace
                                    <input type="file" accept={extension(image.name)} onChange={(e) => replaceOne(image, e)} />
                                </label>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
};

export default SiteImagesAdmin;
