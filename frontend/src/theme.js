// Light and dark mode.
// A visitor picks Auto, Light, or Dark with the switch at the bottom of the page (ThemeToggle).
// Auto follows their phone or computer's setting. Their pick is saved in their browser only.
// The dark colors are the variables at the top of index.css.
// public/index.html has a tiny copy of applyTheme so the right colors show before the page loads.

const KEY = "ct-theme";
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
// used when the browser won't let us save (some private browsing)
let unsaved = "";

// "auto", "light", or "dark"
export const getChoice = () => {
    try {
        const saved = unsaved || localStorage.getItem(KEY);
        return saved == "light" || saved == "dark" ? saved : "auto";
    } catch (error) {
        return unsaved || "auto";
    }
};

// puts data-theme="light" or "dark" on the <html> tag, which switches the color variables
const applyTheme = () => {
    const choice = getChoice();
    const dark = choice == "dark" || (choice == "auto" && darkQuery.matches);
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
};

export const setChoice = (choice) => {
    unsaved = "";
    try {
        if (choice == "auto") {
            localStorage.removeItem(KEY);
        } else {
            localStorage.setItem(KEY, choice);
        }
    } catch (error) {
        // private browsing can block saving; the pick still works until they leave
        unsaved = choice;
    }
    applyTheme();
};

// when someone on Auto switches their phone or computer, follow along right away
darkQuery.onchange = () => {
    applyTheme();
};

applyTheme();
