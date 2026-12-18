import "./Home.css";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import ButtonLink from "../../components/button/ButtonLink";
import SectionHeading from "../../components/section-heading/SectionHeading";
import ProjectCard from "../../components/project-card/ProjectCard";
import PlanCard from "../../components/plan-card/PlanCard";
import BrowserFrame from "../../components/browser-frame/BrowserFrame";
import ServiceIcon from "../../components/service-icon/ServiceIcon";
import AdminShowcase from "../../components/admin-showcase/AdminShowcase";
import CtaBand from "../../components/cta-band/CtaBand";
import Editable from "../../components/editable/Editable";
import { loadList, imageUrl } from "../../api";
import { priceText } from "../../format";
import "../../components/project-card/ProjectCard.css";
import "../../components/plan-card/PlanCard.css";

// what every site comes with: shown under the admin drawing
const included = [
    { title: "Edit right on the page", text: "Click the words or photos on your site, change them, press Save." },
    { title: "Your team, your rules", text: "Give each person an account that only changes what they need." },
    { title: "One inbox for every form", text: "Messages are saved, emailed to you, and answered with a confirmation." },
    { title: "Search, built in", text: "Titles, sitemap, redirects and visitor numbers on one dashboard." }
];

// the short version of the Process page
const quickSteps = [
    { title: "Intro call", text: "Free, 30 minutes. We talk about what you need." },
    { title: "Fixed proposal", text: "Pages, features, price and timeline, in writing." },
    { title: "Live preview", text: "Real pages on a private link, with two rounds of changes." },
    { title: "Launch and training", text: "Your site goes live and your team learns the admin." }
];

const Home = () => {
    const [projects, setProjects] = useState([]);
    const [projectsLoading, setProjectsLoading] = useState(true);
    const [projectsFailed, setProjectsFailed] = useState(false);
    const [services, setServices] = useState([]);
    const [servicesLoading, setServicesLoading] = useState(true);
    const [servicesFailed, setServicesFailed] = useState(false);
    const [plans, setPlans] = useState([]);
    const [plansLoading, setPlansLoading] = useState(true);
    const [plansFailed, setPlansFailed] = useState(false);

    useEffect(() => {
        loadList("/api/projects", setProjects, setProjectsLoading, setProjectsFailed);
        loadList("/api/services", setServices, setServicesLoading, setServicesFailed);
        loadList("/api/plans", setPlans, setPlansLoading, setPlansFailed);
    }, []);

    const featured = projects.filter((project) => project.featured);
    // the hero shows the featured projects that have a screenshot, stacked
    const heroShots = featured.filter((project) => project.img_url).slice(0, 3);
    const builds = plans.filter((plan) => plan.group == "Website builds");
    const care = plans.filter((plan) => plan.group == "Care plans");
    const lowestCare = care.filter((plan) => plan.price).sort((a, b) => a.price - b.price)[0];

    return (
        <main id="home" className="page">
            <section className="home-hero">
                <div className="inner home-hero-grid">
                    <div className="home-hero-text">
                        <Editable k="home.eyebrow" as="p" className="eyebrow">Websites · Portals · Web apps</Editable>
                        <h1><Editable k="home.title">Websites you can actually run.</Editable></h1>
                        <Editable k="home.intro" as="p" className="lead">I’m Carter Threatt. I design and build custom websites, client portals and web apps for nonprofits and small businesses, and every one comes with an admin your team can run without calling me.</Editable>
                        <div className="button-row">
                            <Link className="button button-white" to="/start">Start a project</Link>
                            <Link className="button button-light" to="/work">See the work</Link>
                        </div>
                    </div>

                    <div className={"home-hero-stack count-" + heroShots.length}>
                        {heroShots.map((project, index) => (
                            <Link key={project._id} to={"/work/" + project.slug} className={"home-hero-shot shot-" + (index + 1)} aria-label={project.title}>
                                <BrowserFrame src={imageUrl(project.img_url)} address={project.url_label} alt={"The " + project.title + " website"} eager />
                            </Link>
                        ))}
                    </div>
                </div>

                {featured.some((project) => project.url_label) && (
                    <div className="inner home-live">
                        <span className="home-live-label"><i></i>Live now</span>
                        {featured.filter((project) => project.url).map((project) => (
                            <a key={project._id} href={project.url} target="_blank" rel="noreferrer">{project.url_label || project.url.replace(/^https?:\/\//, "")} <span aria-hidden="true">&#8599;</span></a>
                        ))}
                    </div>
                )}
            </section>

            {!projectsFailed && (projectsLoading || featured.length > 0) && (
                <section className="content-section">
                    <div className="inner">
                        <div className="home-section-top">
                            <SectionHeading left eyebrow={<Editable k="home.work-eyebrow">Selected work</Editable>} title={<Editable k="home.work-title">Real organizations, running their own sites</Editable>} />
                            <ButtonLink to="/work" text="All work" kind="line" />
                        </div>
                        {projectsLoading && <p className="no-results">Loading the work...</p>}
                        <div className="project-grid">
                            {featured.map((project, index) => <ProjectCard key={project._id} project={project} large={index == 0} />)}
                        </div>
                    </div>
                </section>
            )}

            <section className="content-section content-section-dark home-admin">
                <div className="inner home-admin-grid">
                    <div>
                        <Editable k="home.admin-eyebrow" as="p" className="eyebrow">Included with every site</Editable>
                        <h2><Editable k="home.admin-title">The keys come with it.</Editable></h2>
                        <Editable k="home.admin-text" as="p" className="lead">Most small sites leave you two choices: learn a clunky builder, or pay someone for every typo. Every site I build has its own admin, made for the people who will actually use it.</Editable>
                        <ul className="home-included">
                            {included.map((item) => (
                                <li key={item.title}><b>{item.title}</b><span>{item.text}</span></li>
                            ))}
                        </ul>
                    </div>
                    <AdminShowcase />
                </div>
            </section>

            {!servicesFailed && (servicesLoading || services.length > 0) && (
                <section className="content-section">
                    <div className="inner">
                        <div className="home-section-top">
                            <SectionHeading left eyebrow={<Editable k="home.services-eyebrow">What I build</Editable>} title={<Editable k="home.services-title">More than a homepage</Editable>} />
                            <ButtonLink to="/services" text="All services" kind="line" />
                        </div>
                        <div className="home-services">
                            {services.slice(0, 4).map((service) => (
                                <Link key={service._id} to="/services" className="home-service">
                                    <span className="home-service-icon"><ServiceIcon name={service.icon} /></span>
                                    <h3>{service.title}</h3>
                                    <p>{service.summary}</p>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            <section className="content-section content-section-alt">
                <div className="inner">
                    <SectionHeading eyebrow={<Editable k="home.process-eyebrow">How it works</Editable>} title={<Editable k="home.process-title">From first call to launch, in plain English</Editable>} />
                    <ol className="home-steps">
                        {quickSteps.map((step, index) => (
                            <li key={step.title}>
                                <span className="home-step-number">{String(index + 1).padStart(2, "0")}</span>
                                <h3>{step.title}</h3>
                                <p>{step.text}</p>
                            </li>
                        ))}
                    </ol>
                    <div className="button-row centered home-steps-more">
                        <ButtonLink to="/process" text="See every step" kind="line" />
                    </div>
                </div>
            </section>

            {!plansFailed && (plansLoading || builds.length > 0) && (
                <section className="content-section">
                    <div className="inner">
                        <SectionHeading eyebrow={<Editable k="home.pricing-eyebrow">Pricing</Editable>} title={<Editable k="home.pricing-title">Fixed prices. No surprises.</Editable>} intro={<Editable k="home.pricing-intro">Every build is quoted up front, in writing. Registered nonprofits get 15% off.</Editable>} />
                        <div className="plan-grid">
                            {builds.map((plan) => <PlanCard key={plan._id} plan={plan} />)}
                        </div>
                        {lowestCare && (
                            <p className="home-care-note">Hosting and care plans from <b>{priceText(lowestCare)}</b>. <Link to="/pricing">Compare care plans &rarr;</Link></p>
                        )}
                    </div>
                </section>
            )}

            <CtaBand eyebrow={<Editable k="home.cta-eyebrow">Let’s build something</Editable>} title={<Editable k="home.cta-title">Tell me what you’re working on.</Editable>} text={<Editable k="home.cta-text">A few questions, and I’ll reply within two business days to set up a free intro call.</Editable>}>
                <ButtonLink to="/start" text="Start a project" kind="white" />
                <ButtonLink to="/work" text="See the work" kind="light" />
            </CtaBand>
        </main>
    );
};

export default Home;
