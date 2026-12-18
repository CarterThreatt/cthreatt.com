import "./AdminLogin.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import FormResult from "../form-result/FormResult";

// The pages the email links open. mode "welcome" is an invite (choose a password),
// mode "reset" is a forgotten password (choose a new password). Both sign the person in after.
const AdminLinkPage = (props) => {
    const { link } = useParams();
    const navigate = useNavigate();
    const welcome = props.mode == "welcome";
    const [invite, setInvite] = useState(null);
    const [values, setValues] = useState({ password: "", again: "" });
    const [result, setResult] = useState({ type: welcome ? "pending" : "", text: welcome ? "Checking your invite..." : "" });
    const [sending, setSending] = useState(welcome);
    const [broken, setBroken] = useState(false);

    // an invite link first asks who it's for, so the page can greet them
    useEffect(() => {
        if (!welcome) {
            return;
        }
        const check = async () => {
            try {
                const response = await axios.get(API_URL + "/api/invite/" + link);
                setInvite(response.data);
                setResult({ type: "", text: "" });
            } catch (error) {
                setBroken(true);
                setResult({ type: "error", text: serverMessage(error, "The server could not be reached. Refresh to try again.").replace("The server said no: ", "") });
            }
            setSending(false);
        };
        check();
    }, [welcome, link]);

    const change = (e) => {
        setValues({ ...values, [e.target.name]: e.target.value });
    };

    const submit = async (e) => {
        e.preventDefault();
        if (values.password.length < 8) {
            setResult({ type: "error", text: "The password needs at least 8 characters." });
            return;
        }
        if (values.password != values.again) {
            setResult({ type: "error", text: "The two passwords don’t match." });
            return;
        }
        setSending(true);
        setResult({ type: "pending", text: "Saving..." });
        try {
            const response = welcome
                ? await axios.post(API_URL + "/api/invite/" + link, { password: values.password })
                : await axios.post(API_URL + "/api/reset/" + link, { password: values.password });
            try {
                sessionStorage.setItem("ct-admin-token", response.data.token);
            } catch (error) {
                // storage blocked: they can sign in normally
            }
            navigate("/admin");
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "Sorry, it could not be saved. Please try again.").replace("The server said no: ", "") });
            setSending(false);
        }
    };

    return (
        <main className="page">
            <section className="content-section content-section-alt admin-page">
                <div className="inner">
                    <form className="admin-login" onSubmit={submit} noValidate>
                        {welcome ? (
                            <>
                                <h2>{invite ? "Welcome, " + invite.name.split(" ")[0] : "Welcome"}</h2>
                                <p>Choose a password for updating the cthreatt.com website. You’ll sign in with {invite ? <b>{invite.email}</b> : "your email"}.</p>
                            </>
                        ) : (
                            <>
                                <h2>Choose a new password</h2>
                                <p>Type a new password for the website admin. You’ll be signed in right after.</p>
                            </>
                        )}

                        {!broken && (!welcome || invite) && (
                            <>
                                <label className="form-field">
                                    {welcome ? "Password" : "New password"}
                                    <input type="password" name="password" value={values.password} onChange={change} autoComplete="new-password" />
                                    <span className="form-field-hint">At least 8 characters</span>
                                </label>
                                <label className="form-field">
                                    Password again
                                    <input type="password" name="again" value={values.again} onChange={change} autoComplete="new-password" />
                                </label>
                                <button type="submit" className="button button-solid" disabled={sending}>{welcome ? "Set Up My Account" : "Save and Sign In"}</button>
                            </>
                        )}
                        <FormResult type={result.type} text={result.text} />
                    </form>
                </div>
            </section>
        </main>
    );
};

export default AdminLinkPage;
