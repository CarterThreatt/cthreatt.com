// Runs right after "react-scripts build" (see "build" in package.json).
// Search engines and link previews (Facebook, iMessage, texts) read a page's HTML before any
// JavaScript runs, so this writes each page its own copy of index.html with its title, description,
// share picture and Google's structured data already in it. It also writes sitemap.xml and robots.txt.
// Everything comes from the admin page's SEO tab, through the server.
// If the server can't be reached, it tries again for about 3 minutes (the server is often
// restarting when a push changes both the server and the website). After that the build still
// finishes; pages just use the site-wide tags.
const fs = require("fs");
const path = require("path");
const prerender = require("./prerender");

const BUILD = process.env.BUILD_PATH ? path.resolve(process.env.BUILD_PATH) : path.join(__dirname, "..", "build");

// the same server address the site uses (LIVE_API in src/config.js)
const apiUrl = () => {
    if (process.env.SEO_API_URL) {
        return process.env.SEO_API_URL;
    }
    const config = fs.readFileSync(path.join(__dirname, "..", "src", "config.js"), "utf8");
    return (config.match(/LIVE_API\s*=\s*['"]([^'"]+)['"]/) || [])[1];
};

const API = apiUrl();

const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

const getJson = async (route) => {
    const response = await fetch(API + route);
    if (!response.ok) {
        throw new Error(route + " answered " + response.status);
    }
    return response.json();
};

const escape = (text) => String(text == null ? "" : text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const imageUrl = (name) => (!name ? "" : name.startsWith("http") ? name : API + "/images/" + name);

const pageHtml = (template, tags) => {
    let html = template.replace(/<title>[\s\S]*?<\/title>/, "");
    html = html.replace(/<meta name="description"[^>]*>/, "");
    return html.replace("</head>", tags + "</head>");
};

const tagsFor = (site, page, extraJson) => {
    const url = site.url + (page.path == "/" ? "/" : page.path);
    const image = imageUrl(page.image || site.image);
    const lines = [
        "<title>" + escape(page.fullTitle) + "</title>",
        '<meta name="description" content="' + escape(page.description || site.description) + '">',
        '<link rel="canonical" href="' + escape(url) + '">',
        '<meta property="og:site_name" content="' + escape(site.name) + '">',
        '<meta property="og:type" content="website">',
        '<meta property="og:title" content="' + escape(page.fullTitle) + '">',
        '<meta property="og:description" content="' + escape(page.description || site.description) + '">',
        '<meta property="og:url" content="' + escape(url) + '">',
        image ? '<meta property="og:image" content="' + escape(image) + '">' : "",
        '<meta name="twitter:card" content="summary_large_image">',
        page.hidden ? '<meta name="robots" content="noindex">' : "",
        page.path == "/" && site.google ? '<meta name="google-site-verification" content="' + escape(site.google) + '">' : ""
    ];
    (extraJson || []).forEach((data) => {
        lines.push('<script type="application/ld+json">' + JSON.stringify(data).replace(/</g, "\\u003c") + "</script>");
    });
    return lines.filter((line) => line).join("");
};

const writePage = (route, html) => {
    if (route == "/") {
        fs.writeFileSync(path.join(BUILD, "index.html"), html);
        return;
    }
    const folder = path.join(BUILD, route);
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, "index.html"), html);
};

// The browser-tab icon lives on the server, but browsers (Safari especially) also ask the website
// itself for /favicon.ico. So each build copies the icons onto the website and points the pages at
// those copies. If the server can't be reached, the pages keep pointing at the server's icons.
const copyIcons = async (html) => {
    const icons = [
        ["site-icon-32.png", ["favicon.ico", "favicon-32.png"]],
        ["site-icon-180.png", ["apple-touch-icon.png"]]
    ];
    try {
        for (const [name, copies] of icons) {
            const response = await fetch(API + "/images/" + name);
            if (!response.ok) {
                throw new Error(name + " answered " + response.status);
            }
            const bytes = Buffer.from(await response.arrayBuffer());
            copies.forEach((copy) => fs.writeFileSync(path.join(BUILD, copy), bytes));
        }
    } catch (error) {
        console.log("Icons: couldn't copy them (" + error.message + "), so pages keep the server's icons");
        return html;
    }
    const updated = html
        .replace(/<link rel="icon"[^>]*>/, '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png"/><link rel="shortcut icon" href="/favicon.ico"/>')
        .replace(/<link rel="apple-touch-icon"[^>]*>/, '<link rel="apple-touch-icon" href="/apple-touch-icon.png"/>');
    fs.writeFileSync(path.join(BUILD, "index.html"), updated);
    console.log("Icons: copied onto the website");
    return updated;
};

const run = async () => {
    const template = await copyIcons(fs.readFileSync(path.join(BUILD, "index.html"), "utf8"));
    let seo;
    // the server may be restarting: try 7 times, 30 seconds apart
    for (let attempt = 1; attempt <= 7 && !seo; attempt++) {
        try {
            seo = await getJson("/api/seo");
        } catch (error) {
            if (attempt == 7) {
                console.log("SEO: couldn't reach the server (" + error.message + "), so pages keep the site-wide tags");
                return;
            }
            console.log("SEO: the server didn't answer (" + error.message + "), trying again in 30 seconds (" + attempt + " of 7)");
            await wait(30);
        }
    }
    const projects = (await getJson("/api/projects").catch(() => [])).filter((project) => !project.hidden);
    const site = seo.site;
    const today = new Date().toISOString().slice(0, 10);

    // Google's description of the business itself
    const organization = {
        "@context": "https://schema.org",
        "@type": "ProfessionalService",
        name: site.name,
        url: site.url + "/",
        logo: imageUrl("site-icon-512.png"),
        image: imageUrl(site.image),
        description: site.description,
        email: "website@cthreatt.com",
        founder: { "@type": "Person", name: "Carter Threatt" },
        areaServed: { "@type": "State", name: "South Carolina" },
        knowsAbout: ["Web design", "Web development", "Client portals", "Web applications", "Nonprofit technology"],
        sameAs: ["https://github.com/CarterThreatt"]
    };

    // one piece of work, so Google knows what it is and who it was for
    const projectData = (project) => ({
        "@context": "https://schema.org",
        "@type": "CreativeWork",
        name: project.title,
        description: project.summary || "",
        url: site.url + "/work/" + project.slug,
        ...(project.img_url ? { image: imageUrl(project.img_url) } : {}),
        creator: { "@type": "Person", name: "Carter Threatt" },
        ...(project.client ? { sourceOrganization: { "@type": "Organization", name: project.client } } : {}),
        ...(project.year ? { dateCreated: project.year } : {})
    });

    const sitemap = [];
    seo.pages.forEach((page) => {
        const full = { ...page, fullTitle: page.path == "/" ? (page.title || site.name) : (page.title || page.name) + " | " + site.name };
        const json = [];
        if (page.path == "/") {
            json.push(organization);
        }
        writePage(page.path, pageHtml(template, tagsFor(site, full, json)));
        if (!page.hidden) {
            sitemap.push(page.path);
        }
    });

    // a page for each project, with its picture as the share picture
    projects.forEach((project) => {
        const route = "/work/" + project.slug;
        const page = {
            path: route,
            fullTitle: project.title + " · Work | " + site.name,
            description: project.summary || (project.title + ": a " + String(project.kind || "project").toLowerCase() + " by Threatt."),
            image: project.img_url || ""
        };
        writePage(route, pageHtml(template, tagsFor(site, page, [projectData(project)])));
        sitemap.push(route);
    });

    // Redirects from the admin page: a small page at each old address that forwards right away.
    // Google treats an instant forward like a permanent move. ("Everything under it" redirects and
    // ones with a ? in them are handled by the website itself instead.)
    const redirects = await getJson("/api/redirects").catch(() => []);
    const moved = new Set();
    redirects.filter((item) => !item.prefix && !item.from.includes("?")).forEach((item) => {
        const target = item.to.startsWith("/") ? site.url + item.to : item.to;
        const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>This page has moved</title>' +
            '<meta name="robots" content="noindex"><link rel="canonical" href="' + escape(target) + '">' +
            '<meta http-equiv="refresh" content="0; url=' + escape(item.to) + '">' +
            "<script>try{navigator.sendBeacon(" + JSON.stringify(API + "/api/redirects/" + item._id + "/used") + ")}catch(e){}" +
            "location.replace(" + JSON.stringify(item.to).replace(/</g, "\\u003c") + ");</script>" +
            '</head><body><p>This page has moved. <a href="' + escape(item.to) + '">Continue</a></p></body></html>';
        writePage(item.from, html);
        moved.add(item.from);
    });
    if (redirects.length > 0) {
        console.log("Redirects: wrote " + moved.size + " forwarding pages");
    }
    // a page that now redirects isn't listed for Google anymore
    const listed = sitemap.filter((route) => !moved.has(route));

    fs.writeFileSync(path.join(BUILD, "sitemap.xml"),
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        listed.map((route) => "  <url><loc>" + escape(site.url + (route == "/" ? "/" : route)) + "</loc><lastmod>" + today + "</lastmod></url>").join("\n") +
        "\n</urlset>\n");
    fs.writeFileSync(path.join(BUILD, "robots.txt"), "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /portal\n\nSitemap: " + site.url + "/sitemap.xml\n");

    console.log("SEO: wrote " + listed.length + " pages to the sitemap, plus robots.txt");

    // build each page's words into its HTML (see prerender.js)
    await prerender(BUILD, template, listed);
};

run().catch((error) => {
    // never fail the site's build over SEO
    console.log("SEO: skipped (" + error.message + ")");
});
