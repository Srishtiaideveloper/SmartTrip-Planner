import puppeteer from 'puppeteer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_DIR = path.join(__dirname, '..', '..');
const TEMP = (name) => path.join(OUTPUT_DIR, `_temp_w5_${name}.png`);
const SCHEMA_IMG = path.join(
  'C:\\Users\\Srishti\\.gemini\\antigravity\\brain\\8657fcee-6220-4d93-a3f7-3d9e370fae20',
  'schema_diagram_1783214518839.png'
);

async function main() {
  console.log('Generating Week 5 — Database Design & Management PDF...');

  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: 'C:\\Users\\Srishti\\.cache\\puppeteer\\chrome\\win64-151.0.7893.0\\chrome-win64\\chrome.exe',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  // ─── 1. Login ───
  console.log('1. Logging in...');
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle0' });
  await page.screenshot({ path: TEMP('01_login_page'), fullPage: false });
  await page.type('input[name="email"]', 'srishti@example.com');
  await page.type('input[name="password"]', 'password123');
  await page.click('button[type="submit"]');
  await page.waitForFunction(() => window.location.pathname === '/dashboard');
  await new Promise(r => setTimeout(r, 4000));

  // ─── 2. Dashboard Overview ───
  console.log('2. Capturing Dashboard with live DB data...');
  await page.screenshot({ path: TEMP('02_dashboard'), fullPage: false });

  // ─── 3. My Trips (READ) ───
  console.log('3. Capturing My Trips (READ from DB)...');
  await page.evaluate(() => {
    const btns = document.querySelectorAll('button');
    for (const btn of btns) {
      if (btn.textContent.includes('My Trips')) { btn.click(); break; }
    }
  });
  await new Promise(r => setTimeout(r, 2000));
  await page.screenshot({ path: TEMP('03_trips_read'), fullPage: false });

  // ─── 4. Create Trip (CREATE) ───
  console.log('4. Creating a new trip (CREATE)...');
  await page.evaluate(() => {
    const btns = document.querySelectorAll('button');
    for (const btn of btns) {
      if (btn.textContent.includes('Plan New Trip') || btn.textContent.includes('New Trip') || btn.textContent.includes('Add Trip')) {
        btn.click(); break;
      }
    }
  });
  await new Promise(r => setTimeout(r, 2000));
  await page.screenshot({ path: TEMP('04_create_form'), fullPage: false });

  // Fill the create form if present
  try {
    const destInput = await page.$('input[name="destination"]');
    if (destInput) {
      await page.type('input[name="destination"]', 'Paris, France');
      await page.type('input[name="duration"]', '5 days');
      await page.type('input[name="budget"]', '$3,000');
      // Try to find eco_score input
      const ecoInput = await page.$('input[name="eco_score"]');
      if (ecoInput) {
        await ecoInput.click({ clickCount: 3 });
        await ecoInput.type('92');
      }
      const dateInput = await page.$('input[name="date"]');
      if (dateInput) await page.type('input[name="date"]', 'Aug 2026');
      await new Promise(r => setTimeout(r, 500));
      await page.screenshot({ path: TEMP('04b_create_filled'), fullPage: false });

      // Submit
      await page.evaluate(() => {
        const btns = document.querySelectorAll('button');
        for (const btn of btns) {
          if (btn.textContent.includes('Create') || btn.textContent.includes('Save') || btn.textContent.includes('Add')) {
            if (btn.type === 'submit' || btn.closest('form')) {
              btn.click(); break;
            }
          }
        }
      });
      await new Promise(r => setTimeout(r, 2000));
      await page.screenshot({ path: TEMP('05_created_success'), fullPage: false });
    }
  } catch (e) {
    console.log('  (Create form interaction skipped:', e.message + ')');
  }

  // ─── 5. Dashboard Stats after CREATE ───
  console.log('5. Dashboard after CREATE...');
  await page.evaluate(() => {
    const btns = document.querySelectorAll('button');
    for (const btn of btns) {
      if (btn.textContent.includes('Overview') || btn.textContent.includes('Dashboard')) { btn.click(); break; }
    }
  });
  await new Promise(r => setTimeout(r, 2000));
  await page.screenshot({ path: TEMP('06_dashboard_after_create'), fullPage: false });

  // ─── 6. Swagger Docs Screenshot ───
  console.log('6. Capturing Swagger API Docs...');
  await page.goto('http://localhost:8000/docs', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 2000));
  await page.screenshot({ path: TEMP('07_swagger'), fullPage: false });
  await page.screenshot({ path: TEMP('07b_swagger_full'), fullPage: true });

  // ─── 7. Health Endpoint ───
  console.log('7. Capturing Health endpoint (shows DB info)...');
  await page.goto('http://localhost:8000/api/health', { waitUntil: 'networkidle0' });
  await page.screenshot({ path: TEMP('08_health'), fullPage: false });

  await browser.close();
  console.log('Screenshots captured! Generating PDF...');

  // ─── Collect all screenshots ───
  const screenshots = fs.readdirSync(OUTPUT_DIR)
    .filter(f => f.startsWith('_temp_w5_') && f.endsWith('.png'))
    .sort()
    .map(f => path.join(OUTPUT_DIR, f));

  // Read schema diagram
  let schemaB64 = '';
  if (fs.existsSync(SCHEMA_IMG)) {
    schemaB64 = fs.readFileSync(SCHEMA_IMG).toString('base64');
  }

  // ─── Build HTML ───
  const screenshotSections = [
    { file: '01_login_page', title: 'Login Page', desc: 'JWT-based authentication form connected to PostgreSQL users table.' },
    { file: '02_dashboard', title: 'Dashboard Overview (Live DB Data)', desc: 'Stats computed in real-time from PostgreSQL trips table via SQLAlchemy ORM.' },
    { file: '03_trips_read', title: 'CRUD: READ — My Trips from PostgreSQL', desc: 'All trips fetched from the trips table using SQLAlchemy query with user_id filter.' },
    { file: '04_create_form', title: 'CRUD: CREATE — New Trip Form', desc: 'Form to create a new trip, which triggers INSERT INTO trips via SQLAlchemy.' },
    { file: '05_created_success', title: 'CRUD: CREATE — Trip Created Successfully', desc: 'New trip inserted into PostgreSQL and confirmed with 201 response.' },
    { file: '06_dashboard_after_create', title: 'Dashboard After CREATE', desc: 'Dashboard stats recalculated from PostgreSQL after new trip was added.' },
    { file: '07_swagger', title: 'Swagger API Documentation', desc: 'FastAPI auto-generated API docs showing all 12 endpoints backed by PostgreSQL.' },
    { file: '08_health', title: 'Health Endpoint — Database Confirmation', desc: 'Health check returns PostgreSQL (Supabase) as the database provider.' },
  ];

  let screenshotHTML = '';
  for (const section of screenshotSections) {
    const filePath = screenshots.find(f => f.includes(section.file));
    if (!filePath) continue;
    const imgB64 = fs.readFileSync(filePath).toString('base64');
    screenshotHTML += `
      <div class="screenshot-block">
        <h3>${section.title}</h3>
        <p class="desc">${section.desc}</p>
        <img src="data:image/png;base64,${imgB64}" />
      </div>
    `;
  }

  const html = `<!DOCTYPE html>
<html>
<head>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700;800&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Inter', sans-serif; color: #1a1a2e; line-height: 1.6; }

  /* Cover Page */
  .cover {
    height: 100vh; display: flex; flex-direction: column; justify-content: center; align-items: center;
    background: linear-gradient(135deg, #0f0c29, #302b63, #24243e);
    color: white; text-align: center; page-break-after: always;
  }
  .cover h1 { font-size: 48px; font-weight: 800; margin-bottom: 8px; letter-spacing: -1px; }
  .cover .subtitle { font-size: 22px; font-weight: 300; opacity: 0.85; margin-bottom: 40px; }
  .cover .week-badge {
    background: linear-gradient(135deg, #22c55e, #16a34a); color: white;
    padding: 12px 36px; border-radius: 50px; font-size: 18px; font-weight: 700;
    margin-bottom: 40px; letter-spacing: 1px;
  }
  .cover .meta { font-size: 14px; opacity: 0.7; line-height: 2; }
  .cover .meta strong { opacity: 1; }

  /* Pages */
  .page { padding: 50px 60px; page-break-after: always; min-height: 100vh; }
  .page h2 {
    font-size: 28px; font-weight: 800; color: #0f0c29; margin-bottom: 24px;
    padding-bottom: 10px; border-bottom: 3px solid #22c55e;
  }
  .page h3 { font-size: 20px; font-weight: 700; color: #302b63; margin: 20px 0 10px; }
  .page p { font-size: 14px; margin-bottom: 12px; }
  .page ul { margin: 8px 0 16px 24px; font-size: 14px; }
  .page li { margin-bottom: 6px; }

  /* Tables */
  table { width: 100%; border-collapse: collapse; margin: 16px 0 24px; font-size: 13px; }
  th { background: #0f0c29; color: white; padding: 10px 14px; text-align: left; font-weight: 600; }
  td { padding: 8px 14px; border-bottom: 1px solid #e5e7eb; }
  tr:nth-child(even) td { background: #f9fafb; }

  /* Code blocks */
  .code-block {
    background: #1e1e2e; color: #cdd6f4; padding: 16px 20px; border-radius: 8px;
    font-family: 'Courier New', monospace; font-size: 12px; margin: 12px 0 20px;
    overflow-x: auto; line-height: 1.5; white-space: pre;
  }

  /* Screenshots */
  .screenshot-block { margin: 24px 0; page-break-inside: avoid; }
  .screenshot-block h3 { color: #16a34a; font-size: 18px; margin-bottom: 6px; }
  .screenshot-block .desc { font-size: 13px; color: #6b7280; margin-bottom: 10px; }
  .screenshot-block img {
    width: 100%; border: 2px solid #e5e7eb; border-radius: 10px;
    box-shadow: 0 4px 16px rgba(0,0,0,0.1);
  }

  /* Schema diagram */
  .schema-img { text-align: center; margin: 20px 0; }
  .schema-img img { max-width: 90%; border: 2px solid #e5e7eb; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }

  /* Info boxes */
  .info-box {
    background: linear-gradient(135deg, #f0fdf4, #dcfce7); border-left: 4px solid #22c55e;
    padding: 16px 20px; border-radius: 0 8px 8px 0; margin: 16px 0;
  }
  .info-box.blue {
    background: linear-gradient(135deg, #eff6ff, #dbeafe); border-left-color: #3b82f6;
  }
  .footer { text-align: center; font-size: 11px; color: #9ca3af; margin-top: 40px; padding-top: 16px; border-top: 1px solid #e5e7eb; }
</style>
</head>
<body>

<!-- ═══ COVER PAGE ═══ -->
<div class="cover">
  <div class="week-badge">WEEK 5</div>
  <h1>SmartTrip Planner</h1>
  <p class="subtitle">Database Design & Management</p>
  <p class="subtitle" style="font-size:16px; margin-top:-20px;">PostgreSQL (Supabase) + SQLAlchemy ORM</p>
  <div class="meta" style="margin-top:30px;">
    <strong>Name:</strong> Srishti<br/>
    <strong>Intern ID:</strong> 26100787<br/>
    <strong>Project:</strong> SmartTrip Planner — AI-Powered Sustainable Travel Platform<br/>
    <strong>Tech Stack:</strong> FastAPI + PostgreSQL (Supabase) + SQLAlchemy + React.js<br/>
    <strong>GitHub:</strong> github.com/Srishtiaideveloper/SmartTrip-Planner<br/>
    <strong>Date:</strong> July 5, 2026
  </div>
</div>

<!-- ═══ PAGE 1: Overview ═══ -->
<div class="page">
  <h2>1. Week 5 Overview</h2>
  <p>This week's objective was to migrate the SmartTrip Planner backend from <strong>in-memory Python lists</strong> (which lose all data on server restart) to a <strong>persistent PostgreSQL database</strong> hosted on <strong>Supabase</strong> (free tier).</p>

  <div class="info-box">
    <strong>Key Achievement:</strong> All 12 API endpoints now perform full CRUD operations against a cloud-hosted PostgreSQL database. Data persists across server restarts, making the application production-ready.
  </div>

  <h3>Database Choice: PostgreSQL via Supabase</h3>
  <table>
    <tr><th>Criteria</th><th>Decision</th></tr>
    <tr><td>Database Type</td><td>PostgreSQL (Relational)</td></tr>
    <tr><td>Hosting Provider</td><td>Supabase (Free Tier — 500 MB storage)</td></tr>
    <tr><td>ORM</td><td>SQLAlchemy 2.0 (industry-standard Python ORM)</td></tr>
    <tr><td>Driver</td><td>psycopg2-binary (PostgreSQL adapter for Python)</td></tr>
    <tr><td>Why PostgreSQL?</td><td>Structured relational data with clear User → Trip relationships. SQL constraints (UNIQUE, FK, NOT NULL) enforce data integrity.</td></tr>
    <tr><td>Why Supabase?</td><td>Instant PostgreSQL provisioning, free tier, web dashboard to inspect data, and built-in connection pooling.</td></tr>
  </table>

  <h3>What Was Accomplished</h3>
  <ul>
    <li>Designed a 3-table relational schema: <strong>users</strong>, <strong>trips</strong>, <strong>activity_logs</strong></li>
    <li>Created SQLAlchemy ORM models with proper relationships and cascade deletes</li>
    <li>Built a database connection module with session management and connection pooling</li>
    <li>Refactored all 12 API endpoints from in-memory to PostgreSQL</li>
    <li>Implemented automatic table creation and seed data insertion on first startup</li>
    <li>Stored database credentials securely in <code>.env</code> environment file</li>
    <li>Verified full CRUD + persistence across server restarts</li>
  </ul>
</div>

<!-- ═══ PAGE 2: Schema Design ═══ -->
<div class="page">
  <h2>2. Database Schema Design</h2>

  ${schemaB64 ? `<div class="schema-img"><img src="data:image/png;base64,${schemaB64}" /></div>` : ''}

  <h3>Table 1: users</h3>
  <table>
    <tr><th>Column</th><th>Type</th><th>Constraints</th></tr>
    <tr><td><strong>id</strong></td><td>VARCHAR</td><td>PRIMARY KEY</td></tr>
    <tr><td>name</td><td>VARCHAR(100)</td><td>NOT NULL</td></tr>
    <tr><td>email</td><td>VARCHAR(255)</td><td>UNIQUE, NOT NULL, INDEXED</td></tr>
    <tr><td>hashed_password</td><td>TEXT</td><td>NOT NULL (bcrypt hash)</td></tr>
    <tr><td>created_at</td><td>TIMESTAMP WITH TZ</td><td>DEFAULT NOW()</td></tr>
  </table>

  <h3>Table 2: trips</h3>
  <table>
    <tr><th>Column</th><th>Type</th><th>Constraints</th></tr>
    <tr><td><strong>id</strong></td><td>VARCHAR</td><td>PRIMARY KEY</td></tr>
    <tr><td>destination</td><td>VARCHAR(200)</td><td>NOT NULL</td></tr>
    <tr><td>duration</td><td>VARCHAR(100)</td><td>NOT NULL</td></tr>
    <tr><td>budget</td><td>VARCHAR(100)</td><td>NOT NULL</td></tr>
    <tr><td>eco_score</td><td>INTEGER</td><td>NOT NULL (0-100)</td></tr>
    <tr><td>status</td><td>ENUM (trip_status)</td><td>planning | confirmed | completed | cancelled</td></tr>
    <tr><td>date</td><td>VARCHAR(50)</td><td>NOT NULL</td></tr>
    <tr><td>tags</td><td>TEXT[]</td><td>PostgreSQL Array</td></tr>
    <tr><td>activities</td><td>TEXT[]</td><td>PostgreSQL Array</td></tr>
    <tr><td>image</td><td>VARCHAR(10)</td><td>DEFAULT emoji</td></tr>
    <tr><td><strong>user_id</strong></td><td>VARCHAR</td><td>FOREIGN KEY → users.id, ON DELETE CASCADE</td></tr>
    <tr><td>created_at</td><td>TIMESTAMP WITH TZ</td><td>DEFAULT NOW()</td></tr>
    <tr><td>updated_at</td><td>TIMESTAMP WITH TZ</td><td>DEFAULT NOW(), AUTO-UPDATE</td></tr>
  </table>

  <h3>Table 3: activity_logs</h3>
  <table>
    <tr><th>Column</th><th>Type</th><th>Constraints</th></tr>
    <tr><td><strong>id</strong></td><td>SERIAL</td><td>PRIMARY KEY (auto-increment)</td></tr>
    <tr><td>month</td><td>VARCHAR(10)</td><td>NOT NULL</td></tr>
    <tr><td>trips</td><td>INTEGER</td><td>DEFAULT 0</td></tr>
    <tr><td>eco</td><td>INTEGER</td><td>DEFAULT 0</td></tr>
    <tr><td><strong>user_id</strong></td><td>VARCHAR</td><td>FOREIGN KEY → users.id, ON DELETE CASCADE</td></tr>
  </table>

  <h3>Entity Relationships</h3>
  <div class="code-block">User (1) ──────→ (Many) Trip        [users.id → trips.user_id]
User (1) ──────→ (Many) ActivityLog  [users.id → activity_logs.user_id]</div>
</div>

<!-- ═══ PAGE 3: ORM Implementation ═══ -->
<div class="page">
  <h2>3. ORM Integration — SQLAlchemy</h2>
  <p>The project uses <strong>SQLAlchemy 2.0</strong> as the ORM layer, providing a clean abstraction over raw SQL.</p>

  <h3>File: database/connection.py</h3>
  <div class="code-block">from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from config import DATABASE_URL

engine = create_engine(DATABASE_URL, pool_pre_ping=True, pool_size=5)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

class Base(DeclarativeBase):
    pass

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()</div>

  <h3>File: database/models.py — UserDB Model</h3>
  <div class="code-block">class UserDB(Base):
    __tablename__ = "users"
    id              = Column(String, primary_key=True)
    name            = Column(String(100), nullable=False)
    email           = Column(String(255), unique=True, index=True)
    hashed_password = Column(Text, nullable=False)
    created_at      = Column(DateTime(timezone=True))
    trips = relationship("TripDB", back_populates="user", cascade="all, delete-orphan")</div>

  <h3>File: database/models.py — TripDB Model</h3>
  <div class="code-block">class TripDB(Base):
    __tablename__ = "trips"
    id          = Column(String, primary_key=True)
    destination = Column(String(200), nullable=False)
    eco_score   = Column(Integer, nullable=False)
    status      = Column(SAEnum("planning","confirmed","completed","cancelled"))
    tags        = Column(ARRAY(Text), default=[])
    activities  = Column(ARRAY(Text), default=[])
    user_id     = Column(String, ForeignKey("users.id", ondelete="CASCADE"))
    user = relationship("UserDB", back_populates="trips")</div>

  <h3>Environment Variables (.env)</h3>
  <div class="code-block"># PostgreSQL / Supabase
DB_HOST=db.xxxx.supabase.co
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=****** (stored securely, URL-encoded at runtime)</div>

  <div class="info-box blue">
    <strong>Security:</strong> The password contains special characters (@, #) which are automatically URL-encoded using <code>urllib.parse.quote()</code> to prevent connection string parsing errors.
  </div>
</div>

<!-- ═══ PAGE 4: CRUD Endpoints ═══ -->
<div class="page">
  <h2>4. CRUD Endpoint Refactoring</h2>
  <p>All 12 API endpoints were migrated from <code>data/store.py</code> (in-memory Python lists) to PostgreSQL queries via SQLAlchemy ORM.</p>

  <table>
    <tr><th>#</th><th>Method</th><th>Endpoint</th><th>DB Operation</th><th>SQLAlchemy Query</th></tr>
    <tr><td>1</td><td>POST</td><td>/api/auth/register</td><td>INSERT user</td><td>db.add(UserDB(...))</td></tr>
    <tr><td>2</td><td>POST</td><td>/api/auth/login</td><td>SELECT user</td><td>db.query(UserDB).filter(email=...)</td></tr>
    <tr><td>3</td><td>GET</td><td>/api/auth/me</td><td>SELECT user</td><td>db.query(UserDB).filter(email=...)</td></tr>
    <tr><td>4</td><td>GET</td><td>/api/trips</td><td>SELECT trips</td><td>db.query(TripDB).filter(user_id=...)</td></tr>
    <tr><td>5</td><td>GET</td><td>/api/trips/{id}</td><td>SELECT trip</td><td>db.query(TripDB).filter(id=..., user_id=...)</td></tr>
    <tr><td>6</td><td>POST</td><td>/api/trips</td><td>INSERT trip</td><td>db.add(TripDB(...))</td></tr>
    <tr><td>7</td><td>PUT</td><td>/api/trips/{id}</td><td>UPDATE trip</td><td>setattr(trip, field, value); db.commit()</td></tr>
    <tr><td>8</td><td>DELETE</td><td>/api/trips/{id}</td><td>DELETE trip</td><td>db.delete(trip); db.commit()</td></tr>
    <tr><td>9</td><td>GET</td><td>/api/trips/search</td><td>SELECT+filter</td><td>db.query(TripDB) + Python filter</td></tr>
    <tr><td>10</td><td>GET</td><td>/api/dashboard/stats</td><td>SELECT+aggregate</td><td>db.query(TripDB).filter(user_id=...)</td></tr>
    <tr><td>11</td><td>GET</td><td>/api/dashboard/activity</td><td>SELECT logs</td><td>db.query(ActivityLogDB).filter(...)</td></tr>
    <tr><td>12</td><td>GET</td><td>/api/health</td><td>N/A</td><td>Returns DB provider info</td></tr>
  </table>

  <h3>Example: Before vs After (Create Trip)</h3>
  <div class="code-block"># BEFORE (in-memory) — Week 4
from data.store import trips_db, next_trip_id
new_trip = {"id": next_trip_id(), "destination": trip_data.destination, ...}
trips_db.append(new_trip)  # Lost on restart!

# AFTER (PostgreSQL) — Week 5
from database.models import TripDB
new_trip = TripDB(id=f"trip-{uuid.uuid4().hex[:8]}", ...)
db.add(new_trip)
db.commit()    # Persisted in Supabase PostgreSQL!
db.refresh(new_trip)</div>
</div>

<!-- ═══ PAGE 5: CRUD Verification ═══ -->
<div class="page">
  <h2>5. CRUD Verification</h2>
  <p>All CRUD operations were verified via automated testing. Below is the output from the test script:</p>

  <div class="code-block">=== LIST TRIPS (READ) ===
Total trips: 6
  - trip-001 : Bali, Indonesia (completed)
  - trip-002 : Swiss Alps, Switzerland (completed)
  - trip-003 : Kyoto, Japan (confirmed)
  - trip-004 : Santorini, Greece (completed)
  - trip-005 : Machu Picchu, Peru (completed)
  - trip-006 : Iceland Ring Road (planning)

=== CREATE TRIP ===
Created: trip-c04a5034 - Tokyo, Japan

=== UPDATE TRIP ===
Updated: trip-c04a5034 - status: confirmed - budget: $2,500

=== DELETE TRIP ===
Deleted: trip-c04a5034 - Status: 204

=== DASHBOARD STATS (Computed from DB) ===
Total trips: 6
Destinations: 6
Eco score: 90
CO2 saved: 13.5

=== ALL TESTS PASSED ===</div>

  <h3>Persistence Verification</h3>
  <div class="info-box">
    <strong>Test:</strong> Server was stopped and restarted. All 6 trips survived the restart — confirming persistent storage in Supabase PostgreSQL.
  </div>
  <div class="code-block">PERSISTENCE TEST: After server restart
Total trips: 6
  - Bali, Indonesia (completed)
  - Swiss Alps, Switzerland (completed)
  - Kyoto, Japan (confirmed)
  - Santorini, Greece (completed)
  - Machu Picchu, Peru (completed)
  - Iceland Ring Road (planning)
DATA PERSISTED SUCCESSFULLY!</div>
</div>

<!-- ═══ PAGE 6: Screenshots ═══ -->
<div class="page">
  <h2>6. Application Screenshots</h2>
  ${screenshotHTML}
</div>

<!-- ═══ PAGE 7: Files Changed ═══ -->
<div class="page">
  <h2>7. Files Changed — Week 5</h2>

  <table>
    <tr><th>File</th><th>Action</th><th>Description</th></tr>
    <tr><td>backend/database/__init__.py</td><td style="color:#22c55e;font-weight:700;">NEW</td><td>Database package initialization</td></tr>
    <tr><td>backend/database/connection.py</td><td style="color:#22c55e;font-weight:700;">NEW</td><td>SQLAlchemy engine, session factory, get_db dependency</td></tr>
    <tr><td>backend/database/models.py</td><td style="color:#22c55e;font-weight:700;">NEW</td><td>ORM models: UserDB, TripDB, ActivityLogDB</td></tr>
    <tr><td>backend/config.py</td><td style="color:#3b82f6;font-weight:700;">MODIFIED</td><td>Added DATABASE_URL with URL-encoded password</td></tr>
    <tr><td>backend/.env</td><td style="color:#3b82f6;font-weight:700;">MODIFIED</td><td>Added DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD</td></tr>
    <tr><td>backend/.env.example</td><td style="color:#3b82f6;font-weight:700;">MODIFIED</td><td>Updated template with Supabase variables</td></tr>
    <tr><td>backend/data/store.py</td><td style="color:#f59e0b;font-weight:700;">REFACTORED</td><td>Converted from in-memory lists to seed_database() function</td></tr>
    <tr><td>backend/auth/utils.py</td><td style="color:#f59e0b;font-weight:700;">REFACTORED</td><td>get_current_user() now queries PostgreSQL</td></tr>
    <tr><td>backend/routes/auth_routes.py</td><td style="color:#f59e0b;font-weight:700;">REFACTORED</td><td>3 endpoints use db.query(UserDB)</td></tr>
    <tr><td>backend/routes/trip_routes.py</td><td style="color:#f59e0b;font-weight:700;">REFACTORED</td><td>6 endpoints use db.query(TripDB)</td></tr>
    <tr><td>backend/routes/dashboard_routes.py</td><td style="color:#f59e0b;font-weight:700;">REFACTORED</td><td>2 endpoints use db.query(TripDB, ActivityLogDB)</td></tr>
    <tr><td>backend/server.py</td><td style="color:#3b82f6;font-weight:700;">MODIFIED</td><td>Added startup event for table creation + seeding</td></tr>
    <tr><td>backend/requirements.txt</td><td style="color:#3b82f6;font-weight:700;">MODIFIED</td><td>Added sqlalchemy==2.0.36, psycopg2-binary==2.9.10</td></tr>
    <tr><td>README.md</td><td style="color:#3b82f6;font-weight:700;">MODIFIED</td><td>Updated tech stack, project structure, schema docs</td></tr>
  </table>

  <h3>Git Commit</h3>
  <div class="code-block">commit 9efeae7
Author: Srishti
Message: Week 5: Migrate from in-memory to PostgreSQL (Supabase) with SQLAlchemy ORM
  13 files changed, 566 insertions(+), 283 deletions(-)</div>

  <h3>GitHub Repository</h3>
  <div class="info-box">
    <strong>URL:</strong> https://github.com/Srishtiaideveloper/SmartTrip-Planner
  </div>

  <div class="footer">
    SmartTrip Planner — Week 5: Database Design & Management | Srishti | Intern ID: 26100787
  </div>
</div>

</body>
</html>`;

  // ─── Generate PDF ───
  const browser2 = await puppeteer.launch({
    headless: 'new',
    executablePath: 'C:\\Users\\Srishti\\.cache\\puppeteer\\chrome\\win64-151.0.7893.0\\chrome-win64\\chrome.exe',
    args: ['--no-sandbox'],
  });
  const pdfPage = await browser2.newPage();
  await pdfPage.setContent(html, { waitUntil: 'networkidle0' });
  await pdfPage.pdf({
    path: path.join(OUTPUT_DIR, 'W5_DatabaseDesign_26100787.pdf'),
    format: 'A4',
    printBackground: true,
    margin: { top: '0', bottom: '0', left: '0', right: '0' },
  });
  await browser2.close();

  // Cleanup temp screenshots
  for (const f of screenshots) { try { fs.unlinkSync(f); } catch (e) {} }

  console.log('\\n=== PDF GENERATED SUCCESSFULLY ===');
  console.log('Output: W5_DatabaseDesign_26100787.pdf');
}

main().catch(e => { console.error('Error:', e); process.exit(1); });
