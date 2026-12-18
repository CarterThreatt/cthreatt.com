import axios from "axios";
import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { API_URL } from "../../config";

// The redirect list is loaded once and shared, so "page not found" can wait for it
// instead of flashing before a redirect takes over.
let loading = null;
export const getRedirects = () => {
    if (!loading) {
        loading = axios.get(API_URL + "/api/redirects").then((response) => response.data).catch(() => []);
    }
    return loading;
};

// "/Old-Page/" -> "/old-page", the way the admin page saves redirect addresses
export const cleanPath = (text) => {
    const [route, query] = String(text || "/").split("?");
    const cleaned = (route.replace(/\/+$/, "") || "/").toLowerCase();
    return query ? cleaned + "?" + query : cleaned;
};

// the redirect for an address, if there is one: an exact match first, then the longest
// "everything under it" match
export const findRedirect = (redirects, pathname, search) => {
    const path = cleanPath(pathname);
    const withQuery = cleanPath(pathname + (search || ""));
    const exact = redirects.find((item) => !item.prefix && (item.from == path || item.from == withQuery));
    if (exact) {
        return exact;
    }
    return redirects
        .filter((item) => item.prefix && (path == item.from || path.startsWith(item.from + "/")))
        .sort((a, b) => b.from.length - a.from.length)[0] || null;
};

// Follows the redirects from the admin page's Redirects tab while someone uses the site.
// (Each build also writes a forwarding page at the old addresses, so most are caught before the
// site even loads. This catches the rest, and new ones the moment they're saved.)
const Redirector = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const [redirects, setRedirects] = useState(null);

    useEffect(() => {
        getRedirects().then(setRedirects);
    }, []);

    useEffect(() => {
        if (!redirects || location.pathname.startsWith("/admin")) {
            return;
        }
        const match = findRedirect(redirects, location.pathname, location.search);
        if (!match) {
            return;
        }
        try {
            navigator.sendBeacon(API_URL + "/api/redirects/" + match._id + "/used");
        } catch (error) {
            // counting it is only a nice to have
        }
        // "everything under it": /2024/09/post -> the new page, or for a new folder, keep the rest
        if (/^https?:\/\//i.test(match.to)) {
            window.location.replace(match.to);
        } else {
            navigate(match.to, { replace: true });
        }
    }, [redirects, location.pathname, location.search, navigate]);

    return null;
};

export default Redirector;
