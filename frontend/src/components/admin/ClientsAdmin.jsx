import "./ClientsAdmin.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import StatusMessage from "../status-message/StatusMessage";
import FormResult from "../form-result/FormResult";
import ClientDetail from "./ClientDetail";
import { authOptions } from "./auth";
import { money } from "../../pages/portal/portalApi";

// The Clients tab: every client with what needs attention, and a page for each one
// (ClientDetail) where proposals, contracts, requests, care plans, invoices and files are managed.
// Clients see the same things in the client portal at /portal.
const ClientsAdmin = (props) => {
    const [list, setList] = useState(null);
    const [failed, setFailed] = useState(false);
    const [openId, setOpenId] = useState("");
    const [adding, setAdding] = useState(false);
    const [name, setName] = useState("");
    const [result, setResult] = useState({ type: "", text: "" });
    const [showArchived, setShowArchived] = useState(false);

    const load = async () => {
        try {
            const response = await axios.get(API_URL + "/api/clients", authOptions(props.token));
            setList(response.data);
        } catch (error) {
            setFailed(true);
        }
    };

    useEffect(() => {
        load();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const add = async (e) => {
        e.preventDefault();
        try {
            const response = await axios.post(API_URL + "/api/clients", { name: name, contacts: [] }, authOptions(props.token));
            setAdding(false);
            setName("");
            setResult({ type: "", text: "" });
            await load();
            setOpenId(response.data.client._id);
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "The client wasn’t added. Please try again.") });
        }
    };

    if (openId && list) {
        return (
            <ClientDetail
                id={openId}
                token={props.token}
                carePlans={list.care_plans}
                stages={list.stages}
                billingConnected={list.billing_connected}
                onBack={() => {
                    setOpenId("");
                    load();
                }} />
        );
    }

    const shown = list ? list.clients.filter((client) => showArchived || !client.archived) : [];

    return (
        <section className="admin-section">
            <div className="admin-section-head">
                <h2>Clients</h2>
                <button type="button" className="button button-solid" onClick={() => setAdding(true)}>+ Add client</button>
            </div>
            <p className="admin-hint">Each client’s contacts sign in to the client portal at <a href="/portal" target="_blank" rel="noreferrer">/portal</a> with an emailed code. Open a client to write proposals and contracts, answer change requests, set their care plan and billing date, add invoices and share files.</p>
            {list && !list.billing_connected && <p className="forms-warning">Stripe isn’t connected yet, so care plan changes are only recorded here with the date they start. Bill those by hand until you connect it (server/billing.js says how).</p>}

            {adding && (
                <form className="clients-add" onSubmit={add}>
                    <label className="form-field">
                        Client or organization name
                        <input type="text" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
                    </label>
                    <div className="button-row">
                        <button type="submit" className="button button-solid" disabled={name.trim().length < 2}>Add</button>
                        <button type="button" className="button button-line" onClick={() => setAdding(false)}>Cancel</button>
                    </div>
                    <FormResult type={result.type} text={result.text} />
                </form>
            )}

            {!list && !failed && <StatusMessage kind="loading" title="Loading..." text="Getting your clients." />}
            {failed && <StatusMessage kind="error" title="The clients didn’t load" text="Refresh the page to try again." />}
            {list && shown.length == 0 && <p className="admin-group-empty">No clients yet. Add your first one above.</p>}

            {list && shown.length > 0 && (
                <ul className="clients-list">
                    {shown.map((client) => (
                        <li key={client._id}>
                            <button type="button" onClick={() => setOpenId(client._id)} className={client.archived ? "is-archived" : ""}>
                                <span className="clients-name">
                                    <b>{client.name}</b>
                                    <span>{[client.stage || "Not started", client.care_plan || "No care plan", client.contacts + (client.contacts == 1 ? " contact" : " contacts")].join(" · ")}{client.archived ? " · archived" : ""}</span>
                                </span>
                                <span className="clients-flags">
                                    {client.new_requests > 0 && <span className="clients-flag hot">{client.new_requests} new {client.new_requests == 1 ? "request" : "requests"}</span>}
                                    {client.awaiting_signature > 0 && <span className="clients-flag">{client.awaiting_signature} awaiting signature</span>}
                                    {client.pending_plan && <span className="clients-flag">Plan change {client.pending_plan.effective}</span>}
                                    {client.unpaid > 0 && <span className="clients-flag">{money(client.unpaid)} unpaid</span>}
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {list && list.clients.some((client) => client.archived) && (
                <button type="button" className="admin-btn" onClick={() => setShowArchived(!showArchived)}>{showArchived ? "Hide archived clients" : "Show archived clients"}</button>
            )}
        </section>
    );
};

export default ClientsAdmin;
