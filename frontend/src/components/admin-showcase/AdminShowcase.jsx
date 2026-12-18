import "./AdminShowcase.css";
import Mark from "../brand/Mark";

// A drawing of the admin every site comes with (not a screenshot, so it never goes out of date
// and shows no client's private information). The tabs are the real ones.
const tabs = [
    { name: "Dashboard", on: true },
    { name: "Messages", count: 3 },
    { name: "Events" },
    { name: "Page Text" },
    { name: "Announcements" },
    { name: "Users" },
    { name: "SEO" },
    { name: "Redirects" }
];

const AdminShowcase = () => {
    return (
        <div className="showcase" aria-hidden="true">
            <div className="showcase-window">
                <div className="showcase-side">
                    <div className="showcase-brand"><Mark size={22} /><span>Website Admin</span></div>
                    {tabs.map((tab) => (
                        <div key={tab.name} className={"showcase-tab" + (tab.on ? " is-on" : "")}>
                            {tab.name}
                            {tab.count && <b>{tab.count}</b>}
                        </div>
                    ))}
                </div>
                <div className="showcase-main">
                    <p className="showcase-hello">Good morning, Jordan</p>
                    <div className="showcase-tiles">
                        <div><b>3</b><span>Unread messages</span></div>
                        <div><b>1,284</b><span>Visits this month</span></div>
                        <div><b>2</b><span>Announcements on</span></div>
                    </div>
                    <div className="showcase-card">
                        <p className="showcase-card-title">Latest changes</p>
                        <p><i className="dot-indigo"></i>Avery edited the Events page <span>2h</span></p>
                        <p><i className="dot-gold"></i>Sam added the Spring Gala <span>Yesterday</span></p>
                        <p><i className="dot-green"></i>Contact form: new message <span>Mon</span></p>
                    </div>
                </div>
            </div>

            <div className="showcase-edit">
                <div className="showcase-edit-bar">
                    <span>Editing this page</span>
                    <button type="button" tabIndex="-1">Save</button>
                </div>
                <p className="showcase-edit-title">Join us for the <u>Spring Gala</u><span className="showcase-caret"></span></p>
                <p className="showcase-edit-text">Click any words on your site and type. Press Save, and it’s live.</p>
            </div>
        </div>
    );
};

export default AdminShowcase;
