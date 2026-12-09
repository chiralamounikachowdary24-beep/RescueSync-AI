import math
import heapq
from typing import List, Dict, Any, Tuple
import httpx
from config import get_settings


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lng = math.radians(lng2 - lng1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(d_lng / 2) ** 2
    )
    return 2 * r * math.asin(math.sqrt(a))


# Configurable Hyderabad emergency logistics road graph nodes
BASE_NODES: Dict[str, Tuple[float, float]] = {
    "Madhapur": (17.4435, 78.3772),
    "JubileeHills": (17.4326, 78.4071),
    "Panjagutta": (17.4259, 78.4508),
    "Khairatabad": (17.4106, 78.4611),
    "Secunderabad": (17.4399, 78.4983),
    "Begumpet": (17.4447, 78.4664),
    "Abids": (17.3910, 78.4765),
    "Nayapul": (17.3685, 78.4748),
    "Chaderghat": (17.3713, 78.4912),
    "Malakpet": (17.3728, 78.5060),
    "Uppal": (17.4058, 78.5591),
    "LB_Nagar": (17.3457, 78.5522),
}

BASE_EDGES: List[Tuple[str, str]] = [
    ("Madhapur", "JubileeHills"),
    ("JubileeHills", "Panjagutta"),
    ("Panjagutta", "Khairatabad"),
    ("Panjagutta", "Begumpet"),
    ("Begumpet", "Secunderabad"),
    ("Khairatabad", "Abids"),
    ("Secunderabad", "Abids"),
    ("Secunderabad", "Uppal"),
    ("Abids", "Nayapul"),
    ("Abids", "Chaderghat"),
    ("Nayapul", "Chaderghat"),
    ("Chaderghat", "Malakpet"),
    ("Malakpet", "Uppal"),
    ("Malakpet", "LB_Nagar"),
    ("Uppal", "LB_Nagar"),
]


def _point_blocked(lat: float, lng: float, roadblocks: List[Dict[str, Any]]) -> bool:
    for rb in roadblocks:
        rb_lat = rb.get("lat") or rb.get("location", {}).get("lat")
        rb_lng = rb.get("lng") or rb.get("location", {}).get("lng")
        rad = float(rb.get("radiusKm", 1.0))
        if rb_lat is not None and rb_lng is not None:
            if haversine_km(lat, lng, float(rb_lat), float(rb_lng)) <= rad:
                return True
    return False


def _segment_hazard_cost(
    lat1: float, lng1: float, lat2: float, lng2: float, hazard_zones: List[Dict[str, Any]]
) -> float:
    mid_lat, mid_lng = (lat1 + lat2) / 2.0, (lng1 + lng2) / 2.0
    cost = 0.0
    for hz in hazard_zones:
        h_lat = hz.get("lat") or hz.get("center", {}).get("lat")
        h_lng = hz.get("lng") or hz.get("center", {}).get("lng")
        rad = float(hz.get("radiusKm", 2.0))
        if h_lat is not None and h_lng is not None:
            dist = haversine_km(mid_lat, mid_lng, float(h_lat), float(h_lng))
            if dist <= rad:
                sev = str(hz.get("severity", "HIGH")).upper()
                cost += 25.0 if sev == "CRITICAL" else 15.0 if sev == "HIGH" else 8.0
    return cost


def _build_graph(
    origin: Tuple[float, float],
    destination: Tuple[float, float],
    roadblocks: List[Dict[str, Any]],
    hazard_zones: List[Dict[str, Any]],
) -> Tuple[Dict[str, Tuple[float, float]], Dict[str, List[Tuple[str, float, float]]]]:
    nodes = dict(BASE_NODES)
    nodes["ORIGIN"] = origin
    nodes["DEST"] = destination

    adj: Dict[str, List[Tuple[str, float, float]]] = {k: [] for k in nodes}

    def add_edge(u: str, v: str):
        lat1, lng1 = nodes[u]
        lat2, lng2 = nodes[v]
        mid_lat, mid_lng = (lat1 + lat2) / 2.0, (lng1 + lng2) / 2.0
        if _point_blocked(mid_lat, mid_lng, roadblocks) or _point_blocked(lat2, lng2, roadblocks):
            return
        dist = max(0.5, haversine_km(lat1, lng1, lat2, lng2))
        haz = _segment_hazard_cost(lat1, lng1, lat2, lng2, hazard_zones)
        adj[u].append((v, dist, haz))
        adj[v].append((u, dist, haz))

    for u, v in BASE_EDGES:
        add_edge(u, v)

    # Connect ORIGIN and DEST to 3 nearest unblocked base nodes
    base_keys = list(BASE_NODES.keys())
    nearest_origin = sorted(base_keys, key=lambda k: haversine_km(origin[0], origin[1], nodes[k][0], nodes[k][1]))[:3]
    nearest_dest = sorted(base_keys, key=lambda k: haversine_km(destination[0], destination[1], nodes[k][0], nodes[k][1]))[:3]

    for k in nearest_origin:
        add_edge("ORIGIN", k)
    for k in nearest_dest:
        add_edge(k, "DEST")

    return nodes, adj


def _shortest_path(
    nodes: Dict[str, Tuple[float, float]],
    adj: Dict[str, List[Tuple[str, float, float]]],
    use_astar: bool = True,
    hazard_weight: float = 1.0,
) -> Tuple[List[str], float, float]:
    pq: List[Tuple[float, float, str, List[str], float, float]] = [(0.0, 0.0, "ORIGIN", ["ORIGIN"], 0.0, 0.0)]
    visited: Dict[str, float] = {}
    dest_lat, dest_lng = nodes["DEST"]

    while pq:
        f, g, curr, path, dist_acc, haz_acc = heapq.heappop(pq)
        if curr == "DEST":
            return path, dist_acc, haz_acc
        if curr in visited and visited[curr] <= g:
            continue
        visited[curr] = g

        for nxt, d, h in adj.get(curr, []):
            new_g = g + d + (h * hazard_weight * 0.2)
            heuristic = haversine_km(nodes[nxt][0], nodes[nxt][1], dest_lat, dest_lng) if use_astar else 0.0
            heapq.heappush(pq, (new_g + heuristic, new_g, nxt, path + [nxt], dist_acc + d, haz_acc + h))

    return [], 0.0, 0.0


def calculate_multi_routes(
    origin: Dict[str, Any],
    destination: Dict[str, Any],
    vehicle_type: str = "Truck",
    roadblocks: List[Dict[str, Any]] = None,
    hazard_zones: List[Dict[str, Any]] = None,
    weights: Dict[str, float] = None,
) -> Dict[str, Any]:
    roadblocks = roadblocks or []
    hazard_zones = hazard_zones or []
    weights = weights or {"distance": 1.0, "time": 0.6, "hazard": 1.2, "vehicle": 0.5}

    orig_pt = (float(origin["lat"]), float(origin["lng"]))
    dest_pt = (float(destination["lat"]), float(destination["lng"]))
    nodes, adj = _build_graph(orig_pt, dest_pt, roadblocks, hazard_zones)

    astar_path, astar_dist, astar_haz = _shortest_path(nodes, adj, use_astar=True, hazard_weight=1.5)
    dijk_path, dijk_dist, dijk_haz = _shortest_path(nodes, adj, use_astar=False, hazard_weight=0.2)

    vehicle_penalty = 12.0 if vehicle_type in ["Heavy_Carrier", "Truck"] and astar_haz > 10 else 4.0

    def format_route(label: str, algo: str, path: List[str], dist: float, haz: float):
        if not path:
            # Safe direct detour fallback if all graph edges blocked
            direct_d = max(1.0, haversine_km(orig_pt[0], orig_pt[1], dest_pt[0], dest_pt[1]) * 1.35)
            mid_lat = (orig_pt[0] + dest_pt[0]) / 2.0 + 0.02
            mid_lng = (orig_pt[1] + dest_pt[1]) / 2.0 + 0.02
            waypoints = [[orig_pt[0], orig_pt[1]], [mid_lat, mid_lng], [dest_pt[0], dest_pt[1]]]
            dur = round((direct_d / 32.0) * 60.0, 1)
            score = round(direct_d * weights["distance"] + dur * weights["time"] + 15.0, 2)
            return {
                "label": f"{label} (Manual Assessment Advised)",
                "algorithm": algo,
                "distanceKm": round(direct_d, 2),
                "durationMin": dur,
                "hazardScore": 15.0,
                "vehicleSuitabilityCost": vehicle_penalty,
                "totalScore": score,
                "avoidsRoadblocks": False,
                "waypoints": waypoints,
                "nodes": ["ORIGIN", "DETOUR", "DEST"],
            }

        waypoints = [[nodes[n][0], nodes[n][1]] for n in path]
        avg_speed_kmh = 34.0 if haz < 10 else 26.0
        dur = round((dist / avg_speed_kmh) * 60.0, 1)
        total_score = round(
            dist * weights["distance"]
            + dur * weights["time"]
            + haz * weights["hazard"]
            + vehicle_penalty * weights["vehicle"],
            2,
        )
        return {
            "label": label,
            "algorithm": algo,
            "distanceKm": round(dist, 2),
            "durationMin": dur,
            "hazardScore": round(haz, 1),
            "vehicleSuitabilityCost": vehicle_penalty,
            "totalScore": total_score,
            "avoidsRoadblocks": True,
            "waypoints": waypoints,
            "nodes": path,
        }

    route_astar = format_route("Hazard-Aware A* Optimal Route", "A_Star", astar_path, astar_dist, astar_haz)
    route_dijk = format_route("Shortest-Distance Dijkstra Baseline", "Dijkstra", dijk_path, dijk_dist, dijk_haz)

    candidates = [route_astar, route_dijk]

    # Optional live OpenRouteService API integration
    settings = get_settings()
    if settings.openrouteservice_api_key and not roadblocks:
        try:
            with httpx.Client(timeout=4.0) as client:
                ors_res = client.post(
                    "https://api.openrouteservice.org/v2/directions/driving-car/geojson",
                    headers={"Authorization": settings.openrouteservice_api_key},
                    json={"coordinates": [[orig_pt[1], orig_pt[0]], [dest_pt[1], dest_pt[0]]]},
                )
                if ors_res.status_code == 200:
                    feat = ors_res.json()["features"][0]
                    summary = feat["properties"]["summary"]
                    coords = feat["geometry"]["coordinates"]
                    ors_dist = round(summary["distance"] / 1000.0, 2)
                    ors_dur = round(summary["duration"] / 60.0, 1)
                    ors_waypoints = [[c[1], c[0]] for c in coords[::max(1, len(coords) // 12)]]
                    if ors_waypoints[-1] != [dest_pt[0], dest_pt[1]]:
                        ors_waypoints.append([dest_pt[0], dest_pt[1]])
                    candidates.append({
                        "label": "OpenRouteService Live Road Route",
                        "algorithm": "OpenRouteService",
                        "distanceKm": ors_dist,
                        "durationMin": ors_dur,
                        "hazardScore": 0.0,
                        "vehicleSuitabilityCost": vehicle_penalty,
                        "totalScore": round(ors_dist * weights["distance"] + ors_dur * weights["time"] + vehicle_penalty * weights["vehicle"], 2),
                        "avoidsRoadblocks": False,
                        "waypoints": ors_waypoints,
                        "nodes": ["ORIGIN", "ORS_LIVE", "DEST"],
                    })
        except Exception:
            pass

    candidates = sorted(candidates, key=lambda r: r["totalScore"])
    return {
        "selectedRoute": candidates[0],
        "alternatives": candidates,
        "roadblocksEvaluated": len(roadblocks),
        "hazardZonesEvaluated": len(hazard_zones),
        "safetyDisclaimer": "Calculated routes are decision-support estimates and do not guarantee physical road safety.",
    }
