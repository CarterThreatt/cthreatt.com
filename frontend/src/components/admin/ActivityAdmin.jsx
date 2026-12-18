import "./ActivityAdmin.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { API_URL } from "../../config";
import StatusMessage from "../status-message/StatusMessage";
import { authOptions } from "./auth";

const sectionNames = ["Account", "Users", "Work", "Pricing", "Services", "Process", "FAQs", "Page Text", "Legal Pages", "Site Images", "Announcements", "Photo Focus", "SEO", "Redirects", "Messages", "Form Settings"];

const dayName = (time) => {
    const day = new Date(time).toDateString();
    if (day == new Date().toDateString()) {
        return "Today";
    }
    if (day == new Date(Date.now() - 86400000).toDateString()) {
        return "Yesterday";
    }
    return new Date(time).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
};

const clock = (time) => new Date(time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

// The Activity tab, for super admins: everything anyone has changed on the admin page, and each sign in.
const ActivityAdmin = (props) => {
    const [items, setItems] = useState([]);
    const [more, setMore] = useState(false);
    const [users, setUsers] = useState([]);
    const [person, setPerson] = useState("");
    const [section, setSection] = useState("");
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    const load = async (before) => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (before) {
                params.set("before", before);
            }
            if (person) {
                params.set("user", person);
            }
            if (section) {
                params.set("section", section);
            }
            const response = await axios.get(API_URL + "/api/activity?" + params.toString(), authOptions(props.token));
            setItems(before ? [...items, ...response.data.items] : response.data.items);
            setMore(response.data.more);
        } catch (error) {
            setFailed(true);
        }
        setLoading(false);
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [person, section, props.token]);

    useEffect(() => {
        const loadUsers = async () => {
            try {
                const response = await axios.get(API_URL + "/api/users", authOptions(props.token));
                setUsers(response.data);
            } catch (error) {
                // the person filter just stays empty
            }
        };
        loadUsers();
    }, [props.token]);

    // group the list by day
    const days = [];
    items.forEach((item) => {
        const name = dayName(item.at);
        if (days.length == 0 || days[days.length - 1].name != name) {
            days.push({ name: name, items: [] });
        }
        days[days.length - 1].items.push(item);
    });

    return (
        <section className="admin-section">
            <div className="admin-section-head">
                <h2>Activity</h2>
            </div>
            <p className="admin-hint">Everything changed on the admin page, who changed it, and when. Only super admins can see this. It keeps a year of history.</p>

            <div className="activity-filters">
                <label className="form-field">
                    Person
                    <select value={person} onChange={(e) => setPerson(e.target.value)}>
                        <option value="">Everyone</option>
                        {users.map((user) => <option key={user._id} value={user._id}>{user.name}</option>)}
                    </select>
                </label>
                <label className="form-field">
                    Part of the site
                    <select value={section} onChange={(e) => setSection(e.target.value)}>
                        <option value="">Everything</option>
                        {sectionNames.map((name) => <option key={name}>{name}</option>)}
                    </select>
                </label>
            </div>

            {failed && <StatusMessage kind="error" title="The activity did not load" text="Refresh the page to try again." />}
            {!failed && !loading && items.length == 0 && <p className="no-results">Nothing here yet.</p>}

            {days.map((day) => (
                <div className="activity-day" key={day.name}>
                    <h3>{day.name}</h3>
                    <ul className="activity-list">
                        {day.items.map((item) => (
                            <li key={item._id} className={item.section == "Account" ? "is-quiet" : ""}>
                                <span className="activity-time">{clock(item.at)}</span>
                                <span className="activity-what"><b>{item.user_name}</b> {item.text.charAt(0).toLowerCase() + item.text.slice(1)}</span>
                                <span className="activity-section">{item.section}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}

            {loading && <p className="no-results">Loading...</p>}
            {!loading && more && <button type="button" className="button button-line activity-more" onClick={() => load(items[items.length - 1].at)}>Show older</button>}
        </section>
    );
};

export default ActivityAdmin;
