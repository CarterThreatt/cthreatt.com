const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const Joi = require("joi");
const mongoose = require("mongoose");
const multer = require("multer");
const sharp = require("sharp");
const fs = require("fs");
const nodePath = require("path");
const crypto = require("crypto");
const mailer = require("./mailer");
const { mailReady, sendInvite, sendReset, sendFormNotice, sendConfirmation } = mailer;
require("dotenv").config();
const app = express();
// Render sits in front of the server, so this lets req.ip be the visitor's real address (for the form limits)
app.set("trust proxy", 1);
// How long browsers and Render's CDN may keep a copy of each file.
// Uploaded photos get a timestamp in their name (see the upload code below), so a name
// never changes content and they can be kept for 30 days. Files with a fixed name, like
// the site icon or email logo, may get replaced, so they are only kept for 1 hour.
// Everything else (like the page at "/") is checked fresh every time.
const cacheTime = (filePath) => {
    const name = nodePath.basename(filePath);
    if (/^(thumb-)?\d{10,}-/.test(name)) {
        return "public, max-age=2592000, immutable";
    }
    if (filePath.includes(nodePath.join("public", "images"))) {
        return "public, max-age=3600";
    }
    return "no-cache";
};
// security headers on everything the server sends (helmet). Its defaults, with three changes:
// - the website and emails load photos from this server, so other sites may show its files
// - files from this server (like a PDF) may be shown in a frame on the website, so the website may frame them
//   (frame-ancestors lists who may; the older X-Frame-Options can't name another site, so it's off)
// - the landing page at "/" uses Google Fonts
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    xFrameOptions: false,
    contentSecurityPolicy: {
        directives: {
            "frame-ancestors": ["'self'", "https://cthreatt.com", "https://www.cthreatt.com", "http://localhost:3000"],
            "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            "font-src": ["'self'", "https://fonts.gstatic.com"]
        }
    }
}));

// files in folders that start with a dot (private files) are never served here
app.use("/images", (req, res, next) => {
    if (req.path.split("/").some((part) => part.startsWith("."))) {
        res.status(404).send("Not found");
        return;
    }
    next();
});
// nosniff: browsers must treat each file as what its name says (a .png is only ever a picture)
// Access-Control-Allow-Origin: the website loads its heading font from here, and browsers only use a
// font from another site when that site says it may
app.use(express.static("public", { setHeaders: (res, filePath) => res.set({ "Cache-Control": cacheTime(filePath), "X-Content-Type-Options": "nosniff", "Access-Control-Allow-Origin": "*" }) }));
app.use(express.json());
app.use(cors());

// ---------------------------------------------------------------
// Activity log: every change someone makes on the admin page (and each sign in) is written down,
// so super admins can see who did what (the Activity tab). Kept for a year.
// It watches every request that changes something, so new routes are logged without extra code.
// ---------------------------------------------------------------

const Activity = mongoose.model("Activity", new mongoose.Schema({
    at: Number,
    user_id: String,
    user_name: String,
    section: String,
    text: String
}));

// the lists on the admin page, by their address: [where it shows in the log, one item, many items]
const logLists = {
    "projects": ["Work", "project", "projects"],
    "plans": ["Pricing", "price", "prices"],
    "services": ["Services", "service", "services"],
    "steps": ["Process", "step", "steps"],
    "faqs": ["FAQs", "question", "questions"],
    "announcements": ["Announcements", "announcement bar", "announcement bars"]
};

const quoted = (text) => (text ? " “" + text + "”" : "");

// the start of a page text key ("about.intro") -> the page's name
const pageNames = { home: "Home", work: "Work", project: "Project pages", services: "Services", pricing: "Pricing", process: "Process", about: "About", start: "Start a Project", legal: "Legal", footer: "Footer" };

// what happened, in words. Returns null for things not worth logging (like uploading a photo before saving).
const describeChange = (req, path, body) => {
    // path doesn't include /api, so "/users/123/invite" -> ["users", "123", "invite"]
    const parts = path.split("/").filter((part) => part);
    const [first, second, third] = parts;
    const method = req.method;
    const item = body && typeof body == "object" ? body : {};
    // a person's title is their role (like Chair), so people are named by their name
    const name = item.title || item.name || item.question || item.label || item.date || "";

    if (first == "login") return ["Account", "Signed in"];
    if (first == "setup") return ["Account", "Set up the first super admin account"];
    if (first == "invite") return ["Account", "Accepted their invite and chose a password"];
    if (first == "reset") return ["Account", "Reset their password"];
    if (first == "me" && second == "password") return ["Account", "Changed their password"];
    if (first == "me" && second == "request-access") return ["Account", "Asked for access to " + (item.requested || []).map((key) => sections[key] || key).join(", ")];

    if (first == "users") {
        if (second == "invite") return ["Users", "Invited " + item.name + " (" + item.email + ")"];
        if (third == "invite") return ["Users", "Sent " + item.name + " a fresh invite"];
        if (third == "approve") return ["Users", "Approved " + item.name + "’s access request"];
        if (third == "decline") return ["Users", "Declined " + item.name + "’s access request"];
        const access = item.role == "super" ? "super admin" : (item.permissions || []).map((key) => sections[key] || key).join(", ") || "no access yet";
        if (method == "POST") return ["Users", "Added " + item.name + " (" + access + ")"];
        if (method == "PUT") return ["Users", "Changed " + item.name + "’s account (" + access + ")"];
        if (method == "DELETE") return ["Users", "Removed " + item.name];
    }

    if (logLists[first]) {
        const [section, one, many] = logLists[first];
        if (second == "reorder") return [section, "Changed the order of " + many];
        if (second == "copy") return [section, "Copied " + many + " from " + req.body.from + " into " + req.body.to];
        if (method == "POST") return [section, "Added " + one + quoted(name)];
        if (method == "PUT") {
            const onOff = "active" in item ? (item.active ? " (on)" : " (off)") : "";
            return [section, "Changed " + one + quoted(name) + onOff];
        }
        if (method == "DELETE") return [section, "Deleted " + one + quoted(name)];
    }

    if (first == "content" && !second) {
        const keys = Object.keys(item);
        const pagesChanged = [...new Set(keys.map((key) => pageNames[key.split(".")[0]] || key.split(".")[0]))];
        return ["Page Text", "Edited " + keys.length + (keys.length == 1 ? " spot" : " spots") + " on " + pagesChanged.join(", ") + ": " + keys.map((key) => key.split(".").slice(1).join(".").replace(/-/g, " ")).join(", ")];
    }
    if (first == "focus") return ["Photo Focus", second == "reset" ? "Reset where a photo is centered" : "Moved where a photo is centered" + quoted(item.image)];
    if (first == "redirects" && !third) {
        if (method == "POST") return ["Redirects", "Added a redirect from " + item.from + " to " + item.to];
        if (method == "PUT") return ["Redirects", "Changed the redirect from " + item.from + " (now goes to " + item.to + ")"];
        if (method == "DELETE") return ["Redirects", "Deleted the redirect from " + item.from];
    }
    if (first == "missing" && method == "DELETE") return ["Redirects", "Dismissed a missing address" + quoted(item.path)];
    if (first == "seo" && !second) return ["SEO", "Changed the SEO settings"];
    if (first == "seo" && second == "rebuild") return ["SEO", "Rebuilt the website"];
    if (first == "site-images") return ["Site Images", (item.replaced ? "Replaced " : "Uploaded ") + item.name];
    if (first == "clients") {
        const clientName = (item.client && item.client.name) || item.name || "a client";
        const what = { documents: "a proposal or contract", requests: "a change request", invoices: "an invoice", files: "a file", "pending-plan": "a care plan change" }[third] || "";
        if (!second) return ["Clients", "Added client" + quoted(clientName)];
        if (method == "DELETE" && !third) return ["Clients", "Deleted client" + quoted(clientName)];
        return ["Clients", (method == "DELETE" ? "Removed " : method == "POST" ? "Added or sent " : "Changed ") + (what || "the details") + " for" + quoted(clientName)];
    }
    if (first == "settings" && second == "privacy") return ["Legal Pages", "Changed the Legal page" + (item.effective ? " (effective " + item.effective + ")" : "")];
    if (first == "settings" && second == "forms") return ["Form Settings", "Changed the " + (formNames[third] || third) + " form settings"];
    if (first == "messages" && method == "DELETE") return ["Messages", "Deleted a message from " + (item.name || "someone")];
    return null;
};

app.use("/api", (req, res, next) => {
    // looking at things, the public forms, marking messages read, and uploads waiting to be saved aren't logged
    const skip = req.method == "GET" || req.path.startsWith("/forms/") || req.path == "/missing" || req.path.endsWith("/used") || req.path.endsWith("/read") || req.path.endsWith("/upload") || req.path == "/forgot";
    if (skip) {
        next();
        return;
    }
    // remembered now: by the time the answer is sent, Express has put /api back on the path
    const path = req.path;
    const send = res.send.bind(res);
    let body = null;
    res.send = (data) => {
        body = data;
        return send(data);
    };
    res.on("finish", async () => {
        if (res.statusCode >= 400) {
            return;
        }
        try {
            const parsed = typeof body == "string" ? JSON.parse(body) : body;
            const what = describeChange(req, path, parsed);
            if (!what) {
                return;
            }
            const who = req.user || (parsed && parsed.user) || (await userFromRequest(req));
            if (!who) {
                return;
            }
            await new Activity({ at: Date.now(), user_id: String(who._id), user_name: who.name, section: what[0], text: what[1] }).save();
            // now and then, clear out anything older than a year
            if (Math.random() < 0.02 && Activity.deleteMany) {
                await Activity.deleteMany({ at: { $lt: Date.now() - 365 * 86400000 } });
            }
        } catch (error) {
            console.log("couldn't log the change", error.message);
        }
    });
    next();
});

// ---------------------------------------------------------------
// Image uploads
// Uploaded photos are saved in public/images, so they show up at /images/<file name>.
// On Render, public/images is the persistent disk, so the files stay after a redeploy.
// ---------------------------------------------------------------

fs.mkdirSync("./public/images", { recursive: true });

// The pictures the website uses by name (the logos, icons, team photos and share picture) live in
// site-images/ in this repo. Each start copies any that aren't on the disk yet, so a new Render disk
// gets them without an import step. One already on the disk is never replaced, so a picture changed
// on the admin page's Site Images tab stays changed.
for (const name of fs.readdirSync(nodePath.join(__dirname, "site-images"))) {
    const target = nodePath.join("./public/images", name);
    if (!name.startsWith(".") && !fs.existsSync(target)) {
        fs.copyFileSync(nodePath.join(__dirname, "site-images", name), target);
        console.log("copied " + name + " onto the disk");
    }
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "./public/images/");
    },
    filename: (req, file, cb) => {
        // the time in front keeps two photos with the same name from replacing each other
        const clean = file.originalname.toLowerCase().replace(/[^a-z0-9.]+/g, "-");
        cb(null, Date.now() + "-" + clean);
    }
});

// only photos can be uploaded. A web page or an SVG can carry code, so those are turned away.
const PHOTO_TYPES = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".avif"];
const upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (PHOTO_TYPES.includes(nodePath.extname(file.originalname || "").toLowerCase())) {
            cb(null, true);
            return;
        }
        const error = new Error("Only photos can be uploaded (JPG, PNG, GIF, WebP or AVIF). " + (file.originalname || "That file") + " isn’t one.");
        error.status = 400;
        cb(error);
    }
});

// Photo grids can load a small copy of each photo named thumb-<file name>.
// The full size photo only loads when someone opens it.
const makeThumb = async (fileName) => {
    try {
        await sharp("./public/images/" + fileName)
            .rotate()
            .resize({ width: 800, withoutEnlargement: true })
            .jpeg({ quality: 78 })
            .toFile("./public/images/thumb-" + fileName);
    } catch (error) {
        console.log("couldn't make a small copy of " + fileName, error.message);
    }
};

// the first time the server starts with no announcements, it adds one (turned off),
// so the Announcements tab shows how a bar is set up (turn it on there to show it)
const addDefaultAnnouncement = async () => {
    if ((await Announcement.countDocuments()) > 0) {
        return;
    }
    await new Announcement({
        title: "Booking new projects",
        details: "A few build spots are open for this season",
        button_text: "Start a project",
        link_url: "/start",
        theme: "Indigo",
        icon: "Sparkle",
        start_date: "",
        end_date: "",
        show_on: "Homepage",
        active: false,
        order: 1
    }).save();
    console.log("added the Booking new projects announcement (turned off)");
};

mongoose
    .connect(process.env.MONGODB_URI)
    .then(async () => {
        console.log("connected to mongodb");
        await addDefaultAnnouncement();
        await addStartingRedirects();
    })
    .catch((error) => {
        console.log("couldn't connect to mongodb", error);
    });

// ---------------------------------------------------------------
// Schemas
// Dates are saved as "YYYY-MM-DD" text so they sort in order and
// never shift a day because of time zones.
// ---------------------------------------------------------------

// a piece of work on the Work page (and its own page at /work/<slug>).
// features and stack are typed one per line / with commas on the admin page.
const projectSchema = new mongoose.Schema({
    title: String,
    slug: String,
    client: String,
    kind: String,
    year: String,
    url: String,
    url_label: String,
    summary: String,
    story: String,
    features: String,
    stack: String,
    img_url: String,
    featured: Boolean,
    hidden: Boolean,
    order: Number
});

// one price on the Pricing page. group decides which table it sits in.
// price is whole dollars; from shows "From" in front of it.
const planSchema = new mongoose.Schema({
    name: String,
    group: String,
    price: Number,
    from: Boolean,
    unit: String,
    summary: String,
    includes: String,
    timeline: String,
    badge: String,
    // the Stripe price for this plan (price_...), for when Stripe is connected (billing.js)
    stripe_price_id: String,
    hidden: Boolean,
    order: Number
});

// what I do (the Services page and the homepage)
const serviceSchema = new mongoose.Schema({
    title: String,
    icon: String,
    summary: String,
    points: String,
    order: Number
});

// one step of working together (the Process page)
const stepSchema = new mongoose.Schema({
    title: String,
    timing: String,
    summary: String,
    you_do: String,
    i_do: String,
    order: Number
});

// a question and answer (the Pricing and Process pages)
const faqSchema = new mongoose.Schema({
    question: String,
    answer: String,
    order: Number
});

// a colored strip under the menu, like "Booking new projects · Start a project".
// It shows only between its start and end dates (either can be empty) while active is on.
const announcementSchema = new mongoose.Schema({
    title: String,
    details: String,
    button_text: String,
    link_url: String,
    theme: String,
    icon: String,
    start_date: String,
    end_date: String,
    show_on: String,
    active: Boolean,
    order: Number
});

// one-of-a-kind settings saved by name, like the homepage video
const settingSchema = new mongoose.Schema({
    key: String,
    value: mongoose.Schema.Types.Mixed
});

const Project = mongoose.model("Project", projectSchema);
const Plan = mongoose.model("Plan", planSchema);
const Service = mongoose.model("Service", serviceSchema);
const Step = mongoose.model("Step", stepSchema);
const Faq = mongoose.model("Faq", faqSchema);
const Announcement = mongoose.model("Announcement", announcementSchema);
const Setting = mongoose.model("Setting", settingSchema);

// ---------------------------------------------------------------
// Admin accounts
// Everyone signs in with their email and password. A "super" admin can do everything
// and add other admins. Everyone else can only change the parts of the site in their
// permissions list. Anyone can GET.
//
// Passwords are never saved, only a scrambled version of them (scrypt with a random salt).
// Signing in gives back a token the admin page sends with every change. The token is
// signed with ADMIN_KEY, so it can't be faked, and it stops working after 12 hours.
// ADMIN_KEY is also needed one time, to make the first super admin.
// ---------------------------------------------------------------

// every part of the site an admin can be given, and the name the admin page shows for it
const sections = {
    projects: "Work (portfolio)",
    plans: "Pricing",
    services: "Services",
    steps: "Process & FAQs",
    // the client portal: clients, proposals and contracts, requests, care plans, invoices and files
    clients: "Clients & client portal",
    photos: "Photo Focus",
    announcements: "Announcements",
    // reading and answering what people send through the website's forms
    forms: "Messages (project requests)",
    // where each form emails and the confirmation email people get back: kept separate, since it controls who receives messages
    "form-settings": "Form Settings (where forms send & confirmation emails)",
    seo: "SEO",
    pages: "Page Text & Photos",
    // the Privacy Policy: kept separate from Page Text because it's a legal document
    legal: "Legal Page (terms, cookies, privacy)",
    // uploading pictures under a name, for the website to use (like the logos)
    "site-images": "Site Images (upload & name pictures)",
    redirects: "Redirects"
};

const userSchema = new mongoose.Schema({
    name: String,
    username: String,
    role: String,
    permissions: [String],
    email: String,
    salt: String,
    password_hash: String,
    // "invited" until they accept their email invite, then "active"
    status: String,
    // true after a super admin sets their password: they must choose their own before anything else
    must_change: Boolean,
    // a one-time link for an invite or a password reset (only a scrambled copy is saved)
    link_hash: String,
    link_kind: String,
    link_expires: Number,
    // parts of the site they asked a super admin for, waiting for an answer
    requested: [String],
    requested_note: String,
    requested_at: Number
});

const User = mongoose.model("User", userSchema);

const hashPassword = (password, salt) => crypto.scryptSync(password, salt, 64).toString("hex");

const setPassword = (user, password) => {
    user.salt = crypto.randomBytes(16).toString("hex");
    user.password_hash = hashPassword(password, user.salt);
};

const passwordMatches = (user, password) => {
    // someone who hasn't accepted their invite has no password yet
    if (!user.salt || !user.password_hash) {
        return false;
    }
    const tried = Buffer.from(hashPassword(password, user.salt), "hex");
    const saved = Buffer.from(user.password_hash, "hex");
    return tried.length == saved.length && crypto.timingSafeEqual(tried, saved);
};

const sign = (text) => crypto.createHmac("sha256", process.env.ADMIN_KEY || "").update(text).digest("hex");

const makeToken = (user) => {
    const expires = Date.now() + 12 * 60 * 60 * 1000;
    const body = user._id + "." + expires;
    return body + "." + sign(body);
};

// what the admin page is told about a user (never the password parts)
const publicUser = (user) => ({
    _id: user._id,
    name: user.name,
    username: user.username,
    email: user.email || "",
    role: user.role,
    permissions: user.permissions,
    status: user.status || "active",
    must_change: user.must_change == true,
    requested: user.requested || [],
    requested_note: user.requested_note || "",
    requested_at: user.requested_at || 0
});

// one-time links: the email gets the random link, the database only keeps its scrambled copy
const scramble = (text) => crypto.createHash("sha256").update(text).digest("hex");

const makeLink = (user, kind, hours) => {
    const link = crypto.randomBytes(32).toString("hex");
    user.link_hash = scramble(link);
    user.link_kind = kind;
    user.link_expires = Date.now() + hours * 60 * 60 * 1000;
    return link;
};

const userFromLink = async (link, kind) => {
    const user = await User.findOne({ link_hash: scramble(String(link || "")) });
    if (!user || user.link_kind != kind || !user.link_expires || user.link_expires < Date.now()) {
        return null;
    }
    return user;
};

const clearLink = (user) => {
    user.link_hash = "";
    user.link_kind = "";
    user.link_expires = 0;
};

// finds the signed in user from the token, or null
const userFromRequest = async (req) => {
    const header = req.headers.authorization || "";
    const parts = header.replace("Bearer ", "").split(".");
    if (parts.length != 3 || !process.env.ADMIN_KEY) {
        return null;
    }
    const body = parts[0] + "." + parts[1];
    if (sign(body) != parts[2] || Number(parts[1]) < Date.now() || !mongoose.isValidObjectId(parts[0])) {
        return null;
    }
    return await User.findById(parts[0]);
};

// allow("projects") lets through super admins and anyone with the projects permission.
// allow(["photos", "pages"]) lets through anyone with either one.
const allow = (section) => async (req, res, next) => {
    const options = Array.isArray(section) ? section : [section];
    const user = await userFromRequest(req);
    if (!user) {
        res.status(401).send("Please sign in again");
        return;
    }
    if (user.must_change) {
        res.status(403).send("Please choose your own password first");
        return;
    }
    if (user.role != "super" && !options.some((option) => user.permissions.includes(option))) {
        res.status(403).send("You don't have permission to change " + (sections[options[0]] || "this"));
        return;
    }
    req.user = user;
    next();
};

const validateUser = (user, adding) => {
    const password = Joi.string().min(8).max(100).messages({ "string.min": "The password needs at least 8 characters" });
    const schema = Joi.object({
        _id: Joi.allow(""),
        name: Joi.string().trim().min(2).max(60).required(),
        // people sign in with their email
        email: Joi.string().trim().lowercase().email().required().messages({
            "string.email": "That email address doesn’t look right",
            "string.empty": "Fill in their email address"
        }),
        role: Joi.string().valid("super", "editor").required(),
        permissions: Joi.array().items(Joi.string().valid(...Object.keys(sections))).default([]),
        password: adding ? password.required() : password.allow("")
    });
    return schema.validate(user, { stripUnknown: true });
};

// does the site still need its first super admin?
app.get("/api/setup", async (req, res) => {
    const count = await User.countDocuments();
    res.send({ needed: count == 0 });
});

// makes the first super admin. Only works while there are no users, and needs ADMIN_KEY.
app.post("/api/setup", async (req, res) => {
    if ((await User.countDocuments()) > 0) {
        res.status(400).send("The site already has an admin. Sign in instead.");
        return;
    }
    if (!process.env.ADMIN_KEY || req.body.key != process.env.ADMIN_KEY) {
        res.status(401).send("The setup key is not correct");
        return;
    }
    const result = validateUser({ name: req.body.name, email: req.body.email, password: req.body.password, role: "super" }, true);
    if (result.error) {
        res.status(400).send(result.error.details[0].message);
        return;
    }
    const user = new User({ name: result.value.name, email: result.value.email, username: result.value.email, role: "super", permissions: [], status: "active", must_change: false });
    setPassword(user, result.value.password);
    await user.save();
    res.send({ token: makeToken(user), user: publicUser(user) });
});

// lists every photo file on the disk, for copy-images.js when moving the server.
// Needs the ADMIN_KEY in the x-admin-key header, so only someone with the key can see it.
app.get("/api/files", (req, res) => {
    const key = String(req.get("x-admin-key") || "");
    const real = process.env.ADMIN_KEY || "";
    if (!real || key.length != real.length || !crypto.timingSafeEqual(Buffer.from(key), Buffer.from(real))) {
        res.status(401).send("The key is not correct");
        return;
    }
    const files = fs.readdirSync("./public/images", { withFileTypes: true })
        .filter((f) => f.isFile())
        .map((f) => ({ name: f.name, size: fs.statSync("./public/images/" + f.name).size }));
    res.send(files);
});

// wrong passwords: after 10 misses in 15 minutes from one place, or 20 on one email,
// sign in waits. Stops someone from guessing passwords over and over.
const loginMisses = {};
const recentMisses = (key) => {
    const now = Date.now();
    const list = (loginMisses[key] || []).filter((time) => now - time < 15 * 60 * 1000);
    if (list.length) loginMisses[key] = list;
    else delete loginMisses[key];
    return list;
};

app.post("/api/login", async (req, res) => {
    const typed = String(req.body.email || "").trim().toLowerCase();
    if (recentMisses("ip:" + req.ip).length >= 10 || (typed && recentMisses("email:" + typed).length >= 20)) {
        res.status(429).send("Too many wrong tries. Wait 15 minutes and try again, or use “Forgot password?”");
        return;
    }
    // accounts made before sign in used email were found by username, so that still works
    const user = typed ? (await User.findOne({ email: typed })) || (await User.findOne({ username: typed })) : null;
    if (!user || !passwordMatches(user, String(req.body.password || ""))) {
        loginMisses["ip:" + req.ip] = [...recentMisses("ip:" + req.ip), Date.now()];
        if (typed) loginMisses["email:" + typed] = [...recentMisses("email:" + typed), Date.now()];
        res.status(401).send("The email or password is not correct");
        return;
    }
    res.send({ token: makeToken(user), user: publicUser(user) });
});

// who is signed in (the admin page asks this when it opens)
app.get("/api/me", async (req, res) => {
    const user = await userFromRequest(req);
    if (!user) {
        res.status(401).send("Please sign in again");
        return;
    }
    res.send(publicUser(user));
});

// anyone signed in can change their own password
app.put("/api/me/password", async (req, res) => {
    const user = await userFromRequest(req);
    if (!user) {
        res.status(401).send("Please sign in again");
        return;
    }
    if (!passwordMatches(user, String(req.body.current || ""))) {
        res.status(400).send("Your current password is not correct");
        return;
    }
    const next = String(req.body.password || "");
    if (next.length < 8) {
        res.status(400).send("The new password needs at least 8 characters");
        return;
    }
    setPassword(user, next);
    user.must_change = false;
    await user.save();
    res.send(publicUser(user));
});

// ----- invites and forgotten passwords (the links in the emails) -----

// the welcome page asks who the invite is for
app.get("/api/invite/:link", async (req, res) => {
    const user = await userFromLink(req.params.link, "invite");
    if (!user) {
        res.status(404).send("This invite has expired or was already used. Ask for a new one.");
        return;
    }
    res.send({ name: user.name, email: user.email });
});

// accepting an invite: they choose a password and are signed in
app.post("/api/invite/:link", async (req, res) => {
    const user = await userFromLink(req.params.link, "invite");
    if (!user) {
        res.status(404).send("This invite has expired or was already used. Ask for a new one.");
        return;
    }
    const password = String(req.body.password || "");
    if (password.length < 8) {
        res.status(400).send("The password needs at least 8 characters");
        return;
    }
    user.username = user.email;
    setPassword(user, password);
    user.status = "active";
    user.must_change = false;
    clearLink(user);
    await user.save();
    res.send({ token: makeToken(user), user: publicUser(user) });
});

// "Forgot password?": emails a reset link. It always answers the same way, so it never
// tells anyone whether a username or email is in the system.
app.post("/api/forgot", async (req, res) => {
    const typed = String(req.body.who || "").trim().toLowerCase();
    const user = typed ? (await User.findOne({ email: typed })) || (await User.findOne({ username: typed })) : null;
    if (user && user.email && user.status != "invited" && mailReady()) {
        const link = makeLink(user, "reset", 1);
        await user.save();
        try {
            await sendReset(user, link);
        } catch (error) {
            console.log("couldn't send the reset email", error.message);
        }
    }
    res.send({ sent: true });
});

app.post("/api/reset/:link", async (req, res) => {
    const user = await userFromLink(req.params.link, "reset");
    if (!user) {
        res.status(404).send("This link has expired or was already used. Ask for a new one.");
        return;
    }
    const password = String(req.body.password || "");
    if (password.length < 8) {
        res.status(400).send("The password needs at least 8 characters");
        return;
    }
    setPassword(user, password);
    user.must_change = false;
    clearLink(user);
    await user.save();
    res.send({ token: makeToken(user), user: publicUser(user) });
});

// the list of permissions, for the checkboxes on the Users tab
app.get("/api/sections", (req, res) => {
    res.send(sections);
});

// lets the Users tab know whether invite emails can be sent
app.get("/api/mail-ready", (req, res) => {
    res.send({ ready: mailReady() });
});

// ----- managing users: super admins only -----

const superOnly = async (req, res, next) => {
    const user = await userFromRequest(req);
    if (!user || user.role != "super") {
        res.status(403).send("Only a super admin can manage users");
        return;
    }
    if (user.must_change) {
        res.status(403).send("Please choose your own password first");
        return;
    }
    req.user = user;
    next();
};

app.get("/api/users", superOnly, async (req, res) => {
    const users = await User.find().sort({ role: -1, name: 1 });
    res.send(users.map(publicUser));
});

app.post("/api/users", superOnly, async (req, res) => {
    const result = validateUser(req.body, true);
    if (result.error) {
        res.status(400).send(result.error.details[0].message);
        return;
    }
    if (await User.findOne({ email: result.value.email })) {
        res.status(400).send("Someone with that email already has an account");
        return;
    }
    const user = new User({ name: result.value.name, username: result.value.email, email: result.value.email, role: result.value.role, permissions: result.value.permissions, status: "active", must_change: true });
    setPassword(user, result.value.password);
    await user.save();
    res.send(publicUser(user));
});

// what someone's account can change, in words, for their invite email
const accessList = (user) => user.role == "super"
    ? ["Everything on the website, including managing other admins"]
    : (user.permissions.length > 0 ? user.permissions.map((key) => sections[key]) : ["Nothing yet. Access will be added to your account."]);

// inviting by email: they get a link to choose their own password
app.post("/api/users/invite", superOnly, async (req, res) => {
    const result = Joi.object({
        name: Joi.string().trim().min(2).max(60).required(),
        email: Joi.string().trim().lowercase().email().required().messages({ "string.email": "That email address doesn’t look right" }),
        role: Joi.string().valid("super", "editor").required(),
        permissions: Joi.array().items(Joi.string().valid(...Object.keys(sections))).default([])
    }).validate(req.body, { stripUnknown: true });
    if (result.error) {
        res.status(400).send(result.error.details[0].message);
        return;
    }
    if (!mailReady()) {
        res.status(400).send("Email isn’t set up on the server yet, so invites can’t be sent. Add a user with a password for now.");
        return;
    }
    if (await User.findOne({ email: result.value.email })) {
        res.status(400).send("Someone with that email already has an account");
        return;
    }
    const user = new User({ ...result.value, username: result.value.email, status: "invited", must_change: false });
    const link = makeLink(user, "invite", 24 * 7);
    await user.save();
    try {
        await sendInvite(user, link, req.user.name, accessList(user));
    } catch (error) {
        await User.findByIdAndDelete(user._id);
        res.status(500).send("The invite email couldn’t be sent: " + error.message);
        return;
    }
    res.send(publicUser(user));
});

// sends someone's invite again with a fresh link (the old link stops working)
app.post("/api/users/:id/invite", superOnly, async (req, res) => {
    const user = mongoose.isValidObjectId(req.params.id) ? await User.findById(req.params.id) : null;
    if (!user || user.status != "invited") {
        res.status(404).send("That invite was not found");
        return;
    }
    const link = makeLink(user, "invite", 24 * 7);
    await user.save();
    try {
        await sendInvite(user, link, req.user.name, accessList(user));
    } catch (error) {
        res.status(500).send("The invite email couldn’t be sent: " + error.message);
        return;
    }
    res.send(publicUser(user));
});

app.put("/api/users/:id", superOnly, async (req, res) => {
    const user = mongoose.isValidObjectId(req.params.id) ? await User.findById(req.params.id) : null;
    if (!user) {
        res.status(404).send("That user was not found");
        return;
    }
    // someone who hasn't accepted their invite has no password yet
    const invited = user.status == "invited";
    const result = validateUser(invited ? { ...req.body, password: "" } : req.body, false);
    if (result.error) {
        res.status(400).send(result.error.details[0].message);
        return;
    }
    const taken = await User.findOne({ email: result.value.email });
    if (taken && taken._id != req.params.id) {
        res.status(400).send("Someone with that email already has an account");
        return;
    }
    // a super admin can't take away their own super admin, so the site always has one
    if (user._id.equals(req.user._id) && result.value.role != "super") {
        res.status(400).send("You can't remove your own super admin access");
        return;
    }
    user.name = result.value.name;
    user.email = result.value.email;
    user.username = result.value.email;
    user.role = result.value.role;
    user.permissions = result.value.permissions;
    // anything they asked for and now have is no longer waiting
    user.requested = (user.requested || []).filter((key) => user.role != "super" && !user.permissions.includes(key));
    // a password a super admin types is temporary: they choose their own at their next sign in
    // (unless it's the super admin's own account)
    if (result.value.password && !invited) {
        setPassword(user, result.value.password);
        user.must_change = !user._id.equals(req.user._id);
    }
    await user.save();
    res.send(publicUser(user));
});

app.delete("/api/users/:id", superOnly, async (req, res) => {
    if (req.user._id.equals(req.params.id)) {
        res.status(400).send("You can't delete yourself");
        return;
    }
    const deleted = mongoose.isValidObjectId(req.params.id) ? await User.findByIdAndDelete(req.params.id) : null;
    if (!deleted) {
        res.status(404).send("That user was not found");
        return;
    }
    res.send(publicUser(deleted));
});

// ---------------------------------------------------------------
// One set of GET / POST / PUT / DELETE routes for each collection.
// makeRoutes builds the same four routes every collection needs, so each
// collection only has to give its model, its Joi check and how to sort it.
// ---------------------------------------------------------------

// imageField is the field an uploaded photo goes in (like "img_url" or "logo").
// The admin forms send the photo as "image". A form with no photo still works the same.
// section is the permission an admin needs to change this collection (see sections above)
const makeRoutes = (section, path, Model, validate, sortBy, notFound, imageField) => {
    // projects have their own pages in the sitemap, so changing one
    // rebuilds the website a couple of minutes later (several changes only rebuild once)
    if (section == "projects") {
        app.use(path, (req, res, next) => {
            if (req.method != "GET") {
                rebuildSite(120);
            }
            next();
        });
    }

    const addImage = (req) => {
        if (req.file && imageField) {
            req.body[imageField] = req.file.filename;
        }
    };

    app.get(path, async (req, res) => {
        const items = await Model.find().sort(sortBy);
        res.send(items);
    });

    // drag and drop on the admin page sends the ids in their new order
    app.post(path + "/reorder", allow(section), async (req, res) => {
        const ids = Array.isArray(req.body.ids) ? req.body.ids.filter((id) => mongoose.isValidObjectId(id)) : [];
        for (let i = 0; i < ids.length; i++) {
            await Model.findByIdAndUpdate(ids[i], { order: i + 1 });
        }
        res.send({ saved: ids.length });
    });

    app.post(path, allow(section), upload.single("image"), async (req, res) => {
        addImage(req);
        const result = validate(req.body);
        if (result.error) {
            res.status(400).send(result.error.details[0].message);
            return;
        }

        // mongodb makes the _id now
        // a new item goes to the end of its list (drag and drop on the admin page sets the order after)
        if (result.value.order === undefined) {
            result.value.order = 9999;
        }
        const item = new Model(result.value);
        const saved = await item.save();
        res.status(200).send(saved);
    });

    app.put(path + "/:id", allow(section), upload.single("image"), async (req, res) => {
        // an id that is not shaped like a mongodb _id can't be in the database
        if (!mongoose.isValidObjectId(req.params.id)) {
            res.status(404).send(notFound);
            return;
        }

        addImage(req);
        const result = validate(req.body);
        if (result.error) {
            res.status(400).send(result.error.details[0].message);
            return;
        }

        const saved = await Model.findByIdAndUpdate(req.params.id, result.value, { returnDocument: "after" });

        if (!saved) {
            res.status(404).send(notFound);
            return;
        }

        res.status(200).send(saved);
    });

    app.delete(path + "/:id", allow(section), async (req, res) => {
        if (!mongoose.isValidObjectId(req.params.id)) {
            res.status(404).send(notFound);
            return;
        }

        const deleted = await Model.findByIdAndDelete(req.params.id);

        if (!deleted) {
            res.status(404).send(notFound);
            return;
        }

        res.status(200).send(deleted);
    });
};

// ---------------------------------------------------------------
// Joi checks (the React forms check the same things first)
// ---------------------------------------------------------------

const dateRule = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required().messages({
    "string.pattern.base": "The date must look like 2027-01-10"
});

// a photo can be a full link or the name of a file uploaded to /images
const photoRule = Joi.string().trim().allow("").max(400);

// a project's address on the site, like /work/marlie-dru-sullivan-foundation
const slugRule = Joi.string().trim().lowercase().pattern(/^[a-z0-9]+(-[a-z0-9]+)*$/).min(3).max(120).required().messages({
    "string.pattern.base": "The web address can only have lowercase letters, numbers and dashes, like marlie-dru-sullivan-foundation"
});

// the choices on the admin page (adminConfig.js lists the same ones)
const projectKinds = ["Website", "Website + Portal", "Web App", "Portal", "Integration", "Tool"];
const planGroups = ["Website builds", "Care plans", "Add-ons"];
const planUnits = ["one time", "per month", "per hour", "per project"];
const serviceIcons = ["Browser", "Keys", "Portal", "Plug", "Shield", "Mail"];

const text = (max) => Joi.string().trim().allow("").max(max);

const validateProject = (item) => {
    const schema = Joi.object({
        _id: Joi.allow(""),
        title: Joi.string().trim().min(2).max(80).required(),
        slug: slugRule,
        client: text(100),
        kind: Joi.string().valid(...projectKinds).required(),
        year: text(20),
        url: Joi.string().trim().allow("").uri().messages({ "string.uri": "The link should be a full address starting with https://" }),
        url_label: text(60),
        summary: text(300),
        story: text(8000),
        features: text(4000),
        stack: text(300),
        img_url: photoRule,
        featured: Joi.boolean().default(false),
        hidden: Joi.boolean().default(false),
        order: Joi.number().integer().min(0).max(9999)
    });
    return schema.validate(item, { stripUnknown: true });
};

const validatePlan = (item) => {
    const schema = Joi.object({
        _id: Joi.allow(""),
        name: Joi.string().trim().min(2).max(60).required(),
        group: Joi.string().valid(...planGroups).required(),
        price: Joi.number().integer().min(0).max(1000000).empty("").allow(null).default(null),
        from: Joi.boolean().default(false),
        unit: Joi.string().valid(...planUnits).required(),
        summary: text(300),
        includes: text(3000),
        timeline: text(80),
        badge: text(30),
        stripe_price_id: text(100),
        hidden: Joi.boolean().default(false),
        order: Joi.number().integer().min(0).max(9999)
    });
    return schema.validate(item, { stripUnknown: true });
};

const validateService = (item) => {
    const schema = Joi.object({
        _id: Joi.allow(""),
        title: Joi.string().trim().min(2).max(60).required(),
        icon: Joi.string().valid(...serviceIcons).default("Browser"),
        summary: text(400),
        points: text(2000),
        order: Joi.number().integer().min(0).max(9999)
    });
    return schema.validate(item, { stripUnknown: true });
};

const validateStep = (item) => {
    const schema = Joi.object({
        _id: Joi.allow(""),
        title: Joi.string().trim().min(2).max(60).required(),
        timing: text(60),
        summary: text(500),
        you_do: text(1500),
        i_do: text(1500),
        order: Joi.number().integer().min(0).max(9999)
    });
    return schema.validate(item, { stripUnknown: true });
};

const validateFaq = (item) => {
    const schema = Joi.object({
        _id: Joi.allow(""),
        question: Joi.string().trim().min(5).max(160).required(),
        answer: Joi.string().trim().min(2).max(3000).required(),
        order: Joi.number().integer().min(0).max(9999)
    });
    return schema.validate(item, { stripUnknown: true });
};

const optionalDate = Joi.string().allow("").pattern(/^\d{4}-\d{2}-\d{2}$/).messages({
    "string.pattern.base": "The date must look like 2027-01-10"
});

const validateAnnouncement = (item) => {
    const schema = Joi.object({
        _id: Joi.allow(""),
        title: Joi.string().trim().min(2).max(60).required(),
        details: Joi.string().trim().allow("").max(120),
        button_text: Joi.string().trim().allow("").max(30),
        link_url: Joi.string().trim().allow("").uri({ allowRelative: true }),
        theme: Joi.string().valid("Indigo", "Ink", "Sweetgrass", "Green").default("Indigo"),
        icon: Joi.string().valid("Sparkle", "Calendar", "Star", "Code", "None").default("Sparkle"),
        start_date: optionalDate,
        end_date: optionalDate,
        show_on: Joi.string().valid("Homepage", "Every page").default("Homepage"),
        active: Joi.boolean().default(true),
        order: Joi.number().integer().min(0).max(9999)
    });
    return schema.validate(item, { stripUnknown: true });
};

// projects and prices: visitors don't see ones marked hidden; people who can change them see them all
const hideHidden = (path, section, Model, sortBy) => {
    app.get(path, async (req, res, next) => {
        const user = await userFromRequest(req);
        const canSeeAll = user && !user.must_change && (user.role == "super" || user.permissions.includes(section));
        if (canSeeAll) {
            next();
            return;
        }
        const items = await Model.find({ hidden: { $ne: true } }).sort(sortBy);
        res.send(items);
    });
};
hideHidden("/api/projects", "projects", Project, { order: 1, title: 1 });
hideHidden("/api/plans", "plans", Plan, { order: 1, name: 1 });
makeRoutes("projects", "/api/projects", Project, validateProject, { order: 1, title: 1 }, "That project was not found", "img_url");
makeRoutes("plans", "/api/plans", Plan, validatePlan, { order: 1, name: 1 }, "That price was not found");
makeRoutes("services", "/api/services", Service, validateService, { order: 1 }, "That service was not found");
makeRoutes("steps", "/api/steps", Step, validateStep, { order: 1 }, "That step was not found");
makeRoutes("steps", "/api/faqs", Faq, validateFaq, { order: 1 }, "That question was not found");
makeRoutes("announcements", "/api/announcements", Announcement, validateAnnouncement, { order: 1 }, "That announcement was not found");

// ---------------------------------------------------------------
// Redirects: send an old address on this site (like a link from the old WordPress site)
// to a page on this site or to another website. The site checks these on every page, and each
// build also writes a small forwarding page at the old address, so Google sees a permanent move.
// Addresses nobody has a page or redirect for are noted (Missing), so broken links can be found.
// ---------------------------------------------------------------

const Redirect = mongoose.model("Redirect", new mongoose.Schema({
    from: String,
    to: String,
    // true: also everything under it ("/2024" covers "/2024/09/some-post")
    prefix: Boolean,
    note: String,
    hits: Number,
    last_used: Number
}));

const Missing = mongoose.model("Missing", new mongoose.Schema({
    path: String,
    count: Number,
    first_seen: Number,
    last_seen: Number,
    referrer: String
}));

// "/Old-Page/" -> "/old-page" (and the same for anything after a ?)
const cleanPath = (text) => {
    let value = String(text || "").trim();
    try {
        // a whole link to this site was pasted, like https://cthreatt.com/old-page
        if (/^https?:\/\//i.test(value)) {
            const link = new URL(value);
            value = link.pathname + link.search;
        }
    } catch (error) {
        // keep it as typed
    }
    if (!value.startsWith("/")) {
        value = "/" + value;
    }
    const [route, query] = value.split("?");
    const cleaned = (route.replace(/\/+$/, "") || "/").toLowerCase();
    return query ? cleaned + "?" + query : cleaned;
};

const validateRedirect = (item) => Joi.object({
    _id: Joi.allow(""),
    from: Joi.string().trim().min(1).max(300).required().messages({ "string.empty": "Fill in the old address" }),
    to: Joi.string().trim().min(1).max(500).required().messages({ "string.empty": "Fill in where it should go" }),
    prefix: Joi.boolean().default(false),
    note: Joi.string().trim().allow("").max(200).default("")
}).validate(item, { stripUnknown: true });

// checks and tidies a redirect before it's saved. Returns an error message, or null when it's fine.
const checkRedirect = async (value, id) => {
    value.from = cleanPath(value.from);
    const to = value.to.trim();
    value.to = /^https?:\/\//i.test(to) ? to : cleanPath(to);
    if (value.from == "/") {
        return "The homepage can’t be redirected";
    }
    if (value.from.startsWith("/admin") || value.from.startsWith("/api") || value.from.startsWith("/images") || value.from.startsWith("/static")) {
        return "That address is used by the website itself and can’t be redirected";
    }
    if (value.to == value.from || (value.prefix && value.to.startsWith(value.from + "/"))) {
        return "It can’t redirect to itself";
    }
    const same = await Redirect.findOne({ from: value.from });
    if (same && String(same._id) != String(id || "")) {
        return "There’s already a redirect for " + value.from;
    }
    return null;
};

// the list the website checks (anyone can read it)
app.get("/api/redirects", async (req, res) => {
    const list = await Redirect.find().sort({ from: 1 });
    res.send(list);
});

app.post("/api/redirects", allow("redirects"), async (req, res) => {
    const result = validateRedirect(req.body);
    if (result.error) {
        res.status(400).send(result.error.details[0].message);
        return;
    }
    const problem = await checkRedirect(result.value);
    if (problem) {
        res.status(400).send(problem);
        return;
    }
    const saved = await new Redirect({ ...result.value, hits: 0, last_used: 0 }).save();
    // a redirect fixes that missing address, so it comes off the Missing list
    const missing = await Missing.findOne({ path: saved.from });
    if (missing) {
        await Missing.findByIdAndDelete(missing._id);
    }
    rebuildSite(60);
    res.send(saved);
});

app.put("/api/redirects/:id", allow("redirects"), async (req, res) => {
    const item = mongoose.isValidObjectId(req.params.id) ? await Redirect.findById(req.params.id) : null;
    if (!item) {
        res.status(404).send("That redirect was not found");
        return;
    }
    const result = validateRedirect(req.body);
    if (result.error) {
        res.status(400).send(result.error.details[0].message);
        return;
    }
    const problem = await checkRedirect(result.value, req.params.id);
    if (problem) {
        res.status(400).send(problem);
        return;
    }
    const saved = await Redirect.findByIdAndUpdate(req.params.id, result.value, { returnDocument: "after" });
    rebuildSite(60);
    res.send(saved);
});

app.delete("/api/redirects/:id", allow("redirects"), async (req, res) => {
    const deleted = mongoose.isValidObjectId(req.params.id) ? await Redirect.findByIdAndDelete(req.params.id) : null;
    if (!deleted) {
        res.status(404).send("That redirect was not found");
        return;
    }
    rebuildSite(60);
    res.send(deleted);
});

// The old WordPress addresses that used to be built into the website's code. They're added to the
// Redirects list one time, so they can be seen, changed or deleted there like any other redirect.
const addStartingRedirects = async () => {
    if (await Setting.findOne({ key: "redirects-started" })) {
        return;
    }
    // addresses people might guess, sent to the page they mean
    const starting = [
        ["/portfolio", "/work", "Common guess: portfolio"],
        ["/projects", "/work", "Common guess: projects"],
        ["/contact", "/start", "Common guess: contact"],
        ["/prices", "/pricing", "Common guess: prices"],
        ["/login", "/admin", "Common guess: sign in"]
    ];
    for (const [from, to, note] of starting) {
        if (!(await Redirect.findOne({ from: from }))) {
            await new Redirect({ from: from, to: to, prefix: false, note: note, hits: 0, last_used: 0 }).save();
        }
    }
    await new Setting({ key: "redirects-started", value: true }).save();
    console.log("added the starting redirects to the Redirects list");
    // so the website gets their forwarding pages too
    rebuildSite(180);
};

// the website says a redirect was used (so the admin page can show which ones still matter)
app.post("/api/redirects/:id/used", async (req, res) => {
    const item = mongoose.isValidObjectId(req.params.id) ? await Redirect.findById(req.params.id) : null;
    if (item) {
        item.hits = (item.hits || 0) + 1;
        item.last_used = Date.now();
        await item.save();
    }
    res.send({ ok: true });
});

// the website's "page not found" notes the address someone tried
app.post("/api/missing", async (req, res) => {
    const path = cleanPath(req.body.path).slice(0, 300);
    // only plain addresses (not bots poking around for other kinds of websites)
    if (!/^\/[\w\-./%~+=&?]*$/.test(path) || /\.(php|asp|aspx|env|git|sql|bak|cgi)\b|wp-(admin|login|includes|json)|xmlrpc/i.test(path)) {
        res.send({ ok: true });
        return;
    }
    let item = await Missing.findOne({ path: path });
    if (!item) {
        if ((await Missing.countDocuments()) >= 500) {
            res.send({ ok: true });
            return;
        }
        item = new Missing({ path: path, count: 0, first_seen: Date.now(), referrer: "" });
    }
    item.count = (item.count || 0) + 1;
    item.last_seen = Date.now();
    const referrer = String(req.body.referrer || "").slice(0, 300);
    if (referrer && !item.referrer) {
        item.referrer = referrer;
    }
    await item.save();
    res.send({ ok: true });
});

app.get("/api/missing", allow("redirects"), async (req, res) => {
    const list = await Missing.find().sort({ count: -1 });
    res.send(list);
});

app.delete("/api/missing/:id", allow("redirects"), async (req, res) => {
    const deleted = mongoose.isValidObjectId(req.params.id) ? await Missing.findByIdAndDelete(req.params.id) : null;
    res.send(deleted || { ok: true });
});

// ---------------------------------------------------------------
// The Legal page (/legal): Equal Housing Opportunity, Terms of Use, Cookies and Privacy
// The words are edited on the admin page's Legal Pages tab (Legal permission).
// Until someone saves it, the page shows the draft in privacy-default.md.
// effective is the date shown at the top ("" means no date shows yet).
// Saving rebuilds the website a couple of minutes later, so the built copy of the page matches.
// ---------------------------------------------------------------

const defaultPrivacy = () => ({ effective: "", text: fs.readFileSync(nodePath.join(__dirname, "privacy-default.md"), "utf8").trim(), saved: false });

app.get("/api/settings/privacy", async (req, res) => {
    const setting = await Setting.findOne({ key: "privacy" });
    res.send(setting ? { ...setting.value, saved: true } : defaultPrivacy());
});

app.put("/api/settings/privacy", allow("legal"), async (req, res) => {
    const result = Joi.object({
        effective: Joi.string().allow("").pattern(/^\d{4}-\d{2}-\d{2}$/).messages({ "string.pattern.base": "Pick the effective date from the calendar" }),
        text: Joi.string().trim().min(50).max(60000).required().messages({ "string.min": "The policy looks too short to save", "string.empty": "The policy can’t be empty" })
    }).validate(req.body, { stripUnknown: true });
    if (result.error) {
        res.status(400).send(result.error.details[0].message);
        return;
    }
    let setting = await Setting.findOne({ key: "privacy" });
    if (!setting) {
        setting = new Setting({ key: "privacy" });
    }
    setting.value = { effective: result.value.effective || "", text: result.value.text, updated_at: Date.now(), updated_by: req.user.name };
    setting.markModified && setting.markModified("value");
    await setting.save();
    rebuildSite(120);
    res.send({ ...setting.value, saved: true });
});

// the original draft, for the admin page's "Start over from the original draft" button
app.get("/api/settings/privacy/default", allow("legal"), (req, res) => {
    res.send(defaultPrivacy());
});

// ---------------------------------------------------------------
// Photo focus
// For any photo, an admin can mark the box that should always show (like a face).
// x, y, w and h are percents of the photo. The site loads them all once and keeps
// that box in view however the photo is cropped. image is the photo's file name
// (or its full link for photos that are not on this server).
// ---------------------------------------------------------------

const Focus = mongoose.model("Focus", new mongoose.Schema({
    image: String,
    x: Number,
    y: Number,
    w: Number,
    h: Number,
    // the zoom set with "Move or zoom photo" on the page (1 = the photo just fills its frame)
    z: Number
}));

app.get("/api/focus", async (req, res) => {
    const list = await Focus.find().sort({ image: 1 });
    res.send(list);
});

// Page Text & Photos can position photos too (the "Move photo" button while editing a page),
// and Work can set the focus of a project's picture
app.put("/api/focus", allow(["photos", "pages", "projects"]), async (req, res) => {
    const percent = Joi.number().min(0).max(100).required();
    const result = Joi.object({
        image: Joi.string().trim().min(1).max(400).required(),
        x: percent,
        y: percent,
        w: Joi.number().min(1).max(100).required(),
        h: Joi.number().min(1).max(100).required(),
        // left out by the Photo Focus tab, which marks what to keep in view, so a box drawn there shows unzoomed
        z: Joi.number().min(1).max(4).default(1)
    }).validate(req.body, { stripUnknown: true });
    if (result.error) {
        res.status(400).send(result.error.details[0].message);
        return;
    }
    let focus = await Focus.findOne({ image: result.value.image });
    if (!focus) {
        focus = new Focus({ image: result.value.image });
    }
    focus.x = result.value.x;
    focus.y = result.value.y;
    focus.w = Math.min(result.value.w, 100 - result.value.x);
    focus.h = Math.min(result.value.h, 100 - result.value.y);
    focus.z = result.value.z;
    await focus.save();
    res.send(focus);
});

// "reset": the photo goes back to being cropped from the middle
app.post("/api/focus/reset", allow(["photos", "pages", "projects"]), async (req, res) => {
    const focus = await Focus.findOne({ image: String(req.body.image || "") });
    if (focus) {
        await Focus.findByIdAndDelete(focus._id);
    }
    res.send({ reset: true });
});

// ---------------------------------------------------------------
// Website forms (Contact Us, and Request Access on the admin sign in page)
// Each one is saved as a message (the admin Forms tab lists them), emailed to the addresses set
// on the admin page with Reply-To set to the person, and answered with a confirmation email.
// ---------------------------------------------------------------

const Message = mongoose.model("Message", new mongoose.Schema({
    form: String,
    name: String,
    email: String,
    phone: String,
    topic: String,
    organization: String,
    budget: String,
    timeline: String,
    site: String,
    message: String,
    areas: [String],
    created: Number,
    read: Boolean
}));

const formNames = { project: "Start a Project", access: "Request Access" };

// the big line at the top of the email each form sends
const formHeadings = {
    project: "New project request",
    access: "Request Access form"
};

const defaultForms = {
    project: {
        to: "website@cthreatt.com",
        confirm: true,
        subject: "Got it. Here’s what happens next",
        heading: "Thanks, {name}",
        body: "Thanks for telling me about your project. I read every request myself and will reply within two business days to set up a free 30 minute intro call.\n\nBefore we talk, it helps to gather a few things: your logo, a list of the pages you think you need, links to two or three websites you like, and who should be able to update the site.\n\nCarter Threatt"
    },
    access: {
        to: "website@cthreatt.com",
        confirm: true,
        subject: "We got your request",
        heading: "Thank you, {name}",
        body: "We got your request for access to the cthreatt.com website admin. Once it’s approved, you’ll get an email invite to set up your account."
    }
};

const loadForms = async () => {
    const setting = await Setting.findOne({ key: "forms" });
    const saved = setting ? setting.value : {};
    return {
        project: { ...defaultForms.project, ...(saved.project || {}) },
        access: { ...defaultForms.access, ...(saved.access || {}) }
    };
};

// "a@x.org, b@x.org" -> ["a@x.org", "b@x.org"]
const emailList = (text) => String(text || "").split(/[,;\s]+/).map((item) => item.trim()).filter((item) => item.includes("@"));

// at most 5 forms per visitor in 10 minutes, so no one can flood the inbox
const recentForms = {};
const tooMany = (ip) => {
    const now = Date.now();
    recentForms[ip] = (recentForms[ip] || []).filter((time) => now - time < 10 * 60 * 1000);
    if (recentForms[ip].length >= 5) {
        return true;
    }
    recentForms[ip].push(now);
    return false;
};

const receiveForm = async (req, res, form, schema, rows, subject) => {
    // "website" is a hidden box only spam bots fill in. Pretend it worked so they move on.
    if (req.body.website) {
        res.send({ sent: true });
        return;
    }
    if (tooMany(req.ip)) {
        res.status(429).send("That’s a lot of messages in a few minutes. Please wait a little and try again.");
        return;
    }
    const result = schema.validate(req.body, { stripUnknown: true });
    if (result.error) {
        res.status(400).send(result.error.details[0].message);
        return;
    }
    const value = result.value;
    await new Message({ form: form, ...value, created: Date.now(), read: false }).save();

    const settings = (await loadForms())[form];
    if (mailReady()) {
        try {
            const to = emailList(settings.to);
            if (to.length > 0) {
                await sendFormNotice(to, subject(value), formHeadings[form], rows(value), value.email);
            }
            if (settings.confirm) {
                await sendConfirmation(value.email, value.name, settings.subject, settings.heading, settings.body, to[0]);
            }
        } catch (error) {
            // the message is saved either way, so the person still sees that it went through
            console.log("couldn't email the " + form + " form", error.message);
        }
    }
    res.send({ sent: true });
};

const nameRule = Joi.string().trim().min(2).max(80).required().messages({ "string.empty": "Please fill in your name" });
const emailRule = Joi.string().trim().lowercase().email().required().messages({ "string.email": "That email address doesn’t look right", "string.empty": "Please fill in your email" });

// the choices on the Start a Project form (pages/start/Start.jsx lists the same ones)
const projectTypes = ["A new website", "A redesign of my current site", "A portal or web app", "Connecting tools I already use", "Help with a site I have", "Just a question"];
const budgets = ["Not sure yet", "Under $2,000", "$2,000 to $5,000", "$5,000 to $10,000", "$10,000 or more"];
const timelines = ["No rush", "In the next 1 to 2 months", "In the next month", "As soon as possible", "By a specific date (I’ll explain)"];

app.post("/api/forms/project", (req, res) => receiveForm(req, res, "project",
    Joi.object({
        name: nameRule,
        email: emailRule,
        phone: Joi.string().trim().allow("").max(30),
        organization: Joi.string().trim().allow("").max(120),
        topic: Joi.string().trim().valid("", ...projectTypes).default(""),
        budget: Joi.string().trim().valid("", ...budgets).default(""),
        timeline: Joi.string().trim().valid("", ...timelines).default(""),
        site: Joi.string().trim().allow("").max(300),
        message: Joi.string().trim().min(10).max(6000).required().messages({ "string.empty": "Please tell me a little about the project", "string.min": "Please write a little more about the project" })
    }),
    (value) => [["Name", value.name], ["Email", value.email], ["Phone", value.phone || "—"], ["Organization", value.organization || "—"], ["Looking for", value.topic || "—"], ["Budget", value.budget || "—"], ["Timeline", value.timeline || "—"], ["Current website", value.site || "—"], ["About the project", value.message]],
    (value) => "New project request" + (value.organization ? " · " + value.organization : "") + " · " + value.name
));

app.post("/api/forms/access", (req, res) => receiveForm(req, res, "access",
    Joi.object({
        name: nameRule,
        email: emailRule,
        areas: Joi.array().items(Joi.string().valid(...Object.keys(sections))).default([]),
        message: Joi.string().trim().allow("").max(2000)
    }),
    (value) => [["Name", value.name], ["Email", value.email], ["Wants to change", value.areas.map((key) => sections[key]).join(", ") || "Not sure"], ["Why", value.message || "—"]],
    (value) => "Website admin access request · " + value.name
));

// ----- signed-in admins asking for more access -----
// They see every tab, locked ones included, and can ask for the ones they don't have.
// The request goes to the Request Access form's addresses and waits on the Users tab.

app.post("/api/me/request-access", async (req, res) => {
    const user = await userFromRequest(req);
    if (!user) {
        res.status(401).send("Please sign in again");
        return;
    }
    if (user.must_change) {
        res.status(403).send("Please choose your own password first");
        return;
    }
    if (tooMany(req.ip)) {
        res.status(429).send("That’s a lot of requests in a few minutes. Please wait a little and try again.");
        return;
    }
    const result = Joi.object({
        areas: Joi.array().items(Joi.string().valid(...Object.keys(sections))).min(1).required().messages({ "array.min": "Pick at least one part of the site" }),
        message: Joi.string().trim().allow("").max(2000).default("")
    }).validate(req.body, { stripUnknown: true });
    if (result.error) {
        res.status(400).send(result.error.details[0].message);
        return;
    }
    const wanted = result.value.areas.filter((key) => user.role != "super" && !user.permissions.includes(key));
    if (wanted.length == 0) {
        res.status(400).send("You already have access to that");
        return;
    }
    user.requested = [...new Set([...(user.requested || []), ...wanted])];
    user.requested_note = result.value.message;
    user.requested_at = Date.now();
    await user.save();

    if (mailReady()) {
        try {
            const to = emailList((await loadForms()).access.to);
            if (to.length > 0) {
                await sendFormNotice(to, "More admin access requested · " + user.name, "Access request",
                    [["Name", user.name], ["Email", user.email], ["Has now", user.permissions.map((key) => sections[key]).join(", ") || "Nothing yet"], ["Wants", user.requested.map((key) => sections[key]).join(", ")], ["Why", result.value.message || "—"], ["Answer it", "Admin page → Users tab → Approve or Decline"]],
                    user.email);
            }
        } catch (error) {
            // the request is saved either way, and shows on the Users tab
            console.log("couldn't email the access request", error.message);
        }
    }
    res.send(publicUser(user));
});

// a super admin answers a request: approve adds what they asked for, decline clears it
app.post("/api/users/:id/approve", superOnly, async (req, res) => {
    const user = mongoose.isValidObjectId(req.params.id) ? await User.findById(req.params.id) : null;
    if (!user) {
        res.status(404).send("That user was not found");
        return;
    }
    const added = (user.requested || []).filter((key) => sections[key] && !user.permissions.includes(key));
    user.permissions = [...user.permissions, ...added];
    user.requested = [];
    user.requested_note = "";
    await user.save();
    if (mailReady() && user.email && added.length > 0) {
        try {
            const site = (process.env.SITE_URL || "https://cthreatt.com/").replace(/\/?$/, "/");
            await sendConfirmation(user.email, user.name, "You have new website access", "You’re all set, {name}",
                "You can now update " + added.map((key) => sections[key]).join(", ") + " on the cthreatt.com website.\n\nSign in at " + site + "admin to get started.",
                req.user.email);
        } catch (error) {
            console.log("couldn't email the approval", error.message);
        }
    }
    res.send(publicUser(user));
});

app.post("/api/users/:id/decline", superOnly, async (req, res) => {
    const user = mongoose.isValidObjectId(req.params.id) ? await User.findById(req.params.id) : null;
    if (!user) {
        res.status(404).send("That user was not found");
        return;
    }
    user.requested = [];
    user.requested_note = "";
    await user.save();
    res.send(publicUser(user));
});

// ----- the admin Forms tab -----

app.get("/api/messages", allow("forms"), async (req, res) => {
    const list = await Message.find().sort({ created: -1 });
    res.send(list);
});

app.put("/api/messages/:id/read", allow("forms"), async (req, res) => {
    const saved = mongoose.isValidObjectId(req.params.id) ? await Message.findByIdAndUpdate(req.params.id, { read: req.body.read != false }, { returnDocument: "after" }) : null;
    if (!saved) {
        res.status(404).send("That message was not found");
        return;
    }
    res.send(saved);
});

app.delete("/api/messages/:id", allow("forms"), async (req, res) => {
    const deleted = mongoose.isValidObjectId(req.params.id) ? await Message.findByIdAndDelete(req.params.id) : null;
    if (!deleted) {
        res.status(404).send("That message was not found");
        return;
    }
    res.send(deleted);
});

app.get("/api/settings/forms", allow("form-settings"), async (req, res) => {
    res.send({ forms: await loadForms(), mailReady: mailReady() });
});

app.put("/api/settings/forms/:form", allow("form-settings"), async (req, res) => {
    if (!formNames[req.params.form]) {
        res.status(404).send("That form was not found");
        return;
    }
    const result = Joi.object({
        to: Joi.string().trim().required().messages({ "string.empty": "Add at least one email address to send it to" }),
        confirm: Joi.boolean().required(),
        subject: Joi.string().trim().allow("").max(120),
        heading: Joi.string().trim().allow("").max(120),
        body: Joi.string().trim().allow("").max(4000)
    }).validate(req.body, { stripUnknown: true });
    if (result.error) {
        res.status(400).send(result.error.details[0].message);
        return;
    }
    const to = emailList(result.value.to);
    if (to.length == 0 || to.some((item) => Joi.string().email().validate(item).error)) {
        res.status(400).send("Check the email addresses it sends to");
        return;
    }
    if (result.value.confirm && (!result.value.subject || !result.value.body)) {
        res.status(400).send("The confirmation email needs a subject and a message");
        return;
    }
    let setting = await Setting.findOne({ key: "forms" });
    if (!setting) {
        setting = new Setting({ key: "forms", value: {} });
    }
    setting.value = { ...(setting.value || {}), [req.params.form]: { ...result.value, to: to.join(", ") } };
    setting.markModified && setting.markModified("value");
    await setting.save();
    res.send((await loadForms())[req.params.form]);
});

// ---------------------------------------------------------------
// SEO: each page's title, description and share picture, plus site-wide settings.
// The site reads these as people browse. The static site's build also reads them and writes them
// into each page's own HTML file (for Google, Facebook and text message previews), so saving here
// asks Render to rebuild the site through its Deploy Hook (SITE_DEPLOY_HOOK).
// ---------------------------------------------------------------

const seoPages = [
    { path: "/", name: "Home", title: "Threatt · Custom Websites, Portals & Web Apps in South Carolina", description: "Custom websites, client portals and web apps for nonprofits and small businesses, each with an admin you can run yourself. Based in Rock Hill and Columbia, SC.", image: "site-share.jpg" },
    { path: "/work", name: "Work", title: "Work · Websites, Portals & Integrations", description: "Websites, portals and integrations I’ve designed and built, including marliedrusullivan.org, rhsdfoundation.org and cthreatt.com.", image: "site-share.jpg" },
    { path: "/services", name: "Services", title: "Services · Websites, Portals, Integrations & Care", description: "Custom websites, admin panels, client portals, web apps, integrations between the tools you use, and hosting and care after launch.", image: "site-share.jpg" },
    { path: "/pricing", name: "Pricing", title: "Pricing · Website Builds and Care Plans", description: "Clear, fixed prices for website builds, custom portals and monthly care plans that include hosting. Nonprofit pricing available.", image: "site-share.jpg" },
    { path: "/process", name: "Process", title: "How We’ll Work Together", description: "From a free intro call to launch day and beyond: every step of building your website, what I’ll need from you, and how long it takes.", image: "site-share.jpg" },
    { path: "/about", name: "About", title: "About Carter Threatt", description: "I’m Carter Threatt, a developer from Rock Hill, SC studying Computer Information Systems at the University of South Carolina. I build sites people can run themselves.", image: "site-share.jpg" },
    { path: "/start", name: "Start a Project", title: "Start a Project", description: "Tell me about your website, portal or app. I’ll reply within two business days to set up a free intro call.", image: "site-share.jpg" },
    { path: "/legal", name: "Legal", title: "Legal · Terms & Privacy", description: "The terms of use and privacy policy for cthreatt.com." }
];

const defaultSeoSite = {
    url: "https://cthreatt.com",
    name: "Threatt",
    description: seoPages[0].description,
    image: "site-share.jpg",
    google: "",
    // the Google Analytics Measurement ID, like G-ABC123 (empty means no tracking)
    analytics: ""
};

const loadSeo = async () => {
    const setting = await Setting.findOne({ key: "seo" });
    const saved = setting ? setting.value : {};
    const savedPages = saved.pages || {};
    return {
        site: { ...defaultSeoSite, ...(saved.site || {}) },
        pages: seoPages.map((page) => ({ ...page, hidden: false, ...(savedPages[page.path] || {}), path: page.path, name: page.name }))
    };
};

// asks Render to rebuild the website. Several saves close together only rebuild once.
let rebuildTimer = null;
const rebuildSite = (delaySeconds) => {
    if (!process.env.SITE_DEPLOY_HOOK) {
        return false;
    }
    clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(async () => {
        try {
            await fetch(process.env.SITE_DEPLOY_HOOK, { method: "POST" });
            console.log("asked Render to rebuild the website");
        } catch (error) {
            console.log("couldn't reach the Render deploy hook", error.message);
        }
    }, delaySeconds * 1000);
    return true;
};

app.get("/api/seo", async (req, res) => {
    res.send(await loadSeo());
});

app.put("/api/seo", allow("seo"), async (req, res) => {
    const text = (max) => Joi.string().trim().allow("").max(max);
    const result = Joi.object({
        site: Joi.object({
            url: Joi.string().trim().uri().required().messages({ "string.uri": "The website address should start with https://" }),
            name: Joi.string().trim().min(2).max(80).required(),
            description: text(300),
            image: text(400),
            google: text(200),
            analytics: Joi.string().trim().uppercase().allow("").pattern(/^G-[A-Z0-9]{4,20}$/).messages({ "string.pattern.base": "The Measurement ID should look like G-ABC123 (find it in Google Analytics under Data streams)" })
        }).required(),
        pages: Joi.array().items(Joi.object({
            path: Joi.string().required(),
            title: text(120),
            description: text(300),
            image: text(400),
            hidden: Joi.boolean().default(false)
        }).unknown(true)).required()
    }).validate(req.body, { stripUnknown: true });
    if (result.error) {
        res.status(400).send(result.error.details[0].message);
        return;
    }
    const pages = {};
    result.value.pages.forEach((page) => {
        if (seoPages.some((known) => known.path == page.path)) {
            pages[page.path] = { title: page.title, description: page.description, image: page.image, hidden: page.hidden };
        }
    });
    // a Google verification code can be pasted as the whole tag; keep only the code
    const google = (result.value.site.google.match(/content="([^"]+)"/) || [])[1] || result.value.site.google;
    let setting = await Setting.findOne({ key: "seo" });
    if (!setting) {
        setting = new Setting({ key: "seo" });
    }
    setting.value = { site: { ...result.value.site, url: result.value.site.url.replace(/\/+$/, ""), google: google }, pages: pages };
    setting.markModified && setting.markModified("value");
    await setting.save();
    const rebuilding = rebuildSite(5);
    res.send({ ...(await loadSeo()), rebuilding: rebuilding });
});

// ---------------------------------------------------------------
// The admin dashboard (the first page after signing in) and Google Analytics numbers for it
// ---------------------------------------------------------------

// today's date in Rock Hill, as "YYYY-MM-DD" like the saved dates
const todayText = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });

// the client portal's counts for the dashboard (set up near the bottom, once portal.js is loaded)
let portalApi = null;

// everything the dashboard shows, only for the parts of the site this person can change
app.get("/api/dashboard", async (req, res) => {
    const user = await userFromRequest(req);
    if (!user) {
        res.status(401).send("Please sign in again");
        return;
    }
    const can = (section) => user.role == "super" || user.permissions.includes(section);
    const today = todayText();
    const out = {};

    if (can("forms")) {
        const messages = await Message.find().sort({ created: -1 });
        out.unread = messages.filter((item) => !item.read).length;
        out.latest = messages.slice(0, 3).map((item) => ({ name: item.name, form: formNames[item.form] || item.form, read: item.read, created: item.created }));
    }
    if (user.role == "super") {
        out.activity = await Activity.find().sort({ at: -1 }).limit(6);
        const users = await User.find();
        out.requests = users.filter((item) => item.requested && item.requested.length > 0)
            .map((item) => ({ name: item.name, wants: item.requested.map((key) => sections[key] || key) }));
    }
    if (can("projects")) {
        const projects = await Project.find().sort({ order: 1, title: 1 });
        out.projects = projects.map((item) => ({ title: item.title, kind: item.kind, featured: Boolean(item.featured), hidden: Boolean(item.hidden), picture: Boolean(item.img_url) }));
    }
    if (can("plans")) {
        const plans = await Plan.find().sort({ order: 1 });
        out.plans = plans.filter((item) => !item.hidden).map((item) => ({ name: item.name, group: item.group, price: item.price, from: Boolean(item.from), unit: item.unit }));
    }
    if (can("announcements")) {
        const bars = await Announcement.find().sort({ order: 1 });
        out.announcements = bars.filter((item) => item.active).map((item) => ({ title: item.title, end_date: item.end_date || "", expired: Boolean(item.end_date && item.end_date < today) }));
    }
    if (can("redirects")) {
        out.missing = (await Missing.find()).length;
    }
    if (can("pages")) {
        const history = await ContentHistory.find().sort({ at: -1 }).limit(5);
        out.edits = history.map((item) => ({ key: item.key, by: item.by, at: item.at }));
    }
    if (can("clients") && portalApi) {
        out.clients = await portalApi.dashboardCounts();
    }
    const seo = await loadSeo();
    out.analytics = { tracking: seo.site.analytics || "", connected: analyticsReady() };
    res.send(out);
});

// the Activity tab: the change log, newest first, 60 at a time.
// ?before=<time> loads the next older page, ?user=<id> and ?section=<name> narrow it down.
app.get("/api/activity", superOnly, async (req, res) => {
    const query = {};
    if (Number(req.query.before)) {
        query.at = { $lt: Number(req.query.before) };
    }
    if (req.query.user) {
        query.user_id = String(req.query.user);
    }
    if (req.query.section) {
        query.section = String(req.query.section);
    }
    const list = await Activity.find(query).sort({ at: -1 }).limit(60);
    res.send({ items: list, more: list.length == 60 });
});

// Google Analytics numbers. The server signs in to Google with a service account:
//   GA_PROPERTY_ID       the property's number (Admin → Property details), like 123456789
//   GA_SERVICE_ACCOUNT   the service account's whole JSON key, pasted in as one value
const analyticsReady = () => Boolean(process.env.GA_PROPERTY_ID && process.env.GA_SERVICE_ACCOUNT);
let analyticsClient = null;
const analyticsCache = {};

const gaClient = () => {
    if (!analyticsClient) {
        const { BetaAnalyticsDataClient } = require("@google-analytics/data");
        const key = JSON.parse(process.env.GA_SERVICE_ACCOUNT);
        analyticsClient = new BetaAnalyticsDataClient({
            credentials: { client_email: key.client_email, private_key: key.private_key },
            projectId: key.project_id
        });
    }
    return analyticsClient;
};

const number = (row, index) => Number((row && row.metricValues[index] && row.metricValues[index].value) || 0);

app.get("/api/analytics", async (req, res) => {
    const user = await userFromRequest(req);
    if (!user) {
        res.status(401).send("Please sign in again");
        return;
    }
    if (!analyticsReady()) {
        res.send({ connected: false });
        return;
    }
    const days = req.query.days == "30" ? 30 : 7;
    // Google limits how often it can be asked, so the numbers are kept for 15 minutes
    const cached = analyticsCache[days];
    if (cached && cached.until > Date.now()) {
        res.send(cached.data);
        return;
    }
    try {
        const property = "properties/" + String(process.env.GA_PROPERTY_ID).replace(/\D/g, "");
        // only visits to the real website count (not tests on the onrender.com address)
        const host = new URL((await loadSeo()).site.url).hostname.replace(/^www\./, "");
        const onlyOurSite = { filter: { fieldName: "hostName", stringFilter: { matchType: "ENDS_WITH", value: host } } };
        const range = { startDate: days + "daysAgo", endDate: "today" };
        const client = gaClient();

        const [[totals], [before], [daily], [pages], [sources]] = await Promise.all([
            client.runReport({ property, dateRanges: [range], metrics: [{ name: "activeUsers" }, { name: "screenPageViews" }, { name: "sessions" }], dimensionFilter: onlyOurSite }),
            client.runReport({ property, dateRanges: [{ startDate: days * 2 + "daysAgo", endDate: days + 1 + "daysAgo" }], metrics: [{ name: "activeUsers" }, { name: "screenPageViews" }, { name: "sessions" }], dimensionFilter: onlyOurSite }),
            client.runReport({ property, dateRanges: [range], dimensions: [{ name: "date" }], metrics: [{ name: "activeUsers" }, { name: "screenPageViews" }], dimensionFilter: onlyOurSite, orderBys: [{ dimension: { dimensionName: "date" } }] }),
            client.runReport({ property, dateRanges: [range], dimensions: [{ name: "pagePath" }], metrics: [{ name: "screenPageViews" }], dimensionFilter: onlyOurSite, orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }], limit: 8 }),
            client.runReport({ property, dateRanges: [range], dimensions: [{ name: "sessionDefaultChannelGroup" }], metrics: [{ name: "sessions" }], dimensionFilter: onlyOurSite, orderBys: [{ metric: { metricName: "sessions" }, desc: true }], limit: 6 })
        ]);

        const first = (report) => (report.rows && report.rows[0]) || null;
        const data = {
            connected: true,
            days: days,
            host: host,
            totals: { users: number(first(totals), 0), views: number(first(totals), 1), sessions: number(first(totals), 2) },
            before: { users: number(first(before), 0), views: number(first(before), 1), sessions: number(first(before), 2) },
            daily: (daily.rows || []).map((row) => {
                const text = row.dimensionValues[0].value;
                return { date: text.slice(0, 4) + "-" + text.slice(4, 6) + "-" + text.slice(6, 8), users: number(row, 0), views: number(row, 1) };
            }),
            pages: (pages.rows || []).map((row) => ({ path: row.dimensionValues[0].value, views: number(row, 0) })),
            sources: (sources.rows || []).map((row) => ({ name: row.dimensionValues[0].value, sessions: number(row, 0) }))
        };
        analyticsCache[days] = { data: data, until: Date.now() + 15 * 60 * 1000 };
        res.send(data);
    } catch (error) {
        console.log("couldn't get the Google Analytics numbers", error.message);
        res.send({ connected: true, error: "Google Analytics didn’t answer. Check that the service account’s email is added to the property as a Viewer, and that GA_PROPERTY_ID is the property’s number (not the G- Measurement ID)." });
    }
});

app.post("/api/seo/rebuild", allow("seo"), (req, res) => {
    const rebuilding = rebuildSite(1);
    if (!rebuilding) {
        res.status(400).send("Add SITE_DEPLOY_HOOK in Render (the static site’s Deploy Hook) so the site can rebuild itself");
        return;
    }
    res.send({ rebuilding: true });
});

app.get("/api/seo/status", allow("seo"), (req, res) => {
    res.send({ hook: Boolean(process.env.SITE_DEPLOY_HOOK) });
});

// ---------------------------------------------------------------
// Page text and photos, edited right on the site (the "Edit this page" button).
// Each editable spot has a key like "about.intro". Only spots someone has changed are saved;
// everything else shows the words written in the page's code.
// ---------------------------------------------------------------

const sanitizeHtml = require("sanitize-html");

const Content = mongoose.model("Content", new mongoose.Schema({
    key: { type: String, unique: true },
    value: String,
    updated: Number,
    updated_by: String
}));

// every save keeps what was there before, so a change can be undone
const ContentHistory = mongoose.model("ContentHistory", new mongoose.Schema({
    key: String,
    kind: String,
    before: String,
    after: String,
    at: Number,
    by: String
}));

// paragraphs can have bold, italics, links and lists, nothing else (no fonts, colors, or scripts)
const cleanRich = (html) => sanitizeHtml(html, {
    allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "a", "ul", "ol", "li"],
    allowedAttributes: { a: ["href", "target", "rel"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    transformTags: {
        div: "p",
        b: "strong",
        i: "em",
        a: (tagName, attribs) => {
            const outside = /^https?:/i.test(attribs.href || "");
            return { tagName: "a", attribs: outside ? { href: attribs.href, target: "_blank", rel: "noopener" } : { href: attribs.href || "" } };
        }
    },
    exclusiveFilter: (frame) => frame.tag == "p" && !frame.text.trim() && !frame.mediaChildren.length
}).trim();

// headings and short lines are plain text (the site shows them as text, never as HTML)
const cleanPlain = (text) => String(text).replace(/\s+/g, " ").trim().slice(0, 500);

app.get("/api/content", async (req, res) => {
    const saved = await Content.find();
    const all = {};
    saved.forEach((item) => {
        all[item.key] = item.value;
    });
    res.send(all);
});

// saves a batch of changes: { changes: { "about.intro": { kind: "rich", value: "<p>...</p>" } } }
// value "" puts that spot back to the words in the code
app.put("/api/content", allow("pages"), async (req, res) => {
    const result = Joi.object({
        changes: Joi.object().pattern(
            Joi.string().pattern(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/).max(80),
            Joi.object({
                kind: Joi.string().valid("rich", "plain", "image").required(),
                value: Joi.string().allow("").max(20000).required()
            })
        ).min(1).max(200).required()
    }).validate(req.body);
    if (result.error) {
        res.status(400).send(result.error.details[0].message);
        return;
    }
    const now = Date.now();
    const saved = {};
    for (const key of Object.keys(result.value.changes)) {
        const change = result.value.changes[key];
        let value = change.value;
        if (change.kind == "rich") {
            value = cleanRich(value);
        } else if (change.kind == "plain") {
            value = cleanPlain(value);
        } else if (value && !/^[\w.-]+$/.test(value)) {
            res.status(400).send("That photo name doesn’t look right");
            return;
        }
        const old = await Content.findOne({ key: key });
        const before = old ? old.value : "";
        if (before == value) {
            saved[key] = value;
            continue;
        }
        if (value == "") {
            await Content.deleteOne({ key: key });
        } else {
            await Content.findOneAndUpdate({ key: key }, { key: key, value: value, updated: now, updated_by: req.user.name }, { upsert: true });
        }
        await new ContentHistory({ key: key, kind: change.kind, before: before, after: value, at: now, by: req.user.name }).save();
        saved[key] = value;
    }
    res.send(saved);
});

// a new photo for a spot on a page
app.post("/api/content/upload", allow("pages"), upload.single("image"), async (req, res) => {
    if (!req.file) {
        res.status(400).send("No photo was sent");
        return;
    }
    res.send({ file: req.file.filename });
});

// the latest changes, for the Page Text tab (with Undo)
app.get("/api/content/history", allow("pages"), async (req, res) => {
    const list = await ContentHistory.find().sort({ at: -1 }).limit(60);
    res.send(list);
});

// a share picture for the SEO tab
app.post("/api/seo/upload", allow("seo"), upload.single("image"), (req, res) => {
    if (!req.file) {
        res.status(400).send("No photo was sent");
        return;
    }
    res.send({ file: req.file.filename });
});

// ----- the Site Images tab -----
// Pictures the website uses by name, like site-logo.png. They sit in public/images with every other photo,
// at /images/<name>. Photos uploaded on other tabs get a time stamp in front of their name; these don't,
// so their link never changes, and uploading again with the same name replaces the picture everywhere it's used.

const RESERVED_NAME = /^(\d{10,}-|thumb-)/;
const isSiteImage = (name) => PHOTO_TYPES.includes(nodePath.extname(name).toLowerCase()) && !RESERVED_NAME.test(name);
// "Site Logo White.PNG" -> "site-logo-white"
const cleanImageName = (name) => String(name || "").toLowerCase().trim().replace(/\.[a-z0-9]{2,5}$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

app.get("/api/site-images", allow("site-images"), (req, res) => {
    const list = fs.readdirSync("./public/images")
        .filter(isSiteImage)
        .map((name) => {
            const info = fs.statSync(nodePath.join("./public/images", name));
            return { name: name, size: info.size, updated: info.mtimeMs };
        })
        .sort((a, b) => a.name.localeCompare(b.name));
    res.send(list);
});

app.post("/api/site-images", allow("site-images"), upload.single("image"), (req, res) => {
    if (!req.file) {
        res.status(400).send("Choose a picture to upload.");
        return;
    }
    const base = cleanImageName(req.body.name);
    const name = base + nodePath.extname(req.file.originalname).toLowerCase();
    const target = nodePath.join("./public/images", name);
    const turnAway = (status, text) => {
        fs.unlinkSync(req.file.path);
        res.status(status).send(text);
    };
    if (!base) {
        turnAway(400, "Give the picture a name, like site-logo-white.");
        return;
    }
    if (RESERVED_NAME.test(name)) {
        turnAway(400, "Names can’t start with a long number or with thumb- (the website uses those for its own photos). Try a name that starts with a word, like site-.");
        return;
    }
    const exists = fs.existsSync(target);
    // replacing a picture changes it everywhere it's used, so the admin has to say so
    if (exists && req.body.replace != "yes") {
        turnAway(409, "There’s already a picture named " + name + ".");
        return;
    }
    fs.renameSync(req.file.path, target);
    res.send({ name: name, replaced: exists });
});

// ---------------------------------------------------------------
// The client portal and the Clients tab (portal.js), with billing in billing.js
// ---------------------------------------------------------------
portalApi = require("./portal")({ app, mongoose, Joi, allow, sign, scramble, mailer, Plan, Step, todayText });

// any route that fails (most often because the database is not connected) sends a clear message
app.use((error, req, res, next) => {
    // errors marked with a status (like a file that isn't allowed) are the visitor's to fix
    if (error.status && error.status < 500) {
        res.status(error.status).send(error.message);
        return;
    }
    console.log(error);
    res.status(500).send("The server had a problem: " + error.message);
});

//listen for incoming request
//Render picks the port for us, locally it is 3001
const port = process.env.PORT || 3001;
app.listen(port, () => {
    console.log("Server is running on port " + port);
});
