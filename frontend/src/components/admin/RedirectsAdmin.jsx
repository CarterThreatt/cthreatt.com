import "./RedirectsAdmin.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import Dialog from "../dialog/Dialog";
import StatusMessage from "../status-message/StatusMessage";
import FormResult from "../form-result/FormResult";
import { authOptions } from "./auth";

// the pages on this site, to pick where a redirect goes
const sitePages = [
    ["/", "Home"], ["/work", "Work"], ["/services", "Services"], ["/pricing", "Pricing"], ["/process", "Process"],
    ["/about", "About"], ["/start", "Start a Project"], ["/legal", "Legal"]
];

const outside = (to) => /^https?:\/\//i.test(to);

const when = (time) => (time ? new Date(time).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "");

// The Redirects tab: send old addresses (like links to the old WordPress site) somewhere that works,
// and see the addresses people tried that don't exist.
const RedirectsAdmin = (props) => {
    const [redirects, setRedirects] = useState([]);
    const [missing, setMissing] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [editing, setEditing] = useState(null);
    const [confirmId, setConfirmId] = useState("");
    const [message, setMessage] = useState({ type: "", text: "" });

    const load = async () => {
        try {
            const [list, tried] = await Promise.all([
                axios.get(API_URL + "/api/redirects"),
                axios.get(API_URL + "/api/missing", authOptions(props.token))
            ]);
            setRedirects(list.data);
            setMissing(tried.data);
        } catch (error) {
            setFailed(true);
        }
        setLoading(false);
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.token]);

    const saved = (item, isNew) => {
        setEditing(null);
        setMessage({ type: "success", text: (isNew ? "Added. " : "Saved. ") + item.from + " now goes to " + item.to + ". It works right away, and the site rebuilds in a couple of minutes so Google sees it too." });
        load();
    };

    const remove = async (item) => {
        try {
            await axios.delete(API_URL + "/api/redirects/" + item._id, authOptions(props.token));
            setMessage({ type: "success", text: "Deleted the redirect from " + item.from + "." });
            load();
        } catch (error) {
            setMessage({ type: "error", text: serverMessage(error, "Sorry, it couldn’t be deleted.") });
        }
        setConfirmId("");
    };

    const dismiss = async (item) => {
        setMissing(missing.filter((old) => old._id != item._id));
        try {
            await axios.delete(API_URL + "/api/missing/" + item._id, authOptions(props.token));
        } catch (error) {
            load();
        }
    };

    return (
        <section className="admin-section">
            <div className="admin-section-head">
                <h2>Redirects</h2>
                <div className="button-row">
                    <button type="button" className="button button-solid" onClick={() => setEditing({ from: "", to: "", prefix: false, note: "" })}>Add a redirect</button>
                </div>
            </div>
            <p className="admin-hint">Send an old address on this website to a page that works, here or on another website. Handy for links from the old website that people saved, shared, or that Google still shows.</p>

            <FormResult type={message.type} text={message.text} />
            {loading && <StatusMessage kind="loading" title="Loading..." text="Getting the redirects." />}
            {failed && <StatusMessage kind="error" title="The redirects did not load" text="Refresh the page to try again." />}

            {!loading && !failed && (
                <>
                    {missing.length > 0 && (
                        <div className="rd-missing">
                            <h3>Addresses people tried that don’t exist</h3>
                            <p className="admin-hint">Each time someone lands on a “page not found,” it shows up here. Redirect the ones that should go somewhere, and dismiss the rest.</p>
                            <ul className="rd-list">
                                {missing.map((item) => (
                                    <li key={item._id}>
                                        <div className="rd-text">
                                            <code>{item.path}</code>
                                            <span>{item.count} {item.count == 1 ? "time" : "times"} · last {when(item.last_seen)}{item.referrer ? " · came from " + item.referrer : ""}</span>
                                        </div>
                                        <div className="admin-item-buttons">
                                            <button type="button" className="admin-btn admin-btn-photos" onClick={() => setEditing({ from: item.path, to: "", prefix: false, note: "" })}>Redirect this</button>
                                            <button type="button" className="admin-btn" onClick={() => dismiss(item)}>Dismiss</button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <h3 className="rd-title">Your redirects</h3>
                    {redirects.length == 0 && <p className="no-results">No redirects yet.</p>}
                    {redirects.length > 0 && (
                        <ul className="rd-list">
                            {redirects.map((item) => (
                                <li key={item._id}>
                                    <div className="rd-text">
                                        <span className="rd-route">
                                            <code>{item.from}{item.prefix ? "/…" : ""}</code>
                                            <span className="rd-arrow">&rarr;</span>
                                            <code>{item.to}{item.prefix && !outside(item.to) ? "" : ""}</code>
                                            <span className={outside(item.to) ? "rd-badge is-out" : "rd-badge"}>{outside(item.to) ? "Another website" : "This website"}</span>
                                        </span>
                                        <span>
                                            {item.hits ? "Used " + item.hits + (item.hits == 1 ? " time" : " times") + " · last " + when(item.last_used) : "Not used yet"}
                                            {item.note ? " · " + item.note : ""}
                                        </span>
                                    </div>
                                    {confirmId == item._id ? (
                                        <div className="admin-item-buttons">
                                            <span className="admin-sure">Delete for good?</span>
                                            <button type="button" className="admin-btn admin-btn-danger" onClick={() => remove(item)}>Yes, delete</button>
                                            <button type="button" className="admin-btn" onClick={() => setConfirmId("")}>No</button>
                                        </div>
                                    ) : (
                                        <div className="admin-item-buttons">
                                            <a className="admin-btn" href={item.from} target="_blank" rel="noreferrer">Test</a>
                                            <button type="button" className="admin-btn" onClick={() => setEditing(item)}>Edit</button>
                                            <button type="button" className="admin-btn" onClick={() => setConfirmId(item._id)}>Delete</button>
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </>
            )}

            {editing && (
                <Dialog eyebrow="Redirects" title={editing._id ? "Edit redirect" : "Add a redirect"} closeDialog={() => setEditing(null)}>
                    <RedirectForm item={editing} token={props.token} onSaved={saved} onCancel={() => setEditing(null)} />
                </Dialog>
            )}
        </section>
    );
};

const RedirectForm = (props) => {
    const [values, setValues] = useState({ from: props.item.from, to: props.item.to, prefix: props.item.prefix == true, note: props.item.note || "" });
    const [kind, setKind] = useState(outside(props.item.to) ? "outside" : "inside");
    const [result, setResult] = useState({ type: "", text: "" });
    const [saving, setSaving] = useState(false);

    const change = (e) => {
        setValues({ ...values, [e.target.name]: e.target.type == "checkbox" ? e.target.checked : e.target.value });
    };

    const from = values.from.trim().replace(/^https?:\/\/[^/]+/i, "");
    const replacesPage = sitePages.some(([route]) => route != "/" && route == from.toLowerCase().replace(/\/+$/, ""));

    const submit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setResult({ type: "pending", text: "Saving..." });
        try {
            const response = props.item._id
                ? await axios.put(API_URL + "/api/redirects/" + props.item._id, values, authOptions(props.token))
                : await axios.post(API_URL + "/api/redirects", values, authOptions(props.token));
            props.onSaved(response.data, !props.item._id);
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "Sorry, it couldn’t be saved.") });
        }
        setSaving(false);
    };

    return (
        <form className="item-form" onSubmit={submit} noValidate>
            <label className="form-field">
                Old address
                <input type="text" name="from" value={values.from} onChange={change} placeholder="/come-fly-with-me-2025" autoCapitalize="none" />
                <span className="form-field-hint">The part after cthreatt.com, like /old-page. You can also paste the whole link.</span>
            </label>
            {replacesPage && <p className="forms-warning">{from} is a page on the website now. A redirect will send people away from it.</p>}
            <label className="form-check">
                <input type="checkbox" name="prefix" checked={values.prefix} onChange={change} />
                Also redirect everything under it (like {from || "/2024"}/anything)
            </label>

            <div className="form-field">
                <span>Send people to</span>
                <div className="sa-years rd-kind">
                    <button type="button" className={kind == "inside" ? "admin-tab active" : "admin-tab"} onClick={() => { setKind("inside"); setValues({ ...values, to: "" }); }}>A page on this website</button>
                    <button type="button" className={kind == "outside" ? "admin-tab active" : "admin-tab"} onClick={() => { setKind("outside"); setValues({ ...values, to: "https://" }); }}>Another website</button>
                </div>
            </div>
            {kind == "inside" ? (
                <label className="form-field">
                    Page
                    <input type="text" name="to" value={values.to} onChange={change} list="rd-pages" placeholder="Pick a page or type an address like /work" autoCapitalize="none" />
                    <datalist id="rd-pages">
                        {sitePages.map(([route, name]) => <option key={route} value={route}>{name}</option>)}
                    </datalist>
                    <span className="form-field-hint">A project’s address works too, like /work/ellis-thomas-properties.</span>
                </label>
            ) : (
                <label className="form-field">
                    Link
                    <input type="url" name="to" value={values.to} onChange={change} placeholder="https://..." autoCapitalize="none" />
                </label>
            )}
            <label className="form-field">
                <span>Note <span className="contact-optional">optional</span></span>
                <input type="text" name="note" value={values.note} onChange={change} placeholder="Like: old Squarespace page" />
            </label>
            <FormResult type={result.type} text={result.text} />
            <div className="item-form-actions">
                <button type="submit" className="button button-solid" disabled={saving}>{props.item._id ? "Save" : "Add redirect"}</button>
                <button type="button" className="button button-line" onClick={props.onCancel}>Cancel</button>
            </div>
        </form>
    );
};

export default RedirectsAdmin;
