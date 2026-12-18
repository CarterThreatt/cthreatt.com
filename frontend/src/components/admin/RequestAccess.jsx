import axios from "axios";
import { useState, useEffect } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import FormResult from "../form-result/FormResult";

// "Need access?" on the sign in page: someone asks for an admin account.
// It goes to the addresses set on the admin page's Forms tab, and shows up there with an Invite button.
const RequestAccess = (props) => {
    const [sections, setSections] = useState({});
    const [values, setValues] = useState({ name: "", email: "", areas: [], message: "", website: "" });
    const [result, setResult] = useState({ type: "", text: "" });
    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState(false);

    useEffect(() => {
        const load = async () => {
            try {
                const response = await axios.get(API_URL + "/api/sections");
                setSections(response.data);
            } catch (error) {
                // the checkboxes just don't show
            }
        };
        load();
    }, []);

    const change = (e) => {
        setValues({ ...values, [e.target.name]: e.target.value });
    };

    const toggle = (key) => {
        setValues({ ...values, areas: values.areas.includes(key) ? values.areas.filter((item) => item != key) : [...values.areas, key] });
    };

    const submit = async (e) => {
        e.preventDefault();
        if (values.name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
            setResult({ type: "error", text: "Please fill in your name and email." });
            return;
        }
        setSending(true);
        setResult({ type: "pending", text: "Sending..." });
        try {
            await axios.post(API_URL + "/api/forms/access", values);
            setSent(true);
            setResult({ type: "", text: "" });
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "Sorry, it didn’t send. Please try again in a moment.").replace("The server said no: ", "") });
        }
        setSending(false);
    };

    if (sent) {
        return (
            <div className="admin-login">
                <h2>Request sent</h2>
                <p>Thanks, {values.name.trim().split(" ")[0]}. Once it’s approved, you’ll get an email at <b>{values.email.trim()}</b> to set up your account.</p>
                <button type="button" className="admin-login-link" onClick={props.onBack}>&larr; Back to sign in</button>
            </div>
        );
    }

    return (
        <form className="admin-login" onSubmit={submit} noValidate>
            <h2>Request access</h2>
            <p>Help keep the cthreatt.com website up to date? Tell us who you are and what you’d like to help with.</p>
            <label className="form-field">
                Your name
                <input type="text" name="name" value={values.name} onChange={change} autoComplete="name" />
            </label>
            <label className="form-field">
                Your email
                <input type="email" name="email" value={values.email} onChange={change} autoComplete="email" autoCapitalize="none" />
            </label>
            {Object.keys(sections).length > 0 && (
                <div className="form-field">
                    <span>What would you like to update? <span className="contact-optional">optional</span></span>
                    <div className="users-perms">
                        {Object.keys(sections).map((key) => (
                            <label className="form-check" key={key}>
                                <input type="checkbox" checked={values.areas.includes(key)} onChange={() => toggle(key)} />
                                {sections[key]}
                            </label>
                        ))}
                    </div>
                </div>
            )}
            <label className="form-field">
                <span>Anything else? <span className="contact-optional">optional</span></span>
                <textarea name="message" rows="3" value={values.message} onChange={change}></textarea>
            </label>
            <input className="contact-trap" type="text" name="website" value={values.website} onChange={change} tabIndex="-1" autoComplete="off" aria-hidden="true" />
            <button type="submit" className="button button-solid" disabled={sending}>Send Request</button>
            <FormResult type={result.type} text={result.text} />
            <button type="button" className="admin-login-link" onClick={props.onBack}>&larr; Back to sign in</button>
        </form>
    );
};

export default RequestAccess;
