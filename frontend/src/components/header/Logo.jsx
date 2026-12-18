import "./Logo.css";
import { Link } from "react-router-dom";
import Mark from "../brand/Mark";
import site from "../../site";

// The mark and the wordmark ("cthreatt."), drawn in code so they follow light and dark mode
const Logo = () => {
    return (
        <Link to="/" className="logo" aria-label={site.name + ", home"}>
            <Mark size={36} />
            <span className="logo-word">{site.wordmark}<span className="logo-dot">.</span></span>
        </Link>
    );
};

export default Logo;
