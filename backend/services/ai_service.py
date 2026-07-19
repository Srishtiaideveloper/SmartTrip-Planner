"""
AI Service — Google Gemini Integration for SmartTrip Planner.

Handles all communication with the Google Gemini API to generate
AI-powered sustainable travel itineraries.
"""

import json
import re
import google.generativeai as genai
from config import GEMINI_API_KEY

# ── Configure Gemini ──────────────────────────────────────────────────────────

genai.configure(api_key=GEMINI_API_KEY)

# Use Gemini 1.5 Flash — fast, free tier, great for structured outputs
model = genai.GenerativeModel(
    model_name="gemini-1.5-flash",
    generation_config={
        "temperature": 0.7,
        "top_p": 0.9,
        "max_output_tokens": 4096,
        "response_mime_type": "application/json",
    },
)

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


# ── Generate Itinerary ────────────────────────────────────────────────────────

async def generate_itinerary(
    destination: str,
    duration: int,
    budget: int,
    travel_style: str = "Balanced",
    eco_focus: bool = True,
    preferences: str = "",
) -> dict:
    """
    Call Google Gemini to generate a sustainable travel itinerary.

    Args:
        destination: The travel destination in India.
        duration: Number of days (1-14).
        budget: Total budget in INR.
        travel_style: One of Adventure, Cultural, Relaxation, Family, Balanced.
        eco_focus: Whether to prioritize eco-friendly options.
        preferences: Additional traveler preferences.

    Returns:
        dict: Structured itinerary JSON from the AI.

    Raises:
        Exception: If the Gemini API call fails.
    """
    # Build the prompt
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

    try:
        # Call Gemini API
        response = model.generate_content(
            [SYSTEM_PROMPT, prompt],
        )

        # Parse the JSON response
        response_text = response.text.strip()

        # Try to extract JSON from the response
        try:
            itinerary = json.loads(response_text)
        except json.JSONDecodeError:
            # Try to find JSON block in markdown code fences
            json_match = re.search(r'```(?:json)?\s*([\s\S]*?)```', response_text)
            if json_match:
                itinerary = json.loads(json_match.group(1).strip())
            else:
                # Last resort: try to find JSON object
                json_match = re.search(r'\{[\s\S]*\}', response_text)
                if json_match:
                    itinerary = json.loads(json_match.group(0))
                else:
                    raise ValueError("Could not parse AI response as JSON")

        return itinerary

    except Exception as e:
        error_msg = str(e)
        if "429" in error_msg or "quota" in error_msg.lower():
            raise Exception(
                "AI rate limit reached. Please wait a moment and try again."
            )
        elif "403" in error_msg or "api key" in error_msg.lower():
            raise Exception(
                "AI service configuration error. Please contact support."
            )
        else:
            raise Exception(f"AI generation failed: {error_msg}")
