import axios from "axios";
import { API_URL } from "./config";

// Every public page loads its lists the same way, so this does it in one place.
// setItems gets the list, setLoading and setFailed control the status messages.
export const loadList = async (path, setItems, setLoading, setFailed) => {
    try {
        const response = await axios.get(API_URL + path);
        setItems(response.data);
    } catch (error) {
        setFailed(true);
    }
    setLoading(false);
};

// Turns a failed request into the sentence to show the user. Only a short plain message from
// the server (like the Joi message) is shown, an html error page is not.
export const serverMessage = (error, fallback) => {
    const message = error.response && error.response.data;
    if (typeof message == "string" && message.length > 0 && message.length < 200 && !message.includes("<")) {
        return "The server said no: " + message;
    }
    return fallback;
};

// Photos are either a full link (https://...) or the name of a file uploaded to the server.
// imageUrl turns either one into a link the <img> can use.
export const imageUrl = (name) => {
    if (!name) {
        return "";
    }
    if (name.startsWith("http")) {
        return name;
    }
    return API_URL + "/images/" + name;
};

// Gallery photos can also have a small copy named thumb-<file name> for the cards and photo grids
export const thumbUrl = (name) => {
    if (!name || name.startsWith("http")) {
        return imageUrl(name);
    }
    return API_URL + "/images/thumb-" + name;
};
