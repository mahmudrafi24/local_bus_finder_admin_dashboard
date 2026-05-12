# Dhaka Local Bus Route Finder — Admin Dashboard (MERN Stack)

> **Stack:** MongoDB Atlas · Express.js · React 18 · Node.js  
> **Auth:** Firebase Admin SDK (same Firebase project as the Flutter app)  
> **Design:** Modern dark glassmorphism — matches Flutter app's visual language  
> **Purpose:** Route moderation, user management, analytics

---

## Table of Contents

1. [Project Structure](#1-project-structure)
2. [Backend — Node.js + Express](#2-backend--nodejs--express)
3. [Frontend — React](#3-frontend--react)
4. [Screen-by-Screen Design Guide](#4-screen-by-screen-design-guide)
5. [Animation Catalogue](#5-animation-catalogue)
6. [Firebase Connection Steps](#6-firebase-connection-steps)
7. [Environment Variables](#7-environment-variables)
8. [Deployment](#8-deployment)

---

## 1. Project Structure

```
dhaka-bus-admin/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── firebase.js          ← Firebase Admin SDK init
│   │   │   └── db.js                ← MongoDB connection
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js    ← Verify Firebase ID token
│   │   │   └── adminMiddleware.js   ← Check admin custom claim
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── routeRoutes.js       ← CRUD for bus routes
│   │   │   ├── pendingRoutes.js     ← Approve / reject submissions
│   │   │   └── userRoutes.js
│   │   ├── controllers/
│   │   │   ├── routeController.js
│   │   │   ├── pendingController.js
│   │   │   └── userController.js
│   │   ├── models/
│   │   │   ├── Route.js             ← Mongoose schema
│   │   │   ├── PendingRoute.js
│   │   │   └── AdminLog.js
│   │   └── app.js
│   ├── package.json
│   └── .env
└── frontend/
    ├── src/
    │   ├── main.jsx
    │   ├── App.jsx
    │   ├── config/
    │   │   └── firebase.js          ← Firebase client SDK (auth only)
    │   ├── store/
    │   │   ├── authSlice.js
    │   │   ├── routesSlice.js
    │   │   └── pendingSlice.js
    │   ├── hooks/
    │   │   ├── useAuth.js
    │   │   └── useFirebaseToken.js  ← Auto-attach Bearer token
    │   ├── api/
    │   │   └── axiosInstance.js     ← Axios with interceptors
    │   ├── components/
    │   │   ├── layout/
    │   │   │   ├── Sidebar.jsx
    │   │   │   ├── TopBar.jsx
    │   │   │   └── PageWrapper.jsx
    │   │   └── ui/
    │   │       ├── GlassCard.jsx
    │   │       ├── StatsCard.jsx
    │   │       ├── DataTable.jsx
    │   │       ├── Badge.jsx
    │   │       ├── Modal.jsx
    │   │       └── Toast.jsx
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   ├── DashboardPage.jsx    ← Overview + stats
    │   │   ├── RoutesPage.jsx       ← Manage approved routes
    │   │   ├── PendingPage.jsx      ← Approve / reject queue
    │   │   ├── UsersPage.jsx
    │   │   └── NotFoundPage.jsx
    │   ├── styles/
    │   │   ├── globals.css
    │   │   └── variables.css
    │   └── utils/
    │       └── routeUtils.js        ← Format stops, direction logic
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── .env
```

---

## 2. Backend — Node.js + Express

### 2.1 Firebase Admin SDK Initialization

```javascript
// backend/src/config/firebase.js
const admin = require("firebase-admin");

// Download serviceAccountKey.json from Firebase Console:
// Project Settings → Service accounts → Generate new private key
const serviceAccount = require("../../serviceAccountKey.json");

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

module.exports = admin;
```

### 2.2 Authentication Middleware

The admin dashboard **reuses the same Firebase Auth** as the Flutter app. To protect admin routes, we verify the Firebase ID token and check for a custom `admin` claim.

```javascript
// backend/src/middleware/authMiddleware.js
const admin = require("../config/firebase");

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing token" });
  }
  const token = authHeader.split(" ")[1];
  try {
    const decoded = await admin.auth().verifyIdToken(token);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
};

// backend/src/middleware/adminMiddleware.js
const adminMiddleware = (req, res, next) => {
  if (!req.user?.admin) {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
};

module.exports = { authMiddleware, adminMiddleware };
```

### 2.3 Set Admin Custom Claim (one-time script)

```javascript
// scripts/setAdminClaim.js  — run once per admin user
const admin = require("../backend/src/config/firebase");

async function setAdminClaim(uid) {
  await admin.auth().setCustomUserClaims(uid, { admin: true });
  console.log(`Admin claim set for UID: ${uid}`);
}

// Replace with the admin user's Firebase UID
setAdminClaim("PASTE_ADMIN_UID_HERE");
```

Run: `node scripts/setAdminClaim.js`

### 2.4 MongoDB Schemas

```javascript
// backend/src/models/Route.js
const mongoose = require("mongoose");

const routeSchema = new mongoose.Schema({
  busName:     { type: String, required: true, trim: true },
  busNameBn:   { type: String, default: "" },
  stops:       { type: [String], required: true },
  startPoint:  { type: String },
  endPoint:    { type: String },
  isApproved:  { type: Boolean, default: true },
  createdBy:   { type: String, default: "admin" },   // uid or "admin"
  firestoreId: { type: String },                     // Firestore doc ID (kept in sync)
}, { timestamps: true });

// Auto-set start/end from stops
routeSchema.pre("save", function (next) {
  if (this.stops.length > 0) {
    this.startPoint = this.stops[0];
    this.endPoint   = this.stops[this.stops.length - 1];
  }
  next();
});

module.exports = mongoose.model("Route", routeSchema);
```

```javascript
// backend/src/models/PendingRoute.js
const mongoose = require("mongoose");

const pendingRouteSchema = new mongoose.Schema({
  busName:       { type: String, required: true },
  stops:         { type: [String], required: true },
  startPoint:    String,
  endPoint:      String,
  status:        { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  submittedBy:   { type: String, required: true },   // Firebase UID
  submittedAt:   { type: Date, default: Date.now },
  reviewedBy:    { type: String },
  reviewedAt:    { type: Date },
  reviewNote:    { type: String },
  firestoreId:   { type: String },                   // Firestore pending_routes doc ID
}, { timestamps: true });

module.exports = mongoose.model("PendingRoute", pendingRouteSchema);
```

### 2.5 Route Controller (CRUD + Firestore Sync)

```javascript
// backend/src/controllers/routeController.js
const Route = require("../models/Route");
const admin = require("../config/firebase");
const db = admin.firestore();

// GET all approved routes with pagination
exports.getRoutes = async (req, res) => {
  const { page = 1, limit = 20, search = "" } = req.query;
  const query = search
    ? { busName: { $regex: search, $options: "i" }, isApproved: true }
    : { isApproved: true };

  const [routes, total] = await Promise.all([
    Route.find(query).skip((page - 1) * limit).limit(Number(limit)).sort({ busName: 1 }),
    Route.countDocuments(query),
  ]);

  res.json({ routes, total, page: Number(page), pages: Math.ceil(total / limit) });
};

// POST create route (syncs to Firestore)
exports.createRoute = async (req, res) => {
  const { busName, stops } = req.body;
  const route = await Route.create({ busName, stops, createdBy: req.user.uid });

  // Sync to Firestore
  const ref = db.collection("routes").doc();
  await ref.set({
    busName, stops,
    startPoint: stops[0],
    endPoint: stops[stops.length - 1],
    isApproved: true,
    createdBy: "admin",
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });
  route.firestoreId = ref.id;
  await route.save();

  res.status(201).json(route);
};

// PUT update route (syncs to Firestore)
exports.updateRoute = async (req, res) => {
  const route = await Route.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!route) return res.status(404).json({ error: "Not found" });

  if (route.firestoreId) {
    await db.collection("routes").doc(route.firestoreId).update({
      busName: route.busName,
      stops: route.stops,
      startPoint: route.stops[0],
      endPoint: route.stops[route.stops.length - 1],
    });
  }
  res.json(route);
};

// DELETE route (syncs to Firestore)
exports.deleteRoute = async (req, res) => {
  const route = await Route.findByIdAndDelete(req.params.id);
  if (!route) return res.status(404).json({ error: "Not found" });

  if (route.firestoreId) {
    await db.collection("routes").doc(route.firestoreId).delete();
  }
  res.json({ message: "Deleted" });
};
```

### 2.6 Pending Route Controller

```javascript
// backend/src/controllers/pendingController.js
const PendingRoute = require("../models/PendingRoute");
const Route = require("../models/Route");
const admin = require("../config/firebase");
const db = admin.firestore();

// GET pending queue
exports.getPending = async (req, res) => {
  const { status = "pending" } = req.query;
  const pending = await PendingRoute.find({ status }).sort({ submittedAt: -1 });
  res.json(pending);
};

// POST approve — moves pending → approved routes
exports.approve = async (req, res) => {
  const pending = await PendingRoute.findById(req.params.id);
  if (!pending) return res.status(404).json({ error: "Not found" });

  // Create approved route in MongoDB
  const route = await Route.create({
    busName: pending.busName,
    stops: pending.stops,
    createdBy: pending.submittedBy,
  });

  // Sync to Firestore: move pending_routes → routes
  const routeRef = db.collection("routes").doc();
  await routeRef.set({
    busName: pending.busName,
    stops: pending.stops,
    startPoint: pending.stops[0],
    endPoint: pending.stops[pending.stops.length - 1],
    isApproved: true,
    createdBy: pending.submittedBy,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  // Update pending status in Firestore
  if (pending.firestoreId) {
    await db.collection("pending_routes").doc(pending.firestoreId).update({
      status: "approved",
    });
  }

  // Update MongoDB pending status
  pending.status = "approved";
  pending.reviewedBy = req.user.uid;
  pending.reviewedAt = new Date();
  await pending.save();

  route.firestoreId = routeRef.id;
  await route.save();

  res.json({ message: "Approved", route });
};

// POST reject
exports.reject = async (req, res) => {
  const { note = "" } = req.body;
  const pending = await PendingRoute.findByIdAndUpdate(
    req.params.id,
    { status: "rejected", reviewedBy: req.user.uid, reviewedAt: new Date(), reviewNote: note },
    { new: true }
  );
  if (!pending) return res.status(404).json({ error: "Not found" });

  if (pending.firestoreId) {
    await db.collection("pending_routes").doc(pending.firestoreId).update({
      status: "rejected",
    });
  }
  res.json({ message: "Rejected", pending });
};
```

### 2.7 Express App

```javascript
// backend/src/app.js
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const { authMiddleware, adminMiddleware } = require("./middleware/authMiddleware");

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json());

// Connect MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log("MongoDB connected"))
  .catch(console.error);

// Routes
const protect = [authMiddleware, adminMiddleware];
app.use("/api/routes",  protect, require("./routes/routeRoutes"));
app.use("/api/pending", protect, require("./routes/pendingRoutes"));
app.use("/api/users",   protect, require("./routes/userRoutes"));

// Health check (public)
app.get("/api/health", (req, res) => res.json({ status: "ok" }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
```

---

## 3. Frontend — React

### 3.1 Firebase Client Auth

```javascript
// frontend/src/config/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
```

### 3.2 Axios Interceptor — Auto-attach Firebase Token

```javascript
// frontend/src/api/axiosInstance.js
import axios from "axios";
import { auth } from "../config/firebase";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });

api.interceptors.request.use(async (config) => {
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
```

### 3.3 Login Page

```jsx
// frontend/src/pages/LoginPage.jsx
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../config/firebase";
import { motion } from "framer-motion";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const token = await cred.user.getIdTokenResult();
      if (!token.claims.admin) {
        await auth.signOut();
        setError("Access denied. Admin accounts only.");
      }
    } catch {
      setError("Invalid credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-bg">
      <motion.div
        className="glass-card login-card"
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        <div className="logo-area">
          <span className="logo-icon">🚌</span>
          <h1>Bus Admin</h1>
          <p>Dhaka Bus Route Management</p>
        </div>
        <form onSubmit={handleLogin}>
          <input type="email" placeholder="Admin Email"
            value={email} onChange={e => setEmail(e.target.value)} />
          <input type="password" placeholder="Password"
            value={password} onChange={e => setPassword(e.target.value)} />
          {error && <p className="error-msg">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? <span className="spinner" /> : "Sign In"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
```

### 3.4 Dashboard Overview Page

```jsx
// frontend/src/pages/DashboardPage.jsx
// Stats cards + recent activity
const statsConfig = [
  { label: "Total Routes",   key: "totalRoutes",   icon: "🚌", color: "#00D4AA" },
  { label: "Pending Review", key: "pending",        icon: "⏳", color: "#F59E0B" },
  { label: "Approved Today", key: "approvedToday",  icon: "✅", color: "#6C63FF" },
  { label: "Total Users",    key: "totalUsers",     icon: "👤", color: "#EF4444" },
];
```

### 3.5 Routes Management Page

Full data table with:
- Search + filter
- Inline edit via modal
- Delete with confirmation dialog
- Add new route (with dynamic stop inputs)

### 3.6 Pending Queue Page

Two-panel layout: list on left, detail preview on right.

```jsx
// frontend/src/pages/PendingPage.jsx (structure)
<div className="pending-layout">
  <div className="pending-list">
    {pendingRoutes.map(p => (
      <PendingCard key={p._id} route={p} onSelect={setSelected} selected={selected?._id === p._id} />
    ))}
  </div>
  <div className="pending-detail glass-card">
    {selected ? (
      <>
        <StopTimeline stops={selected.stops} />
        <div className="action-row">
          <button className="btn-approve" onClick={() => handleApprove(selected._id)}>
            ✅ Approve
          </button>
          <button className="btn-reject" onClick={() => setRejectModal(true)}>
            ❌ Reject
          </button>
        </div>
      </>
    ) : <EmptyState message="Select a submission to review" />}
  </div>
</div>
```

---

## 4. Screen-by-Screen Design Guide

### Color Palette (CSS Variables)

```css
/* frontend/src/styles/variables.css */
:root {
  --bg-primary:     #0A0D1A;   /* deep navy — main background */
  --bg-surface:     #141828;   /* card / sidebar background */
  --bg-elevated:    #1E2440;   /* hover, elevated card */
  --accent-teal:    #00D4AA;   /* primary action, active nav */
  --accent-purple:  #6C63FF;   /* secondary, charts */
  --accent-amber:   #F59E0B;   /* pending badge */
  --accent-red:     #EF4444;   /* danger, reject */
  --text-primary:   #E8EAF0;
  --text-secondary: #9EA3B8;
  --border:         rgba(255,255,255,0.08);
  --glass-bg:       rgba(255,255,255,0.05);
  --glass-border:   rgba(255,255,255,0.12);
  --shadow:         0 8px 32px rgba(0,0,0,0.4);
}
```

### Glass Card Component

```jsx
// frontend/src/components/ui/GlassCard.jsx
export default function GlassCard({ children, className = "", style = {} }) {
  return (
    <div
      className={`glass-card ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}
```

```css
.glass-card {
  background: var(--glass-bg);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid var(--glass-border);
  border-radius: 16px;
  box-shadow: var(--shadow);
}
```

### Sidebar Layout

```
┌──────────────────────────────────────────────┐
│  🚌 Bus Admin          [sidebar 240px wide]  │
│  ─────────────────                           │
│  ● Dashboard                                 │
│  ○ Routes              [main content area]   │
│  ○ Pending (3)         [page renders here]   │
│  ○ Users                                     │
│  ─────────────────                           │
│  ○ Settings                                  │
│  ○ Logout                                    │
└──────────────────────────────────────────────┘
```

Active nav item gets a teal left border + subtle background highlight with a `motion.div` layout animation.

### Stats Card Design

```
┌──────────────────────┐
│  🚌                  │
│  187                 │  ← animated count-up on load
│  Total Routes        │
│  ↑ +2 this week      │  ← trend indicator
└──────────────────────┘
```

### Data Table Design

- Sticky header on scroll
- Row hover: subtle `bg-elevated` highlight
- Action buttons revealed on hover (edit ✏️, delete 🗑️)
- Pagination with page count
- Search debounced 300ms

### Pending Page — Stop Timeline Preview

```
  ● Gabtoli             [START]
  │
  ○ Technical
  │
  ○ Ansar Camp
  │         ← animated line draws downward
  ○ Mirpur 1
  │
  ● Demra Staff Quarter [END]
```

The timeline SVG line draws from top to bottom using CSS `stroke-dashoffset` animation on component mount.

---

## 5. Animation Catalogue

| Animation | Library | Component |
|-----------|---------|-----------|
| Page enter/exit | `framer-motion` | All pages — fade + slide up |
| Sidebar nav active | `framer-motion layoutId` | Sliding active indicator |
| Stats count-up | `react-countup` | Dashboard stats cards |
| Table row enter | `framer-motion` stagger | Routes & pending lists |
| Timeline draw | CSS `stroke-dashoffset` | Stop timeline on detail |
| Approve/reject card exit | `AnimatePresence` | Pending card flies out |
| Modal open/close | `framer-motion` scale | Edit route modal |
| Toast notification | `react-hot-toast` | Success/error feedback |
| Loading skeleton | `react-loading-skeleton` | Table + cards while fetching |
| Button press | CSS `scale(0.97)` transition | All action buttons |

### Page Transition Wrapper

```jsx
// frontend/src/components/layout/PageWrapper.jsx
import { motion } from "framer-motion";

const variants = {
  initial:  { opacity: 0, y: 16 },
  animate:  { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
  exit:     { opacity: 0, y: -8, transition: { duration: 0.2 } },
};

export default function PageWrapper({ children }) {
  return (
    <motion.div variants={variants} initial="initial" animate="animate" exit="exit">
      {children}
    </motion.div>
  );
}
```

### Pending Card Dismiss Animation

```jsx
// When approved or rejected, card flies out
<AnimatePresence>
  {pendingRoutes.map(p => (
    <motion.div
      key={p._id}
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 80, transition: { duration: 0.25 } }}
    >
      <PendingCard route={p} />
    </motion.div>
  ))}
</AnimatePresence>
```

---

## 6. Firebase Connection Steps

### Step 1 — Get Firebase Config for Web

1. Firebase Console → **Project Settings** → **Your apps** → **Add app** → Web
2. Register app name: `dhaka-bus-admin`
3. Copy the `firebaseConfig` object
4. Paste into `frontend/.env`:

```env
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=dhaka-bus-finder.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=dhaka-bus-finder
VITE_FIREBASE_STORAGE_BUCKET=dhaka-bus-finder.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:123:web:abc
```

### Step 2 — Get Service Account Key for Backend

1. Firebase Console → **Project Settings** → **Service accounts**
2. Click **Generate new private key** → download `serviceAccountKey.json`
3. Place at `backend/serviceAccountKey.json`
4. **Add to `.gitignore` immediately** — never commit this file

```
# backend/.gitignore
serviceAccountKey.json
.env
node_modules/
```

### Step 3 — Connect MongoDB Atlas

1. Go to [cloud.mongodb.com](https://cloud.mongodb.com)
2. Create a free M0 cluster → name it `dhaka-bus-cluster`
3. **Database Access** → Add user: `dhaka_admin` with a strong password
4. **Network Access** → Add IP `0.0.0.0/0` (allow all, for development)
5. **Connect** → **Drivers** → Copy connection string
6. Add to `backend/.env`:

```env
MONGODB_URI=mongodb+srv://dhaka_admin:PASSWORD@dhaka-bus-cluster.xxxxx.mongodb.net/dhaka_bus?retryWrites=true&w=majority
PORT=5000
FRONTEND_URL=http://localhost:5173
```

### Step 4 — Set Admin Custom Claim

1. Sign up a user in the Flutter app (or Firebase Console → Authentication → Add user)
2. Copy their UID from Firebase Console → Authentication → Users
3. Run the claim script:

```bash
cd backend
node scripts/setAdminClaim.js
# (edit the script to paste the UID first)
```

4. That user can now log into the admin dashboard and all `/api/*` routes will be accessible.

### Step 5 — Install & Run

```bash
# Backend
cd backend
npm install
node src/app.js
# → Server running on port 5000

# Frontend (new terminal)
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

### Step 6 — Verify Firebase ↔ MongoDB Sync

The backend uses **both** simultaneously:
- **MongoDB** stores the authoritative data for the admin dashboard (fast queries, pagination, audit logs)
- **Firestore** is the read source for the Flutter app

Every write from the admin dashboard (create/update/delete/approve) propagates to Firestore via the Firebase Admin SDK in the controllers. This keeps both databases in sync automatically.

```
Admin Dashboard (React)
       ↓  API call with Firebase ID token
Express Backend
       ↓ verify token (Firebase Admin)
       ├──→ MongoDB  (write/update)
       └──→ Firestore (write/update sync)
                        ↑
              Flutter App reads from here
```

---

## 7. Environment Variables

### backend/.env

```env
# MongoDB
MONGODB_URI=mongodb+srv://USER:PASS@cluster.mongodb.net/dhaka_bus

# Server
PORT=5000
NODE_ENV=development

# CORS
FRONTEND_URL=http://localhost:5173
```

### frontend/.env

```env
# Firebase (from Firebase Console → Project Settings → Web app)
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=

# Backend API
VITE_API_URL=http://localhost:5000/api
```

---

## 8. Package Lists

### backend/package.json (key dependencies)

```json
{
  "dependencies": {
    "express": "^4.19.2",
    "mongoose": "^8.5.1",
    "firebase-admin": "^12.3.1",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "helmet": "^7.1.0",
    "express-rate-limit": "^7.3.1",
    "morgan": "^1.10.0"
  },
  "devDependencies": {
    "nodemon": "^3.1.4"
  }
}
```

### frontend/package.json (key dependencies)

```json
{
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.1",
    "firebase": "^10.13.1",
    "axios": "^1.7.4",
    "framer-motion": "^11.3.21",
    "@reduxjs/toolkit": "^2.2.7",
    "react-redux": "^9.1.2",
    "react-hot-toast": "^2.4.1",
    "react-countup": "^6.5.3",
    "react-loading-skeleton": "^3.4.0",
    "react-hook-form": "^7.52.2",
    "recharts": "^2.12.7"
  },
  "devDependencies": {
    "vite": "^5.4.1",
    "@vitejs/plugin-react": "^4.3.1"
  }
}
```

---

## 9. Deployment

### Backend — Railway / Render

1. Push `backend/` to a GitHub repo
2. Connect to [Railway](https://railway.app) or [Render](https://render.com)
3. Add environment variables from `backend/.env` in the dashboard
4. Upload `serviceAccountKey.json` as a file secret (Railway) or use env var with base64-encoded JSON (Render)
5. Set start command: `node src/app.js`

**Using base64 service account (safer for cloud):**
```bash
# Encode locally
base64 -i serviceAccountKey.json | pbcopy

# In backend, replace file import with:
const serviceAccount = JSON.parse(
  Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64, "base64").toString()
);
```

### Frontend — Vercel

1. Push `frontend/` to GitHub
2. Connect to [Vercel](https://vercel.com) → **New Project**
3. Framework: **Vite**
4. Add all `VITE_*` environment variables in Vercel dashboard
5. Set `VITE_API_URL` to your deployed backend URL
6. Deploy

---

## Key Implementation Notes

- **No duplicate Firebase project** — The admin dashboard uses the exact same Firebase project as the Flutter app. Admin auth is enforced via custom claims, not a separate Auth instance.
- **MongoDB is the admin source of truth** — Firestore is the mobile read layer. All writes go through the Express backend which syncs both.
- **Bidirectional routes** — The dashboard displays both directions when previewing a route. Stops are always stored forward (start → end); the return journey is derived by reversing the array, same as the Flutter app.
- **Optimistic UI** — Approve/reject actions update the UI immediately (remove from pending list) and roll back if the API call fails, using Redux state + Framer Motion exit animations.
- **Security** — The `serviceAccountKey.json` must never be committed to git. All admin API routes require a valid Firebase ID token with the `admin: true` custom claim.
