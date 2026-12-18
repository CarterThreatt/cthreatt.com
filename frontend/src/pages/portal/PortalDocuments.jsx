import axios from "axios";
import { useState } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import PolicyText from "../../components/policy-text/PolicyText";
import FormResult from "../../components/form-result/FormResult";
import { portalOptions, money, timeText } from "./portalApi";

// Proposals and contracts: a list, and the open one with its sign (or decline) form
const PortalDocuments = (props) => {
    const docs = props.data.documents;
    const [openId, setOpenId] = useState(docs.length > 0 ? docs[0]._id : "");
    const doc = docs.find((item) => item._id == openId);

    if (docs.length == 0) {
        return <div className="portal-card portal-empty"><h2>No proposals or contracts yet</h2><p className="portal-muted">When Carter sends you one, it’ll show up here to read and sign.</p></div>;
    }

    return (
        <div className="portal-split">
            <ul className="portal-list">
                {docs.map((item) => (
                    <li key={item._id}>
                        <button type="button" className={item._id == openId ? "active" : ""} onClick={() => setOpenId(item._id)}>
                            <b>{item.title}</b>
                            <span>{item.kind} · <span className={"portal-status status-" + item.status.toLowerCase()}>{item.status == "Sent" ? "Ready to sign" : item.status}</span></span>
                        </button>
                    </li>
                ))}
            </ul>
            {doc && <DocumentView key={doc._id} doc={doc} me={props.data.me} onChanged={props.onChanged} />}
        </div>
    );
};

const DocumentView = (props) => {
    const doc = props.doc;
    const [name, setName] = useState(props.me.name || "");
    const [agree, setAgree] = useState(false);
    const [declining, setDeclining] = useState(false);
    const [reason, setReason] = useState("");
    const [result, setResult] = useState({ type: "", text: "" });
    const [busy, setBusy] = useState(false);
    // a signed document always shows the words exactly as they were signed
    const signed = doc.status == "Signed" && doc.signature;
    const body = signed ? doc.signature.signed_body : doc.body;
    const total = signed ? doc.signature.signed_total : doc.total;

    const act = async (path, values) => {
        setBusy(true);
        setResult({ type: "pending", text: "Saving..." });
        try {
            await axios.post(API_URL + "/api/portal/documents/" + doc._id + "/" + path, values, portalOptions());
            setResult({ type: "", text: "" });
            props.onChanged();
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "That didn’t go through. Please try again.").replace("The server said no: ", "") });
        }
        setBusy(false);
    };

    return (
        <article className="portal-card portal-doc">
            <p className="portal-label">{doc.kind}</p>
            <h2>{signed ? doc.signature.signed_title : doc.title}</h2>
            {total ? <p className="portal-doc-total">{money(total)}</p> : null}
            <div className="portal-doc-body"><PolicyText text={body || ""} /></div>

            {doc.status == "Sent" && !declining && (
                <form className="portal-sign" onSubmit={(e) => {
                    e.preventDefault();
                    act("sign", { name: name, agree: agree });
                }}>
                    <h3>Sign {doc.kind == "Proposal" ? "to accept this proposal" : "this contract"}</h3>
                    <label className="form-field">
                        Your full name
                        <input type="text" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                    </label>
                    <label className="portal-check">
                        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                        <span>I’ve read this {doc.kind.toLowerCase()} and agree to it. Typing my name counts as my signature.</span>
                    </label>
                    <div className="button-row">
                        <button type="submit" className="button button-solid" disabled={busy || !agree || name.trim().length < 3}>Sign</button>
                        <button type="button" className="button button-line" onClick={() => setDeclining(true)}>Decline</button>
                    </div>
                </form>
            )}

            {doc.status == "Sent" && declining && (
                <form className="portal-sign" onSubmit={(e) => {
                    e.preventDefault();
                    act("decline", { reason: reason });
                }}>
                    <h3>Decline this {doc.kind.toLowerCase()}</h3>
                    <label className="form-field">
                        What would you change? (optional)
                        <textarea rows="4" value={reason} onChange={(e) => setReason(e.target.value)}></textarea>
                    </label>
                    <div className="button-row">
                        <button type="submit" className="button button-solid" disabled={busy}>Decline</button>
                        <button type="button" className="button button-line" onClick={() => setDeclining(false)}>Back</button>
                    </div>
                </form>
            )}

            {signed && (
                <div className="portal-signed">
                    <b>Signed by {doc.signature.name}</b>
                    <span>{doc.signature.email} · {timeText(doc.signature.at)}</span>
                    <span className="portal-hash">Fingerprint {doc.signature.hash.slice(0, 16)}</span>
                </div>
            )}
            {doc.status == "Declined" && doc.declined && <div className="portal-signed"><b>Declined by {doc.declined.name}</b><span>{timeText(doc.declined.at)}{doc.declined.reason ? " · “" + doc.declined.reason + "”" : ""}</span></div>}
            {doc.status == "Void" && <div className="portal-signed"><b>No longer in effect</b><span>This version was replaced or withdrawn.</span></div>}
            <FormResult type={result.type} text={result.text} />
            <p className="portal-muted portal-print"><button type="button" className="portal-link-button" onClick={() => window.print()}>Print or save as PDF</button></p>
        </article>
    );
};

export default PortalDocuments;
