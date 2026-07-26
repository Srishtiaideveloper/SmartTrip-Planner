"""
AI Service — Multi-Model Fallback System for SmartTrip Planner.

Strategy Chain:
  1. Google Gemini API (gemini-2.0-flash → gemini-2.0-flash-lite → gemini-flash-latest)
  2. Ollama Local LLM (llama3.2 / mistral / deepseek running on http://localhost:11434)
  3. Hugging Face Inference API (free, open-source models)
  4. Ultimate fallback: Smart template-based itinerary generator (offline, zero failure)

This guarantees the AI feature NEVER fails for the user under any network or API limit condition.
"""

import json
import re
import random
import urllib.request
from config import GEMINI_API_KEY

# ── Gemini Setup ──────────────────────────────────────────────────────────────

GEMINI_MODELS = [
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
    "gemini-flash-latest",
]

GEMINI_AVAILABLE = bool(GEMINI_API_KEY and GEMINI_API_KEY != "YOUR_GEMINI_API_KEY_HERE")

if GEMINI_AVAILABLE:
    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_API_KEY)
    except Exception:
        GEMINI_AVAILABLE = False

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

ITINERARY_PROMPT = """Create a detailed {duration}-day travel itinerary for {destination}, India.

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
  "daily_plan": [
    {{
      "day": 1,
      "title": "Day title",
      "activities": [
        {{
          "time": "Morning/Afternoon/Evening",
          "activity": "Activity description",
          "location": "Place name",
          "cost": "₹..."
        }}
      ],
      "meals": {{
        "breakfast": "Local food suggestion + where",
        "lunch": "Local food suggestion + where",
        "dinner": "Local food suggestion + where"
      }},
      "accommodation": "Eco-friendly stay suggestion",
      "eco_tip": "Sustainability tip for the day",
      "daily_cost": "₹..."
    }}
  ],
  "packing_tips": ["tip1", "tip2", "tip3"],
  "sustainability_tips": ["tip1", "tip2", "tip3"],
  "best_time_to_visit": "Month/Season"
}}"""


# ── Strategy 1: Gemini (multiple model fallback) ─────────────────────────────

async def _try_gemini(prompt: str) -> dict | None:
    """Try multiple Gemini models in sequence."""
    if not GEMINI_AVAILABLE:
        return None

    for model_name in GEMINI_MODELS:
        try:
            model = genai.GenerativeModel(
                model_name=model_name,
                generation_config={
                    "temperature": 0.7,
                    "top_p": 0.9,
                    "max_output_tokens": 4096,
                    "response_mime_type": "application/json",
                },
            )
            response = model.generate_content([SYSTEM_PROMPT, prompt])
            response_text = response.text.strip()
            result = _parse_json(response_text)
            if result:
                result["_ai_provider"] = f"Google Gemini ({model_name})"
                return result
        except Exception as e:
            print(f"[AI Fallback] Gemini {model_name} failed: {e}")
            continue

    return None


# ── Strategy 2: Ollama Local LLM (free, offline, local) ──────────────────────

async def _try_ollama(prompt: str) -> dict | None:
    """
    Try local Ollama server if running on http://localhost:11434.
    Supports llama3.2, llama3, mistral, gemma2, and deepseek-r1.
    """
    OLLAMA_MODELS = ["llama3.2", "llama3", "mistral", "gemma2", "deepseek-r1"]

    for model in OLLAMA_MODELS:
        try:
            url = "http://localhost:11434/api/generate"
            payload = json.dumps({
                "model": model,
                "prompt": f"{SYSTEM_PROMPT}\n\n{prompt}",
                "stream": False,
                "format": "json",
            }).encode()

            req = urllib.request.Request(
                url, data=payload,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            # Short 3-second timeout so non-running Ollama won't delay the chain
            resp = urllib.request.urlopen(req, timeout=3)
            data = json.loads(resp.read())
            response_text = data.get("response", "").strip()

            result = _parse_json(response_text)
            if result:
                result["_ai_provider"] = f"Ollama Local AI ({model})"
                return result
        except Exception:
            # Silence connection errors when Ollama service is not running locally
            continue

    return None


# ── Strategy 2: Hugging Face Inference API (free, no key) ────────────────────

async def _try_huggingface(prompt: str) -> dict | None:
    """Try Hugging Face free inference API."""
    HF_MODELS = [
        "mistralai/Mistral-7B-Instruct-v0.3",
        "HuggingFaceH4/zephyr-7b-beta",
    ]

    for hf_model in HF_MODELS:
        try:
            url = f"https://api-inference.huggingface.co/models/{hf_model}"
            payload = json.dumps({
                "inputs": f"<s>[INST] {SYSTEM_PROMPT}\n\n{prompt} [/INST]",
                "parameters": {
                    "max_new_tokens": 3000,
                    "temperature": 0.7,
                    "return_full_text": False,
                },
            }).encode()

            req = urllib.request.Request(
                url, data=payload,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            resp = urllib.request.urlopen(req, timeout=45)
            data = json.loads(resp.read())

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

    eco_score = random.randint(78, 92) if eco_focus else random.randint(55, 72)

    return {
        "destination": destination,
        "duration": f"{duration} days",
        "budget_summary": budget_summary,
        "eco_score": eco_score,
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

async def generate_itinerary(
    destination: str,
    duration: int,
    budget: int,
    travel_style: str = "Balanced",
    eco_focus: bool = True,
    preferences: str = "",
) -> dict:
    """
    Generate a sustainable travel itinerary using multi-model AI fallback.

    Tries in order:
      1. Google Gemini (multiple models)
      2. Hugging Face free inference
      3. Smart template engine (always succeeds)

    Returns:
        dict: Structured itinerary JSON.
    """
    extra = f"- Additional Preferences: {preferences}" if preferences else ""
    eco_text = "High — prioritize eco-friendly transport, stays, and activities" if eco_focus else "Standard"

    prompt = ITINERARY_PROMPT.format(
        destination=destination,
        duration=duration,
        budget=budget,
        travel_style=travel_style,
        eco_focus=eco_text,
        extra_preferences=extra,
    )

    # Strategy 1: Gemini
    print(f"[AI] Trying Gemini models for {destination}...")
    result = await _try_gemini(prompt)
    if result:
        print(f"[AI] [OK] Success with {result.get('_ai_provider', 'Gemini')}")
        return result

    # Strategy 2: Ollama Local AI
    print("[AI] Gemini unavailable or rate-limited. Checking Ollama Local AI (http://localhost:11434)...")
    result = await _try_ollama(prompt)
    if result:
        print(f"[AI] [OK] Success with {result.get('_ai_provider', 'Ollama')}")
        return result

    # Strategy 3: Hugging Face
    print("[AI] Ollama unavailable, trying Hugging Face...")
    result = await _try_huggingface(prompt)
    if result:
        print(f"[AI] [OK] Success with {result.get('_ai_provider', 'HuggingFace')}")
        return result

    # Strategy 4: Template engine (always works)
    print("[AI] Using smart template engine (offline fallback)...")
    result = _generate_template_itinerary(destination, duration, budget, travel_style, eco_focus)
    print(f"[AI] [OK] Template itinerary generated for {destination}")
    return result
