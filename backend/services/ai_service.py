"""
AI Service — Multi-Model Fallback System for SmartTrip Planner.

Strategy Chain:
  1. Google Gemini API (gemini-3.8-flash → gemini-3.6-flash → gemini-flash-latest)
  2. Ollama Local LLM (local development only, when OLLAMA_URL or non-production localhost:11434 is available)
  3. Hugging Face Inference API (open-source fallback)
  4. Offline template-based itinerary generator (last-resort fallback)
"""

import asyncio
import hashlib
import json
import os
import random
import re
import time
import urllib.request
from typing import Any
from pydantic import BaseModel, Field
from config import GEMINI_API_KEY, IS_PRODUCTION
from services.eco_calculator import calculate_carbon_and_eco_score
from services.places_service import fetch_verified_places, enrich_itinerary_with_routes

# ── Gemini Setup ──────────────────────────────────────────────────────────────

GEMINI_MODELS = [
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-flash-latest",
]

GEMINI_AVAILABLE = bool(GEMINI_API_KEY and GEMINI_API_KEY != "YOUR_GEMINI_API_KEY_HERE")
LAST_GEMINI_STATUS = "not_tested"

# ── In-Memory Hash Cache (saves Gemini quota & speeds repeat queries) ─────────
ITINERARY_CACHE: dict[str, tuple[float, dict]] = {}
CACHE_TTL_SECONDS = 3600


class ItineraryActivitySchema(BaseModel):
    time: str = "Morning"
    activity: str = ""
    location: str = ""
    cost: str = "Free"


class ItineraryDaySchema(BaseModel):
    day: int
    title: str = "Explore Destination"
    activities: list[ItineraryActivitySchema] = Field(default_factory=list)
    meals: dict[str, Any] = Field(default_factory=dict)
    accommodation: str = ""
    eco_tip: str = ""
    daily_cost: str = ""


class ItineraryPayloadSchema(BaseModel):
    """Pydantic guard ensuring AI JSON conforms to what the React UI renders."""
    destination: str
    duration: str
    budget_summary: dict[str, Any] = Field(default_factory=dict)
    eco_score: int = 85
    highlights: list[str] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)
    famous_places: list[dict[str, Any]] = Field(default_factory=list)
    famous_food: list[dict[str, Any]] = Field(default_factory=list)
    shopping: list[dict[str, Any]] = Field(default_factory=list)
    local_tips: list[str] = Field(default_factory=list)
    daily_plan: list[ItineraryDaySchema] = Field(default_factory=list)
    packing_tips: list[str] = Field(default_factory=list)
    sustainability_tips: list[str] = Field(default_factory=list)
    best_time_to_visit: str = "October–March"
    latitude: float | None = None
    longitude: float | None = None

# ── System Prompt ─────────────────────────────────────────────────────────────

SYSTEM_PROMPT = """You are SmartTrip AI — an expert sustainable travel planner for India.
You create detailed, eco-friendly travel itineraries that balance adventure, culture, and
environmental responsibility. All costs must be in Indian Rupees (₹).

RULES:
1. Always suggest eco-friendly transport options (trains, buses, cycling) over flights when possible.
2. Recommend local homestays and eco-lodges over luxury chain hotels.
3. Include local food experiences and sustainable dining options.
4. Suggest off-beat, less crowded destinations alongside popular ones.
5. Provide realistic budget breakdowns in INR (₹).
6. Include an eco_score (0-100) reflecting how sustainable the trip plan is.
7. All activities should respect local culture and environment.
8. ALWAYS respond in the exact JSON format specified."""

# ── Prompt Template ───────────────────────────────────────────────────────────

ITINERARY_PROMPT = """Create a VERY DETAILED {duration}-day travel itinerary for {destination}, India.

IMPORTANT: You MUST mention SPECIFIC REAL place names, temple names, restaurant names, market names, and dish names that actually exist in {destination}. Do NOT use generic descriptions.

TRAVELER PREFERENCES:
- Budget: ₹{budget}
- Travel Style: {travel_style}
- Eco-Friendly Focus: {eco_focus}
{extra_preferences}

Respond in this EXACT JSON format:
{{
  "destination": "{destination}",
  "duration": "{duration} days",
  "budget_summary": {{
    "total": "₹{budget}",
    "accommodation": "₹...",
    "food": "₹...",
    "transport": "₹...",
    "activities": "₹..."
  }},
  "eco_score": <number 0-100>,
  "highlights": ["highlight1", "highlight2", "highlight3"],
  "tags": ["tag1", "tag2", "tag3"],
  "famous_places": [
    {{
      "name": "Specific real landmark/temple/monument name in {destination}",
      "type": "Temple/Fort/Beach/Museum/Park/Market",
      "description": "Why it is famous and what to see there (2-3 sentences)",
      "entry_fee": "₹... or Free",
      "best_time": "Morning/Evening/All day"
    }}
  ],
  "famous_food": [
    {{
      "dish": "Specific local dish name",
      "where_to_eat": "Specific real restaurant/stall/area name in {destination}",
      "price_range": "₹...",
      "description": "What makes this dish special"
    }}
  ],
  "shopping": [
    {{
      "market": "Specific real market/bazaar/shop name in {destination}",
      "what_to_buy": "What this market is famous for",
      "price_range": "₹...",
      "tip": "Bargaining or timing tip"
    }}
  ],
  "local_tips": [
    "Specific practical tip about transport/safety/timing/culture in {destination}"
  ],
  "daily_plan": [
    {{
      "day": 1,
      "title": "Day title with specific area/attraction name",
      "activities": [
        {{
          "time": "Morning/Afternoon/Evening",
          "activity": "Detailed activity with SPECIFIC real place names, what to see/do there",
          "location": "Exact real place/landmark name",
          "cost": "₹..."
        }}
      ],
      "meals": {{
        "breakfast": "Specific dish name at specific restaurant/area — e.g. 'Poha & Jalebi at Sarafa Bazaar'",
        "lunch": "Specific dish name at specific restaurant/area",
        "dinner": "Specific dish name at specific restaurant/area"
      }},
      "accommodation": "Specific real hotel/homestay name with area — e.g. 'Zostel Varanasi, Assi Ghat area (₹800/night)'",
      "eco_tip": "Sustainability tip for the day",
      "daily_cost": "₹..."
    }}
  ],
  "packing_tips": ["tip1", "tip2", "tip3"],
  "sustainability_tips": ["tip1", "tip2", "tip3"],
  "best_time_to_visit": "Month/Season",
  "latitude": <latitude of {destination} as number>,
  "longitude": <longitude of {destination} as number>
}}"""


# ── Strategy 1: Gemini (multiple model fallback) ─────────────────────────────

async def _try_gemini(prompt: str) -> dict | None:
    """Try active Gemini models via REST API (supports both AQ. and AIza... keys) with strict timeout."""
    if not GEMINI_AVAILABLE:
        return None

def _discover_flash_models(api_key: str) -> list[str]:
    """Query v1beta/models once to discover available Flash model IDs for this key."""
    try:
        import requests
        resp = requests.get(
            "https://generativelanguage.googleapis.com/v1beta/models",
            headers={"x-goog-api-key": api_key},
            timeout=5,
        )
        if resp.status_code != 200:
            return []
        models = resp.json().get("models", [])
        discovered = []
        for m in models:
            name = (m.get("name") or "").replace("models/", "")
            methods = m.get("supportedGenerationMethods") or []
            if "generateContent" in methods and "flash" in name.lower():
                discovered.append(name)
        return discovered[:4]
    except Exception:
        return []


async def _try_gemini(prompt: str) -> dict | None:
    """Try active Gemini models via REST API with Pydantic validation and strict timeout."""
    global LAST_GEMINI_STATUS
    if not GEMINI_AVAILABLE:
        LAST_GEMINI_STATUS = "not_configured"
        return None

    import requests

    models_to_try = list(GEMINI_MODELS)
    attempted_discovery = False

    idx = 0
    while idx < len(models_to_try):
        model_name = models_to_try[idx]
        idx += 1
        try:
            def _call_model():
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"
                payload = {
                    "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {
                        "temperature": 0.7,
                        "topP": 0.9,
                        "maxOutputTokens": 6144,
                        "responseMimeType": "application/json",
                    },
                }
                resp = requests.post(
                    url,
                    headers={
                        "Content-Type": "application/json",
                        "x-goog-api-key": GEMINI_API_KEY,
                    },
                    json=payload,
                    timeout=20,
                )
                resp.raise_for_status()
                return resp.json()

            data = await asyncio.wait_for(asyncio.to_thread(_call_model), timeout=22)
            candidates = data.get("candidates") or []
            if not candidates:
                LAST_GEMINI_STATUS = f"{model_name}: empty candidates"
                continue
            parts = candidates[0].get("content", {}).get("parts") or []
            response_text = "".join(p.get("text", "") for p in parts).strip()
            parsed = _parse_json(response_text)
            if parsed:
                validated = ItineraryPayloadSchema(**parsed).model_dump()
                validated["_ai_provider"] = f"Google Gemini ({model_name})"
                LAST_GEMINI_STATUS = f"ok ({model_name})"
                return validated
            LAST_GEMINI_STATUS = f"{model_name}: invalid JSON"
        except Exception as e:
            err_str = str(e)
            LAST_GEMINI_STATUS = f"{model_name}: {type(e).__name__}"
            if "404" in err_str and not attempted_discovery:
                attempted_discovery = True
                discovered = await asyncio.to_thread(_discover_flash_models, GEMINI_API_KEY)
                for dm in discovered:
                    if dm not in models_to_try:
                        models_to_try.append(dm)
            print(f"[AI Fallback] Gemini {model_name} failed: {e}")

    return None


# ── Strategy 2: Ollama Local LLM (local development only) ─────────────────────

async def _try_ollama(prompt: str) -> dict | None:
    """
    Try Ollama server only in local dev or when OLLAMA_URL is explicitly set.
    Skipped in cloud deployments like Render where localhost:11434 is not running.
    """
    ollama_base = os.getenv("OLLAMA_URL", "").strip()
    if IS_PRODUCTION and not ollama_base:
        return None
    ollama_base = (ollama_base or "http://localhost:11434").rstrip("/")

    OLLAMA_MODELS = ["llama3.2", "llama3", "mistral", "gemma2", "deepseek-r1"]

    for model in OLLAMA_MODELS:
        try:
            url = f"{ollama_base}/api/generate"
            payload = json.dumps({
                "model": model,
                "prompt": f"{SYSTEM_PROMPT}\n\n{prompt}",
                "stream": False,
                "format": "json",
            }).encode()

            def _call_ollama():
                req = urllib.request.Request(
                    url, data=payload,
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                resp = urllib.request.urlopen(req, timeout=3)
                return json.loads(resp.read())

            data = await asyncio.to_thread(_call_ollama)
            response_text = data.get("response", "").strip()

            result = _parse_json(response_text)
            if result:
                result["_ai_provider"] = f"Ollama Local AI ({model})"
                return result
        except Exception:
            # Silence connection errors when Ollama service is not running locally
            continue

    return None


# ── Strategy 3: Hugging Face Inference API ────────────────────────────────────

async def _try_huggingface(prompt: str) -> dict | None:
    """Try Hugging Face inference API only when HF_TOKEN is configured."""
    hf_token = os.getenv("HF_TOKEN", "").strip()
    if not hf_token:
        return None

    HF_MODELS = [
        "mistralai/Mistral-7B-Instruct-v0.3",
        "HuggingFaceH4/zephyr-7b-beta",
    ]

    for hf_model in HF_MODELS:
        try:
            url = f"https://router.huggingface.co/hf-inference/models/{hf_model}"
            payload = json.dumps({
                "inputs": f"<s>[INST] {SYSTEM_PROMPT}\n\n{prompt} [/INST]",
                "parameters": {
                    "max_new_tokens": 3000,
                    "temperature": 0.7,
                    "return_full_text": False,
                },
            }).encode()

            def _call_hf():
                req = urllib.request.Request(
                    url, data=payload,
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {hf_token}",
                    },
                    method="POST",
                )
                resp = urllib.request.urlopen(req, timeout=10)
                return json.loads(resp.read())

            data = await asyncio.wait_for(asyncio.to_thread(_call_hf), timeout=12)

            if isinstance(data, list) and len(data) > 0:
                text = data[0].get("generated_text", "")
                result = _parse_json(text)
                if result:
                    result["_ai_provider"] = f"Hugging Face ({hf_model.split('/')[-1]})"
                    return result
        except Exception as e:
            print(f"[AI Fallback] HuggingFace {hf_model} failed: {e}")
            continue

    return None


# ── Strategy 3: Smart Template Engine (always works, offline) ────────────────

DESTINATION_DATA = {
    "Goa": {
        "highlights": ["Baga Beach sunset", "Old Goa churches (UNESCO)", "Dudhsagar Falls trek"],
        "tags": ["Beach", "Nightlife", "Heritage"],
        "foods": {"breakfast": "Poi bread with coconut chutney at local bakery", "lunch": "Fish thali at Ritz Classic", "dinner": "Goan prawn curry at Fisherman's Wharf"},
        "stays": ["Eco-cottage at Palolem Beach", "Homestay in Fontainhas Latin Quarter", "Beach hut at Agonda"],
        "activities_pool": [
            {"time": "Morning", "activity": "Sunrise walk on Palolem Beach — collect no shells, leave no footprints", "location": "Palolem Beach", "cost": "Free"},
            {"time": "Morning", "activity": "Cycling tour of Old Goa churches (UNESCO World Heritage)", "location": "Old Goa", "cost": "₹200"},
            {"time": "Morning", "activity": "Kayaking through mangroves at Zuari River", "location": "Zuari River", "cost": "₹500"},
            {"time": "Afternoon", "activity": "Spice plantation tour with organic lunch", "location": "Ponda", "cost": "₹400"},
            {"time": "Afternoon", "activity": "Visit Chapora Fort and Vagator Beach", "location": "Chapora", "cost": "Free"},
            {"time": "Afternoon", "activity": "Explore the colorful streets of Fontainhas", "location": "Panjim", "cost": "Free"},
            {"time": "Evening", "activity": "Sunset dolphin watching cruise", "location": "Sinquerim", "cost": "₹500"},
            {"time": "Evening", "activity": "Live music at a beach shack", "location": "Baga Beach", "cost": "₹300"},
            {"time": "Evening", "activity": "Night market shopping for local crafts", "location": "Arpora", "cost": "₹200"},
        ],
        "eco_tips": ["Use local buses (₹15-40) instead of taxis", "Carry a cloth bag — Goa is going plastic-free", "Choose beach shacks that don't use disposable plates"],
        "best_time": "October–March",
    },
    "Manali": {
        "highlights": ["Solang Valley adventure sports", "Old Manali village walk", "Jogini Waterfall trek"],
        "tags": ["Mountains", "Adventure", "Nature"],
        "foods": {"breakfast": "Aloo paratha with curd at homestay", "lunch": "Sidu and Dham at local dhaba", "dinner": "Trout fish at Lazy Dog Lounge"},
        "stays": ["Himalayan Eco Cottage — solar-powered", "Backpacker hostel in Old Manali", "Apple orchard homestay in Naggar"],
        "activities_pool": [
            {"time": "Morning", "activity": "Trek to Jogini Waterfall through pine forest", "location": "Vashisht", "cost": "Free"},
            {"time": "Morning", "activity": "River rafting on Beas River (eco-operator)", "location": "Kullu-Manali", "cost": "₹800"},
            {"time": "Morning", "activity": "Visit Hadimba Devi Temple (ancient wood carved)", "location": "Manali", "cost": "Free"},
            {"time": "Afternoon", "activity": "Explore Old Manali village and cafes", "location": "Old Manali", "cost": "₹200"},
            {"time": "Afternoon", "activity": "Solang Valley adventure — paragliding or zorbing", "location": "Solang Valley", "cost": "₹1,000"},
            {"time": "Afternoon", "activity": "Visit Naggar Castle and Roerich Art Gallery", "location": "Naggar", "cost": "₹100"},
            {"time": "Evening", "activity": "Hot spring bath at Vashisht Temple", "location": "Vashisht", "cost": "Free"},
            {"time": "Evening", "activity": "Bonfire and stargazing at homestay", "location": "Old Manali", "cost": "Free"},
            {"time": "Evening", "activity": "Walk along Mall Road and shop for woolens", "location": "Mall Road", "cost": "₹300"},
        ],
        "eco_tips": ["Use HRTC public buses (₹15) instead of private taxis", "Carry reusable water bottle — mountain water is clean", "Don't litter on trails — carry a small trash bag"],
        "best_time": "March–June or September–November",
    },
    "Jaipur": {
        "highlights": ["Amber Fort elephant-free tour", "Hawa Mahal sunrise view", "Nahargarh Fort sunset"],
        "tags": ["Heritage", "Culture", "Royal"],
        "foods": {"breakfast": "Pyaaz kachori at Rawat Mishthan Bhandar", "lunch": "Dal Baati Churma at Chokhi Dhani", "dinner": "Laal Maas at 1135 AD"},
        "stays": ["Heritage haveli in old city", "Eco-resort near Nahargarh", "Budget guesthouse in C-Scheme"],
        "activities_pool": [
            {"time": "Morning", "activity": "Sunrise at Hawa Mahal — Palace of Winds", "location": "Hawa Mahal", "cost": "₹50"},
            {"time": "Morning", "activity": "Explore Amber Fort (skip elephant rides — walk up)", "location": "Amber Fort", "cost": "₹200"},
            {"time": "Morning", "activity": "Visit Jantar Mantar astronomical observatory (UNESCO)", "location": "Jantar Mantar", "cost": "₹50"},
            {"time": "Afternoon", "activity": "Block printing workshop with local artisans", "location": "Sanganer", "cost": "₹500"},
            {"time": "Afternoon", "activity": "Explore City Palace museum", "location": "City Palace", "cost": "₹300"},
            {"time": "Afternoon", "activity": "Shop for handmade jewelry at Johari Bazaar", "location": "Johari Bazaar", "cost": "₹200"},
            {"time": "Evening", "activity": "Sunset at Nahargarh Fort overlooking the pink city", "location": "Nahargarh Fort", "cost": "₹200"},
            {"time": "Evening", "activity": "Light and sound show at Amber Fort", "location": "Amber Fort", "cost": "₹300"},
            {"time": "Evening", "activity": "Traditional Rajasthani dinner at Chokhi Dhani", "location": "Chokhi Dhani", "cost": "₹800"},
        ],
        "eco_tips": ["Use Jaipur Metro for intercity travel", "Support local artisans — buy handmade over factory products", "Carry refillable bottle — avoid single-use plastic"],
        "best_time": "October–March",
    },
    "Kerala": {
        "highlights": ["Alleppey houseboat (solar-powered)", "Munnar tea plantation trek", "Wayanad wildlife safari"],
        "tags": ["Nature", "Backwaters", "Ayurveda"],
        "foods": {"breakfast": "Appam with stew at local toddy shop", "lunch": "Kerala sadya (banana leaf feast)", "dinner": "Karimeen (pearl spot fish) at Kochi"},
        "stays": ["Solar-powered houseboat in Alleppey", "Tea estate bungalow in Munnar", "Treehouse in Wayanad"],
        "activities_pool": [
            {"time": "Morning", "activity": "Sunrise canoe ride through backwater villages", "location": "Alleppey", "cost": "₹300"},
            {"time": "Morning", "activity": "Trek through Eravikulam National Park", "location": "Munnar", "cost": "₹150"},
            {"time": "Morning", "activity": "Visit Chinese fishing nets at Fort Kochi", "location": "Fort Kochi", "cost": "Free"},
            {"time": "Afternoon", "activity": "Ayurvedic spa treatment at heritage center", "location": "Kovalam", "cost": "₹1,500"},
            {"time": "Afternoon", "activity": "Tea plantation walk and tasting session", "location": "Munnar", "cost": "₹200"},
            {"time": "Afternoon", "activity": "Kathakali dance performance", "location": "Kochi", "cost": "₹350"},
            {"time": "Evening", "activity": "Sunset from Varkala cliff-top beach", "location": "Varkala", "cost": "Free"},
            {"time": "Evening", "activity": "Night wildlife safari at Periyar", "location": "Thekkady", "cost": "₹500"},
            {"time": "Evening", "activity": "Cooking class — learn to make fish curry", "location": "Fort Kochi", "cost": "₹600"},
        ],
        "eco_tips": ["Choose solar-powered houseboats over diesel ones", "Buy from fair-trade spice shops", "Use KSRTC buses for intercity travel"],
        "best_time": "September–March",
    },
    "Gujarat": {
        "highlights": ["Statue of Unity tour", "Gir Forest Asiatic Lion safari", "Sabarmati Ashram visit", "Laxmi Vilas Palace Tour"],
        "tags": ["Heritage", "Wildlife", "Culture"],
        "foods": {"breakfast": "Fafda and Jalebi at Chandravilas", "lunch": "Authentic Gujarati Thali at Gordhan Thal", "dinner": "Khandvi and Dhokla at local heritage house"},
        "stays": ["Eco-resort in Rann of Kutch", "Heritage hotel in Ahmedabad", "Forest lodge in Gir"],
        "activities_pool": [
            {"time": "Morning", "activity": "Lion Safari at Gir National Park (eco-vehicle)", "location": "Sasan Gir", "cost": "₹800"},
            {"time": "Morning", "activity": "Heritage walk in Old Ahmedabad pols (UNESCO)", "location": "Ahmedabad", "cost": "₹150"},
            {"time": "Morning", "activity": "Visit Sabarmati Ashram (home of Mahatma Gandhi)", "location": "Sabarmati", "cost": "Free"},
            {"time": "Afternoon", "activity": "Visit Adalaj Stepwell (historic architecture)", "location": "Gandhinagar", "cost": "₹50"},
            {"time": "Afternoon", "activity": "Excursion to Statue of Unity (world's tallest)", "location": "Kevadia", "cost": "₹380"},
            {"time": "Afternoon", "activity": "Explore Sun Temple of Modhera", "location": "Modhera", "cost": "₹100"},
            {"time": "Evening", "activity": "Sunset over Rann of Kutch white desert", "location": "Kutch", "cost": "Free"},
            {"time": "Evening", "activity": "Shop for Patola silk at local weavers market", "location": "Patan", "cost": "₹200"},
            {"time": "Evening", "activity": "Stroll around Kankaria Lake and try local snacks", "location": "Ahmedabad", "cost": "₹100"},
        ],
        "eco_tips": ["Carry a water canteen — Rann of Kutch is plastic-controlled", "Hire local registered guides in Gir Forest", "Buy handloom textiles directly from weavers"],
        "best_time": "November–March"
    },
    "West Bengal": {
        "highlights": ["Victoria Memorial colonial walk", "Darjeeling Himalayan Railway (Toy Train)", "Sundarbans tiger reserve boat cruise"],
        "tags": ["Culture", "Hills", "Wildlife"],
        "foods": {"breakfast": "Luchi Alur Dom at local Kolkata cabin", "lunch": "Maach Bhaat (traditional fish meal) at Bhojohori Manna", "dinner": "Rosogolla and Sondesh at Balaram Mullick"},
        "stays": ["Heritage mansion in North Kolkata", "Tea estate retreat in Darjeeling", "Eco-resort in Sundarbans"],
        "activities_pool": [
            {"time": "Morning", "activity": "Sunrise walk around Victoria Memorial", "location": "Kolkata", "cost": "Free"},
            {"time": "Morning", "activity": "Toy Train ride through Himalayan foothills", "location": "Darjeeling", "cost": "₹500"},
            {"time": "Morning", "activity": "Explore Howrah Bridge and local flower bazaar", "location": "Mullick Ghat", "cost": "Free"},
            {"time": "Afternoon", "activity": "Visit Indian Museum (oldest museum in Asia)", "location": "Kolkata", "cost": "₹150"},
            {"time": "Afternoon", "activity": "Trek through organic Darjeeling tea plantations", "location": "Happy Valley", "cost": "₹100"},
            {"time": "Afternoon", "activity": "Explore clay modeling artists village of Kumartuli", "location": "Kumartuli", "cost": "Free"},
            {"time": "Evening", "activity": "Sundarbans mangrove boat cruise at sunset", "location": "Sajnekhali", "cost": "₹400"},
            {"time": "Evening", "activity": "Indulge in famous local sweets and street food", "location": "Park Street", "cost": "₹300"},
            {"time": "Evening", "activity": "Ferry crossing on Hooghly river", "location": "Princep Ghat", "cost": "₹50"},
        ],
        "eco_tips": ["Use local hand-pulled rickshaws or Kolkata metro", "Support local tea pickers in Darjeeling", "Keep Sundarbans clean — carry zero plastic"],
        "best_time": "October–March"
    },
    "Assam": {
        "highlights": ["Kaziranga one-horned rhino safari", "Tea estate heritage walk", "Majuli river island cruise"],
        "tags": ["Wildlife", "Nature", "River"],
        "foods": {"breakfast": "Jolpan (traditional rice cereal) with curd", "lunch": "Assamese thali with duck curry at Paradise Chowk", "dinner": "Aloo Pitika and local bamboo shoot delicacies"},
        "stays": ["Eco-lodge near Kaziranga", "Himalayan tea bungalow", "Bamboo cottage in Majuli"],
        "activities_pool": [
            {"time": "Morning", "activity": "Kaziranga wildlife safari (check for one-horned rhino)", "location": "Kaziranga", "cost": "₹750"},
            {"time": "Morning", "activity": "Boat cruise to Peacock Island & Umananda Temple", "location": "Guwahati", "cost": "₹200"},
            {"time": "Morning", "activity": "Visit Kamakhya Temple (sacred hill shrine)", "location": "Guwahati", "cost": "Free"},
            {"time": "Afternoon", "activity": "Walk through tea estate with picking demonstration", "location": "Jorhat", "cost": "₹150"},
            {"time": "Afternoon", "activity": "Ferry ride to Majuli Island (largest river island)", "location": "Brahmaputra River", "cost": "₹100"},
            {"time": "Afternoon", "activity": "Mask-making workshop with local tribal artisans", "location": "Majuli", "cost": "₹300"},
            {"time": "Evening", "activity": "Sunset cruise on Brahmaputra river", "location": "Guwahati", "cost": "₹500"},
            {"time": "Evening", "activity": "Bihu dance performance and local dinner", "location": "Cultural Hall", "cost": "₹400"},
            {"time": "Evening", "activity": "Shop for Assamese Eri and Muga silk sarees", "location": "Sualkuchi", "cost": "₹200"},
        ],
        "eco_tips": ["Do not disturb wildlife — stay strictly inside safari tracks", "Support handloom weavers of Sualkuchi", "Use public ferry services in Guwahati"],
        "best_time": "November–April"
    },
    "Uttarakhand": {
        "highlights": ["Rishikesh Ganga Aarti", "Valley of Flowers trek", "Nainital Lake boat ride", "Kedarnath ancient temple"],
        "tags": ["Spiritual", "Hills", "Adventure"],
        "foods": {"breakfast": "Aloo Puri with lassi at Chotiwala", "lunch": "Kumaoni thali with Gahat dal and Bhaang ki Chutney", "dinner": "Garhwali chainsoo with hot local rice"},
        "stays": ["Yoga ashram along Ganga", "Eco-homestay in Nainital", "Mountain cabin in Auli"],
        "activities_pool": [
            {"time": "Morning", "activity": "Yoga session at sunrise along the Ganges", "location": "Rishikesh", "cost": "Free"},
            {"time": "Morning", "activity": "Trek to Neer Garh waterfall", "location": "Rishikesh", "cost": "Free"},
            {"time": "Morning", "activity": "Cable car ride to Snow View Point", "location": "Nainital", "cost": "₹250"},
            {"time": "Afternoon", "activity": "Explore Laxman Jhula and Beatles Ashram", "location": "Rishikesh", "cost": "₹150"},
            {"time": "Afternoon", "activity": "Boat ride on Naini Lake", "location": "Nainital", "cost": "₹200"},
            {"time": "Afternoon", "activity": "Visit Jim Corbett museum and eco-trails", "location": "Ramnagar", "cost": "₹100"},
            {"time": "Evening", "activity": "Evening Ganga Aarti ceremony at Triveni Ghat", "location": "Rishikesh", "cost": "Free"},
            {"time": "Evening", "activity": "Traditional dinner overlooking the lake", "location": "Mall Road Nainital", "cost": "₹400"},
            {"time": "Evening", "activity": "Shop for local wooden crafts and woolens", "location": "Bazaar", "cost": "₹200"},
        ],
        "eco_tips": ["Uttarakhand is highly eco-sensitive — bring back all your plastic", "Use shared local jeeps for hill travel", "Stay in local homestays to benefit mountain communities"],
        "best_time": "March–June or October–December"
    },
    "Punjab": {
        "highlights": ["Golden Temple sacred visit", "Wagah Border retreat ceremony", "Jallianwala Bagh history"],
        "tags": ["Spiritual", "History", "Food"],
        "foods": {"breakfast": "Amritsari Kulcha with Chole and Butter", "lunch": "Sarson ka Saag and Makki ki Roti with Lassi", "dinner": "Butter chicken and Tandoori Roti at Kesar Da Dhaba"},
        "stays": ["Heritage farm stay", "Guesthouse near Golden Temple", "Organic farm homestay"],
        "activities_pool": [
            {"time": "Morning", "activity": "Join voluntary community kitchen service (Langar) at Golden Temple", "location": "Amritsar", "cost": "Free"},
            {"time": "Morning", "activity": "Quiet meditation at Golden Temple shrine", "location": "Amritsar", "cost": "Free"},
            {"time": "Morning", "activity": "Visit Jallianwala Bagh memorial", "location": "Amritsar", "cost": "Free"},
            {"time": "Afternoon", "activity": "Explore Maharaja Ranjit Singh Museum", "location": "Amritsar", "cost": "₹50"},
            {"time": "Afternoon", "activity": "Wagah Border beat-the-retreat ceremony", "location": "Attari-Wagah", "cost": "Free"},
            {"time": "Afternoon", "activity": "Visit partition museum", "location": "Amritsar", "cost": "₹20"},
            {"time": "Evening", "activity": "Walk through Amritsar heritage street and shop for Phulkari", "location": "Amritsar", "cost": "₹200"},
            {"time": "Evening", "activity": "Traditional dinner at Kesar Da Dhaba", "location": "Amritsar", "cost": "₹300"},
            {"time": "Evening", "activity": "Attend the sacred night Palki Sahib ceremony", "location": "Golden Temple", "cost": "Free"},
        ],
        "eco_tips": ["Respect temple dress code and head covering requirements", "Carry your own bag for shoes at the Golden Temple", "Support organic farm tourism stays"],
        "best_time": "October–March"
    },
    "Tamil Nadu": {
        "highlights": ["Madurai Meenakshi Temple tour", "Ooty tea garden trek", "Mahabalipuram UNESCO shore temple"],
        "tags": ["Temples", "Hills", "Heritage"],
        "foods": {"breakfast": "Ghee Roast Dosa with Sambhar at Saravana Bhavan", "lunch": "Chettinad meals served on banana leaf", "dinner": "Idli and Vada with filter coffee"},
        "stays": ["Temple town heritage guesthouse", "Eco-resort in Nilgiri Hills", "Beach resort in Mahabalipuram"],
        "activities_pool": [
            {"time": "Morning", "activity": "Explore Shore Temple and monolithic rock-cut shrines", "location": "Mahabalipuram", "cost": "₹40"},
            {"time": "Morning", "activity": "Visit Meenakshi Amman Temple and its Thousand Pillar Hall", "location": "Madurai", "cost": "Free"},
            {"time": "Morning", "activity": "Trek through Doddabetta peak and Ooty Botanical Gardens", "location": "Ooty", "cost": "₹50"},
            {"time": "Afternoon", "activity": "Traditional weaving workshop for Kanchipuram silk", "location": "Kanchipuram", "cost": "Free"},
            {"time": "Afternoon", "activity": "Boat ride in Ooty Lake", "location": "Ooty", "cost": "₹150"},
            {"time": "Afternoon", "activity": "Visit Brihadeeswarar Temple (Chola Architecture)", "location": "Thanjavur", "cost": "Free"},
            {"time": "Evening", "activity": "Sunset walk along Mahabalipuram beach", "location": "Mahabalipuram", "cost": "Free"},
            {"time": "Evening", "activity": "Chettinad cooking demonstration and dinner", "location": "Karaikudi", "cost": "₹500"},
            {"time": "Evening", "activity": "Shop for bronze idols and local crafts", "location": "Thanjavur", "cost": "₹200"},
        ],
        "eco_tips": ["Avoid using leather items inside temple inner sanctums", "Support local spice gardens and coffee growers in Nilgiris", "Choose train travel for the scenic Ooty Mountain Railway"],
        "best_time": "October–March"
    },
    "Karnataka": {
        "highlights": ["Mysore Palace royal walk", "Coorg coffee estate plantation walk", "Hampi UNESCO ruins"],
        "tags": ["Heritage", "Nature", "Palaces"],
        "foods": {"breakfast": "Mysore Masala Dosa with filter coffee at Mylari", "lunch": "Traditional Coorg Pandi curry or vegetarian thali", "dinner": "Bisi Bele Bath and local sweets"},
        "stays": ["Heritage palace hotel in Mysore", "Coffee estate homestay in Coorg", "Boulder view river resort in Hampi"],
        "activities_pool": [
            {"time": "Morning", "activity": "Sunrise walk around Hampi Vijayanagara ruins", "location": "Hampi", "cost": "₹40"},
            {"time": "Morning", "activity": "Mysore Palace morning architectural walk", "location": "Mysore", "cost": "₹100"},
            {"time": "Morning", "activity": "Trek to Abbey Falls through coffee plantation", "location": "Coorg", "cost": "₹50"},
            {"time": "Afternoon", "activity": "Visit Chamundi Hills and Nandi Statue", "location": "Mysore", "cost": "Free"},
            {"time": "Afternoon", "activity": "Explore Hampi Stone Chariot and Virupaksha Temple", "location": "Hampi", "cost": "₹50"},
            {"time": "Afternoon", "activity": "Coracle boat ride on Tungabhadra river", "location": "Hampi", "cost": "₹200"},
            {"time": "Evening", "activity": "Sunset view from Hemakuta hill", "location": "Hampi", "cost": "Free"},
            {"time": "Evening", "activity": "Watch Mysore Palace lit up (Sundays & holidays)", "location": "Mysore", "cost": "Free"},
            {"time": "Evening", "activity": "Shop for sandalwood items and Mysore Silk", "location": "Government Emporium", "cost": "₹200"},
        ],
        "eco_tips": ["Do not climb on fragile heritage pillars in Hampi", "Support eco-certified coffee growers in Coorg", "Use local eco-friendly auto rickshaws for Hampi tours"],
        "best_time": "October–March"
    },
}

# Generic template for destinations not in our database
DEFAULT_DATA = {
    "highlights": ["Local heritage walk", "Nature trail exploration", "Traditional market visit"],
    "tags": ["Travel", "Culture", "Nature"],
    "foods": {"breakfast": "Local speciality at popular morning eatery", "lunch": "Regional thali at recommended restaurant", "dinner": "Traditional cuisine at heritage restaurant"},
    "stays": ["Eco-friendly homestay", "Budget-friendly local guesthouse", "Heritage property"],
    "activities_pool": [
        {"time": "Morning", "activity": "Explore local heritage sites and temples", "location": "City center", "cost": "₹100"},
        {"time": "Morning", "activity": "Nature walk or park visit", "location": "Local park/trail", "cost": "Free"},
        {"time": "Morning", "activity": "Visit the local museum or art gallery", "location": "City center", "cost": "₹150"},
        {"time": "Afternoon", "activity": "Local handicraft market exploration", "location": "Old market area", "cost": "₹200"},
        {"time": "Afternoon", "activity": "Try local street food walking tour", "location": "Food street", "cost": "₹300"},
        {"time": "Afternoon", "activity": "Visit a nearby scenic viewpoint", "location": "Outskirts", "cost": "₹100"},
        {"time": "Evening", "activity": "Sunset at the most scenic spot in the area", "location": "Popular viewpoint", "cost": "Free"},
        {"time": "Evening", "activity": "Cultural show or local music performance", "location": "Cultural center", "cost": "₹400"},
        {"time": "Evening", "activity": "Evening bazaar shopping for souvenirs", "location": "Night market", "cost": "₹200"},
    ],
    "eco_tips": ["Use public transport instead of private vehicles", "Carry a reusable water bottle", "Support local artisans and buy handmade"],
    "best_time": "October–March (winter) or March–June (summer)",
}


def _generate_template_itinerary(destination: str, duration: int, budget: int, travel_style: str, eco_focus: bool) -> dict:
    """Generate itinerary from curated templates — always works, no API needed."""

    # Find matching destination data (case-insensitive partial match)
    dest_key = None
    for key in DESTINATION_DATA:
        if key.lower() in destination.lower() or destination.lower() in key.lower():
            dest_key = key
            break

    data = DESTINATION_DATA.get(dest_key, DEFAULT_DATA)
    daily_budget = budget // duration

    # Distribute budget
    accom_pct, food_pct, transport_pct, activity_pct = 0.35, 0.25, 0.20, 0.20
    budget_summary = {
        "total": f"₹{budget:,}",
        "accommodation": f"₹{int(budget * accom_pct):,}",
        "food": f"₹{int(budget * food_pct):,}",
        "transport": f"₹{int(budget * transport_pct):,}",
        "activities": f"₹{int(budget * activity_pct):,}",
    }

    # Build daily plan
    activities_pool = list(data["activities_pool"])
    random.shuffle(activities_pool)

    daily_plan = []
    for day_num in range(1, duration + 1):
        # Pick 3 activities for the day (morning, afternoon, evening)
        day_activities = []
        for time_slot in ["Morning", "Afternoon", "Evening"]:
            matching = [a for a in activities_pool if a["time"] == time_slot and a not in day_activities]
            if matching:
                act = matching[0]
                day_activities.append(act)
                activities_pool.remove(act)
            else:
                # Recycle pool if exhausted
                activities_pool = list(data["activities_pool"])
                random.shuffle(activities_pool)
                matching = [a for a in activities_pool if a["time"] == time_slot]
                if matching:
                    day_activities.append(matching[0])

        titles = [
            "Arrival & Local Exploration",
            "Adventure & Cultural Immersion",
            "Heritage & Nature Discovery",
            "Off-Beat Exploration Day",
            "Local Life & Hidden Gems",
            "Markets, Food & Festivities",
            "Spiritual & Scenic Highlights",
            "Active Day — Trekking & Sports",
            "Relaxation & Farewell Tour",
            "Final Exploration & Departure",
        ]

        daily_plan.append({
            "day": day_num,
            "title": titles[(day_num - 1) % len(titles)],
            "activities": day_activities,
            "meals": data["foods"],
            "accommodation": data["stays"][(day_num - 1) % len(data["stays"])],
            "eco_tip": data["eco_tips"][(day_num - 1) % len(data["eco_tips"])],
            "daily_cost": f"₹{daily_budget:,}",
        })

    return {
        "destination": destination,
        "duration": f"{duration} days",
        "budget_summary": budget_summary,
        "eco_score": 85 if eco_focus else 65,
        "highlights": data["highlights"],
        "tags": data["tags"],
        "daily_plan": daily_plan,
        "packing_tips": [
            "Reusable water bottle and cloth bags",
            "Comfortable walking shoes for exploration",
            "Light layers for temperature changes",
        ],
        "sustainability_tips": data["eco_tips"],
        "best_time_to_visit": data.get("best_time", "October–March"),
        "_ai_provider": "SmartTrip Template Engine (offline)",
    }


# ── JSON Parser ───────────────────────────────────────────────────────────────

def _parse_json(text: str) -> dict | None:
    """Try multiple strategies to extract JSON from AI response."""
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    # Try markdown code fence
    match = re.search(r'```(?:json)?\s*([\s\S]*?)```', text)
    if match:
        try:
            return json.loads(match.group(1).strip())
        except json.JSONDecodeError:
            pass

    # Try finding JSON object
    match = re.search(r'\{[\s\S]*\}', text)
    if match:
        try:
            return json.loads(match.group(0))
        except json.JSONDecodeError:
            pass

    return None


# ── Main Entry Point ─────────────────────────────────────────────────────────

def _build_cache_key(
    destination: str,
    duration: int,
    budget: int,
    travel_style: str,
    eco_focus: bool,
    preferences: str,
) -> str:
    payload = json.dumps(
        {
            "d": (destination or "").strip().lower(),
            "dur": int(duration),
            "b": int(budget),
            "s": (travel_style or "").strip().lower(),
            "e": bool(eco_focus),
            "p": (preferences or "").strip().lower(),
        },
        sort_keys=True,
    )
    return hashlib.sha256(payload.encode()).hexdigest()


def _finalize_itinerary(
    result: dict,
    destination: str,
    duration: int,
    travel_style: str,
    eco_focus: bool,
    geo_data: dict,
) -> dict:
    """Attach verified code-computed CO2/eco_score and Overpass route coordinates."""
    carbon = calculate_carbon_and_eco_score(destination, duration, travel_style, eco_focus)
    result["eco_score"] = carbon["eco_score"]
    result["carbon_analysis"] = carbon
    return enrich_itinerary_with_routes(result, geo_data)


async def generate_itinerary(
    destination: str,
    duration: int,
    budget: int,
    travel_style: str = "Balanced",
    eco_focus: bool = True,
    preferences: str = "",
) -> dict:
    """
    Generate a sustainable travel itinerary grounded in OpenStreetMap Overpass places,
    with SHA-256 request caching, Pydantic schema validation, and deterministic CO2/eco scoring.
    """
    cache_key = _build_cache_key(destination, duration, budget, travel_style, eco_focus, preferences)
    cached_entry = ITINERARY_CACHE.get(cache_key)
    if cached_entry and (time.time() - cached_entry[0]) < CACHE_TTL_SECONDS:
        cached_copy = json.loads(json.dumps(cached_entry[1]))
        cached_copy["cached"] = True
        return cached_copy

    # Ground in real OpenStreetMap POIs via Overpass
    geo_data = await asyncio.to_thread(fetch_verified_places, destination)
    verified_places = geo_data.get("places") or []
    places_block = ""
    if verified_places:
        place_lines = ", ".join(f"{p['name']} ({p['category']})" for p in verified_places[:12])
        places_block = (
            f"\n- VERIFIED REAL PLACES IN {destination} (use & arrange these real OpenStreetMap spots into daily clusters): "
            f"{place_lines}"
        )

    pref_lines = [f"- Additional Preferences: {preferences}"] if preferences else []
    if places_block:
        pref_lines.append(places_block)
    extra = "\n".join(pref_lines)
    eco_text = "High — prioritize eco-friendly transport (trains/buses), homestays, and activities" if eco_focus else "Standard"

    prompt = ITINERARY_PROMPT.format(
        destination=destination,
        duration=duration,
        budget=budget,
        travel_style=travel_style,
        eco_focus=eco_text,
        extra_preferences=extra,
    )

    result = None

    # Strategy 1: Gemini
    print(f"[AI] Trying Gemini models for {destination}...")
    result = await _try_gemini(prompt)
    if result:
        print(f"[AI] [OK] Success with {result.get('_ai_provider', 'Gemini')}")

    # Strategy 2: Ollama Local AI (dev only)
    if not result:
        result = await _try_ollama(prompt)
        if result:
            print(f"[AI] [OK] Success with {result.get('_ai_provider', 'Ollama')}")

    # Strategy 3: Hugging Face (only when HF_TOKEN set)
    if not result:
        result = await _try_huggingface(prompt)
        if result:
            print(f"[AI] [OK] Success with {result.get('_ai_provider', 'HuggingFace')}")

    # Strategy 4: Template engine (offline fallback)
    if not result:
        print("[AI] Using smart template engine (offline fallback)...")
        result = _generate_template_itinerary(destination, duration, budget, travel_style, eco_focus)

    finalized = _finalize_itinerary(result, destination, duration, travel_style, eco_focus, geo_data)
    finalized["cached"] = False

    if len(ITINERARY_CACHE) >= 100:
        ITINERARY_CACHE.clear()
    ITINERARY_CACHE[cache_key] = (time.time(), json.loads(json.dumps(finalized)))
    return finalized
