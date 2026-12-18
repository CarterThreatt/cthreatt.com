# cthreatt.com

Carter Threatt's freelance website: custom websites, client portals and web apps. A React app with an Express + MongoDB server,
built the same way as `mdsfwebsite`, `rhsdfwebsite` and `etpwebsite` (this repo started as a copy of `etpwebsite`).

- `frontend/` is the React site (Create React App, a Render Static Site)
- `server/` is the API and photo storage (Express, Joi, Mongoose, a Render Web Service with Root Directory set to `server`)

Everything on the site that changes is on the admin page (`/admin`): the portfolio (Work), Pricing, Services,
the Process steps, Questions, page text, announcements, SEO, redirects, messages and users. Nothing happens on its own
that isn't shown there.

## Pages

| Address | What's on it | Where it's changed |
| --- | --- | --- |
| `/` | Welcome, featured work, the admin every site gets, services, steps, website build prices | Work, Services and Pricing tabs, and Edit this page |
| `/work` and `/work/<slug>` | Every project, and each project's own page | Work tab |
| `/services` | Services, what every admin includes, tools | Services tab and Edit this page |
| `/pricing` | Website builds, care plans, add-ons, questions | Pricing and Questions tabs |
| `/process` | The onboarding steps, questions | Process and Questions tabs |
| `/about` | About Carter | Edit this page (the photo is `site-portrait.jpg` on the Site Images tab) |
| `/start` | The Start a Project form | Messages and Form Settings tabs |
| `/legal` | Terms and Privacy | Legal Pages tab |

## First time on Render, in order

1. Make the server's Web Service (it is `cthreatt-com`, at https://cthreatt-com.onrender.com, which `frontend/src/config.js` points to), add its
   Environment values and the persistent disk (see `server/README.md`). When it starts, it copies the icons, share picture,
   portfolio screenshots and portrait from `server/site-images` onto the disk.
2. In the server's Shell: `npm run seed`. It fills the portfolio, prices, services, process steps and questions from
   `server/starter-content.js`. It only fills empty lists, so it never overwrites changes made on the admin page.
3. Make the frontend's Static Site (see `frontend/README.md`).
4. Open `/admin` on the site. With no accounts yet, it asks for the setup key (`ADMIN_KEY`) and makes the super admin.
5. On the Legal Pages tab, read the starting Terms and Privacy text, change what you need, and set its effective date.
6. Point cthreatt.com at the Static Site.

## Brand

Ink `#14161F`, Indigo `#2E3A8C`, Sweetgrass gold `#D4A852` (sparingly), Paper `#F5F4EF`.
Bricolage Grotesque for titles, Inter for text, JetBrains Mono for small labels.
The mark is drawn in code in `frontend/src/components/brand/Mark.jsx`; the PNG icons in `server/site-images` match it.
