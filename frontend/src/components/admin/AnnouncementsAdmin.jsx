import "./AnnouncementsAdmin.css";
import AdminSection from "./AdminSection";

// The Announcements tab: the colored strips at the top of the site (like "Now leasing").
// Each one is turned on and off with its switch, and stays saved when it's off.
const AnnouncementsAdmin = (props) => {
    return <AdminSection key="announcements" config={props.config} token={props.token} />;
};

export default AnnouncementsAdmin;
