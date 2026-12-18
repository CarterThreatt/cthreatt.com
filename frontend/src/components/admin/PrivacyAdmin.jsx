import "./PrivacyAdmin.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import StatusMessage from "../status-message/StatusMessage";
import FormResult from "../form-result/FormResult";
import PolicyText from "../policy-text/PolicyText";
import { authOptions } from "./auth";

// The Legal page: the words of the /legal page (terms, cookies, privacy), the effective date at its top,
// and a preview of exactly how the page will look. Shown inside LegalAdmin, which needs the Legal Pages permission.
const PrivacyAdmin = (props) => {
    const [policy, setPolicy] = useState(null);
    const [saved, setSaved] = useState(null);
    const [failed, setFailed] = useState(false);
    const [saving, setSaving] = useState(false);
    const [view, setView] = useState("write");
    const [result, setResult] = useState({ type: "", text: "" });

    useEffect(() => {
        const load = async () => {
            try {
                const response = await axios.get(API_URL + "/api/settings/privacy");
                setPolicy(response.data);
                setSaved(response.data);
            } catch (error) {
                setFailed(true);
            }
        };
        load();
    }, []);

    const dirty = policy && saved && (policy.text != saved.text || policy.effective != saved.effective);

    const change = (name, value) => {
        setPolicy({ ...policy, [name]: value });
        setResult({ type: "", text: "" });
    };

    const save = async () => {
        setSaving(true);
        try {
            const response = await axios.put(API_URL + "/api/settings/privacy", { effective: policy.effective, text: policy.text }, authOptions(props.token));
            setPolicy(response.data);
            setSaved(response.data);
            setResult({ type: "success", text: "Saved. The page shows the new version now, and the website rebuilds in a couple of minutes so Google gets it too." });
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "The policy didn’t save. Please try again.") });
        }
        setSaving(false);
    };

    const startOver = async () => {
        if (!window.confirm("Replace the words in the box with the original draft? Nothing changes on the website until you press Save.")) {
            return;
        }
        try {
            const response = await axios.get(API_URL + "/api/settings/privacy/default", authOptions(props.token));
            setPolicy({ ...policy, text: response.data.text });
            setResult({ type: "success", text: "The original draft is in the box. Press Save to use it." });
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "The original draft didn’t load.") });
        }
    };

    if (failed) {
        return <section className="admin-section"><StatusMessage kind="error" title="The policy did not load" text="Refresh the page to try again." /></section>;
    }
    if (!policy) {
        return <section className="admin-section"><StatusMessage kind="loading" title="Loading..." text="Getting the policy." /></section>;
    }

    return (
        <section className="admin-section">
            <div className="admin-section-head">
                <h2>Legal Page</h2>
                <div className="button-row">
                    <Link className="button button-line" to="/legal" target="_blank">View page</Link>
                    <button type="button" className="button button-solid" disabled={saving || !dirty} onClick={save}>{saving ? "Saving..." : "Save"}</button>
                </div>
            </div>
            <p className="admin-hint">The words on the <Link to="/legal">Legal</Link> page (Equal Housing Opportunity, Terms of Use, Cookies and Privacy), linked at the bottom of every page. Update it whenever the website starts or stops using a tool that collects information (like a new form or tracker).</p>
            {!policy.saved && <p className="forms-warning">This is the original draft and it hasn’t been saved yet. Have it reviewed, set the effective date, then press Save.</p>}
            <FormResult type={result.type} text={result.text} />

            <label className="form-field privacy-date">
                Effective date
                <input type="date" value={policy.effective || ""} onChange={(e) => change("effective", e.target.value)} />
                <span className="form-field-hint">Shows at the top of the page. Change it whenever the policy changes. Leave empty to show no date.</span>
            </label>

            <div className="privacy-tabs" role="tablist">
                <button type="button" role="tab" aria-selected={view == "write"} className={view == "write" ? "active" : ""} onClick={() => setView("write")}>Write</button>
                <button type="button" role="tab" aria-selected={view == "preview"} className={view == "preview" ? "active" : ""} onClick={() => setView("preview")}>Preview</button>
            </div>

            {view == "write" ? (
                <>
                    <textarea className="privacy-box" value={policy.text} spellCheck onChange={(e) => change("text", e.target.value)}></textarea>
                    <details className="privacy-help">
                        <summary>How to format the words</summary>
                        <ul>
                            <li><code>## Heading</code> for a big heading, <code>### Heading</code> for a small one</li>
                            <li>A blank line starts a new paragraph. A single line break stays (good for an address).</li>
                            <li><code>- </code> at the start of a line for a bullet. Two spaces before the <code>- </code> puts it under the bullet above.</li>
                            <li><code>**words**</code> for bold, <code>`words`</code> for a cookie name, <code>[words](https://link)</code> for a link. Plain https:// addresses become links by themselves.</li>
                            <li>Tables: rows like <code>| Name | Set by |</code>, with a <code>|---|---|</code> row under the first one.</li>
                        </ul>
                    </details>
                </>
            ) : (
                <div className="privacy-preview"><PolicyText text={policy.text} /></div>
            )}

            {saved && saved.updated_at && <p className="admin-hint">Last saved by {saved.updated_by} on {new Date(saved.updated_at).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}.</p>}
            <div className="privacy-bottom">
                <button type="button" className="admin-btn" onClick={startOver}>Start over from the original draft</button>
                {dirty && <button type="button" className="button button-solid" disabled={saving} onClick={save}>{saving ? "Saving..." : "Save changes"}</button>}
            </div>
        </section>
    );
};

export default PrivacyAdmin;
