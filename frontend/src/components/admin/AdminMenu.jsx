import "./AdminMenu.css";
import { useState, useEffect } from "react";

// The admin page's menu. Dashboard and Messages sit on top. Everything else is in groups
// that slide open one at a time, so the menu stays short. The group you're working in opens by itself.
// The search box finds any section by name or by what's in it (try "privacy", "logos" or "404").
// On phones the whole menu is behind one button.

// the groups, in this order. A group with only one section shows that section on its own.
const groupOrder = ["Inbox", "Clients", "Portfolio", "Business", "Website", "Search & Links", "Admin"];

const lockIcon = <svg viewBox="0 0 24 24" aria-label="Locked"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg>;
const chevron = <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const searchIcon = <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;

const AdminMenu = (props) => {
    const current = props.current;
    const [openGroup, setOpenGroup] = useState(current.group || "");
    const [query, setQuery] = useState("");

    // when the section changes (like from a Dashboard tile), open its group
    useEffect(() => {
        if (current.group) {
            setOpenGroup(current.group);
        }
    }, [current.key, current.group]);

    const groups = groupOrder
        .map((name) => ({ name: name, items: props.tabs.filter((section) => section.group == name) }))
        .filter((group) => group.items.length > 0);

    // every word typed has to be in the section's name, group, or keywords
    const words = query.toLowerCase().split(" ").filter((word) => word);
    const found = props.tabs.filter((section) => {
        const text = (section.tab + " " + (section.group || "") + " " + (section.keywords || "")).toLowerCase();
        return words.every((word) => text.includes(word));
    });

    const pick = (key) => {
        setQuery("");
        props.onPick(key);
    };

    const searchKeys = (e) => {
        if (e.key == "Enter" && found.length > 0) {
            pick(found[0].key);
        }
        if (e.key == "Escape") {
            setQuery("");
        }
    };

    const item = (section, extra) => (
        <button
            key={section.key}
            type="button"
            aria-current={current.key == section.key ? "page" : undefined}
            className={"admin-menu-item" + (extra ? " " + extra : "") + (current.key == section.key ? " active" : "") + (section.locked ? " is-locked" : "")}
            title={section.locked ? "You don’t have access yet" : undefined}
            onClick={() => pick(section.key)}>
            <span>{section.tab}{extra == "admin-menu-found" && section.group && <small>{section.group}</small>}</span>
            {section.locked && lockIcon}
        </button>
    );

    return (
        <nav className="admin-menu" aria-label="Admin sections">
            <button type="button" className="admin-menu-toggle" aria-expanded={props.open} onClick={() => props.setOpen(!props.open)}>
                <span><small>{current.group || "Website Admin"}</small>{current.tab}</span>
                {chevron}
            </button>
            <div className={props.open ? "admin-menu-list open" : "admin-menu-list"}>
                <label className="admin-menu-search">
                    {searchIcon}
                    <input
                        type="search"
                        value={query}
                        placeholder="Find a section"
                        aria-label="Find a section"
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={searchKeys} />
                </label>

                {words.length > 0 && (
                    <div className="admin-menu-results">
                        {found.length == 0 && <p className="admin-menu-none">Nothing matches “{query}”.</p>}
                        {found.map((section) => item(section, "admin-menu-found"))}
                    </div>
                )}

                {words.length == 0 && (
                    <>
                        {props.tabs.filter((section) => section.key == "dashboard").map((section) => item(section, "admin-menu-home"))}
                        {groups.map((group) => {
                            // one section on its own, like Shop or Messages
                            if (group.items.length == 1) {
                                return item(group.items[0], "admin-menu-solo");
                            }
                            const open = openGroup == group.name;
                            const here = group.items.find((section) => section.key == current.key);
                            return (
                                <div className={open ? "admin-acc open" : "admin-acc"} key={group.name}>
                                    <button type="button" className={here ? "admin-acc-head has-current" : "admin-acc-head"} aria-expanded={open} onClick={() => setOpenGroup(open ? "" : group.name)}>
                                        <span>{group.name}</span>
                                        {/* when it's closed, show what's in it at a glance */}
                                        <small>{open ? "" : (here ? here.tab : group.items.length)}</small>
                                        {chevron}
                                    </button>
                                    <div className="admin-acc-body">
                                        <div>
                                            {group.items.map((section) => item(section))}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </>
                )}
            </div>
        </nav>
    );
};

export default AdminMenu;
