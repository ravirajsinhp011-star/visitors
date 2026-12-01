# Tests
Automated: `cd server && npm test` (file-type sniffing, email/name validation).
Manual plan — record Pass/Fail + date when you run it:
| # | Step | Expected | Result |
|---|---|---|---|
| 1 | Upload 1 JPG with consent | Appears on /display within ~3 s, caption "just added" | |
| 2 | Upload without consent | Button disabled / server error | |
| 3 | Rename a .txt to .jpg, upload | Rejected: not a valid image | |
| 4 | Upload 6 photos / a 7 MB photo | Rejected with clear message | |
| 5 | Same email again | "Welcome back"; new photos then earlier ones play | |
| 6 | Two phones upload together | All photos stored, no duplicates | |
| 7 | Admin: hide / delete photo | Disappears from display | |
| 8 | Admin: erase visitor | Visitor + files removed | |
| 9 | Wrong admin password / no token | 401, redirect to login | |
