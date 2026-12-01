# Visitor Photo Slideshow

Visitors enter their name + email, accept a display-consent notice and upload photos. Within ~3 seconds the photos play full-screen on a TV/computer (`/display`). Returning visitors (matched by email) have their earlier photos played right after the new ones. Includes an admin panel (moderation, visitor data erase, slide duration).

**Stack:** React 18 + Vite · Node.js + Express · MySQL (managed via phpMyAdmin/XAMPP) · multer · JWT admin auth.

## Run locally (VS Code + XAMPP/phpMyAdmin)
1. Install Node.js 18+. Start **Apache + MySQL** in XAMPP.
2. Terminal 1: `cd server && npm install && npm start` — the database `visitor_slideshow` and tables are created automatically (open phpMyAdmin to see them). Or import `server/schema.sql` manually.
3. Terminal 2: `cd client && npm install && npm run dev`
4. Open:
   - Visitor page: http://localhost:5173
   - TV display: http://localhost:5173/display (press F11 for fullscreen)
   - Admin: http://localhost:5173/admin (default `admin` / `admin123` — change in `server/.env`)
5. On a phone in the same Wi-Fi use `http://<your-pc-ip>:5173` (run `npm run dev -- --host`).

Copy `server/.env.example` to `server/.env` and edit DB password/admin password. Tests: `cd server && npm test`. Manual test plan: `docs/TESTS.md`.

Deployed link: _add here if you deploy_
