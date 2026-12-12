<div align="center">

# 🌍 SmartTrip Planner

### AI-Powered Sustainable Travel Planning Platform

*A full-stack travel planning application that leverages Google Gemini AI to generate personalized, eco-friendly travel itineraries — featuring interactive maps, live weather, simulated payment checkout, and a dynamic analytics dashboard.*

[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-Vercel-00C853?style=for-the-badge&logo=vercel)](https://smart-trip-planner-gkf3.vercel.app)
[![API](https://img.shields.io/badge/📡_Live_API-Render-4351E8?style=for-the-badge&logo=render)](https://smarttrip-api.onrender.com/docs)

</div>

---

## 📸 Screenshots

| Home Page | Eco Destinations |
|:---------:|:----------------:|
| ![Home Page](docs/ss_homepage.png) | ![Destinations](docs/ss_destinations.png) |

| Login & Authentication | API Documentation (Swagger) |
|:----------------------:|:---------------------------:|
| ![Login](docs/ss_login.png) | ![API Docs](docs/ss_api_docs.png) |

---

## ✨ Features

### 🔐 Authentication & Security
- **JWT-based Auth** — Secure registration/login with bcrypt password hashing
- **Google OAuth 2.0** — One-tap Google Sign-In via Google Identity Services
- **Protected Routes** — Authenticated access to Dashboard, AI Planner, and Destinations
- **Rate Limiting** — 5 req/min on auth endpoints, 10 req/min on AI endpoints

### 🤖 AI-Powered Trip Planning
- **Google Gemini AI** — Generates detailed, day-wise travel itineraries with activities, food, accommodations, and budget breakdown
- **Multi-Tier Fallback** — Cascading AI strategy: Gemini → Ollama (local dev only) → HuggingFace → Offline Template (so itinerary generation remains available even if an API fails)
- **Eco-Score Calculation** — Every itinerary includes sustainability scoring based on transport, accommodation, and activity choices
- **Personalization** — Adapts to travel style (Adventure, Cultural, Relaxation, Family, Balanced), budget, and preferences

### 📊 Dynamic Dashboard
- **Trip Management** — Full CRUD: Create, View, Edit, Delete trips with real-time database persistence
- **Analytics Charts** — Interactive Recharts graphs showing monthly trip activity and eco-scores
- **Sustainability Tracking** — CO₂ savings calculation, eco-score averages, sustainability pie chart breakdown
- **Search & Filter** — Real-time search across trips by destination or tags

### 🗺️ Real-Time Integrations
- **Live Weather** — Current temperature + 5-day forecast with automated packing suggestions (Open-Meteo API)
- **Interactive Maps** — Leaflet/OpenStreetMap with clustered daily route polylines, Haversine stop-to-stop distances/travel times, and Overpass API spatial queries for nearby facilities
- **Real Verified Carbon Calculator** — Deterministic CO₂ comparison across Flight, Car, Bus, and Train with visible passenger-km formula and carbon budget
- **Nearby Places Finder** — Search restaurants, hospitals, ATMs, fuel stations with 1-click Google Maps navigation
- **Dynamic Photos** — Destination-specific images from Wikimedia Commons / Wikipedia API and curated India landmarks

### 💳 Booking & Payment
- **Multi-Step Demo Checkout** — Simulated UPI/GPay, Credit/Debit Cards, Net Banking payment options (clearly marked as demo)
- **Server-Validated Promo Codes** — `SMARTTRIP10` (10% off), `WELCOME10` (10% off), `FIRSTTRIP` (₹1,500 off orders ≥ ₹10,000), and `MONSOON20` (20% off) via `POST /api/trips/validate-promo`
- **Booking Receipts** — Instant receipt generation with booking reference, traveler details, and payment summary

### 📱 UI/UX
- **Fully Responsive** — Works seamlessly on mobile, tablet, and desktop
- **Dark/Light Theme** — System-aware theme toggle with smooth transitions
- **Micro-Animations** — Hover effects, loading states, page transitions throughout
- **Component Library** — Custom-built UI kit (Button, Input, Modal, Toast, Loader)
- **Error Handling** — Error Boundary, toast notifications, empty states, and 404 page

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 18, Vite, Tailwind CSS | Single Page Application, responsive UI |
| **Backend** | Python 3.11, FastAPI, Uvicorn | Async REST APIs, auth, rate limiting |
| **AI Engine** | Google Gemini API (`gemini-flash-latest` / `gemini-3.8-flash` / `gemini-2.5-flash` + v1beta discovery) | Structured itinerary generation |
| **Database** | PostgreSQL (Supabase) / SQLite fallback | Relational persistence for users, trips, activity logs |
| **Maps & GIS** | Leaflet, OpenStreetMap, Overpass API | Geocoding, spatial queries, interactive map rendering |
| **Weather** | Open-Meteo API | Real-time forecasts (no API key needed) |
| **Media** | Wikimedia Commons / Wikipedia API | Dynamic destination-specific photos |
| **Auth** | JWT (python-jose), bcrypt, Google OAuth 2.0 | Secure token-based authentication |
| **Charts** | Recharts | Dashboard analytics & sustainability visualizations |
| **Deployment** | Vercel (Frontend), Render (Backend) | Production cloud hosting with CI/CD |

---

## 📁 Architecture & Folder Structure

```
SmartTrip-Planner/
├── frontend/                          # React + Vite SPA
│   ├── src/
│   │   ├── components/                # Reusable UI components
│   │   │   ├── ui/                    # Design system (Button, Input, Modal, Toast, Loader)
│   │   │   ├── Navbar.jsx             # Navigation bar with auth state
│   │   │   ├── Footer.jsx             # Site footer with links
│   │   │   ├── BookingModal.jsx        # Multi-step payment checkout
│   │   │   ├── NewTripModal.jsx        # Quick trip creation form
│   │   │   ├── EditTripModal.jsx       # Edit existing trip
│   │   │   ├── TripDetailsModal.jsx    # Detailed trip view with images
│   │   │   ├── ConfirmDialog.jsx       # Delete confirmation dialog
│   │   │   ├── NearbyPlaces.jsx        # Map + facility finder (Overpass API)
│   │   │   ├── WeatherWidget.jsx       # Live weather + packing tips
│   │   │   ├── LocationImageGallery.jsx # Dynamic destination photos
│   │   │   ├── ShareTripModal.jsx      # WhatsApp & link sharing
│   │   │   ├── ServiceHub.jsx          # MakeMyTrip-style search tabs
│   │   │   ├── Hero.jsx               # Landing page hero section
│   │   │   ├── OffersBanner.jsx        # Promotional discount banners
│   │   │   ├── ProtectedRoute.jsx      # Auth guard wrapper
│   │   │   └── ErrorBoundary.jsx       # React error boundary
│   │   ├── pages/                     # Route-level page components
│   │   │   ├── Home.jsx               # Landing page
│   │   │   ├── Login.jsx              # Auth (login/register/Google OAuth)
│   │   │   ├── Dashboard.jsx          # Trip management & analytics
│   │   │   ├── PlanTrip.jsx           # AI itinerary generator
│   │   │   ├── Destinations.jsx       # Destination catalog
│   │   │   ├── About.jsx             # About page with tech stack
│   │   │   ├── Showcase.jsx          # UI component showcase
│   │   │   └── NotFound.jsx          # 404 error page
│   │   ├── context/                   # React Context providers
│   │   │   ├── AuthContext.jsx        # Authentication state management
│   │   │   └── ThemeContext.jsx       # Dark/Light theme management
│   │   ├── services/                  # API & data services
│   │   │   ├── api.js                # Centralized HTTP client with JWT
│   │   │   └── destinationImages.js  # Destination photo & description service
│   │   ├── App.jsx                   # Root component with routing
│   │   ├── main.jsx                  # Entry point with providers
│   │   └── index.css                 # Global styles & Tailwind config
│   ├── package.json
│   └── vite.config.js
│
├── backend/                           # FastAPI Python Backend
│   ├── routes/                        # API route handlers
│   │   ├── auth_routes.py            # POST /register, /login, /google, GET /me
│   │   ├── trip_routes.py            # CRUD: GET/POST/PUT/DELETE /trips
│   │   ├── dashboard_routes.py       # GET /dashboard/stats, /dashboard/activity
│   │   └── ai_routes.py             # POST /ai/generate-itinerary
│   ├── models/                        # Pydantic request/response schemas
│   │   ├── user.py                   # UserCreate, UserLogin, Token, GoogleLoginRequest
│   │   ├── trip.py                   # TripCreate, TripUpdate, TripResponse
│   │   └── stats.py                  # DashboardStats, DashboardActivity
│   ├── database/                      # Database layer
│   │   ├── connection.py             # SQLAlchemy engine + session factory
│   │   └── models.py                # ORM models (UserDB, TripDB, ActivityLogDB)
│   ├── auth/                          # Authentication utilities
│   │   └── utils.py                  # JWT creation/verification, bcrypt, Google OAuth
│   ├── services/                      # Business logic
│   │   ├── ai_service.py            # Multi-tier AI itinerary generation + hash cache
│   │   ├── eco_calculator.py        # Deterministic CO₂ & eco-score formulas
│   │   └── places_service.py        # OpenStreetMap Overpass & Haversine route builder
│   ├── tests/
│   │   └── test_smarttrip.py        # Automated pytest suite (6 unit tests)
│   ├── data/
│   │   └── store.py                 # Startup migrations & optional seeding
│   ├── middleware/
│   │   └── __init__.py               # SlowAPI rate limiter config
│   ├── server.py                      # FastAPI app entry point
│   ├── config.py                      # Environment variable configuration
│   └── requirements.txt              # Python dependencies
│
├── PROMPTS.md                         # AI prompt engineering documentation
├── render.yaml                        # Render deployment config
└── README.md                          # This file
```

---

## ⚙️ Setup Instructions (Run Locally)

### Prerequisites
- **Node.js** v18+ & npm v9+
- **Python** v3.10+ & pip

### 1. Clone the Repository

```bash
git clone https://github.com/Srishtiaideveloper/SmartTrip-Planner.git
cd SmartTrip-Planner
```

### 2. Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv

# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Edit .env and add your keys (see Environment Variables table below)

# Start the server
uvicorn server:app --reload --port 8000
```

API available at `http://localhost:8000` | Swagger UI at `http://localhost:8000/docs`

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env: set VITE_API_BASE_URL=http://localhost:8000

# Start development server
npm run dev
```

App available at `http://localhost:5173`

### Environment Variables

| Variable | Where | Description |
|----------|-------|-------------|
| `SECRET_KEY` | Backend `.env` | JWT signing key (64-char hex string) |
| `GEMINI_API_KEY` | Backend `.env` | Google Gemini API key from [AI Studio](https://aistudio.google.com) |
| `GOOGLE_CLIENT_ID` | Backend `.env` | Google OAuth Client ID |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Backend `.env` | PostgreSQL (Supabase) credentials |
| `FRONTEND_ORIGIN` | Backend `.env` | Frontend URL for CORS (e.g., `http://localhost:5173`) |
| `SEED_DEMO_DATA` | Backend `.env` | Optional (`true` to seed a demo account on empty DB; requires `DEMO_USER_PASSWORD`) |
| `DEMO_USER_PASSWORD` | Backend `.env` | Password used only if `SEED_DEMO_DATA=true` |
| `VITE_API_BASE_URL` | Frontend `.env` | Backend API URL (e.g., `http://localhost:8000`) |
| `VITE_GOOGLE_CLIENT_ID` | Frontend `.env` | Google OAuth Client ID |
| `VITE_ENABLE_DEMO_LOGIN` | Frontend `.env` | Optional (`true` to show demo auto-fill button on `/login`) |

---

## 🔗 API Documentation

**Interactive Swagger UI:** [https://smarttrip-api.onrender.com/docs](https://smarttrip-api.onrender.com/docs)

### Endpoints Summary

| # | Method | Endpoint | Auth | Description |
|---|--------|----------|------|-------------|
| 1 | `GET` | `/api/health` | No | Health check & system status |
| 2 | `POST` | `/api/auth/register` | No | Register new user account |
| 3 | `POST` | `/api/auth/login` | No | Login with email/password → JWT token |
| 4 | `POST` | `/api/auth/google` | No | Google OAuth login with ID token |
| 5 | `POST` | `/api/auth/logout` | Yes | Confirm authenticated logout |
| 6 | `GET` | `/api/auth/me` | Yes | Get current authenticated user profile |
| 7 | `GET` | `/api/trips` | Yes | List all trips for current user |
| 8 | `GET` | `/api/trips/{id}` | Yes | Get single trip by ID |
| 9 | `POST` | `/api/trips` | Yes | Create a new trip |
| 10 | `PUT` | `/api/trips/{id}` | Yes | Update an existing trip (including `notes`) |
| 11 | `DELETE` | `/api/trips/{id}` | Yes | Delete a trip |
| 12 | `GET` | `/api/trips/search?q=` | Yes | Search trips by keyword |
| 13 | `POST` | `/api/trips/validate-promo` | No | Server-side promo code validation |
| 14 | `POST` | `/api/ai/generate-itinerary` | Yes | Generate grounded AI itinerary + carbon analysis |
| 15 | `GET` | `/api/dashboard/stats` | Yes | Dashboard statistics (trips, eco-score, CO₂) |
| 16 | `GET` | `/api/dashboard/activity` | Yes | Monthly activity & sustainability chart data |

### Example: Generate AI Itinerary

**Request:**
```bash
curl -X POST https://smarttrip-api.onrender.com/api/ai/generate-itinerary \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "destination": "Manali",
    "duration": 5,
    "budget": 15000,
    "travel_style": "Adventure",
    "eco_focus": true,
    "preferences": "trekking, photography"
  }'
```

**Response (truncated):**
```json
{
  "success": true,
  "itinerary": {
    "destination": "Manali, Himachal Pradesh",
    "duration": "5 days",
    "eco_score": 92,
    "budget_summary": { "total": "₹14,500", "daily_avg": "₹2,900" },
    "days": [
      {
        "day": 1,
        "theme": "Arrival & Old Manali Exploration",
        "activities": [
          { "time": "Morning", "activity": "Arrive at Manali Bus Stand", "eco_tip": "Use state bus over private taxi" }
        ]
      }
    ],
    "highlights": ["Rohtang Pass Trek", "Solang Valley Paragliding", "Old Manali Cafes"],
    "tags": ["Mountains", "Adventure", "Snow"]
  },
  "ai_model": "Google Gemini (gemini-3.8-flash)"
}
```

---

## 🗄️ Database Schema

Uses **PostgreSQL (Supabase)** with **SQLAlchemy ORM**. Falls back to temporary local SQLite (`/tmp/smarttrip.db`) if PostgreSQL is unreachable (reported clearly on `/api/health`).

| Table | Description | Key Columns |
|-------|-------------|-------------|
| `users` | User accounts | `id`, `name`, `email`, `hashed_password`, `created_at` |
| `trips` | Travel plans | `id`, `destination`, `duration`, `budget`, `eco_score`, `status`, `tags`, `activities`, `user_id` (FK) |
| `activity_logs` | Legacy/optional log table | `id`, `month`, `trips`, `eco`, `user_id` (FK) *(Dashboard activity is computed live from `trips`)* |

---

## 🤖 AI Architecture — Multi-Tier Fallback

The AI engine uses a cascading fallback strategy so users receive an itinerary even if the primary cloud model hits quota limits:

```
User Request
    ↓
┌─────────────────────────────────┐
│  Tier 1: Google Gemini AI       │  ← Primary (gemini-flash-latest → gemini-3.8-flash → gemini-2.5-flash + v1beta discovery)
│  (3 active models tried)        │
└───────────┬─────────────────────┘
            ↓ (Quota/API error)
┌─────────────────────────────────┐
│  Tier 2: Ollama Local LLM      │  ← Local dev only (skipped on Render unless OLLAMA_URL is set)
└───────────┬─────────────────────┘
            ↓ (Unavailable)
┌─────────────────────────────────┐
│  Tier 3: HuggingFace API       │  ← Mistral-7B / Zephyr-7B
└───────────┬─────────────────────┘
            ↓ (Network failure)
┌─────────────────────────────────┐
│  Tier 4: Offline Template       │  ← Curated rule-based fallback
│  Engine                         │
└─────────────────────────────────┘
```

Each tier generates structured JSON with: day-wise itinerary, famous places, food recommendations, shopping spots, local travel tips, and budget breakdown.

---

## ⚠️ Known Limitations

| Limitation | Details |
|-----------|---------|
| **Render Cold Start** | Free-tier backend spins down after 15 min of inactivity. First request after idle takes ~30–60 seconds. |
| **Ephemeral SQLite Fallback** | If PostgreSQL credentials are misconfigured or unreachable, Render falls back to `/tmp/smarttrip.db`, which wipes on restart. Check `/api/health` to confirm `persistent_storage: true`. |
| **Ollama Local Only** | The Ollama fallback tier only works when running Ollama locally (or when `OLLAMA_URL` is configured) — it does not run on Render's free tier. |
| **Gemini API Rate Limits** | Free-tier has daily/per-minute quotas. App cascades through HuggingFace and template fallbacks if Gemini fails. |
| **Payment Gateway** | Simulated payment flow for demonstration purposes. No real transactions are processed. |
| **Booking System** | Trip booking updates status to "confirmed" with a reference ID — not connected to real hotel/transport APIs. |
| **Weather Data** | Uses Open-Meteo (free, no key). Coordinates are approximate for destination centers. |

---

## 🏗️ Deployment

### Frontend → Vercel
- **Framework:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:** `VITE_API_BASE_URL`, `VITE_GOOGLE_CLIENT_ID`

### Backend → Render
- **Runtime:** Python 3.11
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn server:app --host 0.0.0.0 --port $PORT`
- **Environment Variables:** See table above

---

## 🙏 Credits & Acknowledgements

| Resource | Usage |
|----------|-------|
| **Google Gemini AI** | Primary AI engine for itinerary generation |
| **Supabase** | PostgreSQL database hosting |
| **Vercel & Render** | Frontend & backend cloud deployment |
| **Tailwind CSS** | Utility-first CSS framework |
| **Recharts** | Dashboard analytics visualizations |
| **Leaflet & OpenStreetMap** | Interactive map rendering & geocoding |
| **Open-Meteo** | Free weather forecast API |
| **Wikimedia / Curated CDN** | Destination photography & landmark galleries |
| **Lucide Icons** | UI iconography |
| **TBI-GEU Internship** | Industry internship program guidance |

---

## 👩‍💻 Developer

**Srishti** 
---
