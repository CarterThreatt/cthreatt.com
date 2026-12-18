import { LIVE_API } from "./config";

// Every picture the site uses by name, in one place. The files are on the Render server's disk
// (the server copies them there from server/site-images when it starts). They always come from the
// live server, so they still show when you test the frontend with your local server.
// To change one, upload a picture with the same name on the admin page's Site Images tab.
// (The logo itself is drawn in code, in components/brand/Mark.jsx, so it's sharp at any size.)
const I = LIVE_API + "/images/";

const images = {
    // the photo on the About page
    portrait: I + "site-portrait.jpg",
    // the white wordmark used in emails (it stays on the server because emails link to it)
    logoWhite: I + "site-logo-white-email.png",
    // the picture shown when a page is shared in a text or on social media
    share: I + "site-share.jpg"
};

export default images;
