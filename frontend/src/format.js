// Small helpers for turning what's typed on the admin page into what the pages show.

// "one\ntwo\n\nthree" -> ["one", "two", "three"] (the admin page's "one per line" boxes)
export const lines = (text) => String(text || "").split("\n").map((line) => line.trim()).filter((line) => line);

// paragraphs are separated by a blank line
export const paragraphs = (text) => String(text || "").split(/\n\s*\n/).map((part) => part.trim()).filter((part) => part);

// "React, Node.js" -> ["React", "Node.js"]
export const commaList = (text) => String(text || "").split(",").map((part) => part.trim()).filter((part) => part);

export const money = (value) => "$" + Number(value).toLocaleString("en-US");

// a price as it shows on a card: { amount: "$4,200", before: "From", after: "/month" }
export const priceParts = (plan) => {
    if (plan.price === null || plan.price === undefined || plan.price === "") {
        return { amount: "Ask", before: "", after: "" };
    }
    const after = { "per month": "/month", "per hour": "/hour", "one time": "", "per project": "" }[plan.unit] || "";
    return { amount: money(plan.price), before: plan.from ? "From" : "", after: after };
};

// the same price in one line, like "From $8,000" or "$45/month"
export const priceText = (plan) => {
    const parts = priceParts(plan);
    return [parts.before, parts.amount + parts.after].filter((part) => part).join(" ");
};

// the order the Work page's filter shows the kinds in, and which kinds each filter keeps
export const workFilters = [
    { key: "all", label: "Everything", kinds: [] },
    { key: "sites", label: "Websites", kinds: ["Website", "Website + Portal"] },
    { key: "apps", label: "Portals & apps", kinds: ["Website + Portal", "Portal", "Web App"] },
    { key: "tools", label: "Integrations & tools", kinds: ["Integration", "Tool"] }
];
