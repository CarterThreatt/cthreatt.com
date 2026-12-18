# cthreatt.com: frontend

Carter Threatt's freelance website as a React app (Create React App), built the same way as the MDSF, RHSDF and ETP sites:
`BrowserRouter` with a `Layout` and `Outlet`, one folder per component or page with its own CSS,
and axios calls to the server named in `src/config.js`.

## Pages

Home, Work (and each project at `/work/<web address>`), Services, Pricing, Process, About, Start a Project,
Legal, and Admin (`/admin`).

Projects, prices, services, steps, questions and the announcement bars come from the server. Every other word on a page can be changed right on
the site with **Edit this page** (signed in admins); what is written in the page files shows until someone saves a change.
The Start a Project form saves to the admin page's Messages tab and emails website@cthreatt.com.

Contact details and outside links (email, GitHub, LinkedIn) are in `src/site.js`.

## Photos

`src/images.js` lists every picture the site uses by name. They live on the server's disk (the server copies them there
from `server/site-images`) and always load from the live server. To swap one, upload a picture with the same name on the
admin page's Site Images tab.

## Admin page

Go to `/admin`. Each tab's form, checks and list come from `src/components/admin/adminConfig.js`, so a new field
only has to be added there and in the server's Joi check.

## Run it

1. `npm install`
2. In `src/config.js`, set `API_URL` to `LOCAL_API_URL` to use the server on your computer, or leave `LIVE_API` for Render.
3. `npm start`

## Deploy on Render (Static Site)

- Build command `npm install && npm run build`, publish directory `build`
- Add a Rewrite rule: source `/*`, destination `/index.html` (so every page address loads the app)
- `npm run build` also runs `scripts/seo-build.js`: each page (and each project) gets its own title, description and
  share picture, plus `sitemap.xml`, `robots.txt`, forwarding pages for the Redirects tab, and the page's words built into its HTML for Google
- On the server, set `SITE_DEPLOY_HOOK` to this Static Site's Deploy Hook so saving SEO or projects rebuilds the site

`LIVE_API` in `src/config.js` is `https://cthreatt-com.onrender.com`. If the server gets a different address
(like `api.cthreatt.com`), change it there and in `public/index.html` (the icons).

## Design

- Fonts (Google Fonts, in `public/index.html`): Bricolage Grotesque for titles, Inter for text, JetBrains Mono for small labels
- Colors: Ink `#14161F`, Indigo `#2E3A8C`, Sweetgrass gold `#D4A852`, Paper `#F5F4EF`, set at the top of `src/index.css` (with a dark mode)
- The logo mark is drawn in `src/components/brand/Mark.jsx`
