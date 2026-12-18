import "./Portal.css";
import "../../components/form-field/FormField.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { API_URL } from "../../config";
import { serverMessage } from "../../api";
import StatusMessage from "../../components/status-message/StatusMessage";
import PortalSignIn from "./PortalSignIn";
import PortalOverview from "./PortalOverview";
import PortalDocuments from "./PortalDocuments";
import PortalRequests from "./PortalRequests";
import PortalBilling from "./PortalBilling";
import PortalFiles from "./PortalFiles";
import { getToken, setToken, portalOptions } from "./portalApi";

// The client portal at /portal. Clients sign in with an emailed code (PortalSignIn), then see their
// project, proposals and contracts, change requests, care plan and invoices, and shared files.
// Everything here is set up on the admin page's Clients tab.
const Portal = () => {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const [token, setSavedToken] = useState(getToken);
    const [data, setData] = useState(null);
    const [failed, setFailed] = useState("");
    const [tab, setTab] = useState("overview");
    const [linkError, setLinkError] = useState("");

    // the button in the sign in email: /portal?sign-in=<link>&email=<address>
    useEffect(() => {
        const link = params.get("sign-in");
        const email = params.get("email");
        if (!link || !email) {
            return;
        }
        const verify = async () => {
            try {
                const response = await axios.post(API_URL + "/api/portal/verify", { email: email, link: link });
                setToken(response.data.token);
                setSavedToken(response.data.token);
            } catch (error) {
                setLinkError(serverMessage(error, "That sign in link didn’t work.").replace("The server said no: ", "") + " Ask for a new code below.");
            }
            navigate("/portal", { replace: true });
        };
        verify();
    }, [params, navigate]);

    const load = async () => {
        try {
            const response = await axios.get(API_URL + "/api/portal/overview", portalOptions());
            setData(response.data);
            setFailed("");
        } catch (error) {
            if (error.response && error.response.status == 401) {
                signOut();
                return;
            }
            setFailed("Your portal didn’t load. Refresh the page to try again.");
        }
    };

    useEffect(() => {
        if (token) {
            load();
        }
    }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

    const signOut = () => {
        setToken("");
        setSavedToken("");
        setData(null);
        setTab("overview");
    };

    if (!token) {
        return (
            <main id="portal" className="page">
                <PortalSignIn error={linkError} onSignedIn={(newToken) => {
                    setToken(newToken);
                    setSavedToken(newToken);
                }} />
            </main>
        );
    }

    const waiting = data ? data.documents.filter((doc) => doc.status == "Sent").length : 0;
    const unpaid = data ? data.invoices.filter((invoice) => invoice.status == "Unpaid").length : 0;
    const tabs = [
        { key: "overview", label: "Overview" },
        { key: "documents", label: "Proposals & contracts", count: waiting },
        { key: "requests", label: "Change requests" },
        { key: "billing", label: "Care plan & billing", count: unpaid },
        { key: "files", label: "Files" }
    ];

    return (
        <main id="portal" className="page">
            <section className="portal-top">
                <div className="inner portal-top-inner">
                    <div>
                        <p className="eyebrow">Client portal</p>
                        <h1>{data ? data.client.name : "Loading..."}</h1>
                        {data && <p className="portal-who">Signed in as {data.me.name} · {data.me.email}</p>}
                    </div>
                    <button type="button" className="button button-light" onClick={signOut}>Sign out</button>
                </div>
                <nav className="inner portal-tabs" aria-label="Portal">
                    {tabs.map((item) => (
                        <button type="button" key={item.key} className={tab == item.key ? "portal-tab active" : "portal-tab"} onClick={() => setTab(item.key)}>
                            {item.label}
                            {item.count > 0 && <span className="portal-count">{item.count}</span>}
                        </button>
                    ))}
                </nav>
            </section>

            <section className="content-section portal-body">
                <div className="inner">
                    {!data && !failed && <StatusMessage kind="loading" title="Loading your portal..." text="Just a moment." />}
                    {failed && <StatusMessage kind="error" title="Something went wrong" text={failed} />}
                    {data && tab == "overview" && <PortalOverview data={data} onGo={setTab} />}
                    {data && tab == "documents" && <PortalDocuments data={data} onChanged={load} />}
                    {data && tab == "requests" && <PortalRequests data={data} onChanged={load} />}
                    {data && tab == "billing" && <PortalBilling data={data} onChanged={load} />}
                    {data && tab == "files" && <PortalFiles data={data} onChanged={load} />}
                </div>
            </section>
        </main>
    );
};

export default Portal;
