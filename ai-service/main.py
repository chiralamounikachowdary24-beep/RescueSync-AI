from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import logging
from config import get_settings
from schemas.models import (
    WorkflowExecuteRequest,
    RouteCalculateRequest,
    OptimizeCompareRequest,
    PredictAnalyzeRequest,
    SimulationRunRequest,
    AssistantQueryRequest,
)
from graph.workflow import execute_rescue_workflow
from algorithms.routing import calculate_multi_routes
from algorithms.optimization import compare_optimization_strategies
from services.predictive import analyze_predictive_intelligence
from simulation.digital_twin import run_deterministic_simulation
from services.assistant import answer_coordinator_query

settings = get_settings()
logging.basicConfig(level=getattr(logging, settings.log_level.upper(), logging.INFO))
logger = logging.getLogger("rescuesync-ai")

app = FastAPI(
    title="RescueSync AI — Multi-Agent Disaster Intelligence Service",
    version="1.0.0",
    description="LangGraph 7-agent orchestration, optimization, routing, predictive analytics & digital twin service",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "service": "rescuesync-ai-service",
        "version": "1.0.0",
        "geminiConfigured": bool(settings.gemini_api_key),
        "openWeatherConfigured": bool(settings.openweather_api_key),
        "openRouteServiceConfigured": bool(settings.openrouteservice_api_key),
    }


@app.post("/api/workflows/execute")
async def execute_workflow(req: WorkflowExecuteRequest):
    return execute_rescue_workflow(req.model_dump())


@app.post("/api/routes/calculate")
async def calculate_routes(req: RouteCalculateRequest):
    return calculate_multi_routes(
        origin=req.origin.model_dump(),
        destination=req.destination.model_dump(),
        vehicle_type=req.vehicleType,
        roadblocks=req.roadblocks,
        hazard_zones=req.hazardZones,
        weights=req.weights,
    )


@app.post("/api/optimize/compare")
async def optimize_compare(req: OptimizeCompareRequest):
    return compare_optimization_strategies(
        emergency=req.emergency,
        suppliers=req.suppliers,
        inventory=req.inventory,
        vehicles=req.vehicles,
    )


@app.post("/api/predict/analyze")
async def predict_analyze(req: PredictAnalyzeRequest):
    return analyze_predictive_intelligence(req.model_dump())


@app.post("/api/simulation/run")
async def simulation_run(req: SimulationRunRequest):
    return run_deterministic_simulation(req.scenarioName, req.parameters)


@app.post("/api/assistant/query")
async def assistant_query(req: AssistantQueryRequest):
    return answer_coordinator_query(req.query, req.context, req.userRole)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=settings.port, reload=True)
