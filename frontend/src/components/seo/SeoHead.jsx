import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import { API_URL } from "../../config";
import { imageUrl } from "../../api";

// sets one <meta> or <link> tag in the page's <head>, making it if it isn't there yet
const setTag = (selector, make, attribute, value) => {
    let tag = document.head.querySelector(selector);
    if (!value) {
        if (tag) {
            tag.remove();
        }
        return;
    }
    if (!tag) {
        tag = make();
        document.head.appendChild(tag);
    }
    tag.setAttribute(attribute, value);
};

const meta = (key, name) => () => {
    const tag = document.createElement("meta");
    tag.setAttribute(key, name);
    return tag;
};

// ----- Google Analytics -----
// The Measurement ID comes from the SEO tab. Admins (anyone signed in to the admin page in this tab),
// the admin pages themselves, and tests on this computer are never counted.
const signedIn = () => {
    try {
        return Boolean(sessionStorage.getItem("ct-admin-token"));
    } catch (error) {
        return false;
    }
};

const startAnalytics = (id) => {
    if (window.gtag) {
        return;
    }
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
        window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    // page views are sent by hand below, so clicking between pages counts too
    window.gtag("config", id, { send_page_view: false });
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    document.head.appendChild(script);
};

// Keeps the browser tab's title and the page's description and share tags matching the page
// you're on, from the admin page's SEO tab. (Each page's HTML file already starts with them,
// written when the site was built; this keeps them right as you click around.)
// A project's own page sets its title itself.
const SeoHead = () => {
    const location = useLocation();
    const [seo, setSeo] = useState(null);

    useEffect(() => {
        const load = async () => {
            try {
                const response = await axios.get(API_URL + "/api/seo");
                setSeo(response.data);
            } catch (error) {
                // the tags the page was built with stay
            }
        };
        load();
    }, []);

    useEffect(() => {
        const route = location.pathname.replace(/\/+$/, "") || "/";
        const admin = route.startsWith("/admin");

        // nothing on the admin pages should ever show up in Google
        setTag('meta[name="robots"]', meta("name", "robots"), "content", admin ? "noindex" : "");
        if (admin) {
            document.title = "Website Admin";
            return;
        }
        if (!seo || route.startsWith("/work/")) {
            return;
        }

        const page = seo.pages.find((item) => item.path == route);
        const title = !page ? seo.site.name : route == "/" ? (page.title || seo.site.name) : (page.title || page.name) + " | " + seo.site.name;
        const description = (page && page.description) || seo.site.description;
        const url = seo.site.url + (route == "/" ? "/" : route);

        document.title = title;
        setTag('meta[name="description"]', meta("name", "description"), "content", description);
        setTag('link[rel="canonical"]', () => {
            const tag = document.createElement("link");
            tag.setAttribute("rel", "canonical");
            return tag;
        }, "href", page ? url : "");
        setTag('meta[property="og:title"]', meta("property", "og:title"), "content", title);
        setTag('meta[property="og:description"]', meta("property", "og:description"), "content", description);
        setTag('meta[property="og:url"]', meta("property", "og:url"), "content", url);
        setTag('meta[property="og:image"]', meta("property", "og:image"), "content", imageUrl((page && page.image) || seo.site.image));
        // pages marked "Hide from Google" on the SEO tab
        if (page && page.hidden) {
            setTag('meta[name="robots"]', meta("name", "robots"), "content", "noindex");
        }
    }, [location.pathname, seo]);

    // one page view for every page someone opens
    useEffect(() => {
        const id = seo && seo.site.analytics;
        const local = ["localhost", "127.0.0.1"].includes(window.location.hostname);
        if (!id || local || location.pathname.startsWith("/admin") || signedIn()) {
            return;
        }
        startAnalytics(id);
        // wait a moment so the page has set its title (project pages set their own)
        const timer = setTimeout(() => {
            window.gtag("event", "page_view", {
                page_location: window.location.href,
                page_path: location.pathname,
                page_title: document.title
            });
        }, 400);
        return () => clearTimeout(timer);
    }, [location.pathname, seo]);

    return null;
};

export default SeoHead;
