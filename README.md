# KhojSetu — Campus Lost & Found Platform

**Tagline:** *Lost on Campus? Let's Find It.*

KhojSetu is a full-stack college campus Lost and Found web application built with **HTML5**, **CSS3**, **Vanilla JavaScript**, **Node.js**, **Express.js**, and **MySQL**.

---

## Folder Structure

```text
KhojSetu/
├── frontend/
│   ├── index.html          # Landing & Login page
│   ├── register.html       # Student Registration page
│   ├── dashboard.html      # Live statistics & recent items
│   ├── lost.html           # Lost items directory + search/filters
│   ├── found.html          # Found items directory + Claim Item modal
│   ├── report.html         # Report Lost/Found Item + Multer upload
│   ├── my-reports.html     # Manage own submitted reports
│   ├── my-claims.html      # Track claim statuses & admin responses
│   ├── help.html           # Campus guidelines & FAQ accordion
│   ├── admin.html          # Protected Administrator Dashboard
│   ├── css/style.css       # Forest green, white, beige & dark grey theme
│   ├── js/                 # Vanilla JS modules (auth, main, items, report, claims, admin)
│   └── assets/             # SVG logo, illustration & category placeholders
├── backend/
│   ├── server.js           # Express server, CORS & session config
│   ├── config/db.js        # MySQL2 connection pool
│   ├── routes/             # auth, items, claims, dashboard, admin routes
│   ├── controllers/        # Business logic & parameterized MySQL queries
│   ├── middleware/         # authMiddleware.js & uploadMiddleware.js
│   ├── scripts/            # createAdmin.js (dev-only initial admin seeder)
│   ├── uploads/            # Uploaded item images (gitignored)
│   ├── package.json
│   └── .env.example
├── database/
│   ├── database.sql        # Creates khojsetu database & 3 tables
│   └── sample-data.sql     # Sample student accounts & lost/found items
├── .gitignore
└── README.md
```

---

## 1. Prerequisites & MySQL Setup

1. Install **Node.js (LTS)** from [https://nodejs.org/](https://nodejs.org/).
2. Install **MySQL Server** (and optionally **MySQL Workbench**) from [https://dev.mysql.com/downloads/](https://dev.mysql.com/downloads/).
3. Start the MySQL service and remember your `root` password.

## 2. Create the Database & Sample Data

Open MySQL Workbench or the MySQL command line and run:

```sql
SOURCE d:/KhojSetu/database/database.sql;
SOURCE d:/KhojSetu/database/sample-data.sql;
```

*(Or copy-paste the contents of `database/database.sql` and `database/sample-data.sql` into MySQL Workbench and execute them.)*

## 3. Configure Environment Variables

In `backend/`, copy `.env.example` to `.env`:

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` with your MySQL password and a random session secret:

```env
PORT=5000
NODE_ENV=development
FRONTEND_ORIGIN=http://127.0.0.1:5500

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=khojsetu

SESSION_SECRET=replace_with_a_long_random_secret

ADMIN_NAME=Campus Admin
ADMIN_STUDENT_ID=ADMIN001
ADMIN_EMAIL=admin@college.edu
ADMIN_PHONE=9000000000
ADMIN_PASSWORD=Admin@1234
```

## 4. Install Dependencies & Start the Backend

```bash
cd backend
npm install
npm run seed-admin
npm start
```

- `npm install` installs `express`, `mysql2`, `bcrypt`, `express-session`, `multer`, and `dotenv`.
- `npm run seed-admin` creates (or updates) the initial **development-only admin account** using the `ADMIN_*` values in `backend/.env`. To change admin credentials, update `ADMIN_*` in `backend/.env` and re-run `npm run seed-admin`.
- `npm start` starts the Express server on `http://localhost:5000`.

## 5. Run the Frontend (VS Code + Live Server)

1. Open `d:\KhojSetu` in **VS Code**.
2. Right-click `frontend/index.html` and click **Open with Live Server** (runs on `http://127.0.0.1:5500`).
3. Alternatively, you can visit `http://localhost:5000/index.html` directly because Express also serves the `frontend/` folder.

---

## 6. Demo Accounts

| Role | Student ID | Email | Password |
| :--- | :--- | :--- | :--- |
| **Student (Sample)** | `CSE2026001` | `aarav@college.edu` | `campus123` |
| **Student (Sample)** | `ECE2026014` | `priya@college.edu` | `campus123` |
| **Admin (after `seed-admin`)** | `ADMIN001` | `admin@college.edu` | `Admin@1234` |

> **Prototype Note:** Student IDs and college emails are not verified against official college records in this prototype.

---

## 7. Testing Checklist

1. **Registration:** Open `register.html`, create a new student account, and confirm redirect to `dashboard.html`.
2. **Login & Session:** Log out, then sign back in on `index.html` using Student ID or Email. Refresh `dashboard.html` to verify the session persists.
3. **Report Item:** Open `report.html`, toggle between Lost and Found, upload an image (< 2 MB), submit, and verify it appears on `lost.html` / `found.html` and in `backend/uploads/`.
4. **Search & Manage:** Filter items on `lost.html`, then edit or mark your report as **Returned** on `my-reports.html`.
5. **Claims & Admin:** Claim a found item on `found.html`, track it on `my-claims.html`, then log in as `ADMIN001` to approve/reject the claim in `admin.html`.

---

## 8. Common Errors & Solutions

- **`ER_ACCESS_DENIED_ERROR`:** Check `DB_USER` and `DB_PASSWORD` in `backend/.env`.
- **`ECONNREFUSED 127.0.0.1:3306`:** Make sure your MySQL Server service is running.
- **Session not persisting on Live Server:** Ensure `FRONTEND_ORIGIN` in `backend/.env` matches your Live Server URL (`http://127.0.0.1:5500` or `http://localhost:5500`).
- **Image upload rejected:** Only `JPG`, `PNG`, and `WEBP` files under `2 MB` are accepted by Multer.

## 9. Production Deployment Notes

For a real college deployment, always enable **HTTPS** (`cookie.secure: true`), use a **persistent MySQL session store** instead of the default in-memory store, add rate limiting, and never commit `.env` or `node_modules/` to GitHub.
