import "./ProjectCard.css";
import { Link } from "react-router-dom";
import BrowserFrame from "../browser-frame/BrowserFrame";
import { imageUrl } from "../../api";

// One project on the Work page and the homepage. The whole card opens the project's page.
//   project   the project from /api/projects
//   large     the bigger card (the homepage's first project)
const ProjectCard = (props) => {
    const project = props.project;
    return (
        <Link to={"/work/" + project.slug} className={"project-card" + (props.large ? " project-card-large" : "")}>
            <BrowserFrame src={imageUrl(project.img_url)} address={project.url_label || (project.url ? project.url.replace(/^https?:\/\//, "") : "")} label={project.kind} alt={"The " + project.title + " website"} />
            <span className="project-card-text">
                <span className="project-card-meta">{project.kind}{project.year ? " · " + project.year : ""}</span>
                <span className="project-card-title">{project.title}</span>
                {project.summary && <span className="project-card-summary">{project.summary}</span>}
                <span className="project-card-more">See the project <span aria-hidden="true">&rarr;</span></span>
            </span>
        </Link>
    );
};

export default ProjectCard;
