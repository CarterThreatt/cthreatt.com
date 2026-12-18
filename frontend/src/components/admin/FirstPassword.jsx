import "./AdminLogin.css";
import axios from "axios";
import { useState } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import FormResult from "../form-result/FormResult";
import { authOptions } from "./auth";

// Shown instead of the admin tabs when someone signed in with a temporary password
// (one a super admin set for them). They choose their own before they can change anything.
// currentPassword is the temporary one they just typed, so they don't have to type it again
// (after a refresh it isn't known, so the box shows).
const FirstPassword = (props) => {
    const [values, setValues] = useState({ current: props.currentPassword || "", password: "", again: "" });
    const [result, setResult] = useState({ type: "", text: "" });
    const [sending, setSending] = useState(false);

    const change = (e) => {
        setValues({ ...values, [e.target.name]: e.target.value });
    };

    const submit = async (e) => {
        e.preventDefault();
        if (values.password.length < 8) {
            setResult({ type: "error", text: "The new password needs at least 8 characters." });
            return;
        }
        if (values.password != values.again) {
            setResult({ type: "error", text: "The two passwords don’t match." });
            return;
        }
        if (values.password == values.current) {
            setResult({ type: "error", text: "Choose a password that’s different from the temporary one." });
            return;
        }
        setSending(true);
        setResult({ type: "pending", text: "Saving..." });
        try {
            const response = await axios.put(API_URL + "/api/me/password", { current: values.current, password: values.password }, authOptions(props.token));
            props.onDone(response.data);
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "Sorry, it could not be saved. Please try again.").replace("The server said no: ", "") });
            setSending(false);
        }
    };

    return (
        <form className="admin-login" onSubmit={submit} noValidate>
            <h2>Choose your password</h2>
            <p>Welcome, {props.name.split(" ")[0]}! You signed in with a temporary password. Choose your own to keep going.</p>
            {!props.currentPassword && (
                <label className="form-field">
                    Temporary password
                    <input type="password" name="current" value={values.current} onChange={change} autoComplete="current-password" />
                </label>
            )}
            <label className="form-field">
                New password
                <input type="password" name="password" value={values.password} onChange={change} autoComplete="new-password" />
                <span className="form-field-hint">At least 8 characters</span>
            </label>
            <label className="form-field">
                New password again
                <input type="password" name="again" value={values.again} onChange={change} autoComplete="new-password" />
            </label>
            <button type="submit" className="button button-solid" disabled={sending}>Save and Continue</button>
            <FormResult type={result.type} text={result.text} />
            <button type="button" className="admin-login-link" onClick={props.onSignOut}>Sign out</button>
        </form>
    );
};

export default FirstPassword;
