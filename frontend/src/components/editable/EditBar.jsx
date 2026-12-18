import "./Editable.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import { authOptions } from "../admin/auth";
import { useContent } from "./content";

// The bar at the bottom of the page for admins who can change page text and photos.
// "Edit this page" outlines everything that can change. Click text to type, click a photo to replace it.
const EditBar = (props) => {
    const { pending, editing } = useContent();
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const count = Object.keys(pending).length;

    // closing or refreshing the tab with unsaved changes asks first
    useEffect(() => {
        if (count == 0) {
            return;
        }
        const warn = (e) => {
            e.preventDefault();
            e.returnValue = "";
        };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [count]);

    // clicking a link to another page with unsaved changes asks first too
    useEffect(() => {
        if (!editing) {
            return;
        }
        const leaving = (e) => {
            const link = e.target.closest("a[href]");
            // clicking into text or a photo that's being edited never follows a link around it
            if (e.target.closest(".editable") || e.target.closest(".editable-photo") || e.target.closest(".photo-controls")) {
                if (link) {
                    e.preventDefault();
                }
                return;
            }
            if (!link || link.closest(".editable") || link.closest(".edit-bar")) {
                if (link && link.closest(".editable")) {
                    // links inside text being edited don't go anywhere
                    e.preventDefault();
                }
                return;
            }
            if (count > 0 && !window.confirm("You have changes that aren’t saved. Leave without saving them?")) {
                e.preventDefault();
                e.stopPropagation();
                return;
            }
            props.onStop();
        };
        document.addEventListener("click", leaving, true);
        return () => document.removeEventListener("click", leaving, true);
    }, [editing, count, props]);

    const save = async () => {
        setSaving(true);
        setError("");
        try {
            const response = await axios.put(API_URL + "/api/content", { changes: pending }, authOptions(props.token));
            props.onSaved(response.data);
        } catch (failed) {
            setError(serverMessage(failed, "It didn’t save. Please try again."));
        }
        setSaving(false);
    };

    const cancel = () => {
        if (count > 0 && !window.confirm("Throw away the changes you made?")) {
            return;
        }
        props.onStop();
    };

    // formatting buttons work on the words selected in a paragraph
    const format = (command) => (e) => {
        e.preventDefault();
        if (command == "createLink") {
            const address = window.prompt("Link to (a web address, or a page like /work):", "https://");
            if (address && address != "https://") {
                document.execCommand("createLink", false, address);
            }
            return;
        }
        document.execCommand(command);
    };

    if (!editing) {
        return (
            <div className="edit-bar edit-bar-closed">
                <button type="button" className="edit-bar-start" onClick={props.onStart}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z M13.5 6.5l4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
                    Edit this page
                </button>
            </div>
        );
    }

    return (
        <div className="edit-bar">
            <div className="edit-bar-inner">
                <p className="edit-bar-help">Click outlined text to type, or a photo to move or replace it.</p>
                <div className="edit-bar-format" aria-label="Formatting">
                    <button type="button" title="Bold" onMouseDown={format("bold")}><b>B</b></button>
                    <button type="button" title="Italics" onMouseDown={format("italic")}><i>I</i></button>
                    <button type="button" title="Link" onMouseDown={format("createLink")}>Link</button>
                    <button type="button" title="Bulleted list" onMouseDown={format("insertUnorderedList")}>• List</button>
                </div>
                <div className="edit-bar-actions">
                    {error && <span className="edit-bar-error">{error}</span>}
                    <button type="button" className="edit-bar-cancel" onClick={cancel}>{count > 0 ? "Cancel" : "Done"}</button>
                    <button type="button" className="edit-bar-save" disabled={count == 0 || saving} onClick={save}>
                        {saving ? "Saving..." : count > 0 ? "Save " + count + (count == 1 ? " change" : " changes") : "Saved"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default EditBar;
