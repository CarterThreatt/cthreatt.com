import "./Process.css";
import { useState, useEffect } from "react";
import PageHero from "../../components/page-hero/PageHero";
import SectionHeading from "../../components/section-heading/SectionHeading";
import FaqList from "../../components/faq-list/FaqList";
import StatusMessage from "../../components/status-message/StatusMessage";
import CtaBand from "../../components/cta-band/CtaBand";
import ButtonLink from "../../components/button/ButtonLink";
import Editable from "../../components/editable/Editable";
import { loadList } from "../../api";
import { lines } from "../../format";

// The Process page: every step from the admin page's Process tab, numbered in order
const Process = () => {
    const [steps, setSteps] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        loadList("/api/steps", setSteps, setLoading, setFailed);
    }, []);

    return (
        <main id="process" className="page">
            <PageHero
                eyebrow={<Editable k="process.eyebrow">Process</Editable>}
                title={<Editable k="process.title">How we’ll work together</Editable>}
                intro={<Editable k="process.intro">No jargon and no guessing what happens next. Here’s every step, what I’ll need from you, and about how long it takes.</Editable>} />

            <section className="content-section">
                <div className="inner">
                    {loading && <StatusMessage kind="loading" title="Loading..." text="Just a moment." />}
                    {failed && <StatusMessage kind="error" title="This didn’t load" text="Please refresh the page to try again." />}
                    <ol className="process-list">
                        {steps.map((step, index) => (
                            <li key={step._id} className="process-step">
                                <div className="process-step-head">
                                    <span className="process-number">{String(index + 1).padStart(2, "0")}</span>
                                    <div>
                                        <h2>{step.title}</h2>
                                        {step.timing && <span className="process-timing">{step.timing}</span>}
                                    </div>
                                </div>
                                <div className="process-step-body">
                                    {step.summary && <p className="process-summary">{step.summary}</p>}
                                    <div className="process-who">
                                        {lines(step.you_do).length > 0 && (
                                            <div>
                                                <p className="process-who-label">You</p>
                                                <ul>{lines(step.you_do).map((item) => <li key={item}>{item}</li>)}</ul>
                                            </div>
                                        )}
                                        {lines(step.i_do).length > 0 && (
                                            <div>
                                                <p className="process-who-label">Me</p>
                                                <ul>{lines(step.i_do).map((item) => <li key={item}>{item}</li>)}</ul>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            <section className="content-section content-section-alt">
                <div className="inner">
                    <SectionHeading eyebrow={<Editable k="process.faq-eyebrow">Questions</Editable>} title={<Editable k="process.faq-title">Before we get started</Editable>} />
                    <FaqList />
                </div>
            </section>

            <CtaBand title={<Editable k="process.cta-title">Step one takes two minutes.</Editable>} text={<Editable k="process.cta-text">Fill out the form and I’ll reach out to schedule the intro call.</Editable>}>
                <ButtonLink to="/start" text="Start a project" kind="white" />
                <ButtonLink to="/pricing" text="See pricing" kind="light" />
            </CtaBand>
        </main>
    );
};

export default Process;
