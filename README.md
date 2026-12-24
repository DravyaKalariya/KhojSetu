# KhojSetu — Campus Lost & Found Platform

**Tagline:** *Lost on Campus? Let's Find It.*

KhojSetu is a full-stack college campus Lost and Found web application built with **HTML5**, **CSS3**, **Vanilla JavaScript**, **Node.js**, **Express.js**, and **MongoDB (Mongoose)**.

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
│   ├── config/db.js        # Mongoose MongoDB connection
│   ├── models/             # Student.js, Item.js, Claim.js
│   ├── routes/             # auth, items, claims, dashboard, admin routes
│   ├── controllers/        # Business logic & Mongoose queries
│   ├── middleware/         # authMiddleware.js & uploadMiddleware.js
│   ├── scripts/            # createAdmin.js & seedSampleData.js
│   ├── uploads/            # Uploaded item images (gitignored)
│   ├── package.json
│   ├── .env.example
│   └── .env                # Local environment config (gitignored)
├── .gitignore
└── README.md
```

---

## 1. Prerequisites

1. Install **Node.js (LTS)** from [https://nodejs.org/](https://nodejs.org/).
2. Install **MongoDB Community Server** (local) from [https://www.mongodb.com/try/download/community](https://www.mongodb.com/try/download/community) and make sure the **MongoDB** Windows service is running — OR create a free **MongoDB Atlas** cluster.

## 2. Environment Configuration (`backend/.env`)

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/khojsetu
SESSION_SECRET=replace_with_a_secure_random_secret
NODE_ENV=development
FRONTEND_ORIGIN=http://127.0.0.1:5500

# Optional MongoDB Atlas Format:
# MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/khojsetu

ADMIN_NAME=Campus Admin
ADMIN_STUDENT_ID=ADMIN001
ADMIN_EMAIL=admin@college.edu
ADMIN_PHONE=9000000000
ADMIN_PASSWORD=Admin@1234
```

## 3. Install Dependencies & Start the Backend

Run these commands inside `d:\KhojSetu\backend`:

```powershell
cd d:\KhojSetu\backend
npm install
npm run seed-admin
npm run seed-sample
npm start
```

Expected terminal output:
```text
KhojSetu server running at http://localhost:5000
Connected to MongoDB database: khojsetu
```

## 4. Open the Website

Open **http://localhost:5000/index.html** (or **http://localhost:5000/register.html**) in your browser.
*(Express serves both the frontend and `/api/...` routes from port `5000`.)*

## 5. Demo Accounts (after running seed scripts)

| Role | Student ID | Email | Password |
| :--- | :--- | :--- | :--- |
| **Student** | `CSE2026001` | `aarav@college.edu` | `campus123` |
| **Student** | `ECE2026014` | `priya@college.edu` | `campus123` |
| **Admin** | `ADMIN001` | `admin@college.edu` | `Admin@1234` |
