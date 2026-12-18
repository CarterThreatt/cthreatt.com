import "./Footer.css";
import { Link } from "react-router-dom";
import site from "../../site";
import Mark from "../brand/Mark";
import ThemeToggle from "../theme-toggle/ThemeToggle";
import Editable from "../editable/Editable";
import "../button/Button.css";

const explore = [
    { title: "Work", to: "/work" },
    { title: "Services", to: "/services" },
    { title: "Pricing", to: "/pricing" },
    { title: "Process", to: "/process" },
    { title: "About", to: "/about" }
];

const Footer = () => {
    return (
        <footer className="footer">
            <div className="inner">
                <div className="footer-top">
                    <div className="footer-brand">
                        <Link to="/" className="footer-logo" aria-label={site.name + ", home"}>
                            <Mark size={48} />
                            <span className="footer-words">
                                <span className="footer-word">{site.wordmark}</span>
                                <span className="footer-rule"></span>
                            </span>
                        </Link>
                        <Editable k="footer.tagline" as="p" className="footer-tag">Custom websites, portals and web apps, each with an admin you can run yourself. Built in South Carolina.</Editable>
                        <Link className="button button-solid" to="/start">Start a project</Link>
                    </div>

                    <nav className="footer-links" aria-label="Footer">
                        <div>
                            <p className="footer-heading">Explore</p>
                            {explore.map((link) => <Link key={link.to} to={link.to}>{link.title}</Link>)}
                        </div>
                        <div>
                            <p className="footer-heading">Get in touch</p>
                            <Link to="/start">Start a project</Link>
                            <Link to="/portal">Client portal</Link>
                            <a href={"mailto:" + site.email}>{site.email}</a>
                            <p className="footer-area">{site.area}</p>
                            <div className="footer-social">
                                <a href={site.github} target="_blank" rel="noreferrer" aria-label="GitHub">
                                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.6 2.4 1.1 3 .9.1-.7.4-1.1.6-1.4-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.3 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z" /></svg>
                                </a>
                                {site.linkedin && (
                                    <a href={site.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn">
                                        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.9 8.6H3.6V20h3.3zM5.3 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM20.4 13.4c0-3.1-1.7-4.9-4.2-4.9-1.6 0-2.6.9-3 1.6V8.6H9.9V20h3.3v-5.9c0-1.6.6-2.7 2-2.7s1.9 1.2 1.9 2.8V20h3.3z" /></svg>
                                    </a>
                                )}
                            </div>
                        </div>
                    </nav>
                </div>

                <div className="footer-bottom">
                    <p className="footer-copy">© {new Date().getFullYear()} {site.legalName}. Designed and built by {site.owner} in South Carolina.</p>
                    <ThemeToggle />
                    <Link className="footer-privacy" to="/legal">Terms &amp; Privacy</Link>
                    {/* quiet, so it's there without standing out */}
                    <Link className="footer-admin" to="/admin"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg>Admin</Link>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
