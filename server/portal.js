// ---------------------------------------------------------------
// The client portal (cthreatt.com/portal) and the admin page's Clients tab.
//
// How it fits together:
// - Each client is an organization with one or more contacts. A contact signs in with their email:
//   the server emails them a 6 digit code and a sign in link (no passwords). Signing in gives back a
//   token that lasts 7 days.
// - Proposals and contracts are written on the Clients tab. A draft only shows in the admin. Once it's
//   sent, the client's contacts can read it, and sign it (typed name + "I agree") or decline it.
//   Signing saves who, when, from where, and a locked copy of the words with a fingerprint (hash),
//   so the signed version can't change afterwards.
// - Change requests come from the client and have a message thread both sides can write in.
// - Care plans: a client picks a new plan in the portal and it takes effect on their next billing
//   date (shown on both sides). When that date arrives, the change is applied the next time anyone
//   opens that client, and written in the client's history. Billing itself goes through billing.js
//   (Stripe, not connected yet).
// - Invoices are entered on the Clients tab (with an optional pay link). Files can be shared both ways.
// Files live on the disk in public/images/.portal-files. Folders that start with a dot are never
// served to the public (see the check in index.js), only through the routes below.
// ---------------------------------------------------------------

const fs = require("fs");
const nodePath = require("path");
const crypto = require("crypto");
const multer = require("multer");
const billing = require("./billing");

const FILE_DIR = "./public/images/.portal-files";
const STAGES_DONE = "Live";
const REQUEST_STATUSES = ["New", "Scheduled", "In progress", "Done", "Declined"];
const PRIORITIES = ["Whenever", "Soon", "Urgent"];
const DOC_KINDS = ["Proposal", "Contract"];
const INVOICE_STATUSES = ["Unpaid", "Paid", "Void"];
const FILE_TYPES = [".pdf", ".jpg", ".jpeg", ".png", ".gif", ".webp", ".heic", ".svg", ".doc", ".docx", ".xls", ".xlsx", ".csv", ".ppt", ".pptx", ".txt", ".md", ".zip", ".ai", ".eps", ".psd"];

module.exports = (deps) => {
    const { app, mongoose, Joi, allow, sign, scramble, mailer, Plan, Step, todayText } = deps;
    const { Schema } = mongoose;

    fs.mkdirSync(FILE_DIR, { recursive: true });

    // ----- the collections -----

    const contactSchema = new Schema({ name: String, email: String, title: String });

    const Client = mongoose.model("Client", new Schema({
        name: String,
        contacts: [contactSchema],
        // the Process step they're on (the portal shows it as a progress bar), or "Live"
        stage: String,
        website: String,
        // the care plan by name (from the Pricing tab), "" for none
        care_plan: String,
        // a change the client picked, waiting for its date: { plan, effective: "YYYY-MM-DD", requested_by, requested_at }
        pending_plan: Schema.Types.Mixed,
        // the day of the month their care plan bills (1 to 28)
        billing_day: Number,
        // care plan changes that took effect, newest last: { at, from, to, by }
        plan_history: [Schema.Types.Mixed],
        notes: String,
        // for Stripe later (billing.js)
        stripe_customer_id: String,
        stripe_subscription_id: String,
        archived: Boolean,
        created: Number
    }));

    const Doc = mongoose.model("ClientDocument", new Schema({
        client_id: String,
        kind: String,
        title: String,
        body: String,
        total: Number,
        // Draft (admin only), Sent, Signed, Declined, Void
        status: String,
        sent_at: Number,
        signature: Schema.Types.Mixed,
        declined: Schema.Types.Mixed,
        created: Number,
        updated: Number
    }));

    const Request = mongoose.model("ClientRequest", new Schema({
        client_id: String,
        title: String,
        details: String,
        priority: String,
        status: String,
        estimate: String,
        created_by: String,
        created: Number,
        updated: Number,
        // { from: "client" | "staff", name, text, at }
        messages: [Schema.Types.Mixed]
    }));

    const Invoice = mongoose.model("ClientInvoice", new Schema({
        client_id: String,
        number: String,
        description: String,
        amount: Number,
        issued: String,
        due: String,
        status: String,
        paid_on: String,
        pay_url: String,
        stripe_invoice_id: String,
        created: Number
    }));

    const File = mongoose.model("ClientFile", new Schema({
        client_id: String,
        name: String,
        stored: String,
        size: Number,
        from: String,
        by: String,
        at: Number
    }));

    // a sign in in progress: only scrambled copies of the code and the link are kept
    const PortalLogin = mongoose.model("PortalLogin", new Schema({
        email: String,
        code_hash: String,
        link_hash: String,
        expires: Number,
        tries: Number
    }));

    // ----- small helpers -----

    const cleanEmail = (text) => String(text || "").trim().toLowerCase();
    const validId = (id) => mongoose.isValidObjectId(id);
    const money = (value) => "$" + Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    const portalLink = () => (process.env.SITE_URL || "https://cthreatt.com/").replace(/\/?$/, "/") + "portal";
    const staffEmail = () => process.env.WEBSITE_CONTACT_EMAIL || process.env.MAIL_FROM || process.env.MAIL_USER || "";

    // the next billing date on or after tomorrow, as "YYYY-MM-DD", from the day of the month they bill
    const nextBillingDate = (billingDay) => {
        const day = Math.min(Math.max(Number(billingDay) || 1, 1), 28);
        const [year, month, today] = todayText().split("-").map(Number);
        let y = year;
        let m = month;
        if (today >= day) {
            m += 1;
            if (m > 12) {
                m = 1;
                y += 1;
            }
        }
        return y + "-" + String(m).padStart(2, "0") + "-" + String(day).padStart(2, "0");
    };

    // a picked plan whose date has come: it becomes the plan, and the change goes in the history
    const applyDuePlan = async (client) => {
        const pending = client.pending_plan;
        if (pending && pending.plan && pending.effective && pending.effective <= todayText()) {
            client.plan_history = [...(client.plan_history || []), { at: pending.effective, from: client.care_plan || "", to: pending.plan, by: pending.requested_by || "" }];
            client.care_plan = pending.plan;
            client.pending_plan = null;
            client.markModified("pending_plan");
            await client.save();
        }
        return client;
    };

    const send = async (to, subject, heading, paragraphs, buttonText, link) => {
        const list = (Array.isArray(to) ? to : [to]).filter((item) => item);
        if (!mailer.mailReady() || list.length == 0) {
            return;
        }
        try {
            await mailer.sendMessage(list, subject, heading, paragraphs, buttonText, link);
        } catch (error) {
            console.log("couldn't send the portal email", error.message);
        }
    };

    const tellStaff = (subject, heading, paragraphs) => send(staffEmail(), subject, heading, paragraphs, "Open the Clients tab", (process.env.SITE_URL || "https://cthreatt.com/").replace(/\/?$/, "/") + "admin");
    const tellClient = (client, subject, heading, paragraphs) => send(client.contacts.map((contact) => contact.email), subject, heading, paragraphs, "Open your portal", portalLink());

    // ----- signing in (clients) -----

    const makePortalToken = (client, email) => {
        const expires = Date.now() + 7 * 24 * 60 * 60 * 1000;
        const body = "portal." + client._id + "." + Buffer.from(email).toString("base64url") + "." + expires;
        return body + "." + sign(body);
    };

    // the signed in contact and their client, or null
    const fromPortalToken = async (req) => {
        const parts = String(req.headers.authorization || "").replace("Bearer ", "").split(".");
        if (parts.length != 5 || parts[0] != "portal" || !process.env.ADMIN_KEY) {
            return null;
        }
        const body = parts.slice(0, 4).join(".");
        if (sign(body) != parts[4] || Number(parts[3]) < Date.now() || !validId(parts[1])) {
            return null;
        }
        const email = Buffer.from(parts[2], "base64url").toString();
        const client = await Client.findById(parts[1]);
        const contact = client && !client.archived && client.contacts.find((item) => cleanEmail(item.email) == email);
        return contact ? { client: await applyDuePlan(client), contact: contact } : null;
    };

    const signedIn = async (req, res, next) => {
        const found = await fromPortalToken(req);
        if (!found) {
            res.status(401).send("Please sign in again");
            return;
        }
        req.portal = found;
        next();
    };

    const findClientByEmail = async (email) => Client.findOne({ "contacts.email": { $regex: "^" + email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", $options: "i" }, archived: { $ne: true } });

    // at most 5 codes asked for per address in 15 minutes
    const recentAsks = {};

    app.post("/api/portal/login", async (req, res) => {
        const email = cleanEmail(req.body.email);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            res.status(400).send("That email address doesn’t look right");
            return;
        }
        const now = Date.now();
        recentAsks[email] = (recentAsks[email] || []).filter((time) => now - time < 15 * 60 * 1000);
        if (recentAsks[email].length >= 5) {
            res.status(429).send("That’s a lot of codes in a few minutes. Please wait a little and try again.");
            return;
        }
        recentAsks[email].push(now);
        const client = await findClientByEmail(email);
        // the answer is the same either way, so the form can't be used to find out who's a client
        if (client && mailer.mailReady()) {
            const contact = client.contacts.find((item) => cleanEmail(item.email) == email);
            const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
            const link = crypto.randomBytes(24).toString("hex");
            await PortalLogin.deleteMany({ email: email });
            await new PortalLogin({ email: email, code_hash: scramble(code), link_hash: scramble(link), expires: now + 15 * 60 * 1000, tries: 0 }).save();
            try {
                await mailer.sendMessage([email], "Your sign in code: " + code, "Your sign in code is " + code,
                    ["Hi " + String(contact.name || "").split(" ")[0] + ", use this code to sign in to your " + client.name + " client portal, or press the button. It works for 15 minutes.", "If you didn’t ask for it, you can ignore this email."],
                    "Sign in", portalLink() + "?sign-in=" + link + "&email=" + encodeURIComponent(email));
            } catch (error) {
                console.log("couldn't send the portal code", error.message);
            }
        }
        res.send({ sent: true, mail: mailer.mailReady() });
    });

    app.post("/api/portal/verify", async (req, res) => {
        const email = cleanEmail(req.body.email);
        const login = await PortalLogin.findOne({ email: email });
        if (!login || login.expires < Date.now() || login.tries >= 5) {
            res.status(400).send("That code has expired. Ask for a new one.");
            return;
        }
        const matches = req.body.link ? scramble(String(req.body.link)) == login.link_hash : scramble(String(req.body.code || "").replace(/\D/g, "")) == login.code_hash;
        if (!matches) {
            login.tries += 1;
            await login.save();
            res.status(400).send("That code isn’t right. Check the email and try again.");
            return;
        }
        await PortalLogin.deleteMany({ email: email });
        const client = await findClientByEmail(email);
        if (!client) {
            res.status(400).send("That email isn’t on a client account anymore");
            return;
        }
        res.send({ token: makePortalToken(client, email) });
    });

    // ----- what the portal shows -----

    const carePlans = async () => (await Plan.find({ group: "Care plans", hidden: { $ne: true } }).sort({ order: 1 }))
        .map((plan) => ({ name: plan.name, price: plan.price, unit: plan.unit, summary: plan.summary, includes: plan.includes }));

    const clientView = (client) => ({
        _id: client._id,
        name: client.name,
        website: client.website || "",
        stage: client.stage || "",
        care_plan: client.care_plan || "",
        pending_plan: client.pending_plan || null,
        next_billing: client.billing_day ? nextBillingDate(client.billing_day) : "",
        contacts: client.contacts.map((contact) => ({ _id: contact._id, name: contact.name, email: contact.email, title: contact.title || "" }))
    });

    const invoiceView = async (invoice) => ({
        _id: invoice._id, number: invoice.number, description: invoice.description, amount: invoice.amount,
        issued: invoice.issued, due: invoice.due, status: invoice.status, paid_on: invoice.paid_on || "",
        pay_url: invoice.status == "Unpaid" ? await billing.payLinkFor(invoice) : ""
    });

    app.get("/api/portal/overview", signedIn, async (req, res) => {
        const { client, contact } = req.portal;
        const id = String(client._id);
        const [docs, requests, invoices, files, plans, steps] = await Promise.all([
            Doc.find({ client_id: id, status: { $ne: "Draft" } }).sort({ sent_at: -1 }),
            Request.find({ client_id: id }).sort({ updated: -1 }),
            Invoice.find({ client_id: id, status: { $ne: "Void" } }).sort({ issued: -1 }),
            File.find({ client_id: id }).sort({ at: -1 }),
            carePlans(),
            Step.find().sort({ order: 1 })
        ]);
        res.send({
            me: { name: contact.name, email: contact.email },
            client: clientView(client),
            documents: docs,
            requests: requests,
            invoices: await Promise.all(invoices.map(invoiceView)),
            files: files.map((file) => ({ _id: file._id, name: file.name, size: file.size, from: file.from, by: file.by, at: file.at })),
            care_plans: plans,
            stages: [...steps.map((step) => step.title), STAGES_DONE]
        });
    });

    // ----- care plans (client) -----

    app.post("/api/portal/care-plan", signedIn, async (req, res) => {
        const { client, contact } = req.portal;
        const plan = await Plan.findOne({ name: String(req.body.plan || ""), group: "Care plans", hidden: { $ne: true } });
        if (!plan) {
            res.status(400).send("Pick one of the care plans");
            return;
        }
        if (plan.name == client.care_plan) {
            client.pending_plan = null;
        } else {
            if (!client.billing_day) {
                res.status(400).send("Your billing date isn’t set up yet. Send a change request and Carter will switch your plan.");
                return;
            }
            const effective = nextBillingDate(client.billing_day);
            client.pending_plan = { plan: plan.name, effective: effective, requested_by: contact.name, requested_at: Date.now() };
            const billed = await billing.scheduleCarePlanChange(client, plan, effective);
            client.pending_plan.billing = billed.connected ? "Stripe" : "Bill by hand";
            tellStaff("Care plan change · " + client.name, client.name + " changed their care plan",
                [contact.name + " picked " + plan.name + " (was " + (client.care_plan || "no plan") + "). It takes effect " + effective + ".",
                    billed.connected ? "Stripe was told about the change." : "Stripe isn’t connected, so update their billing by hand before " + effective + "."]);
        }
        client.markModified("pending_plan");
        await client.save();
        res.send(clientView(client));
    });

    app.delete("/api/portal/care-plan", signedIn, async (req, res) => {
        const { client, contact } = req.portal;
        if (client.pending_plan) {
            await billing.cancelCarePlanChange(client, client.care_plan);
            tellStaff("Care plan change cancelled · " + client.name, client.name + " kept their care plan",
                [contact.name + " cancelled the switch to " + client.pending_plan.plan + ". They stay on " + (client.care_plan || "no plan") + "."]);
            client.pending_plan = null;
            client.markModified("pending_plan");
            await client.save();
        }
        res.send(clientView(client));
    });

    // ----- proposals and contracts (client) -----

    const findDoc = async (client, id) => (validId(id) ? await Doc.findOne({ _id: id, client_id: String(client._id), status: { $ne: "Draft" } }) : null);

    app.post("/api/portal/documents/:id/sign", signedIn, async (req, res) => {
        const { client, contact } = req.portal;
        const doc = await findDoc(client, req.params.id);
        if (!doc || doc.status != "Sent") {
            res.status(400).send("This document can’t be signed right now");
            return;
        }
        const result = Joi.object({
            name: Joi.string().trim().min(3).max(100).required().messages({ "string.empty": "Type your full name to sign" }),
            agree: Joi.boolean().valid(true).required().messages({ "any.only": "Check the box to agree" })
        }).validate(req.body, { stripUnknown: true });
        if (result.error) {
            res.status(400).send(result.error.details[0].message);
            return;
        }
        doc.status = "Signed";
        doc.signature = {
            name: result.value.name,
            email: contact.email,
            at: Date.now(),
            ip: req.ip,
            browser: String(req.headers["user-agent"] || "").slice(0, 300),
            // the exact words they signed and their fingerprint, so the signed version never changes
            signed_title: doc.title,
            signed_body: doc.body,
            signed_total: doc.total,
            hash: crypto.createHash("sha256").update(doc.title + "\n" + doc.body + "\n" + (doc.total || "")).digest("hex")
        };
        doc.markModified("signature");
        doc.updated = Date.now();
        await doc.save();
        tellStaff(doc.kind + " signed · " + client.name, client.name + " signed " + doc.title, [result.value.name + " (" + contact.email + ") signed it in the portal."]);
        res.send(doc);
    });

    app.post("/api/portal/documents/:id/decline", signedIn, async (req, res) => {
        const { client, contact } = req.portal;
        const doc = await findDoc(client, req.params.id);
        if (!doc || doc.status != "Sent") {
            res.status(400).send("This document can’t be declined right now");
            return;
        }
        doc.status = "Declined";
        doc.declined = { name: contact.name, email: contact.email, at: Date.now(), reason: String(req.body.reason || "").trim().slice(0, 2000) };
        doc.markModified("declined");
        doc.updated = Date.now();
        await doc.save();
        tellStaff(doc.kind + " declined · " + client.name, client.name + " declined " + doc.title, [contact.name + " declined it.", doc.declined.reason ? "Their note: " + doc.declined.reason : "They didn’t leave a note."]);
        res.send(doc);
    });

    // ----- change requests (client) -----

    app.post("/api/portal/requests", signedIn, async (req, res) => {
        const { client, contact } = req.portal;
        const result = Joi.object({
            title: Joi.string().trim().min(3).max(120).required().messages({ "string.empty": "Give the request a short title" }),
            details: Joi.string().trim().min(5).max(6000).required().messages({ "string.empty": "Describe what you’d like changed" }),
            priority: Joi.string().valid(...PRIORITIES).default("Whenever")
        }).validate(req.body, { stripUnknown: true });
        if (result.error) {
            res.status(400).send(result.error.details[0].message);
            return;
        }
        const now = Date.now();
        const request = await new Request({ client_id: String(client._id), ...result.value, status: "New", estimate: "", created_by: contact.name, created: now, updated: now, messages: [] }).save();
        tellStaff("Change request · " + client.name + (result.value.priority == "Urgent" ? " · URGENT" : ""), client.name + ": " + result.value.title,
            [contact.name + " asked for a change (" + result.value.priority + ").", result.value.details]);
        res.send(request);
    });

    app.post("/api/portal/requests/:id/messages", signedIn, async (req, res) => {
        const { client, contact } = req.portal;
        const request = validId(req.params.id) ? await Request.findOne({ _id: req.params.id, client_id: String(client._id) }) : null;
        const text = String(req.body.text || "").trim().slice(0, 6000);
        if (!request || !text) {
            res.status(400).send(request ? "Write a message first" : "That request was not found");
            return;
        }
        request.messages.push({ from: "client", name: contact.name, text: text, at: Date.now() });
        request.updated = Date.now();
        request.markModified("messages");
        await request.save();
        tellStaff("Reply on a change request · " + client.name, client.name + ": " + request.title, [contact.name + " wrote:", text]);
        res.send(request);
    });

    // ----- files (both sides) -----

    const upload = multer({
        storage: multer.diskStorage({
            destination: (req, file, cb) => cb(null, FILE_DIR),
            filename: (req, file, cb) => cb(null, Date.now() + "-" + crypto.randomBytes(6).toString("hex") + nodePath.extname(file.originalname || "").toLowerCase())
        }),
        limits: { fileSize: 25 * 1024 * 1024 },
        fileFilter: (req, file, cb) => {
            if (FILE_TYPES.includes(nodePath.extname(file.originalname || "").toLowerCase())) {
                cb(null, true);
                return;
            }
            const error = new Error("That kind of file can’t be shared here. Try a PDF, an image, an Office file or a zip.");
            error.status = 400;
            cb(error);
        }
    });

    const saveFile = async (clientId, file, from, by) => new File({ client_id: String(clientId), name: String(file.originalname || "file").slice(0, 200), stored: file.filename, size: file.size, from: from, by: by, at: Date.now() }).save();

    const sendFile = (res, file) => {
        const path = nodePath.join(FILE_DIR, nodePath.basename(file.stored));
        if (!fs.existsSync(path)) {
            res.status(404).send("That file is missing from the server");
            return;
        }
        res.set("Content-Disposition", "attachment; filename=\"" + file.name.replace(/["\\\r\n]/g, "") + "\"");
        res.sendFile(nodePath.resolve(path));
    };

    app.post("/api/portal/files", signedIn, upload.single("file"), async (req, res) => {
        const { client, contact } = req.portal;
        if (!req.file) {
            res.status(400).send("Pick a file to upload");
            return;
        }
        const file = await saveFile(client._id, req.file, "client", contact.name);
        tellStaff("New file · " + client.name, client.name + " shared a file", [contact.name + " uploaded " + file.name + "."]);
        res.send({ _id: file._id, name: file.name, size: file.size, from: file.from, by: file.by, at: file.at });
    });

    app.get("/api/portal/files/:id", signedIn, async (req, res) => {
        const file = validId(req.params.id) ? await File.findOne({ _id: req.params.id, client_id: String(req.portal.client._id) }) : null;
        if (!file) {
            res.status(404).send("That file was not found");
            return;
        }
        sendFile(res, file);
    });

    // ---------------------------------------------------------------
    // The admin page's Clients tab (the "clients" permission)
    // ---------------------------------------------------------------

    const staff = allow("clients");
    const nameOf = (req) => (req.user && req.user.name) || "Carter";

    const clientRules = Joi.object({
        name: Joi.string().trim().min(2).max(120).required(),
        website: Joi.string().trim().allow("").max(300),
        stage: Joi.string().trim().allow("").max(80),
        care_plan: Joi.string().trim().allow("").max(80),
        billing_day: Joi.number().integer().min(1).max(28).empty("").allow(null).default(null),
        notes: Joi.string().trim().allow("").max(8000),
        stripe_customer_id: Joi.string().trim().allow("").max(100),
        stripe_subscription_id: Joi.string().trim().allow("").max(100),
        archived: Joi.boolean().default(false),
        contacts: Joi.array().items(Joi.object({
            _id: Joi.any(),
            name: Joi.string().trim().min(2).max(100).required(),
            email: Joi.string().trim().lowercase().email().required().messages({ "string.email": "A contact’s email address doesn’t look right" }),
            title: Joi.string().trim().allow("").max(100)
        })).max(25).default([])
    });

    // everything about one client, for its page on the Clients tab
    const fullClient = async (client) => {
        const id = String(client._id);
        const [documents, requests, invoices, files] = await Promise.all([
            Doc.find({ client_id: id }).sort({ created: -1 }),
            Request.find({ client_id: id }).sort({ updated: -1 }),
            Invoice.find({ client_id: id }).sort({ issued: -1 }),
            File.find({ client_id: id }).sort({ at: -1 })
        ]);
        return { client: { ...client.toObject(), next_billing: client.billing_day ? nextBillingDate(client.billing_day) : "" }, documents, requests, invoices, files: files.map((file) => ({ _id: file._id, name: file.name, size: file.size, from: file.from, by: file.by, at: file.at })) };
    };

    const findClient = async (id) => (validId(id) ? await Client.findById(id) : null);

    // the list: each client with what needs attention
    app.get("/api/clients", staff, async (req, res) => {
        const clients = await Client.find().sort({ archived: 1, name: 1 });
        const open = await Request.find({ status: { $in: ["New", "Scheduled", "In progress"] } });
        const unpaid = await Invoice.find({ status: "Unpaid" });
        const waiting = await Doc.find({ status: "Sent" });
        for (const client of clients) {
            await applyDuePlan(client);
        }
        res.send({
            clients: clients.map((client) => {
                const id = String(client._id);
                return {
                    _id: client._id, name: client.name, stage: client.stage || "", care_plan: client.care_plan || "", pending_plan: client.pending_plan || null,
                    archived: Boolean(client.archived), contacts: client.contacts.length,
                    new_requests: open.filter((item) => item.client_id == id && item.status == "New").length,
                    open_requests: open.filter((item) => item.client_id == id).length,
                    unpaid: unpaid.filter((item) => item.client_id == id).reduce((sum, item) => sum + (item.amount || 0), 0),
                    awaiting_signature: waiting.filter((item) => item.client_id == id).length
                };
            }),
            care_plans: await carePlans(),
            stages: [...(await Step.find().sort({ order: 1 })).map((step) => step.title), STAGES_DONE],
            billing_connected: billing.billingReady()
        });
    });

    app.post("/api/clients", staff, async (req, res) => {
        const result = clientRules.validate(req.body, { stripUnknown: true });
        if (result.error) {
            res.status(400).send(result.error.details[0].message);
            return;
        }
        const client = await new Client({ ...result.value, plan_history: [], pending_plan: null, created: Date.now() }).save();
        res.send(await fullClient(client));
    });

    app.get("/api/clients/:id", staff, async (req, res) => {
        const client = await findClient(req.params.id);
        if (!client) {
            res.status(404).send("That client was not found");
            return;
        }
        res.send(await fullClient(await applyDuePlan(client)));
    });

    app.put("/api/clients/:id", staff, async (req, res) => {
        const client = await findClient(req.params.id);
        if (!client) {
            res.status(404).send("That client was not found");
            return;
        }
        const result = clientRules.validate(req.body, { stripUnknown: true });
        if (result.error) {
            res.status(400).send(result.error.details[0].message);
            return;
        }
        // the care plan set here takes effect right away (a change you make yourself), and goes in the history
        if ((result.value.care_plan || "") != (client.care_plan || "")) {
            client.plan_history = [...(client.plan_history || []), { at: todayText(), from: client.care_plan || "", to: result.value.care_plan || "", by: nameOf(req) }];
        }
        Object.assign(client, result.value);
        await client.save();
        res.send(await fullClient(client));
    });

    // cancel a care plan change the client picked
    app.delete("/api/clients/:id/pending-plan", staff, async (req, res) => {
        const client = await findClient(req.params.id);
        if (!client) {
            res.status(404).send("That client was not found");
            return;
        }
        if (client.pending_plan) {
            await billing.cancelCarePlanChange(client, client.care_plan);
            client.pending_plan = null;
            client.markModified("pending_plan");
            await client.save();
        }
        res.send(await fullClient(client));
    });

    app.delete("/api/clients/:id", staff, async (req, res) => {
        const client = await findClient(req.params.id);
        if (!client) {
            res.status(404).send("That client was not found");
            return;
        }
        const id = String(client._id);
        const files = await File.find({ client_id: id });
        files.forEach((file) => fs.unlink(nodePath.join(FILE_DIR, nodePath.basename(file.stored)), () => {}));
        await Promise.all([Doc.deleteMany({ client_id: id }), Request.deleteMany({ client_id: id }), Invoice.deleteMany({ client_id: id }), File.deleteMany({ client_id: id })]);
        await Client.findByIdAndDelete(id);
        res.send({ deleted: true, name: client.name });
    });

    // ----- documents (admin) -----

    const docRules = Joi.object({
        kind: Joi.string().valid(...DOC_KINDS).required(),
        title: Joi.string().trim().min(2).max(140).required(),
        body: Joi.string().allow("").max(60000),
        total: Joi.number().min(0).max(10000000).empty("").allow(null).default(null)
    });

    app.post("/api/clients/:id/documents", staff, async (req, res) => {
        const client = await findClient(req.params.id);
        const result = docRules.validate(req.body, { stripUnknown: true });
        if (!client || result.error) {
            res.status(400).send(client ? result.error.details[0].message : "That client was not found");
            return;
        }
        const now = Date.now();
        await new Doc({ client_id: String(client._id), ...result.value, status: "Draft", created: now, updated: now }).save();
        res.send(await fullClient(client));
    });

    // only a draft can be changed. A sent one is voided and copied into a new draft instead.
    app.put("/api/clients/:id/documents/:doc", staff, async (req, res) => {
        const client = await findClient(req.params.id);
        const doc = client && validId(req.params.doc) ? await Doc.findOne({ _id: req.params.doc, client_id: String(client._id) }) : null;
        const result = docRules.validate(req.body, { stripUnknown: true });
        if (!doc || result.error || doc.status != "Draft") {
            res.status(400).send(!doc ? "That document was not found" : result.error ? result.error.details[0].message : "Only a draft can be changed. Void it and make a copy instead.");
            return;
        }
        Object.assign(doc, result.value, { updated: Date.now() });
        await doc.save();
        res.send(await fullClient(client));
    });

    // send, void, copy or delete a document
    app.post("/api/clients/:id/documents/:doc/:action", staff, async (req, res) => {
        const client = await findClient(req.params.id);
        const doc = client && validId(req.params.doc) ? await Doc.findOne({ _id: req.params.doc, client_id: String(client._id) }) : null;
        if (!doc) {
            res.status(404).send("That document was not found");
            return;
        }
        const action = req.params.action;
        if (action == "send" && doc.status == "Draft") {
            if (client.contacts.length == 0) {
                res.status(400).send("Add a contact to this client first, so someone can sign in and read it");
                return;
            }
            doc.status = "Sent";
            doc.sent_at = Date.now();
            await doc.save();
            tellClient(client, "New " + doc.kind.toLowerCase() + ": " + doc.title, "A new " + doc.kind.toLowerCase() + " is ready for you",
                ["Carter Threatt sent you “" + doc.title + "”" + (doc.total ? " (" + money(doc.total) + ")" : "") + ". Read it and sign it in your client portal."]);
        } else if (action == "void" && ["Sent", "Declined", "Signed"].includes(doc.status)) {
            doc.status = "Void";
            doc.updated = Date.now();
            await doc.save();
        } else if (action == "copy") {
            const now = Date.now();
            await new Doc({ client_id: doc.client_id, kind: doc.kind, title: doc.title + " (revised)", body: doc.body, total: doc.total, status: "Draft", created: now, updated: now }).save();
        } else if (action == "delete" && doc.status == "Draft") {
            await Doc.findByIdAndDelete(doc._id);
        } else {
            res.status(400).send("That can’t be done to a " + doc.status.toLowerCase() + " document");
            return;
        }
        res.send(await fullClient(client));
    });

    // ----- change requests (admin) -----

    app.put("/api/clients/:id/requests/:request", staff, async (req, res) => {
        const client = await findClient(req.params.id);
        const request = client && validId(req.params.request) ? await Request.findOne({ _id: req.params.request, client_id: String(client._id) }) : null;
        const result = Joi.object({ status: Joi.string().valid(...REQUEST_STATUSES).required(), estimate: Joi.string().trim().allow("").max(120) }).validate(req.body, { stripUnknown: true });
        if (!request || result.error) {
            res.status(400).send(request ? result.error.details[0].message : "That request was not found");
            return;
        }
        Object.assign(request, result.value, { updated: Date.now() });
        await request.save();
        res.send(await fullClient(client));
    });

    app.post("/api/clients/:id/requests/:request/messages", staff, async (req, res) => {
        const client = await findClient(req.params.id);
        const request = client && validId(req.params.request) ? await Request.findOne({ _id: req.params.request, client_id: String(client._id) }) : null;
        const text = String(req.body.text || "").trim().slice(0, 6000);
        if (!request || !text) {
            res.status(400).send(request ? "Write a message first" : "That request was not found");
            return;
        }
        request.messages.push({ from: "staff", name: nameOf(req), text: text, at: Date.now() });
        request.updated = Date.now();
        request.markModified("messages");
        await request.save();
        tellClient(client, "Re: " + request.title, "A reply on your change request", ["“" + request.title + "”", nameOf(req) + " wrote: " + text]);
        res.send(await fullClient(client));
    });

    app.delete("/api/clients/:id/requests/:request", staff, async (req, res) => {
        const client = await findClient(req.params.id);
        if (!client || !validId(req.params.request)) {
            res.status(404).send("That request was not found");
            return;
        }
        await Request.deleteOne({ _id: req.params.request, client_id: String(client._id) });
        res.send(await fullClient(client));
    });

    // ----- invoices (admin) -----

    const dateRule = Joi.string().allow("").pattern(/^\d{4}-\d{2}-\d{2}$/).messages({ "string.pattern.base": "Dates must look like 2027-01-10" });
    const invoiceRules = Joi.object({
        number: Joi.string().trim().min(1).max(40).required(),
        description: Joi.string().trim().allow("").max(500),
        amount: Joi.number().min(0).max(10000000).required(),
        issued: dateRule,
        due: dateRule,
        status: Joi.string().valid(...INVOICE_STATUSES).default("Unpaid"),
        paid_on: dateRule,
        pay_url: Joi.string().trim().allow("").uri().messages({ "string.uri": "The pay link should start with https://" }),
        stripe_invoice_id: Joi.string().trim().allow("").max(100)
    });

    app.post("/api/clients/:id/invoices", staff, async (req, res) => {
        const client = await findClient(req.params.id);
        const result = invoiceRules.validate(req.body, { stripUnknown: true });
        if (!client || result.error) {
            res.status(400).send(client ? result.error.details[0].message : "That client was not found");
            return;
        }
        await new Invoice({ client_id: String(client._id), ...result.value, issued: result.value.issued || todayText(), created: Date.now() }).save();
        if (req.body.notify) {
            tellClient(client, "Invoice " + result.value.number + " · " + money(result.value.amount), "You have a new invoice",
                ["Invoice " + result.value.number + " for " + money(result.value.amount) + (result.value.due ? ", due " + result.value.due : "") + ". " + (result.value.description || ""), "You can see it, and pay it if there’s a pay link, in your client portal."]);
        }
        res.send(await fullClient(client));
    });

    app.put("/api/clients/:id/invoices/:invoice", staff, async (req, res) => {
        const client = await findClient(req.params.id);
        const invoice = client && validId(req.params.invoice) ? await Invoice.findOne({ _id: req.params.invoice, client_id: String(client._id) }) : null;
        const result = invoiceRules.validate(req.body, { stripUnknown: true });
        if (!invoice || result.error) {
            res.status(400).send(invoice ? result.error.details[0].message : "That invoice was not found");
            return;
        }
        Object.assign(invoice, result.value);
        if (invoice.status == "Paid" && !invoice.paid_on) {
            invoice.paid_on = todayText();
        }
        await invoice.save();
        res.send(await fullClient(client));
    });

    app.delete("/api/clients/:id/invoices/:invoice", staff, async (req, res) => {
        const client = await findClient(req.params.id);
        if (!client || !validId(req.params.invoice)) {
            res.status(404).send("That invoice was not found");
            return;
        }
        await Invoice.deleteOne({ _id: req.params.invoice, client_id: String(client._id) });
        res.send(await fullClient(client));
    });

    // ----- files (admin) -----

    app.post("/api/clients/:id/files", staff, upload.single("file"), async (req, res) => {
        const client = await findClient(req.params.id);
        if (!client || !req.file) {
            res.status(400).send(client ? "Pick a file to upload" : "That client was not found");
            return;
        }
        const file = await saveFile(client._id, req.file, "staff", nameOf(req));
        if (req.body.notify == "true") {
            tellClient(client, "New file: " + file.name, "A new file is in your portal", [nameOf(req) + " shared " + file.name + " with you."]);
        }
        res.send(await fullClient(client));
    });

    app.get("/api/clients/:id/files/:file", staff, async (req, res) => {
        const file = validId(req.params.file) ? await File.findOne({ _id: req.params.file, client_id: String(req.params.id) }) : null;
        if (!file) {
            res.status(404).send("That file was not found");
            return;
        }
        sendFile(res, file);
    });

    app.delete("/api/clients/:id/files/:file", staff, async (req, res) => {
        const client = await findClient(req.params.id);
        const file = client && validId(req.params.file) ? await File.findOne({ _id: req.params.file, client_id: String(client._id) }) : null;
        if (!file) {
            res.status(404).send("That file was not found");
            return;
        }
        fs.unlink(nodePath.join(FILE_DIR, nodePath.basename(file.stored)), () => {});
        await File.findByIdAndDelete(file._id);
        res.send(await fullClient(client));
    });

    // for the admin dashboard
    const dashboardCounts = async () => ({
        new_requests: await Request.countDocuments({ status: "New" }),
        awaiting_signature: await Doc.countDocuments({ status: "Sent" }),
        unpaid: (await Invoice.find({ status: "Unpaid" })).reduce((sum, item) => sum + (item.amount || 0), 0)
    });

    return { dashboardCounts, REQUEST_STATUSES };
};
