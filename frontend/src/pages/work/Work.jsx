import "./Work.css";
import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import PageHero from "../../components/page-hero/PageHero";
import ProjectCard from "../../components/project-card/ProjectCard";
import StatusMessage from "../../components/status-message/StatusMessage";
import CtaBand from "../../components/cta-band/CtaBand";
import ButtonLink from "../../components/button/ButtonLink";
import Editable from "../../components/editable/Editable";
import { loadList } from "../../api";
import { workFilters } from "../../format";
import "../../components/project-card/ProjectCard.css";

// The Work page: every project that isn't hidden, in the order set on the admin page's Work tab.
// The buttons at the top narrow it down; a link can pick one, like /work?show=apps
const Work = () => {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [params, setParams] = useSearchParams();
    const current = workFilters.find((filter) => filter.key == params.get("show")) || workFilters[0];

    useEffect(() => {
        loadList("/api/projects", setProjects, setLoading, setFailed);
    }, []);

    const shown = current.key == "all" ? projects : projects.filter((project) => current.kinds.includes(project.kind));
    // only the filters that have something in them
    const usable = workFilters.filter((filter) => filter.key == "all" || projects.some((project) => filter.kinds.includes(project.kind)));

    const pick = (key) => {
        setParams(key == "all" ? {} : { show: key }, { replace: true });
    };

    return (
        <main id="work" className="page">
            <PageHero
                eyebrow={<Editable k="work.eyebrow">Work</Editable>}
                title={<Editable k="work.title">Sites, portals and tools that organizations run every day</Editable>}
                intro={<Editable k="work.intro">Everything here was designed and built by me, from the database up. The live sites are run by their own teams through the admin I built for them.</Editable>} />

            <section className="content-section">
                <div className="inner">
                    {usable.length > 1 && (
                        <div className="work-filters" role="group" aria-label="Show">
                            {usable.map((filter) => (
                                <button type="button" key={filter.key} className={filter.key == current.key ? "work-filter active" : "work-filter"} aria-pressed={filter.key == current.key} onClick={() => pick(filter.key)}>
                                    {filter.label}
                                </button>
                            ))}
                        </div>
                    )}

                    {loading && <StatusMessage kind="loading" title="Loading the work..." text="Just a moment." />}
                    {failed && <StatusMessage kind="error" title="The work didn’t load" text="Please refresh the page to try again." />}
                    {!loading && !failed && shown.length == 0 && <p className="no-results">Nothing here yet.</p>}

                    <div className="project-grid">
                        {shown.map((project) => <ProjectCard key={project._id} project={project} />)}
                    </div>
                </div>
            </section>

            <CtaBand title={<Editable k="work.cta-title">Want yours on this page?</Editable>} text={<Editable k="work.cta-text">Tell me what you need. I’ll reply within two business days.</Editable>}>
                <ButtonLink to="/start" text="Start a project" kind="white" />
                <ButtonLink to="/pricing" text="See pricing" kind="light" />
            </CtaBand>
        </main>
    );
};

export default Work;
