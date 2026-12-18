// Runs at the end of seo-build.js. Builds each public page's words right into its HTML, so Google
// sees the whole page on its first look instead of an empty page that fills in with JavaScript.
// It opens every page in a hidden Chrome (puppeteer), waits for the server's lists to load, and
// saves what's on screen. When a visitor opens the page, that saved copy shows right away while
// the live page loads behind it (see src/index.js), then the live page takes over.
// If Chrome can't start, the build still finishes; pages just fill in with JavaScript like before.
const http = require("http");
const fs = require("fs");
const path = require("path");

const types = {
    ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".webp": "image/webp", ".woff2": "font/woff2", ".pdf": "application/pdf"
};

// a small web server on this computer: real files from the build, and the plain app page for every page address
const serve = (build, template) => new Promise((resolve) => {
    const server = http.createServer((req, res) => {
        const address = decodeURIComponent(req.url.split("?")[0]);
        const file = path.join(build, address);
        if (path.extname(address) && file.startsWith(build) && fs.existsSync(file) && fs.statSync(file).isFile()) {
            res.writeHead(200, { "Content-Type": types[path.extname(address).toLowerCase()] || "application/octet-stream" });
            fs.createReadStream(file).pipe(res);
            return;
        }
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(template);
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
});

// the saved copy is only for the page it was made from. Every other address (like /admin, which
// the host answers with the homepage file) hides it before anything shows.
const guard = (route) => {
    const own = route == "/" ? "" : route;
    return "<script>if(location.pathname.replace(/\\/+$/,'')!==" + JSON.stringify(own) + "){var s=document.createElement('style');s.textContent='#root[data-prerendered]{display:none}';document.head.appendChild(s);}</script>";
};

module.exports = async (build, template, routes) => {
    let puppeteer;
    try {
        puppeteer = require("puppeteer");
    } catch (error) {
        console.log("Prerender: skipped (puppeteer isn't installed)");
        return;
    }
    const server = await serve(build, template);
    const base = "http://127.0.0.1:" + server.address().port;
    let browser;
    try {
        browser = await puppeteer.launch({ args: ["--no-sandbox", "--disable-setuid-sandbox"] });
        let done = 0;
        for (const route of routes) {
            const page = await browser.newPage();
            try {
                await page.setRequestInterception(true);
                page.on("request", (request) => {
                    // no visits counted in Google Analytics, and no videos loaded
                    // (embedded pages from other sites are skipped too; the live page loads them)
                    const embedded = request.resourceType() == "document" && request.frame() != page.mainFrame();
                    if (/google-analytics|googletagmanager|doubleclick/.test(request.url()) || request.resourceType() == "media" || embedded) {
                        request.abort();
                    } else {
                        request.continue();
                    }
                });
                await page.setViewport({ width: 1280, height: 900 });
                // waits until nothing is loading. A page that never settles (a slow outside site)
                // is saved as it is after 20 seconds.
                await page.goto(base + route, { waitUntil: "networkidle0", timeout: 20000 }).catch((error) => {
                    if (!/timeout/i.test(error.message)) throw error;
                });
                await new Promise((done) => setTimeout(done, 500));
                const html = await page.evaluate(() => {
                    const root = document.getElementById("root");
                    // embedded forms and videos load once the live page takes over, not twice
                    root.querySelectorAll("iframe, video, script, noscript").forEach((element) => element.remove());
                    return root.innerHTML;
                });
                if (html.replace(/<[^>]+>/g, "").trim().length < 100) {
                    throw new Error("the page came out nearly empty");
                }
                const file = route == "/" ? path.join(build, "index.html") : path.join(build, route, "index.html");
                const current = fs.readFileSync(file, "utf8");
                if (!current.includes('<div id="root"></div>')) {
                    throw new Error("its page file has no empty root to fill");
                }
                const filled = current
                    .replace("</head>", guard(route) + "</head>")
                    .replace('<div id="root"></div>', '<div id="root" data-prerendered="' + route + '">' + html + "</div>");
                fs.writeFileSync(file, filled);
                done++;
            } catch (error) {
                console.log("Prerender: " + route + " skipped (" + error.message + ")");
            }
            await page.close();
        }
        console.log("Prerender: built the words into " + done + " of " + routes.length + " pages");
    } catch (error) {
        console.log("Prerender: skipped (" + error.message + ")");
    }
    if (browser) {
        await browser.close();
    }
    server.close();
};
