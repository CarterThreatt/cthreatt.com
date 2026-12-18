import "./PhotosAdmin.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { API_URL } from "../../config";
import { imageUrl } from "../../api";
import images from "../../images";
import Dialog from "../dialog/Dialog";
import StatusMessage from "../status-message/StatusMessage";
import FormResult from "../form-result/FormResult";
import FocusEditor from "./FocusEditor";
import { authOptions } from "./auth";
import { useFocus, focusKey } from "../smart-image/focus";

// the site's own photos (not logos, which are never cropped) and where each one shows
const sitePhotos = [
    { key: "portrait", label: "Carter’s photo", where: "About page" }
];

// The Photo Focus tab: every photo on the site.
// Click one to mark the part that should always show.
const PhotosAdmin = (props) => {
    const { boxes } = useFocus();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [open, setOpen] = useState(["Site photos"]);
    const [editing, setEditing] = useState(null);
    const [message, setMessage] = useState({ type: "", text: "" });

    useEffect(() => {
        const load = async () => {
            try {
                const projectList = await axios.get(API_URL + "/api/projects", authOptions(props.token));
                setProjects(projectList.data);
            } catch (error) {
                setFailed(true);
            }
            setLoading(false);
        };
        load();
    }, [props.token]);

    // a photo used in more than one place shows once
    const unique = (list) => {
        const seen = [];
        return list.filter((item) => {
            if (!item.src || seen.includes(item.src)) {
                return false;
            }
            seen.push(item.src);
            return true;
        });
    };

    const groups = [
        { label: "Site photos", photos: sitePhotos.map((photo) => ({ src: images[photo.key], label: photo.label, where: photo.where })) },
        { label: "Project pictures", photos: unique(projects.map((project) => ({ src: imageUrl(project.img_url), label: project.title, where: "Work cards and the project’s page" }))) }
    ];

    const toggle = (label) => {
        setOpen(open.includes(label) ? open.filter((item) => item != label) : [...open, label]);
    };

    const done = (text) => {
        setEditing(null);
        setMessage({ type: "success", text: text });
    };

    return (
        <section className="admin-section">
            <div className="admin-section-head">
                <h2>Photo Focus</h2>
            </div>
            <p className="admin-hint">Mark the part of each photo that should never be cut off, on any screen. Photos with a <span className="photos-check-inline">✓</span> have one. The rest are cropped from the middle. Project screenshots show from the top, so they only need a focus box if you crop them.</p>

            <FormResult type={message.type} text={message.text} />

            {loading && <StatusMessage kind="loading" title="Loading..." text="Getting every photo on the site." />}
            {failed && <StatusMessage kind="error" title="The photos did not load" text="Refresh the page to try again." />}

            {!loading && !failed && groups.map((group) => (
                <div className="admin-group" key={group.label}>
                    <div className="admin-group-head">
                        <button type="button" className="admin-group-toggle" aria-expanded={open.includes(group.label)} onClick={() => toggle(group.label)}>
                            <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2.5 7.5 6 4 9.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                            <h3>{group.label}<span>{group.photos.filter((photo) => boxes[focusKey(photo.src)]).length} of {group.photos.length} set</span></h3>
                        </button>
                    </div>
                    {open.includes(group.label) && (
                        group.photos.length == 0 ? <p className="admin-group-empty">No photos here yet.</p> : (
                            <div className="photos-grid">
                                {group.photos.map((photo) => (
                                    <button type="button" className="photos-tile" key={photo.src} onClick={() => setEditing(photo)}>
                                        <span className="photos-thumb">
                                            <img src={photo.src} alt="" loading="lazy" />
                                            {boxes[focusKey(photo.src)] && <span className="photos-check" title="Focus is set">✓</span>}
                                        </span>
                                        <b>{photo.label}</b>
                                        {photo.where && <span>{photo.where}</span>}
                                    </button>
                                ))}
                            </div>
                        )
                    )}
                </div>
            ))}

            {editing && (
                <Dialog wide eyebrow="Photo Focus" title={editing.label} closeDialog={() => setEditing(null)}>
                    <FocusEditor src={editing.src} label={editing.label} token={props.token} onDone={done} onCancel={() => setEditing(null)} />
                </Dialog>
            )}
        </section>
    );
};

export default PhotosAdmin;
