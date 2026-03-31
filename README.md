# Attenyu — TriProof Attendance System 🎓

A production-ready college attendance platform with real-time WebSocket sessions, role-based dashboards, and OD request management.

---

## 🔐 Sample Login Credentials

| Role    | Email                          | Password      |
|---------|--------------------------------|---------------|
| Admin   | admin@attenyu.edu              | Admin@123     |
| Faculty | prof.sharma@attenyu.edu        | Faculty@123   |
| Faculty | prof.priya@attenyu.edu         | Faculty@123   |
| Student | rahul.21cs001@attenyu.edu      | Student@123   |
| Student | priya.21cs002@attenyu.edu      | Student@123   |
| Student | ananya.21ec001@attenyu.edu     | Student@123   |

---

## 🧱 Tech Stack

| Layer      | Technology                           |
|------------|--------------------------------------|
| Frontend   | React.js + Vite (Port 5173)          |
| Backend    | Node.js + Express.js (Port 5000)     |
| Database   | PostgreSQL                           |
| Auth       | JWT + bcrypt                         |
| Real-time  | Socket.io                            |

---

## ⚙️ Prerequisites

Make sure you have these installed:
- **Node.js** v18+ → https://nodejs.org/
- **PostgreSQL** v14+ → https://www.postgresql.org/download/
- **npm** (comes with Node.js)

---

## 🚀 How to Run Locally

### Step 1 — Set up PostgreSQL

1. Open **pgAdmin** or **psql**
2. Create a database called `attenyu`:
   ```sql
   CREATE DATABASE attenyu;
   ```
3. Note your PostgreSQL username and password (default is usually `postgres` / `postgres`)

---

### Step 2 — Configure Backend

Open `backend/.env` and update if your PostgreSQL credentials differ:
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=attenyu
DB_USER=postgres
DB_PASSWORD=postgres   ← change this if different
```

---

### Step 3 — Set up the Database

Open a terminal in the `backend/` folder:

```bash
cd backend
npm install
```

Then run the schema (creates all tables):
```bash
# Option A: using psql command line
psql -U postgres -d attenyu -f schema.sql

# Option B: open pgAdmin → Query Tool → paste content of schema.sql → Run
```

Then seed sample data:
```bash
node seed.js
```

You should see:
```
✅ Users inserted
✅ Faculty profiles inserted
✅ Student profiles inserted
✅ Timetable inserted
✅ Sample sessions & attendance inserted
🎉 Database seeded successfully!
```

---

### Step 4 — Start the Backend

```bash
# Still in the backend/ folder
npm run dev
```

You should see:
```
🚀 Attenyu backend running at http://localhost:5000
📡 Socket.io ready
✅ Connected to PostgreSQL database
```

---

### Step 5 — Start the Frontend

Open a **new terminal** in the `frontend/` folder:

```bash
cd frontend
npm install
npm run dev
```

You should see:
```
VITE v6.x.x  ready in xxxms
➜  Local:   http://localhost:5173/
```

---

### Step 6 — Open in Browser

Go to: **http://localhost:5173**

Use the quick sign-in buttons on the login page to fill credentials automatically!

---

## 🧪 Testing the Real-Time Attendance Flow

1. Open **two browser tabs/windows** at `http://localhost:5173`
2. In **Tab 1**: Login as Faculty (`prof.sharma@attenyu.edu` / `Faculty@123`)
3. In **Tab 2**: Login as Student (`rahul.21cs001@attenyu.edu` / `Student@123`)
4. In **Tab 1** (Faculty):
   - Go to **Sessions** → click **Start Session**
   - Fill in subject/classroom/section → Start
   - Go to **Attendance** → click **Open Attendance Window**
5. In **Tab 2** (Student):
   - A popup appears at the bottom-right with a countdown timer
   - Click **"✋ Confirm My Presence"** before timer expires
6. Back in **Tab 1**: See the student marked as **Present** in real-time!

---

## 📁 Project Structure

```
main project/
├── backend/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/ (auth, admin, faculty, student)
│   │   ├── middleware/  (auth, upload)
│   │   ├── routes/      (auth, admin, faculty, student)
│   │   └── socket/      (socketHandler.js)
│   ├── schema.sql
│   ├── seed.js
│   ├── server.js
│   └── .env
│
└── frontend/
    └── src/
        ├── api/          (axios client)
        ├── components/   (Sidebar, Topbar)
        ├── context/      (AuthContext, SocketContext)
        └── pages/
            ├── Login.jsx
            ├── admin/   (Dashboard, Students, Faculty, Timetable, OD, Analytics)
            ├── faculty/ (Dashboard, Timetable, Sessions, Attendance, OD)
            └── student/ (Dashboard, Timetable, Attendance, OD, Notifications, Popup)
```

---

## 🐛 Troubleshooting

| Problem | Fix |
|---------|-----|
| `DB connection error` | Check `.env` DB credentials, ensure PostgreSQL is running |
| `Invalid token` | Clear browser localStorage and log in again |
| `Port in use` | Change PORT in `.env` or kill the process using that port |
| Frontend won't load | Ensure `npm run dev` is running in `frontend/` folder |
| Seed fails | Make sure schema.sql was run first to create the tables |
