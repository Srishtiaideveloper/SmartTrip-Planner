"""
Verified Carbon Footprint & Eco-Score Calculator for SmartTrip Planner.
Computes transport emissions and sustainability scores deterministically
using published passenger-km emission factors (DEFRA / IPCC / Indian Railways).
"""

# Published emission factors in kg CO2 per passenger-km
EMISSION_FACTORS_KG_PER_KM = {
    "flight": 0.255,
    "car": 0.171,
    "bus": 0.089,
    "ev_cab": 0.053,
    "train": 0.041,
    "walk_cycle": 0.0,
}

# Estimated round-trip intercity transit distances (km) from common regional hubs
DESTINATION_ROUNDTRIP_KM = {
    "manali": 1080,
    "shimla": 700,
    "goa": 1160,
    "jaipur": 560,
    "kerala": 1200,
    "kochi": 1100,
    "munnar": 1220,
    "shillong": 980,
    "rishikesh": 480,
    "udaipur": 820,
    "darjeeling": 1140,
    "hampi": 720,
    "varanasi": 840,
    "coorg": 540,
    "ladakh": 1600,
    "leh": 1600,
}


def estimate_trip_distance_km(destination: str, duration: int) -> dict:
    """Estimate round-trip transit distance plus local daily exploration distance."""
    clean = (destination or "").strip().lower()
    intercity_km = 650
    for key, km in DESTINATION_ROUNDTRIP_KM.items():
        if key in clean:
            intercity_km = km
            break
    local_km = max(1, duration) * 25
    return {
        "intercity_km": intercity_km,
        "local_km": local_km,
        "total_km": intercity_km + local_km,
    }


def calculate_carbon_and_eco_score(
    destination: str,
    duration: int,
    travel_style: str = "Balanced",
    eco_focus: bool = True,
) -> dict:
    """
    Calculate verified per-mode CO2 emissions (kg), savings vs flight/car,
    per-trip carbon budget, visible formula, and deterministic eco_score (0-100).
    """
    days = max(1, int(duration or 1))
    dist = estimate_trip_distance_km(destination, days)
    intercity_km = dist["intercity_km"]
    local_km = dist["local_km"]
    total_km = dist["total_km"]

    # Calculate full-trip CO2 for each transport mode
    train_kg = round(
        intercity_km * EMISSION_FACTORS_KG_PER_KM["train"]
        + local_km * EMISSION_FACTORS_KG_PER_KM["bus"],
        1,
    )
    bus_kg = round(total_km * EMISSION_FACTORS_KG_PER_KM["bus"], 1)
    car_kg = round(total_km * EMISSION_FACTORS_KG_PER_KM["car"], 1)
    flight_kg = round(
        intercity_km * EMISSION_FACTORS_KG_PER_KM["flight"]
        + local_km * EMISSION_FACTORS_KG_PER_KM["car"],
        1,
    )

    recommended_mode = "train" if eco_focus else "bus"
    chosen_kg = train_kg if eco_focus else bus_kg

    savings_vs_flight_kg = round(max(0.0, flight_kg - chosen_kg), 1)
    savings_vs_car_kg = round(max(0.0, car_kg - chosen_kg), 1)

    # Per-trip sustainable carbon budget: 25 kg CO2/day + 35 kg base allowance
    carbon_budget_kg = round(days * 25 + 35, 1)
    within_budget = chosen_kg <= carbon_budget_kg

    # Deterministic Eco-Score (0-100) from verified reduction vs flight + budget adherence
    reduction_pct = (savings_vs_flight_kg / flight_kg * 100.0) if flight_kg > 0 else 50.0
    style_bonus = 6 if (travel_style or "").lower() in {"cultural", "nature", "balanced"} else 3
    eco_bonus = 8 if eco_focus else 0
    budget_bonus = 5 if within_budget else 0

    eco_score = int(round(min(98, max(55, 25 + reduction_pct * 0.68 + style_bonus + eco_bonus + budget_bonus))))

    mode_label = "Train + Local Bus" if eco_focus else "Intercity Bus"
    formula = (
        f"({intercity_km} km × {EMISSION_FACTORS_KG_PER_KM['train']} kg/km train + "
        f"{local_km} km × {EMISSION_FACTORS_KG_PER_KM['bus']} kg/km local bus = {train_kg} kg) "
        f"vs Flight ({intercity_km} km × {EMISSION_FACTORS_KG_PER_KM['flight']} + "
        f"{local_km} km × {EMISSION_FACTORS_KG_PER_KM['car']} = {flight_kg} kg)"
    )
    headline = f"{mode_label} saves {savings_vs_flight_kg} kg CO₂ vs flight"

    return {
        "eco_score": eco_score,
        "recommended_mode": mode_label,
        "distance_km": total_km,
        "intercity_km": intercity_km,
        "local_km": local_km,
        "emissions_kg": {
            "train": train_kg,
            "bus": bus_kg,
            "car": car_kg,
            "flight": flight_kg,
        },
        "chosen_emissions_kg": chosen_kg,
        "flight_emissions_kg": flight_kg,
        "savings_vs_flight_kg": savings_vs_flight_kg,
        "savings_vs_car_kg": savings_vs_car_kg,
        "carbon_budget_kg": carbon_budget_kg,
        "within_budget": within_budget,
        "emission_factors": EMISSION_FACTORS_KG_PER_KM,
        "formula": formula,
        "headline": headline,
    }
