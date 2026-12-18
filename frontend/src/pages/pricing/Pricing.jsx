import "./Pricing.css";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import PageHero from "../../components/page-hero/PageHero";
import SectionHeading from "../../components/section-heading/SectionHeading";
import PlanCard from "../../components/plan-card/PlanCard";
import FaqList from "../../components/faq-list/FaqList";
import StatusMessage from "../../components/status-message/StatusMessage";
import CtaBand from "../../components/cta-band/CtaBand";
import ButtonLink from "../../components/button/ButtonLink";
import Editable from "../../components/editable/Editable";
import { loadList } from "../../api";
import { priceText } from "../../format";
import "../../components/plan-card/PlanCard.css";

// The Pricing page: everything on the admin page's Pricing tab, in three groups
const Pricing = () => {
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        loadList("/api/plans", setPlans, setLoading, setFailed);
    }, []);

    const builds = plans.filter((plan) => plan.group == "Website builds");
    const care = plans.filter((plan) => plan.group == "Care plans");
    const addons = plans.filter((plan) => plan.group == "Add-ons");

    return (
        <main id="pricing" className="page">
            <PageHero
                eyebrow={<Editable k="pricing.eyebrow">Pricing</Editable>}
                title={<Editable k="pricing.title">Clear prices, fixed before we start</Editable>}
                intro={<Editable k="pricing.intro">Every project gets a written proposal with one price. These are where most projects land.</Editable>} />

            {loading && <section className="content-section"><StatusMessage kind="loading" title="Loading prices..." text="Just a moment." /></section>}
            {failed && <section className="content-section"><StatusMessage kind="error" title="The prices didn’t load" text="Please refresh the page, or ask me directly on the Start a Project page." /></section>}

            {builds.length > 0 && (
                <section className="content-section">
                    <div className="inner">
                        <SectionHeading eyebrow={<Editable k="pricing.builds-eyebrow">Website builds</Editable>} title={<Editable k="pricing.builds-title">Paid once. Yours to keep.</Editable>} intro={<Editable k="pricing.builds-intro">50% to start, 50% at launch. Registered 501(c)(3) nonprofits get 15% off any build.</Editable>} />
                        <div className="plan-grid">
                            {builds.map((plan) => <PlanCard key={plan._id} plan={plan} />)}
                        </div>
                    </div>
                </section>
            )}

            {care.length > 0 && (
                <section className="content-section content-section-alt">
                    <div className="inner">
                        <SectionHeading eyebrow={<Editable k="pricing.care-eyebrow">Hosting and care</Editable>} title={<Editable k="pricing.care-title">Someone looking after it, every month</Editable>} intro={<Editable k="pricing.care-intro">Every site I host is on a care plan, starting the month it launches. Change plans or cancel with 30 days’ notice.</Editable>} />
                        <div className="plan-grid">
                            {care.map((plan) => <PlanCard key={plan._id} plan={plan} buttonText={"Choose " + plan.name} />)}
                        </div>
                    </div>
                </section>
            )}

            {addons.length > 0 && (
                <section className="content-section">
                    <div className="inner pricing-addons">
                        <div>
                            <Editable k="pricing.addons-eyebrow" as="p" className="eyebrow">Add-ons</Editable>
                            <h2><Editable k="pricing.addons-title">And everything in between</Editable></h2>
                            <Editable k="pricing.addons-text" as="p" className="lead">Smaller jobs, extra hours, and work on tools you already use.</Editable>
                        </div>
                        <ul className="pricing-addon-list">
                            {addons.map((plan) => (
                                <li key={plan._id}>
                                    <div>
                                        <b>{plan.name}</b>
                                        {plan.summary && <span>{plan.summary}</span>}
                                    </div>
                                    <strong>{priceText(plan)}</strong>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
            )}

            <section className="content-section content-section-alt">
                <div className="inner">
                    <SectionHeading eyebrow={<Editable k="pricing.faq-eyebrow">Questions</Editable>} title={<Editable k="pricing.faq-title">Good things to ask before you hire anyone</Editable>} />
                    <FaqList />
                    <p className="pricing-more">Don’t see yours? <Link to="/start?type=Just%20a%20question">Ask me directly &rarr;</Link></p>
                </div>
            </section>

            <CtaBand title={<Editable k="pricing.cta-title">Want an exact price?</Editable>} text={<Editable k="pricing.cta-text">Tell me about your project and I’ll send a written proposal within three business days of our call.</Editable>}>
                <ButtonLink to="/start" text="Start a project" kind="white" />
                <ButtonLink to="/process" text="How it works" kind="light" />
            </CtaBand>
        </main>
    );
};

export default Pricing;
