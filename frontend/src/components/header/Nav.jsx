import "./Nav.css";
import React, { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import NavItem from "./NavItem";
import NavToggle from "./NavToggle";
import NavDropdown from "./NavDropdown";

// Each link points to a route set up in index.js. A link with "links" is a drop down menu.
// A link with href (instead of to) opens another website in a new tab.
const links = [
    { title: "Work", to: "/work" },
    { title: "Services", to: "/services" },
    { title: "Pricing", to: "/pricing" },
    { title: "Process", to: "/process" },
    { title: "About", to: "/about" }
];

const Nav = () => {
    const [menuOpen, setMenuOpen] = React.useState(false);
    const location = useLocation();

    // keeps the page from scrolling behind the open menu on phones
    useEffect(() => {
        document.body.style.overflow = menuOpen ? "hidden" : "";
        return () => {
            document.body.style.overflow = "";
        };
    }, [menuOpen]);

    // going to any new page closes the menu, even from a link outside the menu
    useEffect(() => {
        setMenuOpen(false);
    }, [location.pathname]);

    const toggleMenu = () => {
        setMenuOpen(!menuOpen);
    };

    // picking a page closes the menu again
    const closeMenu = () => {
        setMenuOpen(false);
    };

    return (
        <nav className="nav">
            <NavToggle open={menuOpen} onToggle={toggleMenu} />
            <ul className={menuOpen ? "nav-list show" : "nav-list"}>
                {links.map((link) => link.links ? (
                    <NavDropdown
                        key={link.title}
                        title={link.title}
                        links={link.links}
                        onClick={closeMenu} />
                ) : (
                    <NavItem
                        key={link.title}
                        title={link.title}
                        to={link.to}
                        onClick={closeMenu} />
                ))}
                <li className="nav-item nav-give">
                    <Link to="/start" className="nav-give-link" onClick={closeMenu}>Start a project</Link>
                </li>
            </ul>
        </nav>
    );
};

export default Nav;
