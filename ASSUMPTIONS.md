# Assumptions
| Gap | Choice | Why |
|---|---|---|
| Returning visitor identity | Email (unique, case-insensitive). Name is display-only. | No passwords/login friction; email is stable across devices. Trade-off: anyone typing someone's email gets their earlier photos shown — acceptable for a public wall, and no private data is revealed. |
| Display device | Any browser at `/display`; polls every 3 s | Works on smart-TV browsers, no extra software. |
| Slide duration | Admin-configurable, default 8 s (2–60) | "Specific duration" left open. |
| Order | New photos first, then that visitor's earlier photos (max 6), then loop of all approved photos | Meets "plays as soon as upload completes". |
| Consent | Mandatory checkbox, timestamp stored (`consent_at`) per photo; first name + photos shown | Photos are shown publicly. |
| Removal | Admin can hide/delete a photo or erase a visitor + all files | Right to be removed. |
| Moderation | Off by default; `APPROVAL_REQUIRED=true` holds uploads until admin approves | Events differ; safer option available. |
| File rules | JPG/PNG/WebP, 5 MB each, 5 per upload; real type checked from file bytes | Blocks disguised files; limits configurable in `.env`. |
| Concurrency | Atomic upsert for visitors, UUID filenames, pooled DB connections, per-IP limit 20 uploads/10 min | Simultaneous uploads can't collide or duplicate. |
| Admin auth | Single admin from `.env`, JWT 8 h | Simple for a small event. |
| Storage | Files on server disk (`server/uploads`) | Simple; swap to S3 for production. |
| Out of scope | GIF/HEIC, video, EXIF stripping, HTTPS, email verification | Mention as future work. |
