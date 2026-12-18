import axios from "axios";
import { useState } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import FormResult from "../form-result/FormResult";
import { authOptions } from "./auth";

// lets whoever is signed in change their own password
const ChangePassword = (props) => {
    const [values, setValues] = useState({ current: "", password: "", again: "" });
    const [sending, setSending] = useState(false);
    const [result, setResult] = useState({ type: "", text: "" });

    const changeValue = (e) => {
        setValues({ ...values, [e.target.name]: e.target.value });
    };

    const submitForm = async (e) => {
        e.preventDefault();
        if (values.password.length < 8) {
            setResult({ type: "error", text: "The new password needs at least 8 characters." });
            return;
        }
        if (values.password != values.again) {
            setResult({ type: "error", text: "The two new passwords don’t match." });
            return;
        }
        setSending(true);
        setResult({ type: "pending", text: "Saving..." });
        try {
            await axios.put(API_URL + "/api/me/password", { current: values.current, password: values.password }, authOptions(props.token));
            setResult({ type: "success", text: "Your password is changed." });
            setValues({ current: "", password: "", again: "" });
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "Sorry, it could not be changed. Please try again.") });
        }
        setSending(false);
    };

    return (
        <form className="item-form" onSubmit={submitForm} noValidate>
            <label className="form-field">
                Current password
                <input type="password" name="current" value={values.current} onChange={changeValue} autoComplete="current-password" />
            </label>
            <label className="form-field">
                New password
                <input type="password" name="password" value={values.password} onChange={changeValue} autoComplete="new-password" />
                <span className="form-field-hint">At least 8 characters</span>
            </label>
            <label className="form-field">
                New password again
                <input type="password" name="again" value={values.again} onChange={changeValue} autoComplete="new-password" />
            </label>
            <div className="item-form-actions">
                <button type="submit" className="button button-solid" disabled={sending}>Change Password</button>
                <button type="button" className="button button-line" onClick={props.onClose}>Close</button>
            </div>
            <FormResult type={result.type} text={result.text} />
        </form>
    );
};

export default ChangePassword;
