# PROMPTS.md — AI Prompt Engineering Log

## SmartTrip Planner — Sustainable Travel Itinerary Generator
**AI Provider:** Google Gemini (gemini-1.5-flash)  
**Feature:** Generate personalized, eco-friendly travel itineraries for destinations in India

---

## System Prompt (Used in Production)

```
You are SmartTrip AI — an expert sustainable travel planner for India.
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
8. ALWAYS respond in the exact JSON format specified.
```

---

## Prompt Variation 1: Minimal Prompt (Baseline)

### Prompt
```
Create a 3-day travel itinerary for Manali with a budget of ₹15,000.
Return the result as JSON with daily_plan, budget_summary, and eco_score.
```

### Example Input
- Destination: Manali
- Duration: 3 days
- Budget: ₹15,000

### Example Output (Summarized)
```json
{
  "destination": "Manali",
  "eco_score": 65,
  "daily_plan": [
    { "day": 1, "title": "Arrival Day", "activities": ["Check into hotel", "Visit Mall Road"] },
    { "day": 2, "title": "Adventure Day", "activities": ["Solang Valley", "Paragliding"] },
    { "day": 3, "title": "Departure", "activities": ["Old Manali", "Departure"] }
  ]
}
```

### Analysis
Very generic output. Activities were tourist-trap focused (Mall Road, Solang Valley). No eco-friendly suggestions, no local food recommendations, no realistic budget breakdowns. The JSON structure was inconsistent and missing fields.

---

## Prompt Variation 2: Structured Prompt with Role (Improved)

### Prompt
```
You are a sustainable travel expert for India. Create a 3-day itinerary for Manali, 
Himachal Pradesh for a budget-conscious eco-traveler.

Budget: ₹15,000
Style: Adventure
Eco-Focus: High

Include for each day:
- Morning, afternoon, evening activities with locations and costs
- Local food recommendations (breakfast, lunch, dinner)
- Eco-friendly accommodation suggestion
- One sustainability tip

Also include: overall eco_score (0-100), budget breakdown, packing tips.
Return as valid JSON.
```

### Example Output (Summarized)
```json
{
  "destination": "Manali, Himachal Pradesh",
  "eco_score": 82,
  "budget_summary": { "total": "₹15,000", "accommodation": "₹4,500", "food": "₹3,000", "transport": "₹3,500", "activities": "₹4,000" },
  "daily_plan": [
    {
      "day": 1,
      "title": "Arrival & Old Manali Exploration",
      "activities": [
        { "time": "Morning", "activity": "Travel by Volvo bus from Delhi", "cost": "₹1,200" },
        { "time": "Afternoon", "activity": "Check into Himalayan Eco Lodge", "cost": "₹1,500/night" },
        { "time": "Evening", "activity": "Walk through Old Manali village", "cost": "Free" }
      ],
      "meals": { "lunch": "Sidu and Dham at local dhaba", "dinner": "Trout fish at Lazy Dog" },
      "eco_tip": "Carry a reusable water bottle — Manali tap water is drinkable"
    }
  ]
}
```

### Analysis
Much better! Included eco-friendly transport (Volvo bus instead of flight), local food names (Sidu, Dham), realistic costs, and genuine eco tips. But the output format was still sometimes inconsistent — sometimes missing the meals key or using different field names.

---

## Prompt Variation 3: Full System + User Prompt with JSON Schema (Production — BEST) ✅

### Prompt
```
[System Prompt — as documented above]

Create a detailed 3-day travel itinerary for Manali, India.

TRAVELER PREFERENCES:
- Budget: ₹15,000
- Travel Style: Adventure
- Eco-Friendly Focus: High — prioritize eco-friendly transport, stays, and activities

Respond in this EXACT JSON format:
{
  "destination": "Manali",
  "duration": "3 days",
  "budget_summary": { "total": "₹15,000", "accommodation": "₹...", "food": "₹...", "transport": "₹...", "activities": "₹..." },
  "eco_score": <number 0-100>,
  "highlights": ["highlight1", "highlight2", "highlight3"],
  "tags": ["tag1", "tag2", "tag3"],
  "daily_plan": [
    {
      "day": 1,
      "title": "Day title",
      "activities": [{ "time": "Morning", "activity": "...", "location": "...", "cost": "₹..." }],
      "meals": { "breakfast": "...", "lunch": "...", "dinner": "..." },
      "accommodation": "Eco-friendly stay",
      "eco_tip": "...",
      "daily_cost": "₹..."
    }
  ],
  "packing_tips": ["tip1", "tip2"],
  "sustainability_tips": ["tip1", "tip2"],
  "best_time_to_visit": "Month/Season"
}
```

### Example Output (Summarized)
```json
{
  "destination": "Manali",
  "duration": "3 days",
  "eco_score": 88,
  "budget_summary": { "total": "₹15,000", "accommodation": "₹4,200", "food": "₹2,800", "transport": "₹4,000", "activities": "₹4,000" },
  "highlights": ["Hampta Pass trail", "Old Manali cafés", "Jogini Waterfall trek"],
  "tags": ["Adventure", "Mountains", "Eco-Friendly"],
  "daily_plan": [
    {
      "day": 1,
      "title": "Arrival & Old Manali Discovery",
      "activities": [
        { "time": "Morning", "activity": "Overnight Volvo bus from Delhi (eco-friendly vs. flight)", "location": "ISBT Delhi → Manali", "cost": "₹1,200" },
        { "time": "Afternoon", "activity": "Check into Himalayan Eco Cottage — solar-powered homestay", "location": "Old Manali", "cost": "₹1,400/night" },
        { "time": "Evening", "activity": "Explore Old Manali village and Manu Temple", "location": "Old Manali", "cost": "Free" }
      ],
      "meals": {
        "breakfast": "Included at homestay — local paratha with curd",
        "lunch": "Sidu (steamed wheat bread) & Dham at Chopsticks restaurant",
        "dinner": "Fresh river trout at Lazy Dog Lounge"
      },
      "accommodation": "Himalayan Eco Cottage — solar-powered, locally owned",
      "eco_tip": "Use public buses to travel within Manali instead of private taxis — ₹10 vs ₹300",
      "daily_cost": "₹3,800"
    }
  ],
  "packing_tips": ["Reusable water bottle — Manali tap water is drinkable", "Layers for 5-25°C range", "Trekking shoes for waterfall trails"],
  "sustainability_tips": ["Use HRTC buses instead of private vehicles", "Carry cloth bags — plastic is banned in HP", "Support local artisans at Tibetan market"],
  "best_time_to_visit": "March–June or September–November"
}
```

### Analysis
**This is the production prompt.** It produces the best results because:
1. **Strict JSON schema** — The explicit format ensures consistent, parseable output every time. Using `response_mime_type: "application/json"` in the Gemini config forces valid JSON.
2. **System prompt sets the role** — "SmartTrip AI" creates a consistent persona that prioritizes sustainability, local experiences, and realistic Indian pricing.
3. **Structured preferences** — Separating budget, style, and eco-focus as explicit parameters lets the AI tailor each dimension independently.
4. **Real local knowledge** — The output consistently includes actual restaurant names, local dish names (Sidu, Dham), real transport options (HRTC buses), and genuine cultural tips (plastic ban in HP).

---

## Key Learnings

| Aspect | Finding |
|--------|---------|
| **JSON reliability** | Setting `response_mime_type: "application/json"` in Gemini config is the single most impactful change for structured output |
| **Temperature** | 0.7 gives creative but grounded suggestions; 1.0 was too random with costs |
| **Role prompting** | "Sustainable travel expert for India" produced more authentic local recommendations than generic "travel planner" |
| **Budget realism** | Explicitly saying "All costs in INR (₹)" prevented the AI from defaulting to USD pricing |
| **Eco scoring** | Providing a 0-100 scale with criteria made eco_scores consistent across generations |
