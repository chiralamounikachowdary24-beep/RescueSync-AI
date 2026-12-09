import time
import math
from typing import Dict, Any, List
import httpx
from config import get_settings
from services.gemini_service import generate_reasoning
from algorithms.routing import calculate_multi_routes, haversine_km
from algorithms.optimization import run_allocation_strategy


def weather_intelligence_agent(state: Dict[str, Any]) -> Dict[str, Any]:
    t0 = time.time()
    em = state["emergency"]
    loc = em.get("location", {"lat": 17.385, "lng": 78.4867, "district": "Hyderabad"})
    lat, lng = float(loc.get("lat", 17.385)), float(loc.get("lng", 78.4867))

    settings = get_settings()
    weather = None
    source = "Simulated_Weather_Adapter"

    if settings.openweather_api_key:
        try:
            with httpx.Client(timeout=4.0) as client:
                r = client.get(
                    "https://api.openweathermap.org/data/2.5/weather",
                    params={"lat": lat, "lon": lng, "appid": settings.openweather_api_key, "units": "metric"},
                )
                if r.status_code == 200:
                    w = r.json()
                    rain = w.get("rain", {}).get("1h", 0)
                    wind = round(w.get("wind", {}).get("speed", 0) * 3.6, 1)
                    weather = {
                        "temperatureC": w.get("main", {}).get("temp", 27.5),
                        "humidityPct": w.get("main", {}).get("humidity", 82),
                        "windSpeedKmh": wind,
                        "rainfallMmHr": rain,
                        "condition": w.get("weather", [{}])[0].get("description", "Heavy Rain"),
                    }
                    source = "OpenWeatherMap_Live"
        except Exception:
            weather = None

    if not weather:
        seed = abs(math.sin(lat * 12.9898 + lng * 78.233))
        rain = round(38.0 + seed * 55.0, 1)
        wind = round(28.0 + seed * 40.0, 1)
        weather = {
            "temperatureC": round(25.0 + seed * 5.0, 1),
            "humidityPct": int(78 + seed * 18),
            "windSpeedKmh": wind,
            "rainfallMmHr": rain,
            "condition": "Severe Monsoon Downpour (Simulated)" if rain > 55 else "Heavy Rainfall (Simulated)",
        }

    risk = "SEVERE" if weather["rainfallMmHr"] > 55 or weather["windSpeedKmh"] > 60 else "HIGH" if weather["rainfallMmHr"] > 30 else "MODERATE"
    weather["riskLevel"] = risk
    weather["source"] = source

    explanation = f"Weather Agent assessed {loc.get('district', 'target')} ({source}): rainfall {weather['rainfallMmHr']} mm/hr, wind {weather['windSpeedKmh']} km/h -> {risk} weather risk."
    duration_ms = max(12, int((time.time() - t0) * 1000))

    return {
        "weather_result": weather,
        "agent_logs": [
            {
                "agentName": "Weather Intelligence Agent",
                "status": "COMPLETED",
                "durationMs": duration_ms,
                "inputSummary": {"lat": lat, "lng": lng},
                "outputData": weather,
                "confidence": 0.92 if source == "OpenWeatherMap_Live" else 0.85,
                "explanation": explanation,
            }
        ],
    }


def disaster_analysis_agent(state: Dict[str, Any]) -> Dict[str, Any]:
    t0 = time.time()
    em = state["emergency"]
    pop = int(em.get("affectedPopulation", 1000))
    cat = em.get("category", "Flood")
    sev = em.get("severity", "HIGH")

    sev_score = {"LOW": 25, "MEDIUM": 50, "HIGH": 75, "CRITICAL": 92}.get(sev, 60)
    priority_score = min(100, sev_score + min(8, int(math.log10(max(10, pop)) * 2)))

    fallback = (
        f"Disaster Analysis Agent classified {cat} incident ({sev}) impacting {pop:,} residents. "
        f"Computed priority score {priority_score}/100 based on population exposure and severity."
    )
    reasoning, llm_source = generate_reasoning(
        f"Briefly assess a {sev} {cat} emergency in {em.get('location', {}).get('district', 'Hyderabad')} affecting {pop} people. Provide 2 concise operational sentences.",
        fallback,
    )

    output = {
        "category": cat,
        "severity": sev,
        "priorityScore": priority_score,
        "affectedPopulation": pop,
        "estimatedRequirementsCount": len(em.get("requiredResources", [])),
        "reasoningSource": llm_source,
        "assessment": reasoning,
    }
    duration_ms = max(15, int((time.time() - t0) * 1000))

    return {
        "disaster_result": output,
        "agent_logs": [
            {
                "agentName": "Disaster Analysis Agent",
                "status": "COMPLETED",
                "durationMs": duration_ms,
                "inputSummary": {"category": cat, "affectedPopulation": pop, "severity": sev},
                "outputData": output,
                "confidence": 0.91,
                "explanation": reasoning,
            }
        ],
    }


def supplier_intelligence_agent(state: Dict[str, Any]) -> Dict[str, Any]:
    t0 = time.time()
    em = state["emergency"]
    suppliers = state.get("suppliers", [])
    inventory = state.get("inventory", [])
    em_loc = em.get("location", {"lat": 17.385, "lng": 78.4867})

    ranked = []
    for s in suppliers:
        sloc = s.get("location", {})
        dist = round(haversine_km(float(em_loc["lat"]), float(em_loc["lng"]), float(sloc.get("lat", 17.4)), float(sloc.get("lng", 78.48))), 2)
        sup_id = str(s["_id"])
        sup_inv = [
            i for i in inventory
            if str(i["supplierId"]["_id"] if isinstance(i.get("supplierId"), dict) else i.get("supplierId")) == sup_id
            and int(i.get("availableQty", 0)) > 0
        ]
        total_units = sum(int(i.get("availableQty", 0)) for i in sup_inv)
        ranked.append({
            "supplierId": sup_id,
            "name": s.get("name"),
            "distanceKm": dist,
            "reliabilityScore": s.get("reliabilityScore", 0.9),
            "availableItemsCount": len(sup_inv),
            "totalAvailableUnits": total_units,
        })

    ranked.sort(key=lambda x: (x["distanceKm"], -x["totalAvailableUnits"]))
    output = {
        "suppliersEvaluated": len(suppliers),
        "qualifiedSuppliers": ranked,
        "hasSufficientNetwork": any(r["totalAvailableUnits"] > 0 for r in ranked),
    }
    explanation = (
        f"Supplier Intelligence Agent evaluated {len(suppliers)} active supplier(s); "
        f"top candidate: {ranked[0]['name']} ({ranked[0]['distanceKm']} km away, {ranked[0]['totalAvailableUnits']} units)."
        if ranked else "No active suppliers found in network."
    )
    duration_ms = max(14, int((time.time() - t0) * 1000))

    return {
        "supplier_result": output,
        "agent_logs": [
            {
                "agentName": "Supplier Intelligence Agent",
                "status": "COMPLETED" if ranked else "FAILED",
                "durationMs": duration_ms,
                "inputSummary": {"suppliersCount": len(suppliers), "inventoryRecords": len(inventory)},
                "outputData": output,
                "confidence": 0.94 if ranked else 0.3,
                "explanation": explanation,
            }
        ],
    }


def route_intelligence_agent(state: Dict[str, Any]) -> Dict[str, Any]:
    t0 = time.time()
    em = state["emergency"]
    suppliers = state.get("suppliers", [])
    roadblocks = state.get("roadblocks", [])
    hazard_zones = state.get("hazardZones", [])

    origin = suppliers[0].get("location", {"lat": 17.4435, "lng": 78.3772}) if suppliers else {"lat": 17.4435, "lng": 78.3772}
    dest = em.get("location", {"lat": 17.3713, "lng": 78.4912})

    route_analysis = calculate_multi_routes(
        origin=origin,
        destination=dest,
        vehicle_type="Heavy_Carrier",
        roadblocks=roadblocks,
        hazard_zones=hazard_zones,
    )
    sel = route_analysis["selectedRoute"]
    explanation = (
        f"Route Intelligence Agent selected '{sel['label']}' ({sel['distanceKm']} km, ~{sel['durationMin']} min, "
        f"score {sel['totalScore']}) avoiding {len(roadblocks)} confirmed roadblock(s)."
    )
    duration_ms = max(18, int((time.time() - t0) * 1000))

    return {
        "route_result": route_analysis,
        "agent_logs": [
            {
                "agentName": "Route Intelligence Agent",
                "status": "COMPLETED",
                "durationMs": duration_ms,
                "inputSummary": {"roadblocks": len(roadblocks), "hazardZones": len(hazard_zones)},
                "outputData": route_analysis,
                "confidence": 0.89,
                "explanation": explanation,
            }
        ],
    }


def fleet_allocation_agent(state: Dict[str, Any]) -> Dict[str, Any]:
    t0 = time.time()
    vehicles = state.get("vehicles", [])
    available = [v for v in vehicles if v.get("status") == "AVAILABLE"]
    available.sort(key=lambda v: -float(v.get("capacityKg", 0)))

    recommended = [
        {
            "vehicleId": str(v["_id"]),
            "registrationNumber": v.get("registrationNumber"),
            "type": v.get("type"),
            "capacityKg": v.get("capacityKg"),
            "driverId": str(v.get("driverId")) if v.get("driverId") else None,
        }
        for v in available[:3]
    ]
    explanation = (
        f"Fleet Allocation Agent identified {len(available)} available vehicle(s); "
        f"primary match: {recommended[0]['registrationNumber']} ({recommended[0]['type']}, {recommended[0]['capacityKg']} kg)."
        if recommended else "No available vehicles currently in fleet."
    )
    duration_ms = max(11, int((time.time() - t0) * 1000))

    return {
        "fleet_result": {"availableCount": len(available), "recommendedVehicles": recommended},
        "agent_logs": [
            {
                "agentName": "Fleet Allocation Agent",
                "status": "COMPLETED",
                "durationMs": duration_ms,
                "inputSummary": {"totalVehicles": len(vehicles)},
                "outputData": {"availableCount": len(available), "recommendedVehicles": recommended},
                "confidence": 0.93 if recommended else 0.4,
                "explanation": explanation,
            }
        ],
    }


def resource_relief_order_agent(state: Dict[str, Any]) -> Dict[str, Any]:
    t0 = time.time()
    em = state["emergency"]
    suppliers = state.get("suppliers", [])
    inventory = state.get("inventory", [])
    vehicles = state.get("vehicles", [])
    route_sel = state.get("route_result", {}).get("selectedRoute", {})

    opt = run_allocation_strategy(em, suppliers, inventory, vehicles, strategy="optimized")
    proposed_orders = []
    for alloc in opt["allocations"]:
        proposed_orders.append({
            "supplierId": alloc["supplierId"],
            "supplierName": alloc["supplierName"],
            "warehouseId": alloc["warehouseId"],
            "items": alloc["items"],
            "totalWeightKg": round(alloc["totalWeightKg"], 2),
            "estimatedDistanceKm": alloc["distanceKm"] or route_sel.get("distanceKm", 14.0),
            "estimatedDurationMin": route_sel.get("durationMin", 30.0),
            "confidence": 0.9,
            "rationale": f"Optimized multi-supplier allocation ({opt['fulfillmentPct']}% total demand coverage) from {alloc['supplierName']}.",
        })

    explanation = (
        f"Resource & Relief Order Agent generated {len(proposed_orders)} relief order proposal(s) "
        f"covering {opt['fulfillmentPct']}% of required supplies ({opt['totalAllocatedUnits']}/{opt['totalRequiredUnits']} units). "
        f"Shortage: {opt['unfulfilledCount']} units."
    )
    duration_ms = max(16, int((time.time() - t0) * 1000))

    return {
        "resource_result": opt,
        "proposed_orders": proposed_orders,
        "agent_logs": [
            {
                "agentName": "Resource & Relief Order Agent",
                "status": "COMPLETED",
                "durationMs": duration_ms,
                "inputSummary": {"requiredItems": len(em.get("requiredResources", []))},
                "outputData": {"fulfillmentPct": opt["fulfillmentPct"], "ordersCount": len(proposed_orders), "unfulfilledItems": opt["unfulfilledItems"]},
                "confidence": 0.91,
                "explanation": explanation,
            }
        ],
    }


def central_coordinator_agent(state: Dict[str, Any]) -> Dict[str, Any]:
    t0 = time.time()
    em = state["emergency"]
    disaster = state.get("disaster_result", {})
    weather = state.get("weather_result", {})
    resource = state.get("resource_result", {})
    route_sel = state.get("route_result", {}).get("selectedRoute", {})
    fleet = state.get("fleet_result", {})
    proposed = state.get("proposed_orders", [])

    fallback_summary = (
        f"Coordinated Response Plan for {em.get('title', 'Emergency')}: "
        f"Priority {disaster.get('priorityScore', 85)}/100 under {weather.get('riskLevel', 'HIGH')} weather risk. "
        f"Proposed {len(proposed)} relief order(s) achieving {resource.get('fulfillmentPct', 0)}% fulfillment via "
        f"{route_sel.get('label', 'optimal route')} ({route_sel.get('distanceKm', 0)} km). "
        f"Awaiting human coordinator approval before inventory reservation and dispatch."
    )
    summary, llm_source = generate_reasoning(
        f"Summarize this emergency response plan for a human coordinator in 3 concise sentences: {fallback_summary}",
        fallback_summary,
    )

    final_plan = {
        "priorityScore": disaster.get("priorityScore", 85),
        "weatherRisk": weather.get("riskLevel", "HIGH"),
        "fulfillmentPct": resource.get("fulfillmentPct", 0),
        "unfulfilledCount": resource.get("unfulfilledCount", 0),
        "recommendedRoute": route_sel.get("label", "N/A"),
        "availableVehiclesCount": fleet.get("availableCount", 0),
        "proposedOrdersCount": len(proposed),
        "requiresHumanApproval": True,
        "confidence": 0.90,
        "reasoningSource": llm_source,
        "summary": summary,
    }
    duration_ms = max(14, int((time.time() - t0) * 1000))

    return {
        "final_response_plan": final_plan,
        "agent_logs": [
            {
                "agentName": "Central Coordinator Agent",
                "status": "COMPLETED",
                "durationMs": duration_ms,
                "inputSummary": {"proposedOrders": len(proposed)},
                "outputData": final_plan,
                "confidence": 0.90,
                "explanation": summary,
            }
        ],
    }
