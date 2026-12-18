import { createContext, useContext } from "react";
import { imageUrl } from "../../api";

// Page text and photos people have changed with "Edit this page".
// Layout loads them once and shares them with every page through this context.
//   saved    { "about.intro": "<p>...</p>", ... } what's saved on the server
//   pending  { "about.intro": { kind, value } } changes not saved yet
//   editing  true while edit mode is on
//   change(key, kind, value) records a change while editing
export const ContentContext = createContext({ saved: {}, pending: {}, editing: false, change: () => {}, token: "" });

export const useContent = () => useContext(ContentContext);

// the cached copy, so a page shows its saved words right away instead of flashing the old ones
export const cachedContent = () => {
    try {
        return JSON.parse(localStorage.getItem("ct-content") || "{}");
    } catch (error) {
        return {};
    }
};

export const cacheContent = (saved) => {
    try {
        localStorage.setItem("ct-content", JSON.stringify(saved));
    } catch (error) {
        // private browsing: it just loads from the server each time
    }
};

// for words and photos that go into props and attributes, not onto the page directly
// (like photo captions in the full size viewer): text("center.caption-1", "the words in the code")
export const useSaved = () => {
    const { saved } = useContent();
    return {
        text: (key, fallback) => saved[key] || fallback,
        photo: (key, fallback) => (saved[key] ? imageUrl(saved[key]) : fallback)
    };
};
