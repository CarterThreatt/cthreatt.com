import axios from "axios";
import { useState, useEffect, useRef } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import StatusMessage from "../status-message/StatusMessage";
import FormResult from "../form-result/FormResult";
import Dialog from "../dialog/Dialog";
import PolicyText from "../policy-text/PolicyText";
import { authOptions } from "./auth";
import { money, dateText, timeText, sizeText, downloadFile } from "../../pages/portal/portalApi";

const REQUEST_STATUSES = ["New", "Scheduled", "In progress", "Done", "Declined"];

// a starting point for a new proposal or contract (Markdown, like the Legal page). Change it all.
const starters = {
    Proposal: "## What we’ll build\n\n- \n\n## What’s included\n\n- \n\n## Timeline\n\n- Kickoff: \n- Design preview: \n- Launch: \n\n## Price\n\n**Total:** $\n\n50% to start, 50% at launch.\n\n## Care plan\n\nAfter launch, the site moves to a care plan, billed monthly.",
    Contract: "## 1. The work\n\nCarter Threatt (“I”) will build what’s described in the signed proposal for the client (“you”).\n\n## 2. Payment\n\n50% is due before work starts and 50% at launch. Invoices are due within 15 days.\n\n## 3. Changes\n\nTwo rounds of design changes are included. More work is billed at the hourly rate after we agree on it in writing.\n\n## 4. Ownership\n\nOnce paid in full, you own your domain, content and the code for your site. I may reuse my general building blocks on other projects.\n\n## 5. Care plan\n\nHosting and care are billed monthly. Either of us can end the care plan with 30 days’ notice.\n\n## 6. Portfolio\n\nI may show your site in my portfolio unless you tell me not to in writing."
};

// One client's page on the Clients tab
const ClientDetail = (props) => {
    const [data, setData] = useState(null);
    const [failed, setFailed] = useState(false);
    const [tab, setTab] = useState("details");
    const [result, setResult] = useState({ type: "", text: "" });

    const load = async () => {
        try {
            const response = await axios.get(API_URL + "/api/clients/" + props.id, authOptions(props.token));
            setData(response.data);
        } catch (error) {
            setFailed(true);
        }
    };

    useEffect(() => {
        load();
    }, [props.id]); // eslint-disable-line react-hooks/exhaustive-deps

    // every change answers with the client's whole page, so the page just swaps it in
    const call = async (method, path, body, done) => {
        setResult({ type: "pending", text: "Saving..." });
        try {
            const response = await axios({ method: method, url: API_URL + "/api/clients/" + props.id + path, data: body, ...authOptions(props.token) });
            if (response.data.client) {
                setData(response.data);
            }
            setResult({ type: "success", text: done || "Saved." });
            return true;
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "That didn’t save. Please try again.") });
            return false;
        }
    };

    if (failed) {
        return <section className="admin-section"><StatusMessage kind="error" title="This client didn’t load" text="Go back and try again." /><button type="button" className="admin-btn" onClick={props.onBack}>&larr; All clients</button></section>;
    }
    if (!data) {
        return <section className="admin-section"><StatusMessage kind="loading" title="Loading..." text="Getting the client." /></section>;
    }

    const client = data.client;
    const tabs = [
        ["details", "Details & care plan"],
        ["documents", "Proposals & contracts (" + data.documents.length + ")"],
        ["requests", "Requests (" + data.requests.filter((item) => item.status == "New").length + " new)"],
        ["invoices", "Invoices (" + data.invoices.length + ")"],
        ["files", "Files (" + data.files.length + ")"]
    ];

    return (
        <section className="admin-section client-detail">
            <button type="button" className="admin-btn" onClick={props.onBack}>&larr; All clients</button>
            <div className="admin-section-head">
                <h2>{client.name}</h2>
            </div>
            <div className="sa-years">
                {tabs.map(([key, label]) => (
                    <button type="button" key={key} className={tab == key ? "admin-tab active" : "admin-tab"} onClick={() => {
                        setTab(key);
                        setResult({ type: "", text: "" });
                    }}>{label}</button>
                ))}
            </div>
            <FormResult type={result.type} text={result.text} />

            {tab == "details" && <Details client={client} carePlans={props.carePlans} stages={props.stages} billingConnected={props.billingConnected} call={call} onDeleted={props.onBack} token={props.token} />}
            {tab == "documents" && <Documents documents={data.documents} call={call} />}
            {tab == "requests" && <Requests requests={data.requests} call={call} />}
            {tab == "invoices" && <Invoices invoices={data.invoices} call={call} />}
            {tab == "files" && <Files files={data.files} clientId={props.id} token={props.token} call={call} setResult={setResult} />}
        </section>
    );
};

// ----- details, contacts and care plan -----
const Details = (props) => {
    const client = props.client;
    const [values, setValues] = useState({
        name: client.name || "", website: client.website || "", stage: client.stage || "", care_plan: client.care_plan || "",
        billing_day: client.billing_day || "", notes: client.notes || "", stripe_customer_id: client.stripe_customer_id || "",
        stripe_subscription_id: client.stripe_subscription_id || "", archived: Boolean(client.archived),
        contacts: (client.contacts || []).map((contact) => ({ _id: contact._id, name: contact.name, email: contact.email, title: contact.title || "" }))
    });
    const [confirmDelete, setConfirmDelete] = useState(false);

    const change = (e) => setValues({ ...values, [e.target.name]: e.target.type == "checkbox" ? e.target.checked : e.target.value });
    const changeContact = (index, field, value) => setValues({ ...values, contacts: values.contacts.map((contact, at) => (at == index ? { ...contact, [field]: value } : contact)) });

    const remove = async () => {
        try {
            await axios.delete(API_URL + "/api/clients/" + client._id, authOptions(props.token));
            props.onDeleted();
        } catch (error) {
            window.alert(serverMessage(error, "The client wasn’t deleted."));
        }
    };

    return (
        <form className="client-form" onSubmit={(e) => {
            e.preventDefault();
            props.call("put", "", values);
        }}>
            <div className="client-cols">
                <label className="form-field">Name<input type="text" name="name" value={values.name} onChange={change} /></label>
                <label className="form-field">Their website<input type="text" name="website" value={values.website} onChange={change} placeholder="https://" /></label>
                <label className="form-field">
                    Project stage
                    <select name="stage" value={values.stage} onChange={change}>
                        <option value="">Not started</option>
                        {props.stages.map((stage) => <option key={stage}>{stage}</option>)}
                    </select>
                    <span className="form-field-hint">Shows as the progress bar in their portal. The steps come from the Process tab.</span>
                </label>
            </div>

            <h3>Contacts <span className="client-sub">(everyone here can sign in to the portal)</span></h3>
            {values.contacts.map((contact, index) => (
                <div className="client-contact" key={contact._id || index}>
                    <input type="text" placeholder="Name" value={contact.name} onChange={(e) => changeContact(index, "name", e.target.value)} />
                    <input type="email" placeholder="Email" value={contact.email} onChange={(e) => changeContact(index, "email", e.target.value)} />
                    <input type="text" placeholder="Title (optional)" value={contact.title} onChange={(e) => changeContact(index, "title", e.target.value)} />
                    <button type="button" className="admin-btn admin-btn-danger" onClick={() => setValues({ ...values, contacts: values.contacts.filter((item, at) => at != index) })}>Remove</button>
                </div>
            ))}
            <button type="button" className="admin-btn" onClick={() => setValues({ ...values, contacts: [...values.contacts, { name: "", email: "", title: "" }] })}>+ Add contact</button>

            <h3>Care plan and billing</h3>
            {client.pending_plan && (
                <div className="client-pending">
                    <span><b>{client.pending_plan.requested_by || "The client"}</b> picked <b>{client.pending_plan.plan}</b>. It takes effect <b>{dateText(client.pending_plan.effective)}</b> (their next billing date){client.pending_plan.billing == "Bill by hand" ? ". Update their billing by hand before then." : "."}</span>
                    <button type="button" className="admin-btn" onClick={() => props.call("delete", "/pending-plan", null, "Cancelled the plan change.")}>Cancel this change</button>
                </div>
            )}
            <div className="client-cols">
                <label className="form-field">
                    Current care plan
                    <select name="care_plan" value={values.care_plan} onChange={change}>
                        <option value="">No care plan</option>
                        {props.carePlans.map((plan) => <option key={plan.name}>{plan.name}</option>)}
                    </select>
                    <span className="form-field-hint">Changing it here takes effect right away. Clients switch in the portal, starting next billing date.</span>
                </label>
                <label className="form-field">
                    Billing day of the month
                    <input type="number" name="billing_day" min="1" max="28" value={values.billing_day} onChange={change} />
                    <span className="form-field-hint">1 to 28. {client.next_billing ? "Next billing date: " + dateText(client.next_billing) + "." : "Needed before they can switch plans in the portal."}</span>
                </label>
            </div>
            <div className="client-cols">
                <label className="form-field">
                    Stripe customer ID
                    <input type="text" name="stripe_customer_id" value={values.stripe_customer_id} onChange={change} placeholder="cus_... (later)" />
                </label>
                <label className="form-field">
                    Stripe subscription ID
                    <input type="text" name="stripe_subscription_id" value={values.stripe_subscription_id} onChange={change} placeholder="sub_... (later)" />
                    <span className="form-field-hint">{props.billingConnected ? "Stripe is connected." : "Not used until Stripe is connected (server/billing.js)."}</span>
                </label>
            </div>
            {(client.plan_history || []).length > 0 && (
                <ul className="client-history">
                    {[...client.plan_history].reverse().map((item, index) => <li key={index}>{dateText(item.at)}: {item.from || "No plan"} &rarr; {item.to || "No plan"}{item.by ? " (" + item.by + ")" : ""}</li>)}
                </ul>
            )}

            <label className="form-field">
                Private notes
                <textarea name="notes" rows="4" value={values.notes} onChange={change}></textarea>
                <span className="form-field-hint">Only shown here, never in their portal.</span>
            </label>
            <label className="client-check"><input type="checkbox" name="archived" checked={values.archived} onChange={change} /> Archive this client (their contacts can’t sign in)</label>

            <div className="button-row">
                <button type="submit" className="button button-solid">Save details</button>
                {!confirmDelete && <button type="button" className="admin-btn admin-btn-danger" onClick={() => setConfirmDelete(true)}>Delete client</button>}
                {confirmDelete && (
                    <>
                        <span className="admin-sure">Delete {client.name} and every document, request, invoice and file for good?</span>
                        <button type="button" className="admin-btn admin-btn-danger" onClick={remove}>Yes, delete</button>
                        <button type="button" className="admin-btn" onClick={() => setConfirmDelete(false)}>No</button>
                    </>
                )}
            </div>
        </form>
    );
};

// ----- proposals and contracts -----
const Documents = (props) => {
    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);

    const start = (kind) => setEditing({ kind: kind, title: kind == "Proposal" ? "Website proposal" : "Website services agreement", body: starters[kind], total: "" });

    return (
        <div>
            <div className="button-row client-actions">
                <button type="button" className="button button-solid" onClick={() => start("Proposal")}>+ New proposal</button>
                <button type="button" className="button button-line" onClick={() => start("Contract")}>+ New contract</button>
            </div>
            {props.documents.length == 0 && <p className="admin-group-empty">Nothing yet. A new one starts as a draft only you can see; press Send to put it in their portal and email them.</p>}
            <ul className="client-rows">
                {props.documents.map((doc) => (
                    <li key={doc._id}>
                        <span className="client-row-main">
                            <b>{doc.title}</b>
                            <span>{doc.kind}{doc.total ? " · " + money(doc.total) : ""} · <span className={"portal-status status-" + doc.status.toLowerCase()}>{doc.status}</span>
                                {doc.status == "Signed" && doc.signature ? " by " + doc.signature.name + ", " + timeText(doc.signature.at) : ""}
                                {doc.status == "Declined" && doc.declined ? " by " + doc.declined.name + (doc.declined.reason ? ": “" + doc.declined.reason + "”" : "") : ""}
                                {doc.status == "Sent" ? " " + timeText(doc.sent_at) : ""}</span>
                        </span>
                        <span className="admin-item-buttons">
                            <button type="button" className="admin-btn" onClick={() => setViewing(doc)}>View</button>
                            {doc.status == "Draft" && <button type="button" className="admin-btn" onClick={() => setEditing(doc)}>Edit</button>}
                            {doc.status == "Draft" && <button type="button" className="admin-btn admin-btn-photos" onClick={() => props.call("post", "/documents/" + doc._id + "/send", {}, "Sent. It’s in their portal and they were emailed.")}>Send</button>}
                            {["Sent", "Signed", "Declined"].includes(doc.status) && <button type="button" className="admin-btn" onClick={() => window.confirm("Void “" + doc.title + "”? It stays in their portal marked “No longer in effect”.") && props.call("post", "/documents/" + doc._id + "/void", {}, "Voided.")}>Void</button>}
                            <button type="button" className="admin-btn" onClick={() => props.call("post", "/documents/" + doc._id + "/copy", {}, "Copied into a new draft.")}>Copy</button>
                            {doc.status == "Draft" && <button type="button" className="admin-btn admin-btn-danger" onClick={() => window.confirm("Delete this draft?") && props.call("post", "/documents/" + doc._id + "/delete", {}, "Deleted.")}>Delete</button>}
                        </span>
                    </li>
                ))}
            </ul>

            {editing && (
                <Dialog eyebrow={editing._id ? "Edit draft" : "New " + editing.kind.toLowerCase()} title={editing.title || editing.kind} closeDialog={() => setEditing(null)}>
                    <DocForm doc={editing} onSave={async (values) => {
                        const saved = editing._id ? await props.call("put", "/documents/" + editing._id, values, "Draft saved.") : await props.call("post", "/documents", values, "Draft saved. Press Send when it’s ready.");
                        if (saved) {
                            setEditing(null);
                        }
                    }} onCancel={() => setEditing(null)} />
                </Dialog>
            )}
            {viewing && (
                <Dialog eyebrow={viewing.kind + " · " + viewing.status} title={viewing.title} closeDialog={() => setViewing(null)}>
                    {viewing.total ? <p className="portal-doc-total">{money(viewing.total)}</p> : null}
                    <PolicyText text={(viewing.signature && viewing.signature.signed_body) || viewing.body || ""} />
                    {viewing.signature && (
                        <div className="portal-signed">
                            <b>Signed by {viewing.signature.name} ({viewing.signature.email})</b>
                            <span>{timeText(viewing.signature.at)} · IP {viewing.signature.ip}</span>
                            <span className="portal-hash">Fingerprint (SHA-256) {viewing.signature.hash}</span>
                            <span>{viewing.signature.browser}</span>
                        </div>
                    )}
                </Dialog>
            )}
        </div>
    );
};

const DocForm = (props) => {
    const [values, setValues] = useState({ kind: props.doc.kind, title: props.doc.title || "", body: props.doc.body || "", total: props.doc.total || "" });
    const [preview, setPreview] = useState(false);
    const change = (e) => setValues({ ...values, [e.target.name]: e.target.value });
    return (
        <form onSubmit={(e) => {
            e.preventDefault();
            props.onSave(values);
        }}>
            <label className="form-field">Title<input type="text" name="title" value={values.title} onChange={change} /></label>
            <label className="form-field">
                Total
                <input type="number" name="total" min="0" step="0.01" value={values.total} onChange={change} />
                <span className="form-field-hint">Optional. Shows big at the top.</span>
            </label>
            <div className="sa-years">
                <button type="button" className={preview ? "admin-tab" : "admin-tab active"} onClick={() => setPreview(false)}>Write</button>
                <button type="button" className={preview ? "admin-tab active" : "admin-tab"} onClick={() => setPreview(true)}>Preview</button>
            </div>
            {preview ? <div className="client-preview"><PolicyText text={values.body} /></div> : (
                <label className="form-field">
                    The words
                    <textarea name="body" rows="18" value={values.body} onChange={change} className="client-doc-text"></textarea>
                    <span className="form-field-hint">## for a heading, - for a bullet, **bold**, [words](https://link), a blank line between paragraphs.</span>
                </label>
            )}
            <div className="button-row">
                <button type="submit" className="button button-solid">Save draft</button>
                <button type="button" className="button button-line" onClick={props.onCancel}>Cancel</button>
            </div>
        </form>
    );
};

// ----- change requests -----
const Requests = (props) => {
    const [openId, setOpenId] = useState(props.requests.length > 0 ? props.requests[0]._id : "");
    const [reply, setReply] = useState("");
    const request = props.requests.find((item) => item._id == openId);

    if (props.requests.length == 0) {
        return <p className="admin-group-empty">No change requests yet. Clients send them from their portal.</p>;
    }

    return (
        <div className="portal-split">
            <ul className="portal-list">
                {props.requests.map((item) => (
                    <li key={item._id}>
                        <button type="button" className={item._id == openId ? "active" : ""} onClick={() => setOpenId(item._id)}>
                            <b>{item.title}</b>
                            <span><span className={"portal-status status-" + item.status.toLowerCase().replace(/\s/g, "-")}>{item.status}</span> · {item.priority} · {timeText(item.updated)}</span>
                        </button>
                    </li>
                ))}
            </ul>
            {request && (
                <div className="portal-card client-request" key={request._id}>
                    <div className="client-cols">
                        <label className="form-field">
                            Status
                            <select value={request.status} onChange={(e) => props.call("put", "/requests/" + request._id, { status: e.target.value, estimate: request.estimate || "" })}>
                                {REQUEST_STATUSES.map((status) => <option key={status}>{status}</option>)}
                            </select>
                        </label>
                        <label className="form-field">
                            Estimate (they see this)
                            <input type="text" defaultValue={request.estimate || ""} placeholder="Like 1.5 hours, or covered by your plan" onBlur={(e) => e.target.value != (request.estimate || "") && props.call("put", "/requests/" + request._id, { status: request.status, estimate: e.target.value })} />
                        </label>
                    </div>
                    <h3>{request.title}</h3>
                    <div className="portal-message from-client"><span>{request.created_by} · {request.priority} · {timeText(request.created)}</span><p>{request.details}</p></div>
                    {request.messages.map((message, index) => (
                        <div key={index} className={"portal-message from-" + message.from}><span>{message.name} · {timeText(message.at)}</span><p>{message.text}</p></div>
                    ))}
                    <form onSubmit={async (e) => {
                        e.preventDefault();
                        if (await props.call("post", "/requests/" + request._id + "/messages", { text: reply }, "Reply sent. Their contacts were emailed.")) {
                            setReply("");
                        }
                    }}>
                        <label className="form-field">Reply<textarea rows="3" value={reply} onChange={(e) => setReply(e.target.value)}></textarea></label>
                        <div className="button-row">
                            <button type="submit" className="button button-solid" disabled={!reply.trim()}>Send reply</button>
                            <button type="button" className="admin-btn admin-btn-danger" onClick={() => window.confirm("Delete this request and its replies?") && props.call("delete", "/requests/" + request._id, null, "Deleted.")}>Delete request</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
};

// ----- invoices -----
const blankInvoice = () => ({ number: "", description: "", amount: "", issued: new Date().toLocaleDateString("en-CA"), due: "", status: "Unpaid", paid_on: "", pay_url: "", stripe_invoice_id: "", notify: true });

const Invoices = (props) => {
    const [editing, setEditing] = useState(null);
    const change = (e) => setEditing({ ...editing, [e.target.name]: e.target.type == "checkbox" ? e.target.checked : e.target.value });

    return (
        <div>
            <div className="button-row client-actions">
                <button type="button" className="button button-solid" onClick={() => setEditing(blankInvoice())}>+ Add invoice</button>
            </div>
            <p className="admin-hint">Enter invoices you send from Xero or anywhere else, with their pay link, so clients see them in one place. Once Stripe is connected, its invoices can fill this in.</p>
            {props.invoices.length == 0 && <p className="admin-group-empty">No invoices yet.</p>}
            <ul className="client-rows">
                {props.invoices.map((invoice) => (
                    <li key={invoice._id}>
                        <span className="client-row-main">
                            <b>{invoice.number} · {money(invoice.amount)}</b>
                            <span>{invoice.description}{invoice.due ? " · due " + dateText(invoice.due) : ""} · <span className={"portal-status status-" + invoice.status.toLowerCase()}>{invoice.status}{invoice.paid_on ? " " + dateText(invoice.paid_on) : ""}</span></span>
                        </span>
                        <span className="admin-item-buttons">
                            {invoice.status == "Unpaid" && <button type="button" className="admin-btn admin-btn-photos" onClick={() => props.call("put", "/invoices/" + invoice._id, { ...pick(invoice), status: "Paid", paid_on: new Date().toLocaleDateString("en-CA") }, "Marked paid.")}>Mark paid</button>}
                            <button type="button" className="admin-btn" onClick={() => setEditing({ ...pick(invoice), _id: invoice._id })}>Edit</button>
                            <button type="button" className="admin-btn admin-btn-danger" onClick={() => window.confirm("Delete invoice " + invoice.number + "?") && props.call("delete", "/invoices/" + invoice._id, null, "Deleted.")}>Delete</button>
                        </span>
                    </li>
                ))}
            </ul>
            {editing && (
                <Dialog eyebrow="Invoice" title={editing._id ? "Edit invoice " + editing.number : "New invoice"} closeDialog={() => setEditing(null)}>
                    <form onSubmit={async (e) => {
                        e.preventDefault();
                        const values = { ...editing };
                        delete values._id;
                        const saved = editing._id ? await props.call("put", "/invoices/" + editing._id, values) : await props.call("post", "/invoices", values, editing.notify ? "Added, and their contacts were emailed." : "Added.");
                        if (saved) {
                            setEditing(null);
                        }
                    }}>
                        <div className="client-cols">
                            <label className="form-field">Invoice number<input type="text" name="number" value={editing.number} onChange={change} /></label>
                            <label className="form-field">Amount<input type="number" name="amount" min="0" step="0.01" value={editing.amount} onChange={change} /></label>
                        </div>
                        <label className="form-field">For<input type="text" name="description" value={editing.description} onChange={change} placeholder="Like Organization build, first 50%" /></label>
                        <div className="client-cols">
                            <label className="form-field">Issued<input type="date" name="issued" value={editing.issued} onChange={change} /></label>
                            <label className="form-field">Due<input type="date" name="due" value={editing.due} onChange={change} /></label>
                        </div>
                        <div className="client-cols">
                            <label className="form-field">Status<select name="status" value={editing.status} onChange={change}><option>Unpaid</option><option>Paid</option><option>Void</option></select></label>
                            <label className="form-field">Paid on<input type="date" name="paid_on" value={editing.paid_on} onChange={change} /></label>
                        </div>
                        <label className="form-field">Pay link<input type="text" name="pay_url" value={editing.pay_url} onChange={change} placeholder="https://... (Xero or Stripe payment link, optional)" /></label>
                        <label className="form-field">Stripe invoice ID<input type="text" name="stripe_invoice_id" value={editing.stripe_invoice_id} onChange={change} placeholder="in_... (later)" /></label>
                        {!editing._id && <label className="client-check"><input type="checkbox" name="notify" checked={editing.notify} onChange={change} /> Email their contacts about it</label>}
                        <div className="button-row">
                            <button type="submit" className="button button-solid">Save invoice</button>
                            <button type="button" className="button button-line" onClick={() => setEditing(null)}>Cancel</button>
                        </div>
                    </form>
                </Dialog>
            )}
        </div>
    );
};

const pick = (invoice) => ({ number: invoice.number || "", description: invoice.description || "", amount: invoice.amount, issued: invoice.issued || "", due: invoice.due || "", status: invoice.status || "Unpaid", paid_on: invoice.paid_on || "", pay_url: invoice.pay_url || "", stripe_invoice_id: invoice.stripe_invoice_id || "" });

// ----- files -----
const Files = (props) => {
    const input = useRef(null);
    const [notify, setNotify] = useState(true);

    const upload = async (e) => {
        const files = [...e.target.files];
        e.target.value = "";
        for (const file of files) {
            const form = new FormData();
            form.append("file", file);
            form.append("notify", notify && file == files[files.length - 1] ? "true" : "false");
            const saved = await props.call("post", "/files", form, "Uploaded " + file.name + ".");
            if (!saved) {
                return;
            }
        }
    };

    return (
        <div>
            <div className="button-row client-actions">
                <button type="button" className="button button-solid" onClick={() => input.current.click()}>Upload files</button>
                <label className="client-check"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Email their contacts</label>
                <input ref={input} type="file" multiple hidden onChange={upload} />
            </div>
            {props.files.length == 0 && <p className="admin-group-empty">No files yet. Files the client uploads in their portal show up here too.</p>}
            <ul className="client-rows">
                {props.files.map((file) => (
                    <li key={file._id}>
                        <span className="client-row-main">
                            <b>{file.name}</b>
                            <span>{sizeText(file.size)} · {file.from == "staff" ? "you shared" : "from " + file.by} · {timeText(file.at)}</span>
                        </span>
                        <span className="admin-item-buttons">
                            <button type="button" className="admin-btn" onClick={() => downloadFile("/api/clients/" + props.clientId + "/files/" + file._id, file.name, authOptions(props.token)).catch(() => props.setResult({ type: "error", text: "That file didn’t download." }))}>Download</button>
                            <button type="button" className="admin-btn admin-btn-danger" onClick={() => window.confirm("Delete " + file.name + " for good?") && props.call("delete", "/files/" + file._id, null, "Deleted.")}>Delete</button>
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default ClientDetail;
