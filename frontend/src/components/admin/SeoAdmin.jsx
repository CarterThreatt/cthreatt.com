import "./SeoAdmin.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { API_URL } from "../../config";
import { imageUrl, serverMessage } from "../../api";
import StatusMessage from "../status-message/StatusMessage";
import FormResult from "../form-result/FormResult";
import { authOptions } from "./auth";

// Google cuts titles off around 60 characters and descriptions around 160
const TITLE_MAX = 60;
const DESCRIPTION_MAX = 160;

const counter = (text, max) => (
    <span className={text.length > max ? "seo-count is-long" : "seo-count"}>{text.length}/{max}</span>
);

// The SEO tab: how each page shows up in Google and in shared links.
// Saving asks Render to rebuild the site so Google and link previews get the changes too.
const SeoAdmin = (props) => {
    const [seo, setSeo] = useState(null);
    const [hook, setHook] = useState(true);
    const [failed, setFailed] = useState(false);
    const [open, setOpen] = useState("");
    const [saving, setSaving] = useState(false);
    const [dirty, setDirty] = useState(false);
    const [result, setResult] = useState({ type: "", text: "" });

    useEffect(() => {
        const load = async () => {
            try {
                const [settings, status] = await Promise.all([
                    axios.get(API_URL + "/api/seo"),
                    axios.get(API_URL + "/api/seo/status", authOptions(props.token))
                ]);
                setSeo(settings.data);
                setHook(status.data.hook);
            } catch (error) {
                setFailed(true);
            }
        };
        load();
    }, [props.token]);

    const changeSite = (name, value) => {
        setSeo({ ...seo, site: { ...seo.site, [name]: value } });
        setDirty(true);
    };

    const changePage = (route, name, value) => {
        setSeo({ ...seo, pages: seo.pages.map((page) => (page.path == route ? { ...page, [name]: value } : page)) });
        setDirty(true);
    };

    const upload = async (file, done) => {
        const formData = new FormData();
        formData.append("image", file);
        try {
            const response = await axios.post(API_URL + "/api/seo/upload", formData, authOptions(props.token));
            done(response.data.file);
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "The picture did not upload. Please try again.") });
        }
    };

    const save = async () => {
        setSaving(true);
        setResult({ type: "pending", text: "Saving..." });
        try {
            const response = await axios.put(API_URL + "/api/seo", seo, authOptions(props.token));
            setSeo({ site: response.data.site, pages: response.data.pages });
            setDirty(false);
            setResult({
                type: "success",
                text: response.data.rebuilding
                    ? "Saved. The site is rebuilding, and Google and link previews will see the changes in about 2 minutes."
                    : "Saved. Visitors see it now. Google and link previews get it the next time the site is rebuilt (add the Deploy Hook in Render to make that automatic)."
            });
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "Sorry, it could not be saved.") });
        }
        setSaving(false);
    };

    const rebuild = async () => {
        try {
            await axios.post(API_URL + "/api/seo/rebuild", {}, authOptions(props.token));
            setResult({ type: "success", text: "The site is rebuilding. It takes about 2 minutes." });
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "The rebuild couldn’t start.") });
        }
    };

    if (failed) {
        return <StatusMessage kind="error" title="The SEO settings did not load" text="Refresh the page to try again." />;
    }
    if (!seo) {
        return <StatusMessage kind="loading" title="Loading..." text="Getting the SEO settings." />;
    }

    const domain = seo.site.url.replace(/^https?:\/\//, "");
    const fullTitle = (page) => (page.path == "/" ? (page.title || seo.site.name) : (page.title || page.name) + " | " + seo.site.name);

    return (
        <section className="admin-section">
            <div className="admin-section-head">
                <h2>SEO</h2>
                <div className="button-row">
                    {hook && <button type="button" className="button button-line" onClick={rebuild}>Rebuild site now</button>}
                    <button type="button" className="button button-solid" disabled={saving || !dirty} onClick={save}>{saving ? "Saving..." : "Save"}</button>
                </div>
            </div>
            <p className="admin-hint">How each page shows up in Google search results and when someone texts or posts a link to it.</p>
            {!hook && <p className="forms-warning">The site can’t rebuild itself yet. In Render, copy the static site’s Deploy Hook (Settings → Deploy Hook) into the server’s Environment as SITE_DEPLOY_HOOK.</p>}
            <FormResult type={result.type} text={result.text} />

            <div className="seo-site">
                <h3>Whole site</h3>
                <div className="seo-site-grid">
                    <label className="form-field">
                        Website address
                        <input type="url" value={seo.site.url} onChange={(e) => changeSite("url", e.target.value)} />
                        <span className="form-field-hint">The address Google should use, like https://cthreatt.com</span>
                    </label>
                    <label className="form-field">
                        Name at the end of every title
                        <input type="text" value={seo.site.name} onChange={(e) => changeSite("name", e.target.value)} />
                    </label>
                    <label className="form-field seo-wide">
                        Description when a page doesn’t have its own {counter(seo.site.description, DESCRIPTION_MAX)}
                        <textarea rows="2" value={seo.site.description} onChange={(e) => changeSite("description", e.target.value)}></textarea>
                    </label>
                    <PicturePicker label="Share picture when a page doesn’t have its own" value={seo.site.image} onUpload={upload} onChange={(value) => changeSite("image", value)} />
                    <label className="form-field">
                        Google Search Console verification
                        <input type="text" value={seo.site.google} onChange={(e) => changeSite("google", e.target.value)} placeholder="Paste the code or the whole <meta> tag" />
                        <span className="form-field-hint">From Search Console’s “HTML tag” option. It goes on the homepage.</span>
                    </label>
                    <label className="form-field">
                        Google Analytics Measurement ID
                        <input type="text" value={seo.site.analytics || ""} onChange={(e) => changeSite("analytics", e.target.value)} placeholder="G-ABC123" autoCapitalize="characters" />
                        <span className="form-field-hint">In Google Analytics: Admin → Data streams → your website. Leave empty to turn tracking off. Visitors are counted right away; admins are never counted.</span>
                    </label>
                </div>
            </div>

            <h3 className="seo-pages-title">Pages</h3>
            {seo.pages.map((page) => (
                <div className={open == page.path ? "seo-page is-open" : "seo-page"} key={page.path}>
                    <button type="button" className="seo-page-head" aria-expanded={open == page.path} onClick={() => setOpen(open == page.path ? "" : page.path)}>
                        <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2.5 7.5 6 4 9.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        <span className="seo-page-name"><b>{page.name}</b><span>{page.path}</span></span>
                        {page.hidden && <span className="admin-star admin-star-quiet">Hidden from Google</span>}
                        <span className="seo-page-title">{fullTitle(page)}</span>
                    </button>
                    {open == page.path && (
                        <div className="seo-page-body">
                            <div className="seo-page-fields">
                                <label className="form-field">
                                    Title {counter(fullTitle(page), TITLE_MAX)}
                                    <input type="text" value={page.title} onChange={(e) => changePage(page.path, "title", e.target.value)} />
                                    {page.path != "/" && <span className="form-field-hint">“ | {seo.site.name}” is added to the end.</span>}
                                </label>
                                <label className="form-field">
                                    Description {counter(page.description, DESCRIPTION_MAX)}
                                    <textarea rows="3" value={page.description} onChange={(e) => changePage(page.path, "description", e.target.value)}></textarea>
                                    <span className="form-field-hint">One or two sentences that make someone want to click. Mention South Carolina or the kind of work where it fits.</span>
                                </label>
                                <PicturePicker label="Share picture" value={page.image} fallback={seo.site.image} onUpload={upload} onChange={(value) => changePage(page.path, "image", value)} />
                                <label className="form-check">
                                    <input type="checkbox" checked={page.hidden} onChange={(e) => changePage(page.path, "hidden", e.target.checked)} />
                                    Hide this page from Google
                                </label>
                            </div>

                            <div className="seo-previews">
                                <p className="seo-preview-label">In Google</p>
                                <div className="seo-google">
                                    <span className="seo-google-url">{domain}{page.path == "/" ? "" : " › " + page.path.slice(1).replace(/\//g, " › ")}</span>
                                    <span className="seo-google-title">{fullTitle(page).length > TITLE_MAX ? fullTitle(page).slice(0, TITLE_MAX - 1) + "…" : fullTitle(page)}</span>
                                    <span className="seo-google-text">{(page.description || seo.site.description).length > DESCRIPTION_MAX ? (page.description || seo.site.description).slice(0, DESCRIPTION_MAX - 1) + "…" : (page.description || seo.site.description)}</span>
                                </div>
                                <p className="seo-preview-label">As a shared link</p>
                                <div className="seo-card">
                                    <img src={imageUrl(page.image || seo.site.image)} alt="" />
                                    <span className="seo-card-domain">{domain}</span>
                                    <span className="seo-card-title">{fullTitle(page)}</span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            ))}
            <p className="admin-hint seo-note">Each project’s page uses its own name, summary and picture automatically, and is added to Google’s list of pages (the sitemap) by itself.</p>

            {dirty && (
                <div className="sa-bottom">
                    <button type="button" className="button button-solid" disabled={saving} onClick={save}>{saving ? "Saving..." : "Save changes"}</button>
                </div>
            )}
        </section>
    );
};

// a share picture: shows the current one, with buttons to replace or remove it
const PicturePicker = (props) => {
    const [uploading, setUploading] = useState(false);
    const shown = props.value || props.fallback;

    const pick = (e) => {
        const file = e.target.files[0];
        e.target.value = "";
        if (!file) {
            return;
        }
        setUploading(true);
        props.onUpload(file, (name) => {
            props.onChange(name);
            setUploading(false);
        });
    };

    return (
        <div className="form-field seo-picture">
            <span>{props.label}</span>
            <div className="seo-picture-row">
                <span className="seo-picture-preview">{shown ? <img src={imageUrl(shown)} alt="" /> : "None"}</span>
                <div className="image-field-buttons">
                    <label className="admin-btn image-field-pick">
                        {uploading ? "Uploading..." : "Choose a picture"}
                        <input type="file" accept=".jpg,.jpeg,.png,.gif,.webp,.avif" onChange={pick} />
                    </label>
                    {props.value && props.fallback && <button type="button" className="admin-btn" onClick={() => props.onChange("")}>Use the site’s picture</button>}
                    <span className="form-field-hint">Wide pictures work best (about 1200 × 630).{!props.value && props.fallback ? " Using the site’s picture." : ""}</span>
                </div>
            </div>
        </div>
    );
};

export default SeoAdmin;
