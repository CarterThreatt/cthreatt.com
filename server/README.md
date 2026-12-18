# cthreatt.com: server

Express + MongoDB API for the cthreatt.com React site (in `../frontend`).
Built the same way as the MDSF and RHSDF servers: Express 5, cors, helmet, Joi validation, Mongoose, dotenv, hosted on Render.

## Collections and routes

| Route | Holds |
| --- | --- |
| `/api/projects` | The Work page (the portfolio). Hidden ones only go to signed in admins |
| `/api/plans` | The Pricing page. Hidden ones only go to signed in admins |
| `/api/services` | The Services page |
| `/api/steps` | The Process page |
| `/api/faqs` | Questions on the Pricing and Process pages |
| `/api/announcements` | Announcement bars |
| `/api/forms/project` | The Start a Project form (saved as a message and emailed) |

Each one has `GET`, `POST`, `PUT /:id` and `DELETE /:id`. Anyone can `GET`.
`POST`, `PUT` and `DELETE` need a signed in admin with access to that part of the site (see Admin accounts).

Dates are saved as `"YYYY-MM-DD"` text so they sort correctly and never shift a day because of time zones.

## Run it on your computer

1. `npm install`
2. Copy `.env.example` to `.env` and fill in `MONGODB_URI` (your Atlas connection string) and `ADMIN_KEY` (a long secret phrase).
3. `npm run seed` one time to fill the database with the starting portfolio, prices, services, steps and questions (`starter-content.js`). It only fills empty lists.
4. `npm start`. The server runs at http://localhost:3001

## Deploy on Render

1. On Render, make a new Web Service from the `cthreatt.com` repo and set **Root Directory** to `server`.
2. Build command `npm install`, start command `npm start`.
3. Under Environment, add `MONGODB_URI` and `ADMIN_KEY`. Never put them in the code.
4. In MongoDB Atlas, Network Access needs to allow `0.0.0.0/0` because Render's free plan has no fixed IP.

The free plan sleeps after about 15 minutes, so the first visit after that takes 30 to 60 seconds. The site shows a "waking up" message while it waits.

## Photos

Uploaded photos are saved in `public/images` and show up at `/images/<file name>`.
On Render, `public/images` is a persistent disk (mount path `/opt/render/project/src/server/public/images`),
so photos stay after a redeploy. Gallery photos also get a small copy named `thumb-<file name>` for the grids.

### The site's own pictures

`site-images/` holds the icons, email logo, share picture, portrait and portfolio screenshots. Each time the server starts,
it copies any that aren't on the disk yet. One already on the disk is never replaced, so a picture changed on the
admin page's Site Images tab stays changed.

## Admin accounts

The admin page uses usernames and passwords. The first time it opens with no accounts,
it asks for the setup key (`ADMIN_KEY`) and makes the super admin. After that, the super admin
adds everyone else on the **Users** tab and picks what each person can change.

`ADMIN_KEY` also signs everyone's sign in, so keep it secret. Changing it signs everyone out
(their passwords still work).
