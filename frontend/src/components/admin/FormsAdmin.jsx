import "./FormsAdmin.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import Dialog from "../dialog/Dialog";
import StatusMessage from "../status-message/StatusMessage";
import FormResult from "../form-result/FormResult";
import { UserForm } from "./UsersAdmin";
import { authOptions } from "./auth";

export const formNames = { project: "Start a Project", access: "Request Access" };

const when = (time) => new Date(time).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

// The Messages tab: every message from the website's forms (the Messages permission).
// Where each form sends and its confirmation email are on the Form Settings tab (FormSettingsAdmin),
// which has its own permission because it controls who receives these messages.
const FormsAdmin = (props) => {
    const [messages, setMessages] = useState([]);
    const [mailReady, setMailReady] = useState(true);
    const [sections, setSections] = useState({});
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [filter, setFilter] = useState("all");
    const [open, setOpen] = useState("");
    const [confirmId, setConfirmId] = useState("");
    const [inviteFor, setInviteFor] = useState(null);
    const [message, setMessage] = useState({ type: "", text: "" });

    useEffect(() => {
        const load = async () => {
            try {
                const [list, mail, sectionList] = await Promise.all([
                    axios.get(API_URL + "/api/messages", authOptions(props.token)),
                    axios.get(API_URL + "/api/mail-ready"),
                    axios.get(API_URL + "/api/sections")
                ]);
                setMessages(list.data);
                setMailReady(mail.data.ready);
                setSections(sectionList.data);
            } catch (error) {
                setFailed(true);
            }
            setLoading(false);
        };
        load();
    }, [props.token]);

    const markRead = async (item, read) => {
        setMessages(messages.map((old) => (old._id == item._id ? { ...old, read: read } : old)));
        try {
            await axios.put(API_URL + "/api/messages/" + item._id + "/read", { read: read }, authOptions(props.token));
        } catch (error) {
            // it just stays as it was on the server
        }
    };

    // opening a message marks it read
    const toggle = (item) => {
        setOpen(open == item._id ? "" : item._id);
        if (!item.read) {
            markRead(item, true);
        }
    };

    const remove = async (item) => {
        try {
            await axios.delete(API_URL + "/api/messages/" + item._id, authOptions(props.token));
            setMessages(messages.filter((old) => old._id != item._id));
            setMessage({ type: "success", text: "Deleted the message from " + item.name + "." });
        } catch (error) {
            setMessage({ type: "error", text: serverMessage(error, "Sorry, it could not be deleted.") });
        }
        setConfirmId("");
    };

    const shown = filter == "all" ? messages : messages.filter((item) => item.form == filter);
    const unread = (form) => messages.filter((item) => !item.read && (form == "all" || item.form == form)).length;

    return (
        <section className="admin-section">
            <div className="admin-section-head">
                <h2>Messages</h2>
            </div>
            {!loading && !mailReady && <p className="forms-warning">Email isn’t set up on the server yet, so form messages are only saved here. Add MAIL_USER and MAIL_PASS in Render to have them emailed too.</p>}

            <FormResult type={message.type} text={message.text} />

            {loading && <StatusMessage kind="loading" title="Loading..." text="Getting the messages." />}
            {failed && <StatusMessage kind="error" title="The messages did not load" text="Refresh the page to try again." />}

            {!loading && !failed && (
                <>
                    <div className="sa-years">
                        {["all", "project", "access"].map((key) => (
                            <button type="button" key={key} className={filter == key ? "admin-tab active" : "admin-tab"} onClick={() => setFilter(key)}>
                                {key == "all" ? "All messages" : formNames[key]}
                                {unread(key) > 0 && <span className="forms-count">{unread(key)}</span>}
                            </button>
                        ))}
                    </div>

                    {shown.length == 0 && <p className="admin-group-empty">No messages yet.</p>}

                    <ul className="forms-list">
                        {shown.map((item) => (
                            <li key={item._id} className={(item.read ? "forms-item" : "forms-item is-unread") + (open == item._id ? " is-open" : "")}>
                                <button type="button" className="forms-item-head" onClick={() => toggle(item)}>
                                    <span className="forms-dot" aria-label={item.read ? "" : "Unread"}></span>
                                    <span className="forms-item-who">
                                        <b>{item.name}</b>
                                        <span>{formNames[item.form]}{item.organization ? " · " + item.organization : ""}{item.topic ? " · " + item.topic : ""}</span>
                                    </span>
                                    <span className="forms-item-preview">{item.message || (item.areas || []).map((key) => sections[key]).join(", ")}</span>
                                    <span className="forms-item-when">{when(item.created)}</span>
                                </button>
                                {open == item._id && (
                                    <div className="forms-item-body">
                                        <dl>
                                            <dt>Email</dt><dd><a href={"mailto:" + item.email}>{item.email}</a></dd>
                                            {item.phone && <><dt>Phone</dt><dd><a href={"tel:" + item.phone}>{item.phone}</a></dd></>}
                                            {item.organization && <><dt>Organization</dt><dd>{item.organization}</dd></>}
                                            {item.topic && <><dt>Looking for</dt><dd>{item.topic}</dd></>}
                                            {item.budget && <><dt>Budget</dt><dd>{item.budget}</dd></>}
                                            {item.timeline && <><dt>Timeline</dt><dd>{item.timeline}</dd></>}
                                            {item.site && <><dt>Current website</dt><dd>{/^https?:\/\//i.test(item.site) ? <a href={item.site} target="_blank" rel="noreferrer">{item.site}</a> : item.site}</dd></>}
                                            {item.form == "access" && <><dt>Wants to change</dt><dd>{(item.areas || []).map((key) => sections[key]).join(", ") || "Not sure"}</dd></>}
                                        </dl>
                                        {item.message && <p className="forms-item-message">{item.message}</p>}
                                        <div className="admin-item-buttons">
                                            <a className="admin-btn admin-btn-photos" href={"mailto:" + item.email + "?subject=" + encodeURIComponent("Re: " + (item.topic || formNames[item.form]))}>Reply</a>
                                            {item.form == "access" && props.me.role == "super" && <button type="button" className="admin-btn admin-btn-photos" onClick={() => setInviteFor(item)}>Invite them</button>}
                                            <button type="button" className="admin-btn" onClick={() => markRead(item, false)}>Mark unread</button>
                                            {confirmId == item._id ? (
                                                <>
                                                    <span className="admin-sure">Delete for good?</span>
                                                    <button type="button" className="admin-btn admin-btn-danger" onClick={() => remove(item)}>Yes, delete</button>
                                                    <button type="button" className="admin-btn" onClick={() => setConfirmId("")}>No</button>
                                                </>
                                            ) : (
                                                <button type="button" className="admin-btn" onClick={() => setConfirmId(item._id)}>Delete</button>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                </>
            )}

            {inviteFor && (
                <Dialog eyebrow="Users" title={"Invite " + inviteFor.name} closeDialog={() => setInviteFor(null)}>
                    <UserForm
                        invite
                        prefill={{ name: inviteFor.name, email: inviteFor.email, permissions: inviteFor.areas || [] }}
                        sections={sections}
                        token={props.token}
                        onSaved={(user) => {
                            setInviteFor(null);
                            setMessage({ type: "success", text: "Invite sent to " + user.email + "." });
                        }}
                        onCancel={() => setInviteFor(null)} />
                </Dialog>
            )}
        </section>
    );
};

export default FormsAdmin;
