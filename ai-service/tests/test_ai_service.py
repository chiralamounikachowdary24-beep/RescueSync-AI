from fastapi.testclient import TestClient
from main import app
from graph.workflow import execute_rescue_workflow
from algorithms.routing import calculate_multi_routes
from algorithms.optimization import compare_optimization_strategies
from services.predictive import analyze_predictive_intelligence
from simulation.digital_twin import run_deterministic_simulation

client = TestClient(app)


def test_health_endpoint():
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "healthy"


def test_langgraph_seven_agent_workflow():
    payload = {
        "workflowId": "WF-TEST-001",
        "emergency": {
            "_id": "em1",
            "title": "Hyderabad Flood Test",
            "category": "Flood",
            "severity": "CRITICAL",
            "affectedPopulation": 2400,
            "location": {"lat": 17.3713, "lng": 78.4912, "district": "Hyderabad"},
            "requiredResources": [
                {"itemType": "Drinking Water", "unit": "liters", "requiredQty": 3000},
                {"itemType": "Food Packets", "unit": "packs", "requiredQty": 2000},
            ],
        },
        "suppliers": [
            {
                "_id": "sup1",
                "name": "Deccan Relief",
                "reliabilityScore": 0.95,
                "location": {"lat": 17.4435, "lng": 78.3772},
            }
        ],
        "inventory": [
            {
                "_id": "inv1",
                "supplierId": "sup1",
                "warehouseId": "wh1",
                "itemType": "Drinking Water",
                "unit": "liters",
                "unitWeightKg": 1,
                "availableQty": 5000,
            },
            {
                "_id": "inv2",
                "supplierId": "sup1",
                "warehouseId": "wh1",
                "itemType": "Food Packets",
                "unit": "packs",
                "unitWeightKg": 0.5,
                "availableQty": 4000,
            },
        ],
        "vehicles": [
            {"_id": "v1", "registrationNumber": "TS09ER4501", "type": "Heavy_Carrier", "capacityKg": 12000, "status": "AVAILABLE"}
        ],
        "roadblocks": [{"lat": 17.3685, "lng": 78.4748, "radiusKm": 0.8}],
        "hazardZones": [],
    }
    res = execute_rescue_workflow(payload)
    assert len(res["agentExecutions"]) == 7
    assert len(res["proposedOrders"]) == 1
    assert res["finalResponsePlan"]["requiresHumanApproval"] is True
    assert res["finalResponsePlan"]["fulfillmentPct"] == 100.0


def test_workflow_conditional_branch_no_suppliers():
    payload = {
        "workflowId": "WF-TEST-NOSUP",
        "emergency": {"_id": "em2", "title": "Isolated Incident", "category": "Earthquake", "severity": "HIGH", "affectedPopulation": 500, "location": {"lat": 17.38, "lng": 78.48}},
        "suppliers": [],
        "inventory": [],
        "vehicles": [],
    }
    res = execute_rescue_workflow(payload)
    assert res["finalResponsePlan"]["proposedOrdersCount"] == 0


def test_routing_astar_vs_dijkstra():
    res = calculate_multi_routes(
        origin={"lat": 17.4435, "lng": 78.3772},
        destination={"lat": 17.3713, "lng": 78.4912},
        roadblocks=[{"lat": 17.3685, "lng": 78.4748, "radiusKm": 0.8}],
    )
    assert len(res["alternatives"]) == 2
    assert res["selectedRoute"]["distanceKm"] > 0


def test_optimization_comparison():
    res = compare_optimization_strategies(
        emergency={"location": {"lat": 17.37, "lng": 78.49}, "requiredResources": [{"itemType": "Drinking Water", "requiredQty": 1000}]},
        suppliers=[{"_id": "s1", "name": "S1", "reliabilityScore": 0.95, "location": {"lat": 17.44, "lng": 78.37}}],
        inventory=[{"_id": "i1", "supplierId": "s1", "itemType": "Drinking Water", "unit": "liters", "availableQty": 2000}],
        vehicles=[{"capacityKg": 5000}],
    )
    assert len(res["comparison"]) == 3
    assert res["recommendedStrategy"] == "Optimized Allocation"


def test_predictive_and_digital_twin():
    pred = analyze_predictive_intelligence({"rainfallMmHr": 70, "affectedPopulation": 3000})
    assert pred["riskPrediction"]["riskScore"] > 50
    assert len(pred["demandForecast"]) == 3

    sim1 = run_deterministic_simulation("Hyderabad Flood Emergency", {"affectedPopulation": 2400})
    sim2 = run_deterministic_simulation("Hyderabad Flood Emergency", {"affectedPopulation": 2400})
    assert sim1["results"] == sim2["results"]
