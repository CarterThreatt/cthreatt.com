import "./FormsAdmin.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import StatusMessage from "../status-message/StatusMessage";
import FormResult from "../form-result/FormResult";
import { formNames } from "./FormsAdmin";
import { authOptions } from "./auth";

// The Form Settings tab: where each website form sends, and the confirmation email the person gets back.
// It has its own permission (Form Settings), separate from reading messages, since changing
// "Send it to" decides who receives everyone's messages.
const FormSettingsAdmin = (props) => {
    const [settings, setSettings] = useState(null);
    const [mailReady, setMailReady] = useState(true);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const load = async () => {
            try {
                const response = await axios.get(API_URL + "/api/settings/forms", authOptions(props.token));
                setSettings(response.data.forms);
                setMailReady(response.data.mailReady);
            } catch (error) {
                setFailed(true);
            }
        };
        load();
    }, [props.token]);

    return (
        <section className="admin-section">
            <div className="admin-section-head">
                <h2>Form Settings</h2>
            </div>
            <p className="admin-hint">Where each form sends, and the email people get back. Click one to change it.</p>
            {settings && !mailReady && <p className="forms-warning">Email isn’t set up on the server yet, so form messages are only saved on the Messages tab. Add MAIL_USER and MAIL_PASS in Render to have them emailed too.</p>}
            {failed && <StatusMessage kind="error" title="The form settings did not load" text="Refresh the page to try again." />}
            {!settings && !failed && <StatusMessage kind="loading" title="Loading..." text="Getting the form settings." />}
            {settings && (
                <div className="forms-settings">
                    {Object.keys(formNames).map((form) => (
                        <FormSettings key={form} form={form} values={settings[form]} token={props.token} onSaved={(saved) => setSettings({ ...settings, [form]: saved })} />
                    ))}
                </div>
            )}
        </section>
    );
};

// where one form sends, and the confirmation email the person gets back
const FormSettings = (props) => {
    const [values, setValues] = useState(props.values);
    const [result, setResult] = useState({ type: "", text: "" });
    const [saving, setSaving] = useState(false);
    // closed until clicked, so all the forms fit on the screen
    const [open, setOpen] = useState(false);

    const change = (e) => {
        const value = e.target.type == "checkbox" ? e.target.checked : e.target.value;
        setValues({ ...values, [e.target.name]: value });
    };

    const save = async (e) => {
        e.preventDefault();
        setSaving(true);
        setResult({ type: "pending", text: "Saving..." });
        try {
            const response = await axios.put(API_URL + "/api/settings/forms/" + props.form, values, authOptions(props.token));
            setValues(response.data);
            props.onSaved(response.data);
            setResult({ type: "success", text: "Saved." });
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "Sorry, it could not be saved.") });
        }
        setSaving(false);
    };

    return (
        <form className={open ? "forms-setting is-open" : "forms-setting"} onSubmit={save} noValidate>
            <button type="button" className="forms-setting-head" aria-expanded={open} onClick={() => setOpen(!open)}>
                <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2.5 7.5 6 4 9.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                <h3>{formNames[props.form]}</h3>
                <span>Sends to {values.to || "no one yet"}{values.confirm ? " · confirmation on" : ""}</span>
            </button>
            {open && (
            <>
            <label className="form-field">
                Send it to
                <input type="text" name="to" value={values.to} onChange={change} autoCapitalize="none" />
                <span className="form-field-hint">One or more emails, separated by commas. Replying to the email answers the person who filled out the form.</span>
            </label>
            <label className="form-check">
                <input type="checkbox" name="confirm" checked={values.confirm} onChange={change} />
                Send them a confirmation email
            </label>
            {values.confirm && (
                <div className="forms-confirm">
                    <label className="form-field">
                        Subject
                        <input type="text" name="subject" value={values.subject} onChange={change} />
                    </label>
                    <label className="form-field">
                        Heading
                        <input type="text" name="heading" value={values.heading} onChange={change} />
                    </label>
                    <label className="form-field">
                        Message
                        <textarea name="body" rows="5" value={values.body} onChange={change}></textarea>
                        <span className="form-field-hint">Type {"{name}"} anywhere to use their first name. Leave a blank line between paragraphs.</span>
                    </label>
                    <div className="forms-preview" aria-label="Preview">
                        <p className="forms-preview-label">Preview</p>
                        <div className="forms-preview-card">
                            <p className="forms-preview-band">cthreatt.</p>
                            <h4>{values.heading.replace(/\{name\}/g, "Jessica")}</h4>
                            {values.body.split(/\n\s*\n/).filter((part) => part.trim()).map((part, index) => (
                                <p key={index}>{part.replace(/\{name\}/g, "Jessica")}</p>
                            ))}
                        </div>
                    </div>
                </div>
            )}
            <div className="hva-actions">
                <button type="submit" className="button button-solid" disabled={saving}>Save {formNames[props.form]}</button>
                <FormResult type={result.type} text={result.text} />
            </div>
            </>
            )}
        </form>
    );
};

export default FormSettingsAdmin;
