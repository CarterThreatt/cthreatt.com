import axios from "axios";
import { useState } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import FormResult from "../../components/form-result/FormResult";
import { lines } from "../../format";
import { portalOptions, money, dateText } from "./portalApi";

const unitText = { "per month": "/month", "per hour": "/hour", "one time": "", "per project": "" };

// The care plan (switching takes effect on the next billing date) and the invoices
const PortalBilling = (props) => {
    const { client, care_plans, invoices } = props.data;
    const [result, setResult] = useState({ type: "", text: "" });
    const [busy, setBusy] = useState("");
    const pending = client.pending_plan;

    const choose = async (plan) => {
        setBusy(plan);
        setResult({ type: "pending", text: "Saving..." });
        try {
            await axios.post(API_URL + "/api/portal/care-plan", { plan: plan }, portalOptions());
            setResult({ type: "success", text: plan == client.care_plan ? "You’ll stay on " + plan + "." : "Done. You’ll switch to " + plan + " on your next billing date." });
            await props.onChanged();
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "That didn’t save. Please try again.").replace("The server said no: ", "") });
        }
        setBusy("");
    };

    const cancel = async () => {
        setBusy("cancel");
        try {
            await axios.delete(API_URL + "/api/portal/care-plan", portalOptions());
            setResult({ type: "success", text: "Cancelled. You’ll stay on " + (client.care_plan || "your current plan") + "." });
            await props.onChanged();
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "That didn’t save. Please try again.").replace("The server said no: ", "") });
        }
        setBusy("");
    };

    return (
        <div className="portal-billing">
            <div className="portal-card">
                <p className="portal-label">Care plan</p>
                <h2>{client.care_plan || "No care plan yet"}</h2>
                <p className="portal-muted">
                    {client.next_billing ? "Your next billing date is " + dateText(client.next_billing) + ". " : ""}
                    A plan you pick here starts on your next billing date, so you’re never charged twice in one month.
                </p>
                {pending && (
                    <div className="portal-pending">
                        <span>Switching to <b>{pending.plan}</b> on {dateText(pending.effective)}{pending.requested_by ? " (picked by " + pending.requested_by + ")" : ""}</span>
                        <button type="button" className="button button-line" disabled={busy != ""} onClick={cancel}>Keep {client.care_plan || "my current plan"}</button>
                    </div>
                )}
                <div className="portal-plans">
                    {care_plans.map((plan) => {
                        const current = plan.name == client.care_plan;
                        const picked = pending && pending.plan == plan.name;
                        return (
                            <div key={plan.name} className={"portal-plan" + (current ? " is-current" : "") + (picked ? " is-picked" : "")}>
                                <b>{plan.name}</b>
                                <span className="portal-plan-price">{plan.price !== null && plan.price !== undefined ? money(plan.price) + (unitText[plan.unit] || "") : "Ask"}</span>
                                {plan.summary && <p>{plan.summary}</p>}
                                <ul>{lines(plan.includes).slice(0, 5).map((item) => <li key={item}>{item}</li>)}</ul>
                                {current && !pending && <span className="portal-plan-tag">Your plan</span>}
                                {picked && <span className="portal-plan-tag">Starts {dateText(pending.effective)}</span>}
                                {!current && !picked && <button type="button" className="button button-solid" disabled={busy != ""} onClick={() => choose(plan.name)}>{busy == plan.name ? "Saving..." : "Switch to " + plan.name}</button>}
                                {current && pending && <span className="portal-plan-tag">Current until {dateText(pending.effective)}</span>}
                            </div>
                        );
                    })}
                </div>
                <FormResult type={result.type} text={result.text} />
            </div>

            <div className="portal-card">
                <p className="portal-label">Invoices</p>
                {invoices.length == 0 && <p className="portal-muted">No invoices yet.</p>}
                {invoices.length > 0 && (
                    <table className="portal-table">
                        <thead><tr><th>Invoice</th><th>For</th><th>Due</th><th>Amount</th><th>Status</th></tr></thead>
                        <tbody>
                            {invoices.map((invoice) => (
                                <tr key={invoice._id}>
                                    <td>{invoice.number}<small>{dateText(invoice.issued)}</small></td>
                                    <td>{invoice.description}</td>
                                    <td>{dateText(invoice.due)}</td>
                                    <td>{money(invoice.amount)}</td>
                                    <td>
                                        {invoice.status == "Paid" ? <span className="portal-status status-signed">Paid {dateText(invoice.paid_on)}</span> : (
                                            invoice.pay_url ? <a className="button button-solid portal-pay" href={invoice.pay_url} target="_blank" rel="noreferrer">Pay</a> : <span className="portal-status status-sent">Unpaid</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default PortalBilling;
