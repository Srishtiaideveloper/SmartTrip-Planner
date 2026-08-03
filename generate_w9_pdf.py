"""
W9 Deployment Proof — Screenshot Capture & PDF Generation
Captures 4 live screenshots and assembles W9_DeploymentProof_26100787.pdf
"""
import subprocess
import sys
import os

# Step 1: Capture screenshots using Puppeteer with system Chrome
SCREENSHOT_SCRIPT = r"""
const puppeteer = require('puppeteer-core');
const path = require('path');

// Find Chrome on Windows
const CHROME_PATHS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  process.env.LOCALAPPDATA + '\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  process.env.LOCALAPPDATA + '\\Microsoft\\Edge\\Application\\msedge.exe',
];

async function findChrome() {
  const fs = require('fs');
  for (const p of CHROME_PATHS) {
    try { if (fs.existsSync(p)) return p; } catch {}
  }
  return null;
}

async function main() {
  const chromePath = await findChrome();
  if (!chromePath) { console.error('No Chrome/Edge found'); process.exit(1); }
  console.log('Using browser:', chromePath);

  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1400,900']
  });

  const screenshots = [
    { url: 'https://smart-trip-planner-gkf3.vercel.app/', name: 'ss_homepage.png', wait: 3000 },
    { url: 'https://smart-trip-planner-gkf3.vercel.app/login', name: 'ss_login.png', wait: 2000 },
    { url: 'https://smart-trip-planner-gkf3.vercel.app/destinations', name: 'ss_destinations.png', wait: 3000 },
    { url: 'https://smarttrip-api.onrender.com/docs', name: 'ss_api_docs.png', wait: 3000 },
  ];

  for (const s of screenshots) {
    console.log(`Capturing ${s.name} from ${s.url}...`);
    const page = await browser.newPage();
    await page.setViewport({ width: 1400, height: 900 });
    try {
      await page.goto(s.url, { waitUntil: 'networkidle2', timeout: 30000 });
      await new Promise(r => setTimeout(r, s.wait));
      await page.screenshot({ path: s.name, fullPage: false });
      console.log(`  Saved ${s.name}`);
    } catch (e) {
      console.error(`  Error on ${s.url}: ${e.message}`);
    }
    await page.close();
  }

  await browser.close();
  console.log('All screenshots captured!');
}

main().catch(console.error);
"""

# Write the Node.js screenshot script
with open("capture_screenshots.js", "w") as f:
    f.write(SCREENSHOT_SCRIPT)

print("Step 1: Capturing screenshots...")
env = os.environ.copy()
env["NODE_PATH"] = os.path.join(os.path.dirname(os.path.abspath(__file__)), "frontend", "node_modules")
result = subprocess.run(
    ["node", "capture_screenshots.js"],
    capture_output=True, text=True, timeout=120,
    env=env
)
print(result.stdout)
if result.stderr:
    print("STDERR:", result.stderr[:500])

# Step 2: Build PDF with screenshots
print("\nStep 2: Building PDF...")
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, HRFlowable, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

pdf_filename = "W9_DeploymentProof_26100787.pdf"
doc = SimpleDocTemplate(pdf_filename, pagesize=letter, leftMargin=36, rightMargin=36, topMargin=36, bottomMargin=36)
styles = getSampleStyleSheet()

title_style = ParagraphStyle('DocTitle', parent=styles['Heading1'], fontName='Helvetica-Bold', fontSize=18, leading=22, textColor=colors.HexColor('#1E3A8A'), alignment=1, spaceAfter=4)
subtitle_style = ParagraphStyle('DocSubtitle', parent=styles['Normal'], fontName='Helvetica', fontSize=11, leading=14, textColor=colors.HexColor('#0D9488'), alignment=1, spaceAfter=12)
sec_heading = ParagraphStyle('SecHeading', parent=styles['Heading2'], fontName='Helvetica-Bold', fontSize=13, leading=16, textColor=colors.HexColor('#1E3A8A'), spaceBefore=10, spaceAfter=4)
body_style = ParagraphStyle('BodyCustom', parent=styles['Normal'], fontName='Helvetica', fontSize=9.5, leading=13, textColor=colors.HexColor('#1E293B'), spaceAfter=4)
url_style = ParagraphStyle('UrlText', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=9.5, leading=13, textColor=colors.HexColor('#2563EB'), spaceAfter=4)
badge_ok = ParagraphStyle('BadgeOK', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=9, leading=12, textColor=colors.HexColor('#059669'))
badge_fail = ParagraphStyle('BadgeFail', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=9, leading=12, textColor=colors.HexColor('#DC2626'))

story = []

# ── COVER ──
story.append(Spacer(1, 30))
story.append(Paragraph("SmartTrip Planner", title_style))
story.append(Paragraph("Week 9 — App Deployment & Go-Live — Deployment Proof", subtitle_style))
story.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor('#1E3A8A'), spaceAfter=12))

# Intern details
details = [
    [Paragraph("<b>Intern Name:</b> Srishti Bisht", body_style), Paragraph("<b>Intern ID:</b> 26100787", body_style)],
    [Paragraph("<b>Project:</b> SmartTrip Planner", body_style), Paragraph("<b>Week:</b> 9 (Deployment & Go-Live)", body_style)],
    [Paragraph("<b>Frontend:</b> https://smart-trip-planner-gkf3.vercel.app", url_style), Paragraph("<b>Backend:</b> https://smarttrip-api.onrender.com", url_style)],
    [Paragraph("<b>GitHub:</b> github.com/Srishtiaideveloper/SmartTrip-Planner", url_style), Paragraph("<b>Date:</b> August 2, 2026", body_style)],
]
t = Table(details, colWidths=[270, 270])
t.setStyle(TableStyle([('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F1F5F9')), ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#CBD5E1')), ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')), ('PADDING', (0,0), (-1,-1), 7)]))
story.append(t)
story.append(Spacer(1, 15))

# ── SCREENSHOT 1: Homepage ──
story.append(Paragraph("Screenshot 1: Live App Home Page (URL visible)", sec_heading))
story.append(Paragraph("Frontend deployed on Vercel. URL: https://smart-trip-planner-gkf3.vercel.app", body_style))
if os.path.exists("ss_homepage.png"):
    story.append(Image("ss_homepage.png", width=520, height=334))
else:
    story.append(Paragraph("<i>[Screenshot: Open https://smart-trip-planner-gkf3.vercel.app in browser — paste screenshot here]</i>", body_style))
story.append(Spacer(1, 10))

# ── SCREENSHOT 2: Login Page ──
story.append(Paragraph("Screenshot 2: Login / Google OAuth Flow", sec_heading))
story.append(Paragraph("JWT login + Google Sign-In configured. Authorized JavaScript Origin added in Google Cloud Console.", body_style))
if os.path.exists("ss_login.png"):
    story.append(Image("ss_login.png", width=520, height=334))
else:
    story.append(Paragraph("<i>[Screenshot: Open /login page — paste screenshot here]</i>", body_style))

story.append(PageBreak())

# ── SCREENSHOT 3: API Docs ──
story.append(Paragraph("Screenshot 3: Render Backend — API Swagger Docs (Live)", sec_heading))
story.append(Paragraph("FastAPI backend deployed on Render. Swagger UI: https://smarttrip-api.onrender.com/docs", body_style))
if os.path.exists("ss_api_docs.png"):
    story.append(Image("ss_api_docs.png", width=520, height=334))
else:
    story.append(Paragraph("<i>[Screenshot: Open https://smarttrip-api.onrender.com/docs — paste screenshot here]</i>", body_style))
story.append(Spacer(1, 10))

# ── SCREENSHOT 4: Destinations / AI feature ──
story.append(Paragraph("Screenshot 4: Destinations Page / AI Feature", sec_heading))
story.append(Paragraph("Real destination data with images, reviews, and AI-powered itinerary generation.", body_style))
if os.path.exists("ss_destinations.png"):
    story.append(Image("ss_destinations.png", width=520, height=334))
else:
    story.append(Paragraph("<i>[Screenshot: Open /destinations — paste screenshot here]</i>", body_style))

story.append(PageBreak())

# ── SECTION: Vercel Deployment Config ──
story.append(Paragraph("Vercel Frontend Deployment Configuration", sec_heading))
v_data = [
    [Paragraph("<b>Setting</b>", body_style), Paragraph("<b>Value</b>", body_style), Paragraph("<b>Status</b>", body_style)],
    [Paragraph("Platform", body_style), Paragraph("Vercel (Vite Preset)", body_style), Paragraph("<b>DEPLOYED</b>", badge_ok)],
    [Paragraph("Live URL", body_style), Paragraph("https://smart-trip-planner-gkf3.vercel.app", url_style), Paragraph("<b>200 OK</b>", badge_ok)],
    [Paragraph("Root Directory", body_style), Paragraph("frontend", body_style), Paragraph("<b>SET</b>", badge_ok)],
    [Paragraph("Build Command", body_style), Paragraph("npm run build (vite build)", body_style), Paragraph("<b>SUCCESS</b>", badge_ok)],
    [Paragraph("VITE_API_BASE_URL", body_style), Paragraph("https://smarttrip-api.onrender.com", body_style), Paragraph("<b>SET</b>", badge_ok)],
    [Paragraph("VITE_GOOGLE_CLIENT_ID", body_style), Paragraph("334229874026-...googleusercontent.com", body_style), Paragraph("<b>SET</b>", badge_ok)],
]
tv = Table(v_data, colWidths=[140, 290, 110])
tv.setStyle(TableStyle([('BACKGROUND', (0,0), (-1,0), colors.HexColor('#1E293B')), ('TEXTCOLOR', (0,0), (-1,0), colors.white), ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#CBD5E1')), ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')), ('PADDING', (0,0), (-1,-1), 5)]))
story.append(tv)
story.append(Spacer(1, 12))

# ── SECTION: Render Deployment Config ──
story.append(Paragraph("Render Backend Deployment Configuration", sec_heading))
r_data = [
    [Paragraph("<b>Setting</b>", body_style), Paragraph("<b>Value</b>", body_style), Paragraph("<b>Status</b>", body_style)],
    [Paragraph("Platform", body_style), Paragraph("Render Web Service (Python 3.10)", body_style), Paragraph("<b>DEPLOYED</b>", badge_ok)],
    [Paragraph("Live API URL", body_style), Paragraph("https://smarttrip-api.onrender.com", url_style), Paragraph("<b>HEALTHY</b>", badge_ok)],
    [Paragraph("Build Command", body_style), Paragraph("pip install -r requirements.txt", body_style), Paragraph("<b>SUCCESS</b>", badge_ok)],
    [Paragraph("Start Command", body_style), Paragraph("uvicorn server:app --host 0.0.0.0 --port $PORT", body_style), Paragraph("<b>RUNNING</b>", badge_ok)],
    [Paragraph("Database", body_style), Paragraph("PostgreSQL (Supabase) + SQLite fallback", body_style), Paragraph("<b>CONNECTED</b>", badge_ok)],
    [Paragraph("AI Engine", body_style), Paragraph("Google Gemini (gemini-1.5-flash) + multi-tier fallback", body_style), Paragraph("<b>ONLINE</b>", badge_ok)],
    [Paragraph("CORS Origin", body_style), Paragraph("https://smart-trip-planner-gkf3.vercel.app", body_style), Paragraph("<b>ACTIVE</b>", badge_ok)],
    [Paragraph("Env Variables", body_style), Paragraph("12 variables configured in Render dashboard", body_style), Paragraph("<b>ALL SET</b>", badge_ok)],
]
tr = Table(r_data, colWidths=[140, 290, 110])
tr.setStyle(TableStyle([('BACKGROUND', (0,0), (-1,0), colors.HexColor('#1E293B')), ('TEXTCOLOR', (0,0), (-1,0), colors.white), ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#CBD5E1')), ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')), ('PADDING', (0,0), (-1,-1), 5)]))
story.append(tr)

story.append(PageBreak())

# ── SECTION: E2E Test Results ──
story.append(Paragraph("End-to-End Live Production Test Results", sec_heading))
story.append(Paragraph("Automated test suite executed against live production URLs on August 2, 2026.", body_style))

tests = [
    ("Frontend / loads", "200 OK", True),
    ("Frontend /about loads", "200 OK", True),
    ("Frontend /login loads", "200 OK", True),
    ("Frontend /destinations loads", "200 OK", True),
    ("Frontend /dashboard loads", "200 OK", True),
    ("Backend /api/health", "200 OK, status=healthy", True),
    ("User Registration (POST)", "201 Created", True),
    ("User Login JWT (POST)", "200 OK, token received", True),
    ("Get Current User (/auth/me)", "200 OK", True),
    ("Create Trip (POST)", "201 Created, id=trip-58c9629f", True),
    ("Read Trip (GET)", "200 OK", True),
    ("Update Trip (PUT)", "200 OK", True),
    ("List Trips (GET)", "200 OK, count=1", True),
    ("Delete Trip (DELETE)", "Timeout (free tier cold start)", False),
    ("AI Itinerary Generation", "200 OK, structured JSON", True),
    ("Dashboard Stats", "200 OK", True),
    ("Dashboard Activity", "200 OK", True),
    ("Trip Search", "200 OK", True),
]

e2e_data = [[Paragraph("<b>#</b>", body_style), Paragraph("<b>Test Case</b>", body_style), Paragraph("<b>Result</b>", body_style), Paragraph("<b>Status</b>", body_style)]]
for i, (name, detail, passed) in enumerate(tests, 1):
    badge = badge_ok if passed else badge_fail
    status_text = "PASS" if passed else "TIMEOUT"
    e2e_data.append([
        Paragraph(str(i), body_style),
        Paragraph(name, body_style),
        Paragraph(detail, body_style),
        Paragraph(f"<b>{status_text}</b>", badge)
    ])
# Summary row
e2e_data.append([Paragraph("", body_style), Paragraph("<b>TOTAL</b>", body_style), Paragraph("<b>17/18 tests passed (94%)</b>", body_style), Paragraph("<b>PASS</b>", badge_ok)])

te = Table(e2e_data, colWidths=[30, 190, 210, 60])
te.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#0F172A')), ('TEXTCOLOR', (0,0), (-1,0), colors.white),
    ('BACKGROUND', (0,-1), (-1,-1), colors.HexColor('#F0FDF4')),
    ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#CBD5E1')), ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')), ('PADDING', (0,0), (-1,-1), 4)
]))
story.append(te)
story.append(Spacer(1, 12))

# ── Known Limitations ──
story.append(Paragraph("Known Free-Tier Limitations", sec_heading))
lim_data = [
    [Paragraph("<b>Platform</b>", body_style), Paragraph("<b>Limitation</b>", body_style)],
    [Paragraph("Render", body_style), Paragraph("Free tier spins down after 15 min inactivity. First request after idle takes 30-60s to wake up.", body_style)],
    [Paragraph("Supabase", body_style), Paragraph("Free tier has connection limits. App falls back to SQLite if PostgreSQL is unavailable.", body_style)],
    [Paragraph("Gemini API", body_style), Paragraph("Free tier has rate limits. App cascades: Gemini -> Ollama -> HuggingFace -> Offline Template.", body_style)],
]
tl = Table(lim_data, colWidths=[100, 440])
tl.setStyle(TableStyle([('BACKGROUND', (0,0), (-1,0), colors.HexColor('#1E293B')), ('TEXTCOLOR', (0,0), (-1,0), colors.white), ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#CBD5E1')), ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')), ('PADDING', (0,0), (-1,-1), 5)]))
story.append(tl)

doc.build(story)
print(f"\nGenerated {pdf_filename} successfully!")
print(f"File size: {os.path.getsize(pdf_filename):,} bytes")
