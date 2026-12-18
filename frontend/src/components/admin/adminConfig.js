// Everything the admin page needs to know about each collection: where the server keeps it,
// which boxes the form has, and the line that shows for each item in the list.
// The form, the checks and the list are all built from this, so adding a field only happens here.
// (The server checks the same things again with Joi in index.js.)

const money = (value) => "$" + Number(value).toLocaleString("en-US");

const adminConfig = [
    {
        // its own page (ClientsAdmin): clients, proposals and contracts, requests, care plans, invoices, files
        key: "clients",
        group: "Clients",
        section: "clients",
        tab: "Clients",
        keywords: "client portal proposals contracts change requests care plans invoices files billing"
    },
    {
        key: "projects",
        group: "Portfolio",
        section: "projects",
        tab: "Work",
        keywords: "portfolio projects clients case studies screenshots websites",
        path: "/api/projects",
        singular: "project",
        sortable: true,
        // a new project's web address fills itself in from its name
        slugFrom: "title",
        intro: "The projects on the Work page, in the order they show. Turn on Show on the homepage for the ones you want up front. Each project gets its own page at cthreatt.com/work/its-web-address.",
        fields: [
            { name: "title", label: "Name", type: "text", required: true, min: 2, max: 80, hint: "Usually the client’s name, like Ellis Thomas Properties" },
            { name: "slug", label: "Web address", type: "text", required: true, min: 3, max: 120, hint: "The end of the project’s link: cthreatt.com/work/this-part. Lowercase letters, numbers and dashes. It fills in from the name." },
            { name: "kind", label: "Kind of project", type: "select", required: true, options: ["Website", "Website + Portal", "Web App", "Portal", "Integration", "Tool"] },
            { name: "client", label: "Client", type: "text", max: 100, hint: "Optional. The organization’s full name, if it’s different from the project name." },
            { name: "year", label: "Year", type: "text", max: 20, hint: "Like 2026" },
            { name: "url", label: "Live link", type: "url", url: true, hint: "Optional. The live site, starting with https://. Leave empty for private work." },
            { name: "url_label", label: "Live link text", type: "text", max: 60, hint: "Optional. Like marliedrusullivan.org" },
            { name: "img_url", label: "Picture", type: "image", hint: "A screenshot of the homepage, about 1400 pixels wide. It shows from the top. Leave empty for a branded placeholder." },
            { name: "summary", label: "Short summary", type: "textarea", rows: "3", max: 300, hint: "One or two sentences for the Work cards and the top of the project’s page." },
            { name: "story", label: "The story", type: "textarea", rows: "8", max: 8000, hint: "What they needed and what you built. Leave a blank line between paragraphs." },
            { name: "features", label: "What it does", type: "textarea", rows: "8", max: 4000, hint: "One feature per line." },
            { name: "stack", label: "Built with", type: "text", max: 300, hint: "Separated by commas, like React, Node.js, MongoDB Atlas, Render" },
            { name: "featured", label: "Show on the homepage", type: "checkbox" },
            { name: "hidden", label: "Hide this project from the website", type: "checkbox" }
        ],
        title: (item) => item.title,
        detail: (item) => item.kind + (item.year ? " · " + item.year : "") + (item.featured ? " · on the homepage" : "") + (item.hidden ? " · hidden" : "")
    },
    {
        key: "plans",
        group: "Business",
        section: "plans",
        tab: "Pricing",
        keywords: "prices packages care plans hosting hourly rates add-ons money",
        path: "/api/plans",
        singular: "price",
        sortable: true,
        intro: "Everything on the Pricing page. Website builds and care plans show as cards; add-ons show as a list under them. The homepage shows the website builds. Drag to change the order.",
        fields: [
            { name: "name", label: "Name", type: "text", required: true, min: 2, max: 60, hint: "Like Organization or Growth Care" },
            { name: "group", label: "Where it shows", type: "select", required: true, options: ["Website builds", "Care plans", "Add-ons"] },
            { name: "price", label: "Price", type: "number", hint: "Whole dollars, like 4200. Leave empty to show Ask." },
            { name: "from", label: "Show “From” in front of the price", type: "checkbox" },
            { name: "unit", label: "Price is", type: "select", required: true, options: ["one time", "per month", "per hour", "per project"] },
            { name: "badge", label: "Badge", type: "text", max: 30, hint: "Optional. A small label like Most popular. The card with a badge is highlighted." },
            { name: "summary", label: "Who it’s for", type: "textarea", rows: "3", max: 300, hint: "One or two sentences." },
            { name: "includes", label: "What’s included", type: "textarea", rows: "8", max: 3000, hint: "One item per line. Add-ons usually leave this empty." },
            { name: "timeline", label: "Timeline", type: "text", max: 80, hint: "Optional. Like 4 to 6 weeks" },
            { name: "stripe_price_id", label: "Stripe price", type: "text", max: 100, hint: "Care plans only, for later: the plan’s Stripe Price ID (price_...). Not used until Stripe is connected." },
            { name: "hidden", label: "Hide this price from the website", type: "checkbox" }
        ],
        title: (item) => item.name,
        detail: (item) => item.group + " · " + (item.price === null || item.price === undefined || item.price === "" ? "Ask" : (item.from ? "from " : "") + money(item.price) + " " + item.unit) + (item.badge ? " · " + item.badge : "") + (item.hidden ? " · hidden" : "")
    },
    {
        key: "services",
        group: "Business",
        section: "services",
        tab: "Services",
        keywords: "what i do offerings capabilities",
        path: "/api/services",
        singular: "service",
        sortable: true,
        intro: "The cards on the Services page. The first four also show on the homepage.",
        fields: [
            { name: "title", label: "Title", type: "text", required: true, min: 2, max: 60 },
            { name: "icon", label: "Icon", type: "select", required: true, options: ["Browser", "Keys", "Portal", "Plug", "Shield", "Mail"] },
            { name: "summary", label: "Summary", type: "textarea", rows: "3", max: 400 },
            { name: "points", label: "Points", type: "textarea", rows: "6", max: 2000, hint: "Optional. One per line. These show on the Services page." }
        ],
        title: (item) => item.title,
        detail: (item) => item.icon + " icon"
    },
    {
        key: "steps",
        group: "Business",
        section: "steps",
        tab: "Process",
        keywords: "onboarding steps how it works timeline",
        path: "/api/steps",
        singular: "step",
        sortable: true,
        intro: "The steps on the Process page, numbered in the order they show. Drag to change the order.",
        fields: [
            { name: "title", label: "Step", type: "text", required: true, min: 2, max: 60, hint: "Like Design preview" },
            { name: "timing", label: "When", type: "text", max: 60, hint: "Like Week 1 or Free · 30 minutes" },
            { name: "summary", label: "What happens", type: "textarea", rows: "3", max: 500 },
            { name: "you_do", label: "What the client does", type: "textarea", rows: "4", max: 1500, hint: "One per line." },
            { name: "i_do", label: "What I do", type: "textarea", rows: "4", max: 1500, hint: "One per line." }
        ],
        title: (item) => item.title,
        detail: (item) => item.timing || "No timing set"
    },
    {
        key: "faqs",
        group: "Business",
        section: "steps",
        tab: "Questions",
        keywords: "faq questions answers",
        path: "/api/faqs",
        singular: "question",
        sortable: true,
        intro: "The questions on the Pricing and Process pages. Drag to change the order.",
        fields: [
            { name: "question", label: "Question", type: "text", required: true, min: 5, max: 160 },
            { name: "answer", label: "Answer", type: "textarea", rows: "6", required: true, min: 2, max: 3000, hint: "Leave a blank line between paragraphs." }
        ],
        title: (item) => item.question,
        detail: (item) => String(item.answer || "").slice(0, 90) + (String(item.answer || "").length > 90 ? "…" : "")
    },
    {
        // its own page (PagesAdmin): editing happens on the site itself
        key: "pages",
        group: "Website",
        section: "pages",
        tab: "Page Text",
        keywords: "words photos edit this page wording"
    },
    {
        // its own page (LegalAdmin): the /legal page, with its own permission
        key: "legal",
        group: "Website",
        section: "legal",
        tab: "Legal Pages",
        keywords: "privacy policy cookies terms"
    },
    {
        // its own page (SiteImagesAdmin): upload a picture under a name you choose and get its link
        key: "site-images",
        group: "Website",
        section: "site-images",
        tab: "Site Images",
        keywords: "upload pictures files logo link url server images"
    },
    {
        // its own page (RedirectsAdmin)
        key: "redirects",
        group: "Search & Links",
        section: "redirects",
        tab: "Redirects",
        keywords: "broken links 404 old addresses"
    },
    {
        // its own page (SeoAdmin), not a list
        key: "seo",
        group: "Search & Links",
        section: "seo",
        tab: "SEO",
        keywords: "google search analytics titles descriptions sitemap"
    },
    {
        // its own page (FormsAdmin): reading and answering messages
        key: "forms",
        group: "Inbox",
        section: "forms",
        tab: "Messages",
        keywords: "contact inbox emails submissions forms project requests leads"
    },
    {
        // its own page (FormSettingsAdmin): where each form sends and its confirmation email
        key: "form-settings",
        group: "Website",
        section: "form-settings",
        tab: "Form Settings",
        keywords: "forms emails recipients confirmation start a project send to"
    },
    {
        key: "announcements",
        group: "Website",
        section: "announcements",
        tab: "Announcements",
        keywords: "banners strips notices booking",
        path: "/api/announcements",
        singular: "announcement",
        sortable: true,
        toggle: "active",
        intro: "The colored strips at the top of the site, like Booking new projects. Turn one off to keep it for next time.",
        fields: [
            { name: "title", label: "Title", type: "text", required: true, min: 2, max: 60, hint: "The bold words, like Booking new projects" },
            { name: "details", label: "Details", type: "text", max: 120, hint: "Optional. Like Two build spots open for spring" },
            { name: "button_text", label: "Button text", type: "text", max: 30, hint: "Optional. Like Start a project" },
            { name: "link_url", label: "Button link", type: "text", url: true, hint: "A full link starting with https://, or a page on this site like /start" },
            { name: "theme", label: "Color", type: "select", required: true, options: ["Indigo", "Ink", "Sweetgrass", "Green"] },
            { name: "icon", label: "Icon", type: "select", required: true, options: ["Sparkle", "Calendar", "Star", "Code", "None"] },
            { name: "start_date", label: "Start showing on", type: "date", hint: "Optional. Leave empty to start now." },
            { name: "end_date", label: "Stop showing after", type: "date", hint: "Optional. It hides itself after this day." },
            { name: "show_on", label: "Where", type: "select", required: true, options: ["Homepage", "Every page"] },
            { name: "active", label: "Turned on", type: "checkbox" }
        ],
        title: (item) => item.title,
        detail: (item) => item.show_on + (item.start_date ? " · from " + item.start_date : "") + (item.end_date ? " · until " + item.end_date : "")
    },
    {
        // its own page (PhotosAdmin), not a list
        key: "photos",
        group: "Website",
        section: "photos",
        tab: "Photo Focus",
        keywords: "crop photo position"
    }
];

// the values an empty form starts with
export const emptyValues = (fields) => {
    const values = {};
    fields.forEach((field) => {
        if (field.name == "active") {
            // a new announcement starts turned on
            values[field.name] = true;
        } else if (field.type == "checkbox") {
            values[field.name] = false;
        } else if (field.name == "theme") {
            values[field.name] = "Indigo";
        } else if (field.name == "icon") {
            values[field.name] = field.options[0];
        } else if (field.name == "kind") {
            values[field.name] = "Website";
        } else if (field.name == "group") {
            values[field.name] = "Website builds";
        } else if (field.name == "unit") {
            values[field.name] = "one time";
        } else if (field.name == "show_on") {
            values[field.name] = "Homepage";
        } else if (field.name == "year") {
            values[field.name] = String(new Date().getFullYear());
        } else {
            values[field.name] = "";
        }
    });
    return values;
};

export default adminConfig;
