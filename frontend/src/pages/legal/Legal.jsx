import "./Legal.css";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import PageHero from "../../components/page-hero/PageHero";
import StatusMessage from "../../components/status-message/StatusMessage";
import PolicyText from "../../components/policy-text/PolicyText";
import { loadList } from "../../api";
import { fullDate } from "../../dates";

// The Legal page: Terms of Use, Cookies and Privacy.
// Its words are edited on the admin page's Legal Pages tab.
const Legal = () => {
    const [policy, setPolicy] = useState(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        loadList("/api/settings/privacy", setPolicy, setLoading, setFailed);
    }, []);

    return (
        <main id="legal" className="page">
            <PageHero eyebrow="cthreatt.com" title="Terms & Privacy">
                <p className="lead page-hero-intro">Terms of Use, Cookies and Privacy{policy && policy.effective ? " · Effective " + fullDate(policy.effective) : ""}</p>
            </PageHero>
            <section className="content-section">
                <div className="inner">
                    {loading && <StatusMessage kind="loading" title="Loading our policies..." text="Just a moment." />}
                    {failed && (
                        <StatusMessage kind="error" title="The policies didn’t load" text="Please refresh the page, or email website@cthreatt.com with any questions." />
                    )}
                    {policy && <PolicyText text={policy.text} />}
                    {failed && <p className="centered"><Link to="/start">Start a Project</Link></p>}
                </div>
            </section>
        </main>
    );
};

export default Legal;
