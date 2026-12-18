import "./NavDropdown.css";
import { useState, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";

// A menu item with a list under it (like a group of pages). A link with href opens another website in a new tab. On a computer the list drops down when
// the mouse is over it or it is clicked. On a phone it opens inside the menu when tapped.
const NavDropdown = (props) => {
    const [open, setOpen] = useState(false);
    const location = useLocation();

    // going to a new page closes it
    useEffect(() => {
        setOpen(false);
    }, [location.pathname]);

    // it shows as the current page when you are on any page in its list
    const current = props.links.some((link) => link.to && location.pathname.startsWith(link.to));

    // only a real mouse opens it on hover. On a phone a tap also counts as a "hover",
    // which would open it and then the tap's click would close it right away.
    const canHover = () => window.matchMedia("(hover: hover) and (min-width: 1100px)").matches;

    const pick = () => {
        setOpen(false);
        props.onClick();
    };

    return (
        <li
            className={open ? "nav-item nav-drop open" : "nav-item nav-drop"}
            onMouseEnter={() => canHover() && setOpen(true)}
            onMouseLeave={() => canHover() && setOpen(false)}>
            <button type="button" className={current ? "nav-link nav-drop-toggle active" : "nav-link nav-drop-toggle"} aria-expanded={open} onClick={() => setOpen(!open)}>
                {props.title}
                <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <ul className="nav-drop-list">
                {props.links.map((link) => (
                    <li key={link.to || link.href}>
                        {link.href ? (
                            <a href={link.href} className="nav-drop-link" target="_blank" rel="noreferrer" onClick={pick}>
                                <b>{link.title} <span className="nav-drop-out" aria-hidden="true">&#8599;</span></b>
                                {link.text && <span>{link.text}</span>}
                            </a>
                        ) : (
                            <NavLink to={link.to} className="nav-drop-link" onClick={pick}>
                                <b>{link.title}</b>
                                {link.text && <span>{link.text}</span>}
                            </NavLink>
                        )}
                    </li>
                ))}
            </ul>
        </li>
    );
};

export default NavDropdown;
