// Sends the admin emails (invites and password resets) through the cthreatt.com Google Workspace email.
// Needs these in .env (and in Render's Environment):
//   MAIL_USER  the Google account the server signs in to, carter@cthreatt.com
//   MAIL_FROM  the address the emails come from, like website@cthreatt.com. It must be a
//              "Send mail as" alias on MAIL_USER's Gmail, or Gmail swaps in MAIL_USER. Empty uses MAIL_USER.
//   MAIL_PASS  an App Password for that account (Google Account > Security > App passwords)
//   SITE_URL   where the website lives, like https://cthreatt.com/
// Optional:
//   MAIL_HOST  the email server, if the account isn't Google (smtp.gmail.com when left out)
//   MAIL_PORT  its port (465 when left out)
//   WEBSITE_CONTACT_NAME and WEBSITE_CONTACT_EMAIL  who invite emails say to contact with questions
const nodemailer = require("nodemailer");

let transport = null;

const mailReady = () => Boolean(process.env.MAIL_USER && process.env.MAIL_PASS);

// The white logo at the top of every email: a small copy of the full white logo the import
// put on this server's disk (site-logo-white-email.png).
// Render tells the server its own web address; emails need a full address to show a picture.
const logoUrl = () => (process.env.SERVER_URL || process.env.RENDER_EXTERNAL_URL || "https://cthreatt-com.onrender.com") + "/images/site-logo-white-email.png";

// who invite emails point people to with questions, whoever sent the invite
const contactName = () => process.env.WEBSITE_CONTACT_NAME || "Carter Threatt";
const contactEmail = () => process.env.WEBSITE_CONTACT_EMAIL || "website@cthreatt.com";

const siteUrl = () => {
    const url = process.env.SITE_URL || "https://cthreatt.com/";
    return url.endsWith("/") ? url : url + "/";
};

// the email's look: the brand's navy header, a white card, one navy button
const layout = (heading, paragraphs, buttonText, buttonLink, note) => `
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5f4ef;padding:28px 12px;font-family:Arial,Helvetica,sans-serif;">
<tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border-radius:16px;border:1px solid #e2e0d8;">
<tr><td align="center" style="background-color:#0B1422;border-radius:16px 16px 0 0;padding:20px 24px 18px;color:#ffffff;font-size:13px;letter-spacing:2px;text-align:center;"><img src="${logoUrl()}" width="180" alt="Threatt" style="display:block;margin:0 auto;width:180px;height:auto;border:0;color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:13px;letter-spacing:2px;"></td></tr>
<tr><td style="padding:30px 28px 10px;">
<h1 style="margin:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:26px;line-height:1.25;color:#0B1422;">${heading}</h1>
${paragraphs.map((text) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#3f4252;">${text}</p>`).join("")}
</td></tr>
${buttonLink ? `<tr><td align="center" style="padding:10px 28px 26px;">
<a href="${buttonLink}" style="display:inline-block;padding:14px 30px;border-radius:999px;background-color:#0F1B2D;color:#ffffff;font-size:14px;font-weight:bold;letter-spacing:1px;text-decoration:none;">${buttonText}</a>
</td></tr>
<tr><td style="padding:0 28px 26px;font-size:12px;line-height:1.6;color:#7c7f8c;">${note}<br>If the button doesn’t work, copy this link: <span style="color:#0B1422;word-break:break-all;">${buttonLink}</span></td></tr>` : `<tr><td style="padding:0 28px 22px;">${note || ""}</td></tr>`}
</table>
<p style="margin:16px 0 0;font-size:11px;color:#7c7f8c;">Threatt · Websites, portals &amp; web apps · Rock Hill &amp; Columbia, SC · cthreatt.com</p>
</td></tr>
</table>`;

// keeps what people type from being read as HTML in an email
const escape = (text) => String(text == null ? "" : text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const send = async (to, subject, html, replyTo) => {
    if (!mailReady()) {
        throw new Error("Email isn't set up on the server yet (MAIL_USER and MAIL_PASS)");
    }
    if (!transport) {
        transport = nodemailer.createTransport({
            host: process.env.MAIL_HOST || "smtp.gmail.com",
            port: Number(process.env.MAIL_PORT || 465),
            secure: Number(process.env.MAIL_PORT || 465) == 465,
            auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS }
        });
    }
    await transport.sendMail({
        from: "\"Carter Threatt\" <" + (process.env.MAIL_FROM || process.env.MAIL_USER) + ">",
        to: to,
        subject: subject,
        html: html,
        replyTo: replyTo
    });
};

// access is the list of things they can change, like ["Work (portfolio)", "Pricing"],
// or ["everything"] for a super admin
const sendInvite = (user, token, invitedBy, access) => {
    const link = siteUrl() + "admin/welcome/" + token;
    const list = `<table cellpadding="0" cellspacing="0" style="width:100%;border-radius:12px;background-color:#f5f4ef;border:1px solid #e2e0d8;">
<tr><td style="padding:14px 18px 4px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#0B1422;">Your access</td></tr>
${access.map((item) => `<tr><td style="padding:3px 18px;font-size:15px;line-height:1.5;color:#0B1422;">&#9679;&nbsp; ${escape(item)}</td></tr>`).join("")}
<tr><td style="padding:0 0 12px;"></td></tr></table>`;
    // how to get back to the admin page later, since there's no link to it in the menu
    const adminLink = siteUrl() + "admin";
    const findIt = `<table cellpadding="0" cellspacing="0" style="width:100%;border-radius:12px;background-color:#f5f4ef;border:1px solid #e2e0d8;">
<tr><td style="padding:14px 18px 4px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#0B1422;">Finding the admin page later</td></tr>
<tr><td style="padding:3px 18px;font-size:15px;line-height:1.55;color:#0B1422;">&#9679;&nbsp; Go to <a href="${adminLink}" style="color:#0B1422;">${escape(adminLink.replace(/^https?:\/\//, ""))}</a>. Bookmark it to make it easy.</td></tr>
<tr><td style="padding:3px 18px;font-size:15px;line-height:1.55;color:#0B1422;">&#9679;&nbsp; Or scroll to the very bottom of any page on the website and tap the small <b>Admin</b> link (with a lock) under the copyright line.</td></tr>
<tr><td style="padding:3px 18px;font-size:15px;line-height:1.55;color:#0B1422;">&#9679;&nbsp; Sign in with this email address and your password. If you forget it, use <b>Forgot password</b> on the sign in page.</td></tr>
<tr><td style="padding:0 0 12px;"></td></tr></table>`;
    return send(user.email, "You’re invited to help update the cthreatt.com website", layout(
        "Hi " + escape(user.name.split(" ")[0]) + ", you’re invited",
        [
            escape(invitedBy) + " invited you to help keep the cthreatt.com website up to date. Here is what your account can update:",
            list,
            findIt,
            "If you have any questions about your access or how to use the website admin, please contact " + escape(contactName()) + ", who manages the website, at <a href=\"mailto:" + escape(contactEmail()) + "\" style=\"color:#0B1422;\">" + escape(contactEmail()) + "</a>.",
            "To get started, press the button below to choose your password. You’ll sign in with this email address."
        ],
        "Set Up My Account",
        link,
        "This invite works once and expires in 7 days."
    ));
};

const sendReset = (user, token) => {
    const link = siteUrl() + "admin/reset/" + token;
    return send(user.email, "Reset your password for the cthreatt.com website", layout(
        "Reset your password",
        ["Someone asked to reset the password for <b>" + user.email + "</b> on the cthreatt.com website admin.", "If that was you, press the button to choose a new password. If not, you can ignore this email and nothing will change."],
        "Choose a New Password",
        link,
        "This link works once and expires in 1 hour."
    ));
};

// a website form came in: send it to the office, with Reply-To set to the person who filled it out
// rows is a list of [label, value] to show in a table
const sendFormNotice = (to, subject, heading, rows, replyTo) => {
    const table = `<table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e0d8;border-radius:12px;">${rows.map(([label, value], index) => `
<tr><td style="padding:10px 14px;${index > 0 ? "border-top:1px solid #ecebe5;" : ""}width:120px;vertical-align:top;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#7c7f8c;">${escape(label)}</td>
<td style="padding:10px 14px;${index > 0 ? "border-top:1px solid #ecebe5;" : ""}font-size:15px;line-height:1.6;color:#0B1422;white-space:pre-wrap;">${escape(value)}</td></tr>`).join("")}</table>`;
    return send(to, subject, layout(heading, [table], "", "", `<p style="margin:0;font-size:12px;color:#7c7f8c;">Press Reply to answer them. This was also saved on the website admin’s Messages tab.</p>`), replyTo);
};

// the "we got your message" email to the person who filled out a form.
// subject, heading and body are what the admin page saved; {name} becomes their first name.
// A blank line in the body starts a new paragraph.
const sendConfirmation = (to, name, subject, heading, body, replyTo) => {
    const first = String(name || "").trim().split(" ")[0];
    const fill = (text) => escape(text).replace(/\{name\}/g, escape(first));
    const paragraphs = String(body || "").split(/\n\s*\n/).map((part) => fill(part.trim()).replace(/\n/g, "<br>")).filter((part) => part);
    // the subject is plain text, so it only gets the name filled in
    return send(to, String(subject || "").replace(/\{name\}/g, first), layout(fill(heading), paragraphs, "", "", ""), replyTo);
};

// any other email in the site's look (the client portal uses this): a heading, plain paragraphs, and a button.
// to is a list of addresses; they each get their own copy.
const sendMessage = async (to, subject, heading, paragraphs, buttonText, link) => {
    const html = layout(escape(heading), paragraphs.map((text) => escape(text).replace(/\n/g, "<br>")), buttonText || "", link || "", "");
    for (const address of to) {
        await send(address, subject, html, contactEmail());
    }
};

module.exports = { mailReady, sendInvite, sendReset, sendFormNotice, sendConfirmation, sendMessage };
