# UzhavanHub — Complete Smart Agriculture Ecosystem

> **One Platform. Every Farming Need.**

Evolved from **FarmDirect** (original single-file app preserved untouched in [`index.html`](./index.html) and [`legacy/farm-direct/`](./legacy/farm-direct/)), **UzhavanHub** is a full-stack, role-based agricultural ecosystem built with **React + TypeScript + Vite + Tailwind CSS + Recharts** on the frontend and **Node.js + Express + MongoDB (Mongoose) / persistent SQLite** on the backend.

---

## Architecture & Honesty Guarantees

| Integration | Default Behavior | Live Configuration |
|---|---|---|
| **Database** | Built-in persistent SQLite store (`server/data/uzhavanhub.sqlite`, powered by Node 24 `node:sqlite`) — zero setup required | Set `MONGODB_URI` in `server/.env` to connect to MongoDB Atlas / local `mongod` (Mongoose schemas in `server/src/models/mongooseSchemas.js`) |
| **Payments** | **Demo Payment Mode** (COD / Demo UPI / Demo Card — clearly labelled; no real money charged) | Replace checkout handler when integrating Razorpay / Stripe |
| **AI Crop Disease Detection** | **LABELED DEMO MODE** returning structured educational reference guidance (never random or falsely claimed AI results) | Set `GEMINI_API_KEY` in `server/.env` for live Gemini 1.5 Flash Vision analysis |
| **Weather & Alerts** | Live **Open-Meteo** API when internet reachable; clearly labelled offline sample fallback otherwise | Optionally set `OPENWEATHER_API_KEY` in `server/.env` |
| **Market Prices** | **Sample Reference Dataset** explicitly labelled with source & date | Set `DATA_GOV_API_KEY` (Agmarknet `data.gov.in`) in `server/.env` |
| **Voice Assistant** | Browser Web Speech API (`en-IN`, extensible for Tamil `ta-IN` in v2) | Type-to-command fallback always available |
| **Government Schemes** | Links strictly to official portals (`pmkisan.gov.in`, `pmfby.gov.in`, `soilhealth.dac.gov.in`, `enam.gov.in`, `tnagrisnet.tn.gov.in`, `myscheme.gov.in`) | Always verify latest deadlines on the official portal |

---

## Quick Start

### 1. Prerequisites
- **Node.js 22+** (verified with **Node v24.21.0**)
- Optional: MongoDB (`MONGODB_URI`)

### 2. Install Dependencies
```bash
npm run install:all
```

### 3. Configure Environment (optional — `.env` already created for local dev)
- Backend: copy `server/.env.example` → `server/.env`
- Frontend: copy `client/.env.example` → `client/.env`

### 4. Start Backend & Frontend (two terminals)
```bash
# Terminal 1 — REST API (http://localhost:5000)
npm run dev:server

# Terminal 2 — React Web App (http://localhost:5173)
npm run dev:client
```

### 5. Build Frontend for Production
```bash
npm run build
```

---

## Seeded Demo Accounts

| Role | Email | Password |
|---|---|---|
| Farmer | `farmer@uzhavanhub.in` | `Demo@1234` |
| Customer | `customer@uzhavanhub.in` | `Demo@1234` |
| Equipment Owner | `owner@uzhavanhub.in` | `Demo@1234` |
| Community Gardener | `gardener@uzhavanhub.in` | `Demo@1234` |
| Admin | `admin@uzhavanhub.in` | `Admin@Uzhavan2026` (set via `ADMIN_PASSWORD` in `server/.env`) |

> Passwords are hashed using **bcryptjs**. Authentication uses signed **JWT Bearer tokens** with backend **RBAC** enforcement. Self-registration cannot assign the `admin` role.

---

## Folder Structure

```
farm_direct/
├── index.html                  # Original FarmDirect app (preserved unchanged)
├── legacy/farm-direct/         # Exact backup of original index.html & README.md
├── DEVELOPMENT_PROGRESS.md     # Phase-by-phase build log
├── package.json                # Convenience root scripts
├── server/
│   ├── src/
│   │   ├── config/             # env.js, dual-mode database.js, seed.js
│   │   ├── models/             # mongooseSchemas.js (MongoDB schemas & indexes)
│   │   ├── middleware/         # auth.js (JWT/RBAC), upload.js (multer), errorHandler.js (zod)
│   │   ├── routes/             # auth, upload, products, orders, equipment, gardens, seeds, ai, smart, community
│   │   └── server.js
│   └── .env.example
└── client/
    ├── public/                 # PWA manifest.webmanifest, icon.svg, sw.js
    └── src/
        ├── components/         # Navbar, Footer, OrderTracker, VoiceAssistant, ImageUploader, UI
        ├── context/            # AuthContext, CartContext, ToastContext
        ├── lib/                # api.ts (axios client, helpers)
        ├── pages/              # Landing, Auth, Marketplace, Cart, Equipment, Garden, Seeds, AI, Weather, Prices, Calendar, Soil, Forum/Schemes, Info, Dashboard/Admin
        └── App.tsx
```

---

## Original Attribution
Inspired by and evolved from **FarmDirect** by **Rithika** (Sri Shakthi Institute of Engineering and Technology, Coimbatore — `@rithikarvrs`).
