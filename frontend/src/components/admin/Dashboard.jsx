import "./Dashboard.css";
import axios from "axios";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { API_URL } from "../../config";
import StatusMessage from "../status-message/StatusMessage";
import { authOptions } from "./auth";

const greeting = () => {
    const hour = new Date().getHours();
    return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
};

const ago = (time) => {
    const minutes = Math.round((Date.now() - time) / 60000);
    if (minutes < 60) {
        return minutes <= 1 ? "just now" : minutes + " min ago";
    }
    const hours = Math.round(minutes / 60);
    if (hours < 24) {
        return hours + (hours == 1 ? " hour ago" : " hours ago");
    }
    const days = Math.round(hours / 24);
    return days + (days == 1 ? " day ago" : " days ago");
};

// "about.cta-title" -> "About · cta title"
const spotName = (key) => {
    const [page, ...rest] = key.split(".");
    return page.charAt(0).toUpperCase() + page.slice(1) + " · " + rest.join(" ").replace(/-/g, " ");
};

// The first page after signing in: what needs attention, what's coming up, and how the site is doing.
// Each card only shows when this person can change that part of the site.
const Dashboard = (props) => {
    const [data, setData] = useState(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const load = async () => {
            try {
                const response = await axios.get(API_URL + "/api/dashboard", authOptions(props.token));
                setData(response.data);
            } catch (error) {
                setFailed(true);
            }
        };
        load();
    }, [props.token]);

    if (failed) {
        return <StatusMessage kind="error" title="The dashboard did not load" text="Refresh the page to try again." />;
    }
    if (!data) {
        return <StatusMessage kind="loading" title="Loading..." text="Just a moment." />;
    }

    const can = (section) => props.me.role == "super" || props.me.permissions.includes(section);
    const expired = (data.announcements || []).filter((item) => item.expired);

    // the small boxes across the top, only the ones this person can act on
    const tiles = [];
    if (data.projects !== undefined) {
        const showing = data.projects.filter((item) => !item.hidden).length;
        tiles.push({ label: "Projects showing", value: showing, go: "projects" });
    }
    if (data.clients !== undefined) {
        tiles.push({ label: "New client requests", value: data.clients.new_requests, go: "clients", hot: data.clients.new_requests > 0 });
        tiles.push({ label: "Awaiting signature", value: data.clients.awaiting_signature, go: "clients" });
    }
    if (data.unread !== undefined) {
        tiles.push({ label: "Unread messages", value: data.unread, go: "forms", hot: data.unread > 0 });
    }
    if (data.requests !== undefined) {
        tiles.push({ label: "Access requests", value: data.requests.length, go: "users", hot: data.requests.length > 0 });
    }
    if (data.missing !== undefined) {
        tiles.push({ label: "Broken links found", value: data.missing, go: "redirects", hot: data.missing > 0 });
    }
    if (data.announcements !== undefined) {
        tiles.push({ label: "Announcements on", value: data.announcements.length, go: "announcements", note: expired.length > 0 ? expired.length + " past its end date" : "" });
    }

    return (
        <section className="admin-section dash">
            <div className="dash-hello">
                <h2>{greeting()}, {props.me.name.split(" ")[0]}</h2>
                <p>{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
            </div>

            {tiles.length > 0 && (
                <div className="dash-tiles">
                    {tiles.map((tile) => (
                        <button type="button" key={tile.label} className={tile.hot ? "dash-tile is-hot" : "dash-tile"} onClick={() => props.onGo(tile.go)}>
                            <span className="dash-tile-value">{tile.value}</span>
                            <span className="dash-tile-label">{tile.label}</span>
                            {tile.note && <span className="dash-tile-note">{tile.note}</span>}
                        </button>
                    ))}
                </div>
            )}

            <Analytics token={props.token} status={data.analytics} canSetUp={can("seo")} onGo={props.onGo} />

            <div className="dash-grid">
                {data.requests && data.requests.length > 0 && (
                    <div className="dash-card">
                        <h3>Waiting for your answer</h3>
                        <ul className="dash-list">
                            {data.requests.map((item) => <li key={item.name}><b>{item.name}</b><span>wants {item.wants.join(", ")}</span></li>)}
                        </ul>
                        <button type="button" className="dash-more" onClick={() => props.onGo("users")}>Answer in Users &rarr;</button>
                    </div>
                )}

                {data.activity && (
                    <div className="dash-card">
                        <h3>What everyone’s doing</h3>
                        {data.activity.length == 0 ? <p className="dash-empty">Nothing yet.</p> : (
                            <ul className="dash-list">
                                {data.activity.map((item) => <li key={item._id}><b>{item.user_name}</b><span>{item.text} · {ago(item.at)}</span></li>)}
                            </ul>
                        )}
                        <button type="button" className="dash-more" onClick={() => props.onGo("activity")}>All activity &rarr;</button>
                    </div>
                )}

                {data.latest && (
                    <div className="dash-card">
                        <h3>Latest messages</h3>
                        {data.latest.length == 0 ? <p className="dash-empty">No messages yet.</p> : (
                            <ul className="dash-list">
                                {data.latest.map((item, index) => (
                                    <li key={index} className={item.read ? "" : "is-unread"}><b>{item.name}</b><span>{item.form} · {ago(item.created)}</span></li>
                                ))}
                            </ul>
                        )}
                        <button type="button" className="dash-more" onClick={() => props.onGo("forms")}>All messages &rarr;</button>
                    </div>
                )}

                {data.projects && (
                    <div className="dash-card">
                        <h3>Work on the site</h3>
                        <ul className="dash-list">
                            {data.projects.map((item) => <li key={item.title}><b>{item.title}</b><span>{item.kind}{item.featured ? " · on the homepage" : ""}{item.hidden ? " · hidden" : ""}{item.picture ? "" : " · no picture yet"}</span></li>)}
                            {data.projects.length == 0 && <li><span>No projects yet. Add them on the Work tab, or run npm run seed on the server.</span></li>}
                        </ul>
                        <button type="button" className="dash-more" onClick={() => props.onGo("projects")}>Work &rarr;</button>
                    </div>
                )}

                {data.plans && (
                    <div className="dash-card">
                        <h3>Prices on the site</h3>
                        <ul className="dash-list">
                            {data.plans.map((item) => <li key={item.name}><b>{item.name}</b><span>{item.group} · {item.price === null || item.price === undefined ? "Ask" : (item.from ? "from " : "") + "$" + Number(item.price).toLocaleString("en-US") + " " + item.unit}</span></li>)}
                            {data.plans.length == 0 && <li><span>No prices showing. The Pricing page asks visitors to get in touch.</span></li>}
                        </ul>
                        <button type="button" className="dash-more" onClick={() => props.onGo("plans")}>Pricing &rarr;</button>
                    </div>
                )}

                {data.edits && (
                    <div className="dash-card">
                        <h3>Recent page edits</h3>
                        {data.edits.length == 0 ? <p className="dash-empty">No page text has been changed yet.</p> : (
                            <ul className="dash-list">
                                {data.edits.map((item, index) => <li key={index}><b className="dash-cap">{spotName(item.key)}</b><span>{item.by} · {ago(item.at)}</span></li>)}
                            </ul>
                        )}
                        <Link className="dash-more" to="/?edit=1">Edit the site &rarr;</Link>
                    </div>
                )}
            </div>
        </section>
    );
};

// ----- the Google Analytics card -----

const shortDay = (text) => new Date(text + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });

// "+12%" compared to the same number of days before
const change = (now, before) => {
    if (!before) {
        return null;
    }
    const percent = Math.round(((now - before) / before) * 100);
    return { text: (percent > 0 ? "+" : "") + percent + "%", up: percent >= 0 };
};

const channelNames = { "Organic Search": "Google & search", "Organic Social": "Social media", "Direct": "Typed in or bookmarked", "Referral": "Other websites", "Email": "Email", "Paid Search": "Search ads", "Unassigned": "Other" };

const Analytics = (props) => {
    const [days, setDays] = useState(7);
    const [report, setReport] = useState(null);

    useEffect(() => {
        if (!props.status.connected) {
            return;
        }
        setReport(null);
        const load = async () => {
            try {
                const response = await axios.get(API_URL + "/api/analytics?days=" + days, authOptions(props.token));
                setReport(response.data);
            } catch (error) {
                setReport({ error: "The numbers didn’t load. Refresh to try again." });
            }
        };
        load();
    }, [days, props.token, props.status.connected]);

    if (!props.status.connected) {
        return (
            <div className="dash-card dash-analytics dash-setup">
                <h3>Website visitors</h3>
                {props.status.tracking ? (
                    <p className="dash-ok">Tracking is on ({props.status.tracking}). Google Analytics is counting visits.</p>
                ) : (
                    <p>Tracking is off. {props.canSetUp ? <>Add your Measurement ID in the <button type="button" className="dash-inline" onClick={() => props.onGo("seo")}>SEO tab</button> to start counting visits.</> : "Ask a super admin to turn it on."}</p>
                )}
                <p className="dash-empty">To see the numbers right here, the server needs to be connected to Google Analytics (GA_PROPERTY_ID and GA_SERVICE_ACCOUNT in Render). Until then, they’re on <a href="https://analytics.google.com" target="_blank" rel="noreferrer">analytics.google.com</a>.</p>
            </div>
        );
    }

    return (
        <div className="dash-card dash-analytics">
            <div className="dash-analytics-head">
                <h3>Website visitors</h3>
                <div className="dash-range" role="group" aria-label="Time range">
                    {[7, 30].map((option) => (
                        <button type="button" key={option} className={days == option ? "active" : ""} aria-pressed={days == option} onClick={() => setDays(option)}>Last {option} days</button>
                    ))}
                </div>
            </div>

            {!report && <p className="dash-empty">Getting the numbers from Google...</p>}
            {report && report.error && <p className="forms-warning">{report.error}</p>}
            {report && !report.error && (
                <>
                    <div className="dash-stats">
                        {[["Visitors", "users"], ["Page views", "views"], ["Visits", "sessions"]].map(([label, key]) => {
                            const moved = change(report.totals[key], report.before[key]);
                            return (
                                <div className="dash-stat" key={key}>
                                    <span className="dash-stat-label">{label}</span>
                                    <span className="dash-stat-value">{report.totals[key].toLocaleString()}</span>
                                    {moved && <span className={moved.up ? "dash-stat-change is-up" : "dash-stat-change is-down"}>{moved.up ? "▲" : "▼"} {moved.text} <small>vs the {report.days} days before</small></span>}
                                </div>
                            );
                        })}
                    </div>
                    <VisitorsChart daily={report.daily} days={report.days} />
                    <div className="dash-split">
                        <BarList title="Most viewed pages" rows={report.pages.map((row) => ({ name: row.path == "/" ? "Home" : row.path, value: row.views }))} unit="views" />
                        <BarList title="Where visitors came from" rows={report.sources.map((row) => ({ name: channelNames[row.name] || row.name, value: row.sessions }))} unit="visits" />
                    </div>
                    <p className="dash-foot">Only visits to {report.host} count. Admins signed in aren’t counted. Updates every 15 minutes.</p>
                </>
            )}
        </div>
    );
};

// one line of daily visitors, with a dot and a label that follow the mouse
const VisitorsChart = (props) => {
    const [hover, setHover] = useState(-1);

    // Google leaves out days with no visits, so fill every day in the range
    const byDay = {};
    props.daily.forEach((row) => {
        byDay[row.date] = row;
    });
    const points = [];
    for (let back = props.days - 1; back >= 0; back--) {
        const day = new Date(Date.now() - back * 86400000).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
        points.push(byDay[day] || { date: day, users: 0, views: 0 });
    }

    const width = 640;
    const height = 170;
    const left = 34;
    const bottom = 22;
    const top = 10;
    const most = Math.max(4, ...points.map((point) => point.users));
    const step = Math.ceil(most / 4);
    const ceiling = step * 4;
    const x = (index) => left + (index / Math.max(points.length - 1, 1)) * (width - left - 8);
    const y = (value) => top + (1 - value / ceiling) * (height - top - bottom);
    const line = points.map((point, index) => (index == 0 ? "M" : "L") + x(index).toFixed(1) + " " + y(point.users).toFixed(1)).join(" ");
    const area = line + " L" + x(points.length - 1).toFixed(1) + " " + y(0) + " L" + x(0) + " " + y(0) + " Z";
    const labelDays = props.days == 7 ? points.map((point, index) => index) : [0, 7, 14, 21, 29];

    const move = (e) => {
        const box = e.currentTarget.getBoundingClientRect();
        const at = ((e.clientX - box.left) / box.width) * width;
        const index = Math.round(((at - left) / (width - left - 8)) * (points.length - 1));
        setHover(Math.min(Math.max(index, 0), points.length - 1));
    };

    const shown = hover >= 0 ? points[hover] : null;

    return (
        <div className="dash-chart">
            <p className="dash-chart-title">Visitors each day</p>
            <div className="dash-chart-box">
                <svg viewBox={"0 0 " + width + " " + height} role="img" aria-label={"Visitors each day for the last " + props.days + " days"} onMouseMove={move} onMouseLeave={() => setHover(-1)}>
                    {[0, 1, 2, 3, 4].map((line) => (
                        <g key={line}>
                            <line x1={left} x2={width - 8} y1={y(step * line)} y2={y(step * line)} className="dash-grid-line" />
                            <text x={left - 8} y={y(step * line) + 4} className="dash-axis" textAnchor="end">{step * line}</text>
                        </g>
                    ))}
                    {labelDays.map((index) => (
                        <text key={index} x={x(index)} y={height - 4} className="dash-axis" textAnchor={index == 0 ? "start" : index == points.length - 1 ? "end" : "middle"}>{shortDay(points[index].date)}</text>
                    ))}
                    <path d={area} className="dash-area" />
                    <path d={line} className="dash-line" />
                    {shown && (
                        <>
                            <line x1={x(hover)} x2={x(hover)} y1={top} y2={y(0)} className="dash-cross" />
                            <circle cx={x(hover)} cy={y(shown.users)} r="5" className="dash-dot" />
                        </>
                    )}
                </svg>
                {shown && (
                    <div className="dash-tip" style={{ left: (x(hover) / width) * 100 + "%" }}>
                        <b>{shortDay(shown.date)}</b>
                        <span>{shown.users} {shown.users == 1 ? "visitor" : "visitors"} · {shown.views} views</span>
                    </div>
                )}
            </div>
        </div>
    );
};

// a short list with a bar under each name, longest first
const BarList = (props) => {
    const most = Math.max(1, ...props.rows.map((row) => row.value));
    return (
        <div className="dash-bars">
            <p className="dash-chart-title">{props.title}</p>
            {props.rows.length == 0 && <p className="dash-empty">Nothing yet.</p>}
            <ul>
                {props.rows.map((row) => (
                    <li key={row.name} title={row.value + " " + props.unit}>
                        <span className="dash-bar-name">{row.name}</span>
                        <span className="dash-bar-value">{row.value.toLocaleString()}</span>
                        <span className="dash-bar-track"><span className="dash-bar-fill" style={{ width: (row.value / most) * 100 + "%" }}></span></span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default Dashboard;
