import "./Project.css";
import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import BrowserFrame from "../../components/browser-frame/BrowserFrame";
import StatusMessage from "../../components/status-message/StatusMessage";
import CtaBand from "../../components/cta-band/CtaBand";
import ButtonLink from "../../components/button/ButtonLink";
import Editable from "../../components/editable/Editable";
import NotFound from "../not-found/NotFound";
import { loadList, imageUrl } from "../../api";
import { lines, paragraphs, commaList } from "../../format";
import site from "../../site";

// One project's own page, at /work/<its web address>
const Project = () => {
    const { slug } = useParams();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        loadList("/api/projects", setProjects, setLoading, setFailed);
    }, []);

    const index = projects.findIndex((item) => item.slug == slug);
    const project = projects[index];
    // the next project in the Work page's order, so people keep going
    const next = projects.length > 1 && index >= 0 ? projects[(index + 1) % projects.length] : null;

    // the browser tab's title (SeoHead leaves project pages to set their own)
    useEffect(() => {
        if (project) {
            document.title = project.title + " · Work | " + site.name;
        }
    }, [project]);

    if (!loading && !failed && !project) {
        return <NotFound />;
    }

    return (
        <main id="project" className="page">
            {loading && <section className="content-section"><StatusMessage kind="loading" title="Loading the project..." text="Just a moment." /></section>}
            {failed && <section className="content-section"><StatusMessage kind="error" title="The project didn’t load" text="Please refresh the page to try again." /></section>}

            {project && (
                <>
                    <section className="project-hero">
                        <div className="inner">
                            <Link to="/work" className="project-back">&larr; All work</Link>
                            <p className="eyebrow">{project.kind}{project.year ? " · " + project.year : ""}</p>
                            <h1>{project.title}</h1>
                            {project.summary && <p className="lead">{project.summary}</p>}
                            {project.url && (
                                <div className="button-row">
                                    <a className="button button-white" href={project.url} target="_blank" rel="noreferrer">Visit {project.url_label || "the site"} <span aria-hidden="true">&nbsp;&#8599;</span></a>
                                </div>
                            )}
                            <BrowserFrame className="project-shot" src={imageUrl(project.img_url)} address={project.url_label || (project.url ? project.url.replace(/^https?:\/\//, "") : "")} label={project.kind} alt={"The " + project.title + " website"} eager />
                        </div>
                    </section>

                    <section className="content-section project-body">
                        <div className="inner project-grid-body">
                            <div className="prose project-story">
                                {paragraphs(project.story).map((text) => <p key={text}>{text}</p>)}
                            </div>
                            <aside className="project-facts">
                                {project.client && <div><span>Client</span><b>{project.client}</b></div>}
                                <div><span>Kind</span><b>{project.kind}</b></div>
                                {project.year && <div><span>Year</span><b>{project.year}</b></div>}
                                {commaList(project.stack).length > 0 && (
                                    <div>
                                        <span>Built with</span>
                                        <ul className="project-stack">
                                            {commaList(project.stack).map((item) => <li key={item}>{item}</li>)}
                                        </ul>
                                    </div>
                                )}
                                {project.url && <div><span>Live</span><a href={project.url} target="_blank" rel="noreferrer">{project.url_label || project.url} &#8599;</a></div>}
                            </aside>
                        </div>
                    </section>

                    {lines(project.features).length > 0 && (
                        <section className="content-section content-section-alt">
                            <div className="inner">
                                <p className="eyebrow">What it does</p>
                                <ul className="project-features">
                                    {lines(project.features).map((item, number) => (
                                        <li key={item}><span>{String(number + 1).padStart(2, "0")}</span>{item}</li>
                                    ))}
                                </ul>
                            </div>
                        </section>
                    )}

                    {next && next.slug != project.slug && (
                        <section className="content-section">
                            <div className="inner">
                                <Link to={"/work/" + next.slug} className="project-next">
                                    <span className="eyebrow">Next project</span>
                                    <span className="project-next-title">{next.title} <span aria-hidden="true">&rarr;</span></span>
                                    {next.summary && <span className="project-next-summary">{next.summary}</span>}
                                </Link>
                            </div>
                        </section>
                    )}

                    <CtaBand title={<Editable k="project.cta-title">Need something like this?</Editable>} text={<Editable k="project.cta-text">Tell me about your organization and what your site needs to do.</Editable>}>
                        <ButtonLink to="/start" text="Start a project" kind="white" />
                        <ButtonLink to="/pricing" text="See pricing" kind="light" />
                    </CtaBand>
                </>
            )}
        </main>
    );
};

export default Project;
