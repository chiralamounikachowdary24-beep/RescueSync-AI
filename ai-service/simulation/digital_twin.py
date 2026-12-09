from typing import Dict, Any, List


SCENARIO_BASELINES: Dict[str, Dict[str, Any]] = {
    "Hyderabad Flood Emergency": {"basePop": 2400, "baseDist": 14.2, "baseResponse": 18.0, "baseFulfill": 94.0},
    "Cyclone Emergency": {"basePop": 5800, "baseDist": 26.5, "baseResponse": 28.0, "baseFulfill": 86.0},
    "Earthquake Relief Operation": {"basePop": 7200, "baseDist": 31.0, "baseResponse": 34.0, "baseFulfill": 78.0},
    "Major Supply Chain Disruption": {"basePop": 3500, "baseDist": 22.0, "baseResponse": 25.0, "baseFulfill": 72.0},
    "Multiple Simultaneous Emergencies": {"basePop": 9500, "baseDist": 38.4, "baseResponse": 39.0, "baseFulfill": 74.0},
}


def run_deterministic_simulation(scenario_name: str, params: Dict[str, Any]) -> Dict[str, Any]:
    base = SCENARIO_BASELINES.get(scenario_name, SCENARIO_BASELINES["Hyderabad Flood Emergency"])

    sev_mult = float(params.get("severityMultiplier", 1.0))
    pop = int(params.get("affectedPopulation", base["basePop"]))
    inv_scale_pct = float(params.get("inventoryScalePct", 100.0))
    disabled_roads = int(params.get("disabledRoadsCount", 1))
    breakdowns = int(params.get("vehicleBreakdownsCount", 0))
    demand_mult = float(params.get("demandMultiplier", 1.0))
    weather_sev = str(params.get("weatherSeverity", "HIGH"))

    weather_penalty = 1.25 if weather_sev == "SEVERE" else 1.1 if weather_sev == "HIGH" else 1.0

    total_demand = int((pop * 5.65) * demand_mult * sev_mult)
    available_supply = int((base["basePop"] * 6.2) * (inv_scale_pct / 100.0))
    allocated = min(total_demand, available_supply)
    unfulfilled = max(0, total_demand - allocated)

    road_penalty = disabled_roads * 3.8 + breakdowns * 4.5
    completion_rate = round(
        max(15.0, min(100.0, (allocated / max(1, total_demand)) * 100.0 - breakdowns * 6.5 - disabled_roads * 2.5)),
        1,
    )
    response_time = round((base["baseResponse"] * weather_penalty) + road_penalty * 0.6, 1)
    avg_distance = round(base["baseDist"] + disabled_roads * 4.2, 2)
    vehicle_util = round(min(100.0, 62.0 + sev_mult * 14.0 + breakdowns * 8.0), 1)
    route_changes = disabled_roads + (1 if weather_sev == "SEVERE" else 0)

    timeline = [
        {"tick": 1, "phase": "Detection", "fulfillmentPct": round(completion_rate * 0.15, 1), "activeVehicles": max(1, 3 - breakdowns)},
        {"tick": 2, "phase": "AI Planning", "fulfillmentPct": round(completion_rate * 0.35, 1), "activeVehicles": max(1, 3 - breakdowns)},
        {"tick": 3, "phase": "Dispatch", "fulfillmentPct": round(completion_rate * 0.68, 1), "activeVehicles": max(1, 3 - breakdowns)},
        {"tick": 4, "phase": "Rerouting & Surge", "fulfillmentPct": round(completion_rate * 0.88, 1), "activeVehicles": max(1, 3 - breakdowns)},
        {"tick": 5, "phase": "Stabilization", "fulfillmentPct": completion_rate, "activeVehicles": max(1, 3 - breakdowns)},
    ]

    events: List[Dict[str, Any]] = [
        {"tick": 1, "eventType": "SCENARIO_INIT", "description": f"Initialized {scenario_name} with {pop:,} affected residents.", "metricsSnapshot": {"demand": total_demand}},
        {"tick": 2, "eventType": "AGENT_ORCHESTRATION", "description": f"7 AI agents evaluated {inv_scale_pct}% inventory scale under {weather_sev} weather.", "metricsSnapshot": {"allocated": allocated}},
        {"tick": 3, "eventType": "ROUTE_ADAPTATION", "description": f"Avoided {disabled_roads} disabled road(s); {route_changes} route recalculation(s) executed.", "metricsSnapshot": {"avgDistanceKm": avg_distance}},
        {"tick": 4, "eventType": "FLEET_STATUS", "description": f"Simulated {breakdowns} vehicle breakdown(s); utilization at {vehicle_util}%.", "metricsSnapshot": {"vehicleUtilPct": vehicle_util}},
        {"tick": 5, "eventType": "SIMULATION_COMPLETE", "description": f"Completed with {completion_rate}% delivery rate and {unfulfilled:,} unfulfilled units.", "metricsSnapshot": {"completionRatePct": completion_rate}},
    ]

    return {
        "isSimulated": True,
        "scenarioName": scenario_name,
        "results": {
            "responseTimeMin": response_time,
            "totalResourcesAllocated": allocated,
            "deliveryCompletionRatePct": completion_rate,
            "avgTravelDistanceKm": avg_distance,
            "unfulfilledDemandUnits": unfulfilled,
            "vehicleUtilizationPct": vehicle_util,
            "routeChangesCount": route_changes,
        },
        "timeline": timeline,
        "events": events,
    }
