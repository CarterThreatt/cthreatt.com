import { dateText, money } from "./portalApi";

// The first thing a client sees: where their project is, what needs them, and their care plan
const PortalOverview = (props) => {
    const { client, documents, requests, invoices, stages } = props.data;
    const at = stages.indexOf(client.stage);
    const waiting = documents.filter((doc) => doc.status == "Sent");
    const open = requests.filter((request) => ["New", "Scheduled", "In progress"].includes(request.status));
    const unpaid = invoices.filter((invoice) => invoice.status == "Unpaid");

    return (
        <div className="portal-overview">
            <div className="portal-card portal-progress">
                <p className="portal-label">Your project</p>
                <h2>{client.stage ? (client.stage == "Live" ? "Your site is live" : client.stage) : "Getting started"}</h2>
                {client.website && <p className="portal-muted"><a href={client.website} target="_blank" rel="noreferrer">{client.website.replace(/^https?:\/\//, "")} &#8599;</a></p>}
                <ol className="portal-stages">
                    {stages.map((stage, index) => (
                        <li key={stage} className={index < at ? "done" : index == at ? "current" : ""}>
                            <span className="portal-stage-dot">{index < at ? "✓" : index + 1}</span>
                            <span>{stage}</span>
                        </li>
                    ))}
                </ol>
            </div>

            <div className="portal-grid">
                <button type="button" className="portal-card portal-tile" onClick={() => props.onGo("documents")}>
                    <p className="portal-label">Waiting on you</p>
                    <b>{waiting.length == 0 ? "Nothing to sign" : waiting.length + (waiting.length == 1 ? " document" : " documents") + " to review"}</b>
                    <span>{waiting.map((doc) => doc.title).join(", ") || "You’re all caught up."}</span>
                </button>
                <button type="button" className="portal-card portal-tile" onClick={() => props.onGo("requests")}>
                    <p className="portal-label">Change requests</p>
                    <b>{open.length == 0 ? "None open" : open.length + " open"}</b>
                    <span>Need something changed? Send a request.</span>
                </button>
                <button type="button" className="portal-card portal-tile" onClick={() => props.onGo("billing")}>
                    <p className="portal-label">Care plan</p>
                    <b>{client.care_plan || "No care plan yet"}</b>
                    <span>{client.pending_plan ? "Changing to " + client.pending_plan.plan + " on " + dateText(client.pending_plan.effective) : client.next_billing ? "Next billing date " + dateText(client.next_billing) : "See plans and invoices"}</span>
                </button>
                <button type="button" className="portal-card portal-tile" onClick={() => props.onGo("billing")}>
                    <p className="portal-label">Invoices</p>
                    <b>{unpaid.length == 0 ? "All paid" : money(unpaid.reduce((sum, invoice) => sum + invoice.amount, 0)) + " due"}</b>
                    <span>{unpaid.length == 0 ? "Thank you!" : unpaid.length + (unpaid.length == 1 ? " invoice" : " invoices") + " unpaid"}</span>
                </button>
            </div>

            <div className="portal-card">
                <p className="portal-label">Your team</p>
                <ul className="portal-contacts">
                    {client.contacts.map((contact) => (
                        <li key={contact._id}><b>{contact.name}</b><span>{[contact.title, contact.email].filter((part) => part).join(" · ")}</span></li>
                    ))}
                </ul>
                <p className="portal-muted">Anyone listed here can sign in. To add or remove someone, send a change request.</p>
            </div>
        </div>
    );
};

export default PortalOverview;
