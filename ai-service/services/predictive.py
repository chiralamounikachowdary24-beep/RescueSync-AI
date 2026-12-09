import numpy as np
from typing import Dict, Any


def analyze_predictive_intelligence(payload: Dict[str, Any]) -> Dict[str, Any]:
    rainfall = float(payload.get("rainfallMmHr", 45.0))
    wind = float(payload.get("windSpeedKmh", 35.0))
    pop = int(payload.get("affectedPopulation", 2000))
    hist_count = int(payload.get("historicalEmergenciesCount", 3))
    dist_km = float(payload.get("routeDistanceKm", 15.0))
    roadblocks = int(payload.get("roadblocksCount", 1))
    vehicle_type = str(payload.get("vehicleType", "Truck"))

    # A. Emergency Risk Prediction (Statistical Weighted Model)
    rain_factor = min(1.0, rainfall / 100.0)
    wind_factor = min(1.0, wind / 120.0)
    pop_factor = min(1.0, np.log10(max(10, pop)) / 5.0)
    hist_factor = min(1.0, hist_count / 10.0)

    risk_score = round(float((rain_factor * 0.35 + wind_factor * 0.20 + pop_factor * 0.30 + hist_factor * 0.15) * 100), 1)
    risk_category = "CRITICAL" if risk_score >= 75 else "HIGH" if risk_score >= 55 else "MODERATE" if risk_score >= 35 else "LOW"

    # B. Supply Demand Forecasting (Per-capita statistical forecast over 24h, 48h, 72h)
    horizons = [
        {"horizon": "24h", "multiplier": 1.0},
        {"horizon": "48h", "multiplier": 1.85},
        {"horizon": "72h", "multiplier": 2.6},
    ]
    demand_forecast = []
    for h in horizons:
        m = h["multiplier"]
        demand_forecast.append({
            "horizon": h["horizon"],
            "drinkingWaterLiters": int(pop * 3 * m),
            "foodPackets": int(pop * 2 * m),
            "medicalKits": int(max(10, pop * 0.15 * m)),
            "blankets": int(max(20, pop * 0.5 * m)),
            "temporaryShelters": int(max(5, pop * 0.08 * m)),
        })

    # C. Delivery Delay Prediction
    base_dur = (dist_km / 34.0) * 60.0
    roadblock_delay = roadblocks * 14.0
    weather_delay = (rainfall / 10.0) * 2.5 + (wind / 20.0) * 1.5
    veh_factor = 1.25 if vehicle_type == "Heavy_Carrier" and rainfall > 50 else 1.0
    estimated_delay_min = round((roadblock_delay + weather_delay) * veh_factor, 1)
    delay_risk = "HIGH" if estimated_delay_min >= 25 else "MODERATE" if estimated_delay_min >= 12 else "LOW"

    return {
        "disclaimer": "Academic statistical demonstration model — forecasts and simulations are decision-support estimates, not operational certainties.",
        "riskPrediction": {
            "riskScore": risk_score,
            "riskCategory": risk_category,
            "confidence": 0.84,
            "contributingFactors": [
                {"factor": "Rainfall Intensity", "value": f"{rainfall} mm/hr", "weight": "35%"},
                {"factor": "Population Exposure", "value": f"{pop:,}", "weight": "30%"},
                {"factor": "Wind Speed", "value": f"{wind} km/h", "weight": "20%"},
                {"factor": "Historical Vulnerability", "value": f"{hist_count} records", "weight": "15%"},
            ],
            "recommendedAction": "Activate Level-2 EOC monitoring and pre-position water/medical reserves." if risk_score >= 55 else "Maintain routine telemetry watch.",
        },
        "demandForecast": demand_forecast,
        "delayPrediction": {
            "baseDurationMin": round(base_dur, 1),
            "estimatedDelayMin": estimated_delay_min,
            "delayRisk": delay_risk,
            "confidence": 0.81,
        },
    }
