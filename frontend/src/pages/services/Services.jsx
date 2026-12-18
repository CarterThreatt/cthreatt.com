import "./Services.css";
import { useState, useEffect } from "react";
import PageHero from "../../components/page-hero/PageHero";
import SectionHeading from "../../components/section-heading/SectionHeading";
import ServiceIcon from "../../components/service-icon/ServiceIcon";
import StatusMessage from "../../components/status-message/StatusMessage";
import CtaBand from "../../components/cta-band/CtaBand";
import ButtonLink from "../../components/button/ButtonLink";
import Editable from "../../components/editable/Editable";
import { loadList } from "../../api";
import { lines } from "../../format";

// what every site's admin can do (the same on every site I build)
const adminFeatures = [
    ["Edit this page", "Change words and photos right where they are on the site"],
    ["Your own lists", "Events, team, listings, galleries, stories: whatever you post often"],
    ["Users and permissions", "Each person changes only what you allow"],
    ["Activity log", "See who changed what, and when"],
    ["Messages", "Every form saved in one inbox, emailed to you, with a confirmation sent back"],
    ["Announcements", "Banners that turn themselves on and off by date"],
    ["SEO", "Page titles, descriptions, share pictures and a sitemap"],
    ["Redirects", "Old links keep working, and you can see broken ones people tried"],
    ["Visitor numbers", "Google Analytics on your dashboard, no extra log in"],
    ["Photo focus", "Mark the part of a photo that should never be cropped"],
    ["Light and dark mode", "The site follows each visitor’s phone or computer"],
    ["Undo", "Every page text change is saved, so you can go back"]
];

// the tools I build with and connect to
const tools = ["React", "Node.js", "Express", "MongoDB Atlas", "Render", "Python", "GitHub Actions", "Google Workspace", "Google Analytics", "Bloomerang", "OneCause", "Qgiv", "JotForm", "Xero"];

const Services = () => {
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        loadList("/api/services", setServices, setLoading, setFailed);
    }, []);

    return (
        <main id="services" className="page">
            <PageHero
                eyebrow={<Editable k="services.eyebrow">Services</Editable>}
                title={<Editable k="services.title">From a five-page site to a full portal</Editable>}
                intro={<Editable k="services.intro">I design, build, host and look after everything I make, so you have one person who knows your site inside and out.</Editable>} />

            <section className="content-section">
                <div className="inner">
                    {loading && <StatusMessage kind="loading" title="Loading..." text="Just a moment." />}
                    {failed && <StatusMessage kind="error" title="This didn’t load" text="Please refresh the page to try again." />}
                    <div className="services-grid">
                        {services.map((service) => (
                            <article key={service._id} className="service-card">
                                <span className="service-icon"><ServiceIcon name={service.icon} /></span>
                                <h2>{service.title}</h2>
                                <p>{service.summary}</p>
                                {lines(service.points).length > 0 && (
                                    <ul>
                                        {lines(service.points).map((point) => <li key={point}>{point}</li>)}
                                    </ul>
                                )}
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            <section className="content-section content-section-alt">
                <div className="inner">
                    <SectionHeading eyebrow={<Editable k="services.admin-eyebrow">Every site includes</Editable>} title={<Editable k="services.admin-title">An admin built for the people who use it</Editable>} intro={<Editable k="services.admin-intro">No page builder, no plugins, nothing to learn that you won’t use. Here’s what your team gets on day one.</Editable>} />
                    <ul className="services-admin">
                        {adminFeatures.map(([title, text]) => (
                            <li key={title}><b>{title}</b><span>{text}</span></li>
                        ))}
                    </ul>
                </div>
            </section>

            <section className="content-section">
                <div className="inner services-tools">
                    <div>
                        <Editable k="services.tools-eyebrow" as="p" className="eyebrow">Under the hood</Editable>
                        <h2><Editable k="services.tools-title">Modern tools, and the ones you already use</Editable></h2>
                        <Editable k="services.tools-text" as="p" className="lead">Sites are written in React with their own Node.js server and database, so they’re fast and nothing is there that you aren’t using. I also connect to the platforms nonprofits and small businesses already pay for.</Editable>
                    </div>
                    <ul className="services-tool-list">
                        {tools.map((tool) => <li key={tool}>{tool}</li>)}
                    </ul>
                </div>
            </section>

            <CtaBand title={<Editable k="services.cta-title">Not sure what you need?</Editable>} text={<Editable k="services.cta-text">That’s what the intro call is for. Tell me what’s not working, and I’ll tell you what I’d build.</Editable>}>
                <ButtonLink to="/start" text="Start a project" kind="white" />
                <ButtonLink to="/pricing" text="See pricing" kind="light" />
            </CtaBand>
        </main>
    );
};

export default Services;
