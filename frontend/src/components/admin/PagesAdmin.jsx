import "./PagesAdmin.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { API_URL } from "../../config";
import { imageUrl, serverMessage } from "../../api";
import StatusMessage from "../status-message/StatusMessage";
import FormResult from "../form-result/FormResult";
import { authOptions } from "./auth";

// the pages whose text and photos can be changed on the site
// key is the start of each spot's name on that page ("apply.intro" is on How to Apply)
const pages = [
    { path: "/", name: "Home", key: "home" },
    { path: "/work", name: "Work", key: "work" },
    // the closing box on every project's page; open any project and press Edit this page
    { path: "/work", name: "Each project’s page (open a project)", key: "project" },
    { path: "/services", name: "Services", key: "services" },
    { path: "/pricing", name: "Pricing", key: "pricing" },
    { path: "/process", name: "Process", key: "process" },
    { path: "/about", name: "About", key: "about" },
    { path: "/start", name: "Start a Project", key: "start" },
    // the line under the logo at the bottom of every page
    { path: "/", name: "Footer", key: "footer" }
];

// what a key like "apply.cta-title" means, in words
const describe = (key) => {
    const [page, ...rest] = key.split(".");
    const found = pages.find((item) => item.key == page);
    return (found ? found.name : page) + " · " + rest.join(" ").replace(/-/g, " ");
};

const strip = (html) => String(html || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

// The Page Text tab: where to go to edit, and the latest changes with Undo
const PagesAdmin = (props) => {
    const [history, setHistory] = useState(null);
    const [failed, setFailed] = useState(false);
    const [result, setResult] = useState({ type: "", text: "" });

    const load = async () => {
        try {
            const response = await axios.get(API_URL + "/api/content/history", authOptions(props.token));
            setHistory(response.data);
        } catch (error) {
            setFailed(true);
        }
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.token]);

    const undo = async (item) => {
        try {
            await axios.put(API_URL + "/api/content", { changes: { [item.key]: { kind: item.kind || "plain", value: item.before || "" } } }, authOptions(props.token));
            setResult({ type: "success", text: "Undone. " + describe(item.key) + " is back to how it was." });
            load();
        } catch (error) {
            setResult({ type: "error", text: serverMessage(error, "That couldn’t be undone.") });
        }
    };

    const show = (item, value) => {
        if (!value) {
            return <span className="pages-original">{item.kind == "image" ? "The original photo" : "The original words"}</span>;
        }
        if (item.kind == "image") {
            return <img src={imageUrl(value)} alt="" />;
        }
        const text = strip(value);
        return text.length > 140 ? text.slice(0, 139) + "…" : text;
    };

    return (
        <section className="admin-section">
            <div className="admin-section-head">
                <h2>Page Text & Photos</h2>
            </div>
            <p className="admin-hint">Change words and photos right on the page. Open a page below, then click <b>Edit this page</b> at the bottom corner (it shows on every page while you’re signed in). Click any outlined text to type, or a photo to replace it, then Save.</p>

            <div className="pages-list">
                {pages.map((page) => (
                    <Link key={page.key} className="pages-link" to={page.path + "?edit=1"}>
                        <b>{page.name}</b>
                        <span>Edit &rarr;</span>
                    </Link>
                ))}
            </div>
            <p className="admin-hint">Projects, prices, services, process steps and questions are changed in their own tabs. The Legal page is in Legal Pages.</p>

            <h3 className="pages-history-title">Recent changes</h3>
            <FormResult type={result.type} text={result.text} />
            {failed && <StatusMessage kind="error" title="The changes did not load" text="Refresh the page to try again." />}
            {!failed && !history && <StatusMessage kind="loading" title="Loading..." text="Getting the latest changes." />}
            {history && history.length == 0 && <p className="no-results">Nothing has been changed yet.</p>}
            {history && history.length > 0 && (
                <ul className="pages-history">
                    {history.map((item) => (
                        <li key={item._id}>
                            <div className="pages-history-head">
                                <b>{describe(item.key)}</b>
                                <span>{item.by} · {new Date(item.at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
                                <button type="button" className="admin-btn" onClick={() => undo(item)}>Undo</button>
                            </div>
                            <div className="pages-history-change">
                                <div><span className="pages-label">Before</span>{show(item, item.before)}</div>
                                <div><span className="pages-label">After</span>{show(item, item.after)}</div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
};

export default PagesAdmin;
