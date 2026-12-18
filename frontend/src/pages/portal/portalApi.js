import axios from "axios";
import { API_URL } from "../../config";

// The client portal keeps its sign in in this browser for 7 days (the server's token runs out then too),
// so clients don't need a new code every visit. "Sign out" forgets it.
const KEY = "ct-portal-token";

export const getToken = () => {
    try {
        return localStorage.getItem(KEY) || "";
    } catch (error) {
        return "";
    }
};

export const setToken = (token) => {
    try {
        if (token) {
            localStorage.setItem(KEY, token);
        } else {
            localStorage.removeItem(KEY);
        }
    } catch (error) {
        // private browsing can block saving; they'll just sign in again next time
    }
};

export const portalOptions = () => ({ headers: { Authorization: "Bearer " + getToken() } });

// a file from the server needs the sign in, so it's fetched and then handed to the browser to save
export const downloadFile = async (path, name, options) => {
    const response = await axios.get(API_URL + path, { ...(options || portalOptions()), responseType: "blob" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(response.data);
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
};

export const money = (value) => "$" + Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

// "2027-01-10" -> "Jan 10, 2027"
export const dateText = (text) => {
    if (!text) {
        return "";
    }
    const [year, month, day] = String(text).split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

// a time in milliseconds -> "Jan 10, 2027, 3:15 PM"
export const timeText = (time) => (time ? new Date(time).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) : "");

export const sizeText = (bytes) => (bytes > 1024 * 1024 ? (bytes / 1024 / 1024).toFixed(1) + " MB" : Math.max(1, Math.round(bytes / 1024)) + " KB");
