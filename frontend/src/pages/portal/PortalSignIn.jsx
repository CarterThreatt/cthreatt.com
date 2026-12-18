import axios from "axios";
import { useState } from "react";
import { Link } from "react-router-dom";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import FormResult from "../../components/form-result/FormResult";
import Mark from "../../components/brand/Mark";
import site from "../../site";

// Step 1: their email. Step 2: the 6 digit code from the email (or they press the email's button instead).
const PortalSignIn = (props) => {
    const [email, setEmail] = useState("");
    const [code, setCode] = useState("");
    const [step, setStep] = useState("email");
    const [result, setResult] = useState({ type: props.error ? "error" : "", text: props.error || "" });
    const [busy, setBusy] = useState(false);

    const askForCode = async (e) => {
        e.preventDefault();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            setResult({ type: "error", text: "Please type the email address you use with " + site.name + "." });
            return;
        }
        setBusy(true);
        setResult({ type: "pending", text: "Sending your code..." });
        try {
            const response = await axios.post(API_URL + "/api/portal/login", { email: email.trim() });
            setStep("code");
            setResult(response.data.mail === false
                ? { type: "error", text: "Email isn’t set up on the server yet, so no code was sent. Contact " + site.email + "." }
                : { type: "", text: "" });
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "That didn’t send. Please try again.").replace("The server said no: ", "") });
        }
        setBusy(false);
    };

    const checkCode = async (e) => {
        e.preventDefault();
        setBusy(true);
        setResult({ type: "pending", text: "Checking..." });
        try {
            const response = await axios.post(API_URL + "/api/portal/verify", { email: email.trim(), code: code });
            props.onSignedIn(response.data.token);
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "That code didn’t work. Please try again.").replace("The server said no: ", "") });
            setBusy(false);
        }
    };

    return (
        <section className="portal-signin">
            <div className="portal-signin-card">
                <Mark size={48} />
                <p className="eyebrow">Client portal</p>
                {step == "email" ? (
                    <form onSubmit={askForCode} noValidate>
                        <h1>Sign in</h1>
                        <p className="portal-muted">Type the email address on your account. We’ll email you a sign in code. No password needed.</p>
                        <label className="form-field">
                            Email
                            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus />
                        </label>
                        <button type="submit" className="button button-solid" disabled={busy}>Email me a code</button>
                    </form>
                ) : (
                    <form onSubmit={checkCode} noValidate>
                        <h1>Check your email</h1>
                        <p className="portal-muted">If <b>{email.trim()}</b> is on a client account, a 6 digit code is on its way. It works for 15 minutes.</p>
                        <label className="form-field">
                            Code
                            <input className="portal-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength="7" value={code} onChange={(e) => setCode(e.target.value)} autoFocus />
                        </label>
                        <button type="submit" className="button button-solid" disabled={busy || code.replace(/\D/g, "").length != 6}>Sign in</button>
                        <button type="button" className="portal-link-button" onClick={() => {
                            setStep("email");
                            setCode("");
                            setResult({ type: "", text: "" });
                        }}>Use a different email</button>
                    </form>
                )}
                <FormResult type={result.type} text={result.text} />
                <p className="portal-muted portal-signin-foot">Not a client yet? <Link to="/start">Start a project</Link></p>
            </div>
        </section>
    );
};

export default PortalSignIn;
