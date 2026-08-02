# 🌍 SmartTrip Planner

### AI-Powered Sustainable Travel & Itinerary Platform with Real-Time Maps, Weather & Media Integration

A production-grade, full-stack travel planning platform that leverages **Google Gemini AI** with multi-tier fallback reasoning to generate personalized, eco-friendly travel itineraries — featuring real-time maps, dynamic media, live weather forecasts, interactive payment checkout, and 1-click social sharing.

> **🔗 Live App:** [https://smart-trip-planner-psi.vercel.app](https://smart-trip-planner-psi.vercel.app)  
> **🔗 Live API:** [https://smarttrip-planner-api.onrender.com](https://smarttrip-planner-api.onrender.com)

---

## 🚀 Features

### Core Platform
* **User Authentication** — Secure JWT-based registration/login + Google OAuth 2.0 one-tap sign-in
* **AI-Powered Itinerary Generator** — Day-wise personalized travel plans with places, food, activities & budget breakdown
* **Personalized Dashboard** — Save trips, view analytics, manage itineraries with edit/delete/search
* **RESTful API Backend** — Full CRUD, JWT auth, rate limiting, dashboard analytics — all powered by FastAPI

### MakeMyTrip-Style Features
* **Multi-Service Search Hub** — Tabbed search for AI Trips, Stays, Flights, Cabs & Holiday Packages
* **Interactive Payment Gateway** — Multi-step checkout with UPI/GPay, Credit/Debit Cards, Net Banking + promo code discounts
* **Exclusive Offers & Discount Banners** — Promotional cards with coupon codes (`SMARTTRIP10`, `FIRSTTRIP`)
* **Verified Community Reviews** — Star ratings and traveler review cards on destination pages

### Real-Time Integrations
* **Live Weather Assistant** — Current temperature, 5-day forecast & automated packing suggestions (Open-Meteo API)
* **Dynamic Location Photos** — 3-4 genuine real-time images per destination (Wikipedia Commons + Unsplash)
* **Interactive GIS Map & Facility Search** — Leaflet OpenStreetMap with Google Maps toggle + Overpass API spatial queries
* **Nearby Facility Finder** — Search restaurants, cafes, hospitals, fuel, ATMs with 1-click Google Maps navigation
* **1-Click WhatsApp Sharing** — Send AI itineraries directly to WhatsApp or copy shareable link

---

## 🤖 AI Engine — Multi-Tier Fallback Architecture

The AI service uses a **cascading resilient fallback strategy** guaranteeing 100% response success:

```
User Request → Google Gemini AI (gemini-2.0-flash)
                    ↓ (Quota Limit / API Error)
               Ollama Local LLM (llama3/mistral)
                    ↓ (Unavailable)
               HuggingFace API (Mistral-7B)
                    ↓ (Network Failure)
               Offline Expert Template Engine ✅
```

Each tier generates **structured JSON** with itinerary, famous places, food recommendations, shopping spots, local tips, latitude/longitude coordinates, and budget breakdown.

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 18, Vite, Tailwind CSS | Single Page Application, responsive UI |
| **Backend** | Python 3.11, FastAPI, Uvicorn | Async REST APIs, auth, rate limiting |
| **AI & ML** | Google Gemini API, Ollama, HuggingFace | Structured itinerary generation |
| **Database** | PostgreSQL (Supabase) / SQLite | Relational persistence for users & trips |
| **Maps & GIS** | Leaflet, OpenStreetMap, Overpass API | Geocoding, spatial queries, map rendering |
| **Weather** | Open-Meteo API | Real-time forecasts, no API key needed |
| **Media** | Wikipedia Commons, Unsplash Source | Dynamic location-specific photos |
| **Auth** | JWT (python-jose), Google OAuth 2.0 | Secure token-based authentication |
| **Deployment** | Vercel (Frontend), Render (Backend) | Production cloud hosting |

---

## 📂 Project Structure

```
SmartTrip-Planner/
├── backend/
│   ├── config.py                    # Environment & database configuration
│   ├── database.py                  # SQLAlchemy engine & session
│   ├── models/                      # User, Trip, ActivityLog models
│   ├── routes/
│   │   ├── auth_routes.py           # Register, login, Google OAuth
│   │   ├── trip_routes.py           # CRUD operations for trips
│   │   ├── dashboard_routes.py      # Analytics & activity data
│   │   └── ai_routes.py            # AI itinerary generation endpoint
│   ├── services/
│   │   └── ai_service.py           # Multi-tier AI engine (Gemini/Ollama/HF/Template)
│   ├── server.py                    # FastAPI app entry point
│   ├── requirements.txt             # Python dependencies
│   ├── Procfile                     # Render/Railway start command
│   ├── .env.example                 # Environment variable template
│   └── seed.py                      # Database seed data
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx           # Navigation bar with theme toggle
│   │   │   ├── Hero.jsx             # Hero section with ServiceHub
│   │   │   ├── ServiceHub.jsx       # MakeMyTrip-style search tabs
│   │   │   ├── BookingModal.jsx     # Payment gateway checkout
│   │   │   ├── WeatherWidget.jsx    # Live weather & packing assistant
│   │   │   ├── NearbyPlaces.jsx     # Map + facility search engine
│   │   │   ├── LocationImageGallery.jsx  # Dynamic Wikipedia/Unsplash photos
│   │   │   ├── ShareTripModal.jsx   # WhatsApp & link sharing
│   │   │   └── OffersBanner.jsx     # Promo discount banners
│   │   ├── pages/
│   │   │   ├── Home.jsx             # Landing page
│   │   │   ├── Dashboard.jsx        # User trip management
│   │   │   ├── PlanTrip.jsx         # AI itinerary display
│   │   │   ├── Destinations.jsx     # Destination cards gallery
│   │   │   ├── Login.jsx            # Auth page
│   │   │   └── About.jsx            # About page
│   │   ├── services/
│   │   │   ├── api.js               # Centralized API client
│   │   │   └── destinationImages.js # Dynamic image service
│   │   └── context/
│   │       ├── AuthContext.jsx       # Authentication state
│   │       └── ThemeContext.jsx      # Dark/light theme
│   ├── vercel.json                  # Vercel SPA routing config
│   ├── .env.example                 # Frontend env template
│   └── package.json                 # Dependencies & scripts
├── render.yaml                      # Render deployment manifest
├── PROMPTS.md                       # AI prompt engineering docs
└── README.md
```

---

## ⚙️ Local Development Setup

### Prerequisites
- Node.js (v18+) & npm (v9+)
- Python (v3.10+) & pip

### Backend Setup

```bash
cd backend
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt

# Copy and configure environment variables
cp .env.example .env
# Edit .env with your credentials (DB, Gemini API key, Google OAuth ID)

# Start backend server (auto-creates tables + seeds data)
uvicorn server:app --reload --port 8000
```

API available at `http://localhost:8000` | Swagger UI at `http://localhost:8000/docs`

### Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
# Edit .env — set VITE_GOOGLE_CLIENT_ID (leave VITE_API_BASE_URL empty for local dev)

npm run dev
```

App available at `http://localhost:5173/`

> **Note:** The Vite dev server proxies `/api` requests to `http://localhost:8000` automatically.

---

## 🚀 Production Deployment

### Backend → Render

1. Go to [render.com](https://render.com) → **New Web Service** → Connect GitHub repo
2. **Root Directory:** `backend`
3. **Build Command:** `pip install -r requirements.txt`
4. **Start Command:** `uvicorn server:app --host 0.0.0.0 --port $PORT`
5. Add environment variables in Render dashboard:

| Variable | Value |
|----------|-------|
| `SECRET_KEY` | Generate a secure random 64-char hex string |
| `ALGORITHM` | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `1440` |
| `FRONTEND_ORIGIN` | `https://your-app.vercel.app` |
| `GOOGLE_CLIENT_ID` | Your Google OAuth client ID |
| `GEMINI_API_KEY` | Your Google Gemini API key |
| `DB_HOST` | Supabase host |
| `DB_PORT` | `5432` |
| `DB_NAME` | `postgres` |
| `DB_USER` | `postgres` |
| `DB_PASSWORD` | Your Supabase password |

### Frontend → Vercel

1. Go to [vercel.com](https://vercel.com) → **New Project** → Import GitHub repo
2. **Root Directory:** `frontend`
3. **Framework Preset:** Vite
4. **Build Command:** `npm run build`
5. **Output Directory:** `dist`
6. Add environment variables:

| Variable | Value |
|----------|-------|
| `VITE_GOOGLE_CLIENT_ID` | Your Google OAuth client ID |
| `VITE_API_BASE_URL` | `https://your-backend.onrender.com` |

### Post-Deployment

- Update `FRONTEND_ORIGIN` on Render to match your Vercel URL
- Add Vercel URL to **Google Cloud Console → OAuth → Authorized JavaScript Origins**

### Known Free-Tier Limitations

- **Render:** Free tier spins down after 15 minutes of inactivity. First request after idle takes ~30-60 seconds to wake up.
- **Supabase:** Free tier has connection limits. The app falls back to local SQLite if PostgreSQL is unavailable.
- **Gemini API:** Free tier has rate limits. The app cascades through Ollama → HuggingFace → Offline Template automatically.

---

## 🔗 API Endpoints

| # | Method | Endpoint | Auth | Description |
|---|--------|----------|------|-------------|
| 1 | `GET` | `/api/health` | No | Health check & system status |
| 2 | `POST` | `/api/auth/register` | No | Register new user |
| 3 | `POST` | `/api/auth/login` | No | Login → JWT token |
| 4 | `POST` | `/api/auth/google` | No | Google OAuth login |
| 5 | `GET` | `/api/auth/me` | Yes | Get current user profile |
| 6 | `GET` | `/api/trips` | Yes | List all user trips |
| 7 | `GET` | `/api/trips/{id}` | Yes | Get single trip details |
| 8 | `POST` | `/api/trips` | Yes | Create new trip |
| 9 | `PUT` | `/api/trips/{id}` | Yes | Update existing trip |
| 10 | `DELETE` | `/api/trips/{id}` | Yes | Delete trip |
| 11 | `GET` | `/api/trips/search?q=` | Yes | Search trips by keyword |
| 12 | `POST` | `/api/ai/generate-itinerary` | Yes | Generate AI itinerary |
| 13 | `GET` | `/api/dashboard/stats` | Yes | Dashboard analytics |
| 14 | `GET` | `/api/dashboard/activity` | Yes | Monthly activity chart data |

---

## 📊 Available Pages

| Page | Route | Description |
|------|-------|-------------|
| Home | `/` | Hero with ServiceHub, features, offers, testimonials |
| About | `/about` | Mission, values, tech stack, team |
| Destinations | `/destinations` | Destination cards with reviews & filters |
| Plan Trip | `/plan` | AI itinerary with weather, map, photos, sharing |
| Dashboard | `/dashboard` | Trip management, analytics, charts, eco-scores |
| Login | `/login` | Sign in / Sign up + Google OAuth |

---

## 🗄️ Database Schema

Uses **PostgreSQL (Supabase)** with **SQLAlchemy ORM** (auto-fallback to SQLite).

| Table | Description | Key Columns |
|-------|-------------|-------------|
| `users` | User accounts | id, name, email, hashed_password, provider, created_at |
| `trips` | Travel plans | id, destination, duration, budget, eco_score, status, user_id (FK) |
| `activity_logs` | Dashboard activity | id, month, trips, eco, user_id (FK) |

---

## 🎯 Project Goal

Simplify travel planning by providing intelligent, personalized, and sustainable travel recommendations while supporting eco-friendly tourism — combining the convenience of MakeMyTrip with the intelligence of AI.

---

## 👩‍💻 Developer

**Srishti Bisht** — B.Tech Computer Science & Engineering

---
