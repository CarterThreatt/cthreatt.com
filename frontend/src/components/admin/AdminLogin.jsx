import "./AdminLogin.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import FormResult from "../form-result/FormResult";
import RequestAccess from "./RequestAccess";

// Signs someone in with their email and password.
// The very first time (when the site has no admins yet) it makes the super admin instead,
// which needs the setup key (ADMIN_KEY from the server's settings).
const AdminLogin = (props) => {
    const [setupNeeded, setSetupNeeded] = useState(false);
    const [values, setValues] = useState({ key: "", name: "", email: "", password: "" });
    const [resultType, setResultType] = useState("pending");
    const [resultText, setResultText] = useState("Signing you in...");
    const [sending, setSending] = useState(true);
    // "Forgot password?" swaps the form for one that emails a reset link
    const [forgot, setForgot] = useState(false);
    const [who, setWho] = useState("");
    // "Need access?" swaps the form for the request form
    const [requesting, setRequesting] = useState(false);

    useEffect(() => {
        const checkSetup = async () => {
            try {
                const response = await axios.get(API_URL + "/api/setup");
                setSetupNeeded(response.data.needed);
                setResultType("");
                setResultText("");
            } catch (error) {
                setResultType("error");
                setResultText("The server could not be reached. Refresh the page to try again.");
            }
            setSending(false);
        };
        checkSetup();
    }, []);

    const changeValue = (e) => {
        setValues({ ...values, [e.target.name]: e.target.value });
    };

    const submitForm = async (e) => {
        e.preventDefault();

        if (values.email.trim().length == 0 || values.password.length == 0 || (setupNeeded && (values.key.trim().length == 0 || values.name.trim().length == 0))) {
            setResultType("error");
            setResultText("Fill in every box.");
            return;
        }

        setSending(true);
        setResultType("pending");
        setResultText(setupNeeded ? "Making your account..." : "Signing in...");

        try {
            const response = setupNeeded
                ? await axios.post(API_URL + "/api/setup", { key: values.key.trim(), name: values.name.trim(), email: values.email.trim(), password: values.password })
                // username goes too, so an older server (which signed in by username) still works
                : await axios.post(API_URL + "/api/login", { email: values.email.trim(), username: values.email.trim(), password: values.password });
            props.onLogin(response.data.token, response.data.user, values.password);
        } catch (error) {
            setResultType("error");
            setResultText(serverMessage(error, "The server could not be reached. Try again in a moment.").replace("The server said no: ", ""));
            setSending(false);
        }
    };

    const sendReset = async (e) => {
        e.preventDefault();
        if (who.trim().length == 0) {
            setResultType("error");
            setResultText("Type your email.");
            return;
        }
        setSending(true);
        try {
            await axios.post(API_URL + "/api/forgot", { who: who.trim() });
            setResultType("success");
            setResultText("If that email has an account, a reset link is on its way. Check your inbox (and spam).");
        } catch (error) {
            setResultType("error");
            setResultText("The server could not be reached. Try again in a moment.");
        }
        setSending(false);
    };

    if (requesting) {
        return <RequestAccess onBack={() => setRequesting(false)} />;
    }

    if (forgot) {
        return (
            <form className="admin-login" onSubmit={sendReset} noValidate>
                <h2>Forgot your password?</h2>
                <p>Type your email and we’ll send you a link to choose a new password.</p>
                <label className="form-field">
                    Email
                    <input type="email" value={who} onChange={(e) => setWho(e.target.value)} autoCapitalize="none" autoComplete="email" />
                </label>
                <button type="submit" className="button button-solid" disabled={sending}>Email Me a Link</button>
                <FormResult type={resultType} text={resultText} />
                <button type="button" className="admin-login-link" onClick={() => {
                    setForgot(false);
                    setResultType("");
                    setResultText("");
                }}>&larr; Back to sign in</button>
            </form>
        );
    }

    return (
        <form className="admin-login" onSubmit={submitForm} noValidate>
            {setupNeeded ? (
                <>
                    <h2>Set up the admin</h2>
                    <p>This site doesn’t have an admin yet. Make the super admin account. You’ll need the setup key (ADMIN_KEY in Render’s settings) this one time.</p>
                    <label className="form-field">
                        Setup key
                        <input type="password" name="key" value={values.key} onChange={changeValue} autoComplete="off" />
                    </label>
                    <label className="form-field">
                        Your name
                        <input type="text" name="name" value={values.name} onChange={changeValue} autoComplete="name" />
                    </label>
                </>
            ) : (
                <>
                    <h2>Admin sign in</h2>
                    <p>Sign in to update the website.</p>
                </>
            )}
            <label className="form-field">
                Email
                <input type="email" name="email" value={values.email} onChange={changeValue} autoComplete="email" autoCapitalize="none" />
            </label>
            <label className="form-field">
                {setupNeeded ? "Make a password (at least 8 characters)" : "Password"}
                <input type="password" name="password" value={values.password} onChange={changeValue} autoComplete={setupNeeded ? "new-password" : "current-password"} />
            </label>
            <button type="submit" className="button button-solid" disabled={sending}>{setupNeeded ? "Make My Account" : "Sign In"}</button>
            <FormResult type={resultType} text={resultText} />
            {!setupNeeded && (
                <div className="admin-login-links">
                    <button type="button" className="admin-login-link" onClick={() => {
                        setForgot(true);
                        setResultType("");
                        setResultText("");
                    }}>Forgot password?</button>
                    <button type="button" className="admin-login-link" onClick={() => setRequesting(true)}>Need access? Request it</button>
                </div>
            )}
        </form>
    );
};

export default AdminLogin;
