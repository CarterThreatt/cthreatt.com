import "./Logo.css";
import { Link } from "react-router-dom";
import Mark from "../brand/Mark";
import site from "../../site";

// The gold icon and the THREATT wordmark with a short gold rule under it, drawn in code so they follow light and dark mode
const Logo = () => {
    return (
        <Link to="/" className="logo" aria-label={site.name + ", home"}>
            <Mark size={34} />
            <span className="logo-words">
                <span className="logo-word">{site.wordmark}</span>
                <span className="logo-rule"></span>
            </span>
        </Link>
    );
};

export default Logo;
