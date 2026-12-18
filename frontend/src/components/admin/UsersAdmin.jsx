import "./UsersAdmin.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import Dialog from "../dialog/Dialog";
import StatusMessage from "../status-message/StatusMessage";
import FormResult from "../form-result/FormResult";
import { authOptions } from "./auth";

// The Users tab, only for super admins: add people, choose what they can change,
// reset their password, or remove them.
const UsersAdmin = (props) => {
    const [users, setUsers] = useState([]);
    const [sections, setSections] = useState({});
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [message, setMessage] = useState({ type: "", text: "" });
    // "new" when adding, the user when editing, null when the form is closed
    const [editing, setEditing] = useState(null);
    const [confirmId, setConfirmId] = useState(null);
    // true when the server can send invite emails
    const [mailReady, setMailReady] = useState(false);
    const [inviting, setInviting] = useState(false);

    useEffect(() => {
        const load = async () => {
            try {
                const [userList, sectionList, mail] = await Promise.all([
                    axios.get(API_URL + "/api/users", authOptions(props.token)),
                    axios.get(API_URL + "/api/sections"),
                    axios.get(API_URL + "/api/mail-ready")
                ]);
                setUsers(userList.data);
                setSections(sectionList.data);
                setMailReady(mail.data.ready);
            } catch (error) {
                setFailed(true);
            }
            setLoading(false);
        };
        load();
    }, [props.token]);

    const saved = (user) => {
        const found = users.some((old) => old._id == user._id);
        setUsers(found ? users.map((old) => (old._id == user._id ? user : old)) : [...users, user]);
        setEditing(null);
        setInviting(false);
        let text = (found ? "Saved the changes to " : "Added ") + user.name + ".";
        if (user.status == "invited" && !found) {
            text = "Invite sent to " + user.email + ". It works for 7 days.";
        } else if (user.must_change) {
            text += " They’ll choose their own password the next time they sign in.";
        }
        setMessage({ type: "success", text: text });
    };

    const resend = async (user) => {
        try {
            await axios.post(API_URL + "/api/users/" + user._id + "/invite", {}, authOptions(props.token));
            setMessage({ type: "success", text: "Sent " + user.name + " a fresh invite. The old link no longer works." });
        } catch (error) {
            setMessage({ type: "error", text: serverMessage(error, "Sorry, the invite could not be sent.") });
        }
    };

    // answer someone's request for more access
    const answer = async (user, choice) => {
        try {
            const response = await axios.post(API_URL + "/api/users/" + user._id + "/" + choice, {}, authOptions(props.token));
            setUsers(users.map((old) => (old._id == user._id ? response.data : old)));
            setMessage({ type: "success", text: choice == "approve" ? user.name + " can now change " + user.requested.map((key) => sections[key] || key).join(", ") + (user.email ? ". They’ll get an email letting them know." : ".") : "Declined " + user.name + "’s request." });
        } catch (error) {
            setMessage({ type: "error", text: serverMessage(error, "Sorry, that didn’t save. Please try again.") });
        }
    };

    const waiting = users.filter((user) => user.requested && user.requested.length > 0);
    const shownUsers = users;

    const deleteUser = async (user) => {
        try {
            await axios.delete(API_URL + "/api/users/" + user._id, authOptions(props.token));
            setUsers(users.filter((old) => old._id != user._id));
            setMessage({ type: "success", text: "Removed " + user.name + ". They can’t sign in anymore." });
        } catch (error) {
            setMessage({ type: "error", text: serverMessage(error, "Sorry, they could not be removed. Please try again.") });
        }
        setConfirmId(null);
    };

    const canDo = (user) => {
        if (user.role == "super") {
            return "Super admin · can change everything and manage users";
        }
        if (user.permissions.length == 0) {
            return "Can’t change anything yet";
        }
        return "Can change " + user.permissions.map((key) => sections[key] || key).join(", ");
    };

    return (
        <section className="admin-section">
            <div className="admin-section-head">
                <h2>Users</h2>
                <div className="button-row">
                    <button type="button" className="button button-line" onClick={() => setEditing("new")}>Add with a temporary password</button>
                    <button type="button" className="button button-solid" disabled={!mailReady} onClick={() => setInviting(true)}>Invite by email</button>
                </div>
            </div>
            <p className="users-intro">Everyone who can sign in to this admin page. Give each person only the parts of the site they help with.{!loading && !mailReady && " (Invites need email set up on the server first.)"}</p>

            <FormResult type={message.type} text={message.text} />

            {waiting.length > 0 && (
                <div className="users-requests">
                    <h3>Waiting for an answer</h3>
                    {waiting.map((user) => (
                        <div className="users-request" key={user._id}>
                            <div>
                                <p className="admin-item-title">{user.name} wants {user.requested.map((key) => sections[key] || key).join(", ")}</p>
                                <p className="admin-item-detail">
                                    {user.requested_at ? "Asked " + new Date(user.requested_at).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""}
                                    {user.requested_note ? " · “" + user.requested_note + "”" : ""}
                                </p>
                            </div>
                            <div className="admin-item-buttons">
                                <button type="button" className="admin-btn admin-btn-go" onClick={() => answer(user, "approve")}>Approve</button>
                                <button type="button" className="admin-btn" onClick={() => answer(user, "decline")}>Decline</button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {loading && <StatusMessage kind="loading" title="Loading..." text="Getting the list of users." />}
            {failed && <StatusMessage kind="error" title="The users did not load" text="Refresh the page to try again." />}

            {!loading && !failed && (
                <ul className="admin-list">
                    {shownUsers.map((user) => (
                        <li className="admin-item" key={user._id}>
                            <div>
                                <p className="admin-item-title">
                                    {user.name}
                                    {user.role == "super" && <span className="admin-star">Super admin</span>}
                                    {user._id == props.me._id && <span className="users-you">You</span>}
                                    {user.status == "invited" && <span className="users-badge">Invite sent</span>}
                                    {user.must_change && <span className="users-badge">Temporary password</span>}
                                    {user.requested && user.requested.length > 0 && <span className="users-badge users-badge-ask">Wants access</span>}
                                </p>
                                <p className="admin-item-detail">{user.email || "No email yet, edit to add one"} · {canDo(user)}</p>
                            </div>
                            {confirmId == user._id ? (
                                <div className="admin-item-buttons">
                                    <span className="admin-sure">Remove for good?</span>
                                    <button type="button" className="admin-btn admin-btn-danger" onClick={() => deleteUser(user)}>Yes, remove</button>
                                    <button type="button" className="admin-btn" onClick={() => setConfirmId(null)}>No</button>
                                </div>
                            ) : (
                                <div className="admin-item-buttons">
                                    {user.status == "invited" && <button type="button" className="admin-btn" onClick={() => resend(user)}>Resend invite</button>}
                                    <button type="button" className="admin-btn" onClick={() => setEditing(user)}>Edit</button>
                                    {user._id != props.me._id && <button type="button" className="admin-btn" onClick={() => setConfirmId(user._id)}>Remove</button>}
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {inviting && (
                <Dialog eyebrow="Users" title="Invite by email" closeDialog={() => setInviting(false)}>
                    <UserForm invite sections={sections} token={props.token} onSaved={saved} onCancel={() => setInviting(false)} />
                </Dialog>
            )}

            {editing && (
                <Dialog eyebrow="Users" title={editing == "new" ? "Add a user" : "Edit " + editing.name} closeDialog={() => setEditing(null)}>
                    <UserForm
                        user={editing == "new" ? null : editing}
                        isMe={editing != "new" && editing._id == props.me._id}
                        sections={sections}
                        token={props.token}
                        onSaved={saved}
                        onCancel={() => setEditing(null)} />
                </Dialog>
            )}
        </section>
    );
};

// adding or editing one user. prefill fills a new invite in (from an access request).
export const UserForm = (props) => {
    const editing = props.user != null;
    // an invite (or someone who hasn't accepted theirs) has no password to set
    const noLogin = props.invite || (editing && props.user.status == "invited");
    const [values, setValues] = useState({
        name: editing ? props.user.name : (props.prefill ? props.prefill.name : ""),
        email: editing ? props.user.email || "" : (props.prefill ? props.prefill.email : ""),
        role: editing ? props.user.role : "editor",
        permissions: editing ? props.user.permissions : (props.prefill ? props.prefill.permissions : []),
        password: ""
    });
    const [sending, setSending] = useState(false);
    const [result, setResult] = useState({ type: "", text: "" });

    const changeValue = (e) => {
        setValues({ ...values, [e.target.name]: e.target.value });
    };

    const togglePermission = (key) => {
        const has = values.permissions.includes(key);
        setValues({ ...values, permissions: has ? values.permissions.filter((item) => item != key) : [...values.permissions, key] });
    };

    const submitForm = async (e) => {
        e.preventDefault();
        if (values.name.trim().length < 2) {
            setResult({ type: "error", text: "Fill in their name." });
            return;
        }
        if (!values.email.includes("@")) {
            setResult({ type: "error", text: "Fill in their email address. It’s what they sign in with." });
            return;
        }
        if (!noLogin && (!editing || values.password.length > 0) && values.password.length < 8) {
            setResult({ type: "error", text: "The password needs at least 8 characters." });
            return;
        }

        setSending(true);
        setResult({ type: "pending", text: props.invite ? "Sending the invite..." : "Saving..." });
        try {
            const response = props.invite
                ? await axios.post(API_URL + "/api/users/invite", { name: values.name, email: values.email, role: values.role, permissions: values.permissions }, authOptions(props.token))
                : editing
                ? await axios.put(API_URL + "/api/users/" + props.user._id, values, authOptions(props.token))
                : await axios.post(API_URL + "/api/users", values, authOptions(props.token));
            props.onSaved(response.data);
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "Sorry, it could not be saved. Please try again.") });
            setSending(false);
        }
    };

    return (
        <form className="item-form" onSubmit={submitForm} noValidate>
            <label className="form-field">
                Name
                <input type="text" name="name" value={values.name} onChange={changeValue} />
            </label>
            <label className="form-field">
                Email
                <input type="email" name="email" value={values.email} onChange={changeValue} autoCapitalize="none" autoComplete="off" />
                <span className="form-field-hint">{props.invite ? "The invite goes here. They’ll sign in with this email and choose their own password." : "What they sign in with."}</span>
            </label>
            {!noLogin && (
                <>
                    <label className="form-field">
                        {editing ? "New temporary password" : "Temporary password"}
                        <input type="text" name="password" value={values.password} onChange={changeValue} autoComplete="off" />
                        <span className="form-field-hint">{editing ? "Leave empty to keep their password. Type one to reset it; they’ll have to choose their own when they sign in." : "At least 8 characters. Send it to them privately; they’ll have to choose their own the first time they sign in."}</span>
                    </label>
                </>
            )}

            <div className="form-field">
                <span>Access</span>
                <div className="users-roles">
                    <label className={values.role == "editor" ? "users-role active" : "users-role"}>
                        <input type="radio" name="role" value="editor" checked={values.role == "editor"} onChange={changeValue} disabled={props.isMe} />
                        <b>Editor</b>
                        <span>Can change only the parts checked below</span>
                    </label>
                    <label className={values.role == "super" ? "users-role active" : "users-role"}>
                        <input type="radio" name="role" value="super" checked={values.role == "super"} onChange={changeValue} />
                        <b>Super admin</b>
                        <span>Can change everything and manage users</span>
                    </label>
                </div>
            </div>

            {values.role == "editor" && (
                <div className="form-field">
                    <span>What they can change</span>
                    <div className="users-perms">
                        {Object.keys(props.sections).map((key) => (
                            <label className="form-check" key={key}>
                                <input type="checkbox" checked={values.permissions.includes(key)} onChange={() => togglePermission(key)} />
                                {props.sections[key]}
                            </label>
                        ))}
                    </div>
                </div>
            )}

            <div className="item-form-actions">
                <button type="submit" className="button button-solid" disabled={sending}>{props.invite ? "Send Invite" : editing ? "Save Changes" : "Add user"}</button>
                <button type="button" className="button button-line" disabled={sending} onClick={props.onCancel}>Cancel</button>
            </div>
            <FormResult type={result.type} text={result.text} />
        </form>
    );
};

export default UsersAdmin;
