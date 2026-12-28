# 🚗 AutoBazaar

Used car marketplace: browse and filter cars, post your own ad and contact sellers.

**Live demo:** https://syedmuxamilshah2021-byte.github.io/autobazaar/

## Tech stack

- **Backend:** Node.js, Express (REST API)
- **Database:** JSON file store (`data/db.json`, created automatically from `data/seed.json`)
- **Frontend:** HTML5, CSS3 (responsive, no framework), vanilla JavaScript (Fetch API)

## Features

- Car listings with filters: make, city, price range, year, transmission, keyword and sorting
- Car detail page with full specs and a 'contact seller' inquiry form saved to the database
- Sell your car form (validated on the server) that publishes a new ad instantly
- Side-by-side comparison of up to 3 cars (saved in the browser)
- Admin panel (key protected): all ads, mark as sold or remove, and view buyer inquiries
- Contact form, responsive layout, floating WhatsApp button

## Pages

- `/` - Home
- `/cars` - Used Cars for Sale
- `/car` - Car Details
- `/sell` - Sell Your Car
- `/compare` - Compare Cars
- `/how-it-works` - How It Works
- `/contact` - Contact
- `/admin` - Admin Panel

## API endpoints

| Method | Route | Description |
|---|---|---|
| GET | `/api/meta` | Makes, cities and stats for filters |
| GET | `/api/cars?make=&city=&minPrice=&maxPrice=&minYear=&transmission=&q=&sort=` | Search cars |
| GET | `/api/cars/:id` | Car details |
| POST | `/api/cars` | Post a new ad |
| POST | `/api/cars/:id/inquiries` | Send an inquiry to the seller |
| GET | `/api/admin/cars` | All ads (admin) |
| PATCH | `/api/admin/cars/:id` | Mark sold / active (admin) |
| DELETE | `/api/admin/cars/:id` | Remove an ad (admin) |
| GET | `/api/admin/inquiries` | Buyer inquiries (admin) |
| POST | `/api/contact` | Send a message |

## Run locally

```bash
npm install
npm start
```

Then open http://localhost:3000

## Admin panel

Open `/admin` and enter the admin key. Default key: `admin123`. Change it on your host with the `ADMIN_KEY` environment variable.

## GitHub Pages demo

GitHub Pages only serves static files, so `docs/` holds a static build where the same API code runs in the browser and data is saved in `localStorage`. After changing the app, rebuild it with `npm run build:pages` and commit `docs/`.

Pages settings: Deploy from a branch, branch `main`, folder `/docs`.

## Deploy (free) on Render

1. Push this folder to a GitHub repo.
2. On render.com: New > Web Service > pick the repo.
3. Build command: `npm install` | Start command: `npm start`.
4. (Optional) add env var `ADMIN_KEY`.

Note: on free hosts the JSON data resets when the server restarts. That is fine for a portfolio demo.

## Contact

WhatsApp: [0331-0331124](https://wa.me/923310331124)
