// The website's starting content: the portfolio, prices, services, process steps and questions.
// seed.js puts these in the database one time (npm run seed). After that, everything here is
// changed on the admin page, and this file is only a record of where the site started.
// Pictures named here (like work-mdsf.jpg) are in site-images/ and are copied onto the server's disk when it starts.

// ----- Work: the portfolio. featured ones show on the homepage. -----
const projects = [
    {
        title: "Marlie Dru Sullivan Foundation",
        slug: "marlie-dru-sullivan-foundation",
        client: "Marlie Dru Sullivan Foundation Inc.",
        kind: "Website + Portal",
        year: "2026",
        url: "https://marliedrusullivan.org",
        url_label: "marliedrusullivan.org",
        summary: "A nonprofit’s WordPress site rebuilt from scratch as a fast, custom site with its own admin, an events calendar, a shop, and a full scholarship application and review portal.",
        story: "The Foundation’s old site ran on WordPress with a page builder. Every change meant fighting the editor, and the scholarship process lived in emails, PDFs and spreadsheets.\n\nI rebuilt the whole site as a custom React app with its own server and database. Board members and volunteers sign in to an admin where they can change any page’s words and photos right on the page, post events and Marlie’s Closet dates, run the shop, and read form messages, each with only the access they need.\n\nThe biggest piece is the Scholarship Portal. Students apply online and come back to their draft with a private link, recommenders send their letters through their own link, and the Foundation builds its own application forms. Before anyone reviews an application, it’s audited and redacted, so reviewers score blind with the Foundation’s rubrics. Names only come back when the committee is ready to decide.",
        features: "Custom design with light and dark mode\nEdit any page’s words and photos right on the page\nAdmin accounts with permissions and an activity log\nEvents and Marlie’s Closet dates with Add to Calendar (Apple, Google, Outlook)\nPhoto galleries, a shop and supporters by year\nScholarship applications with private draft links and recommendation letters\nForm builder that keeps old answers matched to old questions\nAuditing, redaction and blind review scoring with rubrics\nForms that save to an inbox and send confirmation emails\nSEO: pages built ahead of time, sitemap, structured data and redirects from the old WordPress addresses",
        stack: "React, Node.js, Express, MongoDB Atlas, Render, Google Workspace email",
        img_url: "work-mdsf.jpg",
        featured: true,
        hidden: false,
        order: 1
    },
    {
        title: "The Foundation for Rock Hill Schools",
        slug: "foundation-for-rock-hill-schools",
        client: "Rock Hill School District Foundation, Inc.",
        kind: "Website",
        year: "2026",
        url: "https://rhsdfoundation.org",
        url_label: "rhsdfoundation.org",
        summary: "A modern rebuild of a school foundation’s website, with a live campaign goal on the homepage, impact numbers, stories from the schools, and volunteer and email sign ups in pop ups.",
        story: "The Foundation’s old WordPress site felt dated and was hard to keep current. They wanted something that felt modern and polished and could tell the story of what their giving does in Rock Hill Schools.\n\nBecause I’d already built a complete platform for another foundation, I could start from a working site with a full admin and spend the time on what made this one different: a campaign hero that counts up to the goal, impact numbers, a stories section with its own pages, giving levels, partner pages, and Bloomerang volunteer and email sign ups that open over the page instead of sending people away.",
        features: "Campaign progress hero that counts up to the goal\nImpact numbers, programs and five areas of impact\nStories from the schools, each with its own page\nGiving levels, partners and supporters the staff can update\nBloomerang volunteer opportunities and email sign up in pop ups\nThe same admin: page editing, users, announcements, redirects, SEO and analytics\nReplaced the old WordPress site without breaking old links",
        stack: "React, Node.js, Express, MongoDB Atlas, Render",
        img_url: "work-rhsdf.jpg",
        featured: true,
        hidden: false,
        order: 2
    },
    {
        title: "Ellis Thomas Properties",
        slug: "ellis-thomas-properties",
        client: "Ellis Thomas Properties, LLC",
        kind: "Website",
        year: "2026",
        url: "https://ellisthomasproperties.com",
        url_label: "ellisthomasproperties.com",
        summary: "A rental company’s Squarespace site rebuilt as a custom site where the team posts listings with photos, collects availability alerts, and sends tenants to the right portal.",
        story: "Ellis Thomas Properties rents long-term homes in Jefferson, SC. Their Squarespace site couldn’t do what a rental company needs: show which homes are open, collect interest when nothing is, and point tenants to rent payments and maintenance.\n\nThe new site gives the team a Listings tab where they add a home, upload its photos, drag them into order and pick the cover, and mark it Available, Coming Soon or Leased. When nothing is open, visitors can sign up for availability alerts. Every listing gets its own page with structured data so Google understands it’s a home for rent.",
        features: "Listings with rent, beds, baths, availability and an application link\nPhoto manager: upload many at once, drag to reorder, pick the cover\nAvailability alerts sign up that saves to the inbox\nApplication requirements and tenant information pages\nEvery listing in the sitemap with structured data for Google\nThe old Squarespace addresses redirect to the new pages\nThe same admin: page editing, users, announcements, SEO and analytics",
        stack: "React, Node.js, Express, MongoDB Atlas, Render",
        img_url: "work-etp.jpg",
        featured: true,
        hidden: false,
        order: 3
    },
    {
        title: "Blind Scholarship Review Portal",
        slug: "scholarship-review-portal",
        client: "Marlie Dru Sullivan Foundation Inc.",
        kind: "Portal",
        year: "2026",
        url: "",
        url_label: "",
        summary: "A private portal where a foundation builds its application forms, audits and redacts every application, and has reviewers score them blind with rubrics.",
        story: "Scholarship committees want fair, blind reviews, but most application tools either cost thousands a year or show reviewers everything. This portal sits beside the Foundation’s website and is built around how their committee actually works.\n\nStaff build each scholarship’s form themselves. Once anyone has started an application, saving a change makes a new version, so answers always stay matched to the questions they answered. An auditor reviews each application and redacts anything identifying. Reviewers only ever see what’s been released, score with the Foundation’s rubrics, and never see a name until the decision is made.",
        features: "Form builder with text, essays, choices, uploads, recommenders and conditional questions\nVersioned forms so old answers match old questions\nPrivate draft links for applicants (no account to forget)\nRecommendation letters by private link\nAuditing and redaction before review\nBlind review queue with rubric scoring\nResults by scholarship and year, with names revealed only when it’s time to decide",
        stack: "React, Node.js, Express, MongoDB Atlas, Render",
        img_url: "",
        featured: false,
        hidden: false,
        order: 4
    },
    {
        title: "OneCause to Bloomerang Sync",
        slug: "onecause-bloomerang-sync",
        client: "Marlie Dru Sullivan Foundation Inc.",
        kind: "Integration",
        year: "2026",
        url: "",
        url_label: "",
        summary: "An automation that moves gala ticket, sponsorship and auction data from OneCause into the Foundation’s Bloomerang donor database on a schedule.",
        story: "After every gala, someone had to copy guests, sponsors and auction buyers from the event platform into the donor database by hand. This integration is built to do it on a schedule instead.\n\nIt runs on GitHub Actions, so there’s no server to pay for, and it can run in a test mode before it’s connected to the live database.",
        features: "Scheduled sync with no server to maintain\nTest mode before going live\nOne less job to do by hand after every event",
        stack: "Python, GitHub Actions, OneCause API, Bloomerang API",
        img_url: "",
        featured: false,
        hidden: false,
        order: 5
    },
    {
        title: "Invoice Display for TRMNL",
        slug: "xero-invoice-display",
        client: "Ellis Thomas Properties and Threatt Rentals",
        kind: "Tool",
        year: "2026",
        url: "",
        url_label: "",
        summary: "A private plugin that shows two property companies’ open Xero invoices on an e-ink TRMNL display in the office.",
        story: "Open invoices were easy to forget because they lived inside accounting software nobody opened every day. This plugin signs in to Xero for both companies and puts what’s outstanding on an always-on e-ink screen.",
        features: "Connects to Xero for more than one organization\nShows outstanding invoices at a glance\nDeployed as a small web service",
        stack: "Node.js, Xero API, TRMNL, Railway",
        img_url: "",
        featured: false,
        hidden: false,
        order: 6
    },
    {
        title: "Intern Management Portal",
        slug: "intern-management-portal",
        client: "A U.S. House of Representatives office",
        kind: "Web App",
        year: "2026",
        url: "",
        url_label: "",
        summary: "A portal for running a congressional office’s intern program, with onboarding and an outing equity tracker so every intern got fair access to events.",
        story: "Managing a summer intern cohort meant juggling onboarding, paperwork and who got to go to which event. I built a portal for the program, including a tracker that made sure outings were shared fairly across the cohort.",
        features: "Intern onboarding\nOuting equity tracker\nUsed by a full summer cohort",
        stack: "Base44",
        img_url: "",
        featured: false,
        hidden: false,
        order: 7
    },
    {
        title: "Donor Email Template Suite",
        slug: "donor-email-templates",
        client: "Marlie Dru Sullivan Foundation Inc.",
        kind: "Tool",
        year: "2026",
        url: "",
        url_label: "",
        summary: "Fourteen branded Bloomerang notification email templates, with the CRM’s merge tags confirmed in each one.",
        story: "Every email a donor gets should look like it came from the same organization. I designed and coded a full set of templates that pull names and details straight from the donor database.",
        features: "14 matching templates\nMerge tags confirmed in each one\nOne look across every email a donor gets",
        stack: "HTML email, Bloomerang",
        img_url: "",
        featured: false,
        hidden: false,
        order: 8
    }
];

// ----- Pricing -----
const plans = [
    {
        name: "Launch",
        group: "Website builds",
        price: 1800,
        from: false,
        unit: "one time",
        summary: "For a new business or a small site that needs to look right and be easy to update.",
        includes: "Up to 6 pages, designed for you (not a template)\nLooks right on phones, with light and dark mode\nA contact form with an inbox and confirmation emails\nEdit your own words and photos right on the page\nSearch setup: titles, descriptions, sitemap and Google Search Console\nLaunch on your domain, with a 30 day fix-anything window",
        timeline: "2 to 3 weeks",
        badge: "",
        hidden: false,
        order: 1
    },
    {
        name: "Organization",
        group: "Website builds",
        price: 4200,
        from: false,
        unit: "one time",
        summary: "For nonprofits and businesses with events, programs, listings or a team that all needs to stay current.",
        includes: "Up to 15 pages\nEverything in Launch\nLists you manage yourself, like events, team, listings, galleries or stories\nAnnouncement bars you can schedule\nAdmin accounts for your team, each with only the access they need, and an activity log\nYour old site’s content moved over, with redirects so old links keep working\nVisitor numbers from Google Analytics on your admin dashboard\nA recorded training session and a written guide",
        timeline: "4 to 6 weeks",
        badge: "Most popular",
        hidden: false,
        order: 2
    },
    {
        name: "Custom Platform",
        group: "Website builds",
        price: 8000,
        from: true,
        unit: "per project",
        summary: "For portals and web apps: applications, sign ins, review and approval steps, payments, and connections to the tools you already use.",
        includes: "A paid discovery session ($500, credited to the build) to map out exactly what it needs to do\nClient, member or applicant portals with sign ins\nApplications, forms and review or approval workflows\nDashboards and reports\nConnections to your CRM, payments, email or accounting\nA fixed price once we agree on the plan",
        timeline: "8 weeks and up",
        badge: "",
        hidden: false,
        order: 3
    },
    {
        name: "Essential Care",
        group: "Care plans",
        price: 45,
        from: false,
        unit: "per month",
        summary: "Hosting and peace of mind. Every site I host is on a care plan.",
        includes: "Hosting, with a secure connection (SSL)\nHelp with your domain and DNS\nUptime monitoring\nSecurity and software updates\nRegular database backups\nSmall fixes, up to 30 minutes a month\nEmail support, answered within 2 business days",
        timeline: "",
        badge: "",
        hidden: false,
        order: 4
    },
    {
        name: "Growth Care",
        group: "Care plans",
        price: 120,
        from: false,
        unit: "per month",
        summary: "For sites that change often and need someone on call to keep them current.",
        includes: "Everything in Essential Care\nUp to 2 hours of changes each month\nA check of your visitor numbers and search results every quarter\nAnswered within 1 business day",
        timeline: "",
        badge: "Best value",
        hidden: false,
        order: 5
    },
    {
        name: "Partner Care",
        group: "Care plans",
        price: 300,
        from: false,
        unit: "per month",
        summary: "An ongoing developer for organizations that keep adding pages, features and tools.",
        includes: "Everything in Growth Care\nUp to 6 hours each month for new pages and features\nA monthly planning call\nSame-day answers for anything urgent",
        timeline: "",
        badge: "",
        hidden: false,
        order: 6
    },
    {
        name: "Hourly work",
        group: "Add-ons",
        price: 60,
        from: false,
        unit: "per hour",
        summary: "Changes past your plan’s hours, or help with a site I didn’t build. $50 an hour on any care plan.",
        includes: "",
        timeline: "",
        badge: "",
        hidden: false,
        order: 7
    },
    {
        name: "Integration or automation",
        group: "Add-ons",
        price: 750,
        from: true,
        unit: "per project",
        summary: "Connect two tools so data moves on its own, like event tickets into your donor database.",
        includes: "",
        timeline: "",
        badge: "",
        hidden: false,
        order: 8
    },
    {
        name: "Email template set",
        group: "Add-ons",
        price: 400,
        from: true,
        unit: "per project",
        summary: "Branded emails for your CRM or mailing tool, tested in every major email app.",
        includes: "",
        timeline: "",
        badge: "",
        hidden: false,
        order: 9
    },
    {
        name: "Self-hosting handoff",
        group: "Add-ons",
        price: 250,
        from: false,
        unit: "one time",
        summary: "If you’d rather host the site yourself, I’ll move it to your own accounts and walk your team through it.",
        includes: "",
        timeline: "",
        badge: "",
        hidden: false,
        order: 10
    }
];

// ----- Services -----
const services = [
    {
        title: "Custom websites",
        icon: "Browser",
        summary: "Designed around your organization and coded from scratch, not squeezed into a template. Fast, accessible and ready for Google from day one.",
        points: "Custom design with light and dark mode\nBuilt for phones first\nPages built ahead of time so they load fast and search engines can read them\nRedirects so your old links keep working",
        order: 1
    },
    {
        title: "An admin you can run",
        icon: "Keys",
        summary: "Every site comes with its own admin. Change words and photos right on the page, post events or listings, read messages, and decide who on your team can change what.",
        points: "Edit this page, right on the page\nYour own lists: events, team, listings, galleries, stories\nUsers, permissions and an activity log\nForms inbox with confirmation emails\nSEO, redirects and visitor numbers in one place",
        order: 2
    },
    {
        title: "Portals and web apps",
        icon: "Portal",
        summary: "When a website isn’t enough: applications, sign ins, review workflows and dashboards built for how your people actually work.",
        points: "Application and review portals\nClient, member and volunteer portals\nForm builders and approval steps\nDashboards and reports",
        order: 3
    },
    {
        title: "Integrations and automation",
        icon: "Plug",
        summary: "Connect the tools you already pay for so information moves on its own instead of being copied by hand.",
        points: "Donor databases and CRMs like Bloomerang\nEvent, ticketing and auction platforms\nAccounting like Xero\nScheduled syncs with no server to maintain",
        order: 4
    },
    {
        title: "Email and nonprofit tools",
        icon: "Mail",
        summary: "Branded email templates, receipts and forms that match your site and pull the right details from your systems.",
        points: "Email templates that work in every inbox\nReceipts and acknowledgments\nJotForm, Qgiv and Bloomerang setup",
        order: 5
    },
    {
        title: "Hosting and care",
        icon: "Shield",
        summary: "I host what I build and keep it running: updates, backups, monitoring and a real person to call when something needs to change.",
        points: "Hosting with SSL included\nUpdates, backups and monitoring\nMonthly hours for changes\nOne person who knows your site",
        order: 6
    }
];

// ----- Process (onboarding) -----
const steps = [
    {
        title: "Intro call",
        timing: "Free · 30 minutes",
        summary: "We talk about your organization, what your site needs to do, and what isn’t working today. If I’m not the right fit, I’ll tell you.",
        you_do: "Fill out the Start a Project form\nHave a link to your current site (if you have one)",
        i_do: "Reply within 2 business days to schedule the call\nCome with questions about your goals and your team",
        order: 1
    },
    {
        title: "Proposal",
        timing: "Within 3 business days",
        summary: "A written plan with the page list, features, a fixed price and a timeline. No surprises later.",
        you_do: "Read it and ask anything\nTell me what to add or cut",
        i_do: "Write the scope, price and schedule\nAdjust it until it fits",
        order: 2
    },
    {
        title: "Agreement and deposit",
        timing: "Day 1",
        summary: "We sign a simple agreement and you pay a 50% deposit to reserve your spot on my calendar.",
        you_do: "Sign the agreement\nPay the deposit",
        i_do: "Set up your project folder and preview site\nSend the kickoff questionnaire",
        order: 3
    },
    {
        title: "Kickoff and content",
        timing: "Week 1",
        summary: "I gather everything I need to design your site, and you get one shared place to drop files.",
        you_do: "Answer the kickoff questionnaire\nShare your logo, colors, photos and page wording\nGive me access to your domain registrar",
        i_do: "Review your brand and content\nPlan the pages and what each one needs to do",
        order: 4
    },
    {
        title: "Design preview",
        timing: "Weeks 2 to 3",
        summary: "You see real pages on a private preview link, not a static mockup. Two rounds of changes are included.",
        you_do: "Click through the preview on your phone and computer\nSend your changes in one list",
        i_do: "Design and build the main pages\nMake your changes",
        order: 5
    },
    {
        title: "Build and admin setup",
        timing: "Depends on the plan",
        summary: "I finish every page and feature, load your content, and set up admin accounts for your team.",
        you_do: "Test the forms and the admin\nTell me who on your team needs access",
        i_do: "Finish the pages, features and content\nSet up users and permissions",
        order: 6
    },
    {
        title: "Launch",
        timing: "Launch day",
        summary: "Your site goes live on your domain, with old links redirected, search set up and every form tested.",
        you_do: "Pay the final 50%\nCelebrate",
        i_do: "Point your domain and turn on SSL\nSet up redirects, sitemap, Search Console and analytics",
        order: 7
    },
    {
        title: "Training and care",
        timing: "After launch",
        summary: "A recorded training session and a written guide for your team, a 30 day fix-anything window, and your care plan begins.",
        you_do: "Join the training session\nSend changes whenever you need them",
        i_do: "Fix anything that breaks in the first 30 days\nKeep the site hosted, updated and backed up",
        order: 8
    }
];

// ----- Questions -----
const faqs = [
    { question: "Do I own my website?", answer: "Yes. Your domain, your words, your photos and your data are always yours. Once the build is paid in full, the code for your site is yours too. I keep the right to reuse my general building blocks (like the admin) on other projects, which is part of how I keep prices down.", order: 1 },
    { question: "Can I really update it myself?", answer: "Yes. Every site comes with an admin. You sign in, press Edit this page, and change words and photos right where they are. Events, listings, team members and the like each get their own tab, and you can give your team accounts that only change what they need to.", order: 2 },
    { question: "Do you use WordPress, Squarespace or Wix?", answer: "No. I write each site with React and my own server, so there are no plugins to break, no page builder to fight, and nothing on the site you aren’t using. That’s why the sites are fast and why the admin fits how you work.", order: 3 },
    { question: "Why is there a monthly care plan?", answer: "Your site runs on a real server and database, and both need hosting, updates, backups and monitoring. The care plan covers all of that, plus time for changes. Essential Care costs about what many people pay for a website builder subscription.", order: 4 },
    { question: "Do you offer nonprofit pricing?", answer: "Yes. Registered 501(c)(3) organizations get 15% off any website build. Most of my work so far has been for nonprofits.", order: 5 },
    { question: "How do payments work?", answer: "Website builds are 50% to start and 50% at launch. Custom Platform projects are split into three payments: at the start, at the design preview, and at launch. Care plans are billed monthly, starting the month your site launches.", order: 6 },
    { question: "What do I need to have ready?", answer: "Your logo, any brand colors or fonts, the words for your pages (or notes I can work from), and photos. If you don’t have all of it, that’s fine. We’ll figure out what’s missing at kickoff.", order: 7 },
    { question: "Can you take over a site someone else built?", answer: "Often, yes. Send me the link through the Start a Project form and I’ll tell you honestly whether it’s worth fixing or better to rebuild.", order: 8 }
];

module.exports = { projects, plans, services, steps, faqs };
