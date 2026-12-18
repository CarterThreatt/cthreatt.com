import axios from "axios";
import { useState } from "react";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import FormResult from "../../components/form-result/FormResult";
import { portalOptions, timeText } from "./portalApi";

const priorities = ["Whenever", "Soon", "Urgent"];

// Change requests: send a new one, and follow each one's replies
const PortalRequests = (props) => {
    const requests = props.data.requests;
    const [openId, setOpenId] = useState("");
    const [adding, setAdding] = useState(requests.length == 0);
    const open = requests.find((item) => item._id == openId);

    return (
        <div className="portal-split">
            <div>
                <button type="button" className="button button-solid portal-new" onClick={() => {
                    setAdding(true);
                    setOpenId("");
                }}>+ New change request</button>
                <ul className="portal-list">
                    {requests.map((item) => (
                        <li key={item._id}>
                            <button type="button" className={item._id == openId ? "active" : ""} onClick={() => {
                                setOpenId(item._id);
                                setAdding(false);
                            }}>
                                <b>{item.title}</b>
                                <span><span className={"portal-status status-" + item.status.toLowerCase().replace(/\s/g, "-")}>{item.status}</span> · {timeText(item.updated)}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            </div>
            {adding && <NewRequest onSaved={async () => {
                setAdding(false);
                await props.onChanged();
            }} />}
            {!adding && open && <RequestThread key={open._id} request={open} onChanged={props.onChanged} />}
            {!adding && !open && <div className="portal-card portal-empty"><p className="portal-muted">Pick a request to see its replies.</p></div>}
        </div>
    );
};

const NewRequest = (props) => {
    const [values, setValues] = useState({ title: "", details: "", priority: "Whenever" });
    const [result, setResult] = useState({ type: "", text: "" });
    const [busy, setBusy] = useState(false);

    const change = (e) => setValues({ ...values, [e.target.name]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        setResult({ type: "pending", text: "Sending..." });
        try {
            await axios.post(API_URL + "/api/portal/requests", values, portalOptions());
            props.onSaved();
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "That didn’t send. Please try again.").replace("The server said no: ", "") });
            setBusy(false);
        }
    };

    return (
        <form className="portal-card" onSubmit={submit} noValidate>
            <h2>New change request</h2>
            <p className="portal-muted">Tell me what you’d like changed. Small changes are covered by your care plan’s hours; I’ll tell you first if something will cost extra.</p>
            <label className="form-field">
                Short title
                <input type="text" name="title" value={values.title} onChange={change} placeholder="Like: Update the board members on the About page" />
            </label>
            <label className="form-field">
                Details
                <textarea name="details" rows="6" value={values.details} onChange={change} placeholder="What should change, on which page, and any new wording. Attach files on the Files tab."></textarea>
            </label>
            <label className="form-field">
                How soon?
                <select name="priority" value={values.priority} onChange={change}>
                    {priorities.map((priority) => <option key={priority}>{priority}</option>)}
                </select>
            </label>
            <button type="submit" className="button button-solid" disabled={busy}>Send request</button>
            <FormResult type={result.type} text={result.text} />
        </form>
    );
};

const RequestThread = (props) => {
    const request = props.request;
    const [text, setText] = useState("");
    const [result, setResult] = useState({ type: "", text: "" });
    const [busy, setBusy] = useState(false);

    const reply = async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
            await axios.post(API_URL + "/api/portal/requests/" + request._id + "/messages", { text: text }, portalOptions());
            setText("");
            setResult({ type: "", text: "" });
            await props.onChanged();
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "That didn’t send. Please try again.").replace("The server said no: ", "") });
        }
        setBusy(false);
    };

    return (
        <div className="portal-card portal-thread">
            <p className="portal-label">{request.priority} · <span className={"portal-status status-" + request.status.toLowerCase().replace(/\s/g, "-")}>{request.status}</span>{request.estimate ? " · Estimate: " + request.estimate : ""}</p>
            <h2>{request.title}</h2>
            <div className="portal-message from-client">
                <span>{request.created_by} · {timeText(request.created)}</span>
                <p>{request.details}</p>
            </div>
            {request.messages.map((message, index) => (
                <div key={index} className={"portal-message from-" + message.from}>
                    <span>{message.name} · {timeText(message.at)}</span>
                    <p>{message.text}</p>
                </div>
            ))}
            <form onSubmit={reply} className="portal-reply">
                <label className="form-field">
                    Reply
                    <textarea rows="3" value={text} onChange={(e) => setText(e.target.value)}></textarea>
                </label>
                <button type="submit" className="button button-solid" disabled={busy || !text.trim()}>Send reply</button>
                <FormResult type={result.type} text={result.text} />
            </form>
        </div>
    );
};

export default PortalRequests;
