import axios from "axios";
import { useState } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import FormResult from "../form-result/FormResult";
import { authOptions } from "./auth";

// What someone sees on a tab they don't have access to: ask a super admin for it.
// props.locked is every tab they can't use, so they can ask for several at once.
const LockedSection = (props) => {
    const requested = props.me.requested || [];
    const [areas, setAreas] = useState([props.section.section]);
    const [message, setMessage] = useState("");
    const [sending, setSending] = useState(false);
    const [result, setResult] = useState({ type: "", text: "" });

    const waiting = requested.includes(props.section.section);
    const askable = props.locked.filter((section) => !requested.includes(section.section));

    const toggle = (key) => {
        setAreas(areas.includes(key) ? areas.filter((item) => item != key) : [...areas, key]);
    };

    const send = async (e) => {
        e.preventDefault();
        if (areas.length == 0) {
            setResult({ type: "error", text: "Pick at least one part of the site." });
            return;
        }
        setSending(true);
        setResult({ type: "pending", text: "Sending..." });
        try {
            const response = await axios.post(API_URL + "/api/me/request-access", { areas: areas, message: message }, authOptions(props.token));
            setResult({ type: "", text: "" });
            props.onRequested(response.data);
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "Sorry, it didn’t send. Please try again.") });
        }
        setSending(false);
    };

    return (
        <section className="admin-section locked-section">
            <svg className="locked-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
            <h2>{props.section.tab}</h2>

            {waiting ? (
                <>
                    <p className="locked-text">You asked for access{props.me.requested_at ? " on " + new Date(props.me.requested_at).toLocaleDateString("en-US", { month: "long", day: "numeric" }) : ""}. You’ll get an email when it’s approved.</p>
                    <p className="locked-small">Waiting on: {props.locked.filter((section) => requested.includes(section.section)).map((section) => section.tab).join(", ")}</p>
                </>
            ) : (
                <form className="locked-form" onSubmit={send} noValidate>
                    <p className="locked-text">You don’t have access to this part of the site yet. Ask for it here and a super admin will take a look.</p>
                    {askable.length > 1 && (
                        <div className="form-field">
                            <span>What would you like to help with?</span>
                            <div className="users-perms">
                                {askable.map((section) => (
                                    <label className="form-check" key={section.section}>
                                        <input type="checkbox" checked={areas.includes(section.section)} onChange={() => toggle(section.section)} />
                                        {section.tab}
                                    </label>
                                ))}
                            </div>
                        </div>
                    )}
                    <label className="form-field">
                        <span>Anything they should know? <span className="contact-optional">optional</span></span>
                        <textarea rows="3" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Like what you’d be updating"></textarea>
                    </label>
                    <button type="submit" className="button button-solid" disabled={sending}>Request access</button>
                    <FormResult type={result.type} text={result.text} />
                </form>
            )}
        </section>
    );
};

export default LockedSection;
