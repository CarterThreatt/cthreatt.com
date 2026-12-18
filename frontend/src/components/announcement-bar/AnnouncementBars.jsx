import "./AnnouncementBars.css";
import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { loadList } from "../../api";
import { today } from "../../dates";

const icons = {
    Sparkle: <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2c.6 4.8 2.2 6.4 7 7-4.8.6-6.4 2.2-7 7-.6-4.8-2.2-6.4-7-7 4.8-.6 6.4-2.2 7-7z" /></svg>,
    Calendar: <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 2h2v2h6V2h2v2h2.5A1.5 1.5 0 0 1 21 5.5v14a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19.5v-14A1.5 1.5 0 0 1 4.5 4H7zM5 9v10h14V9z" /></svg>,
    Code: <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m8.6 6.4 1.4 1.4L5.8 12l4.2 4.2-1.4 1.4L3 12zm6.8 0L21 12l-5.6 5.6-1.4-1.4 4.2-4.2L14 7.8z" /></svg>,
    Star: <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2l-6.1 3.4 1.4-6.8L2.2 9.1l6.9-.8z" /></svg>,
    None: null
};

// the colors on the admin page's Announcements form -> their css (AnnouncementBars.css)
const themeClass = {
    Indigo: "bar-navy",
    Ink: "bar-blue",
    Sweetgrass: "bar-grey",
    Green: "bar-green"
};

// The announcement strips under the menu (set on the admin page's Announcements tab).
// A strip shows while it is active and today is between its start and end dates.
const AnnouncementBars = () => {
    const [announcements, setAnnouncements] = useState([]);
    const location = useLocation();

    useEffect(() => {
        loadList("/api/announcements", setAnnouncements, () => {}, () => {});
    }, []);

    const now = today();
    const onHomepage = location.pathname == "/";
    const showing = announcements.filter((item) =>
        item.active &&
        (!item.start_date || item.start_date <= now) &&
        (!item.end_date || item.end_date >= now) &&
        (item.show_on == "Every page" || onHomepage)
    );

    if (showing.length == 0) {
        return null;
    }

    return (
        <div className="announcements">
            {showing.map((item) => {
                const icon = icons[item.icon] || null;
                const button = item.button_text && item.link_url && (
                    item.link_url.startsWith("/")
                        ? <Link className="bar-button" to={item.link_url}>{item.button_text}</Link>
                        : <a className="bar-button" href={item.link_url} target="_blank" rel="noreferrer">{item.button_text}</a>
                );
                return (
                    <div className={"bar " + (themeClass[item.theme] || "bar-navy")} key={item._id} role="region" aria-label="Announcement">
                        <div className="bar-inner">
                            <p className="bar-title">{icon}<span>{item.title}</span>{icon}</p>
                            {item.details && <p className="bar-details">{item.details}</p>}
                            {button}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default AnnouncementBars;
