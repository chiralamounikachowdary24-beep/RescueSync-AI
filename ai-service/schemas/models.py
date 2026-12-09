from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class LocationModel(BaseModel):
    lat: float
    lng: float
    address: Optional[str] = ""
    district: Optional[str] = ""
    state: Optional[str] = ""
    label: Optional[str] = ""


class ResourceReqModel(BaseModel):
    itemType: str
    unit: str = "units"
    requiredQty: int
    allocatedQty: int = 0
    fulfilledQty: int = 0


class WorkflowExecuteRequest(BaseModel):
    workflowId: str
    emergency: Dict[str, Any]
    suppliers: List[Dict[str, Any]] = Field(default_factory=list)
    inventory: List[Dict[str, Any]] = Field(default_factory=list)
    vehicles: List[Dict[str, Any]] = Field(default_factory=list)
    roadblocks: List[Dict[str, Any]] = Field(default_factory=list)
    hazardZones: List[Dict[str, Any]] = Field(default_factory=list)


class AgentExecutionLog(BaseModel):
    agentName: str
    status: str = "COMPLETED"
    durationMs: int
    inputSummary: Dict[str, Any] = Field(default_factory=dict)
    outputData: Dict[str, Any] = Field(default_factory=dict)
    confidence: float = 0.9
    explanation: str = ""
    error: Optional[str] = None


class RouteCalculateRequest(BaseModel):
    origin: LocationModel
    destination: LocationModel
    vehicleType: str = "Truck"
    roadblocks: List[Dict[str, Any]] = Field(default_factory=list)
    hazardZones: List[Dict[str, Any]] = Field(default_factory=list)
    weights: Optional[Dict[str, float]] = None


class OptimizeCompareRequest(BaseModel):
    emergency: Dict[str, Any]
    suppliers: List[Dict[str, Any]] = Field(default_factory=list)
    inventory: List[Dict[str, Any]] = Field(default_factory=list)
    vehicles: List[Dict[str, Any]] = Field(default_factory=list)


class PredictAnalyzeRequest(BaseModel):
    rainfallMmHr: float = 45.0
    windSpeedKmh: float = 35.0
    affectedPopulation: int = 2000
    historicalEmergenciesCount: int = 3
    routeDistanceKm: float = 15.0
    roadblocksCount: int = 1
    vehicleType: str = "Truck"


class SimulationRunRequest(BaseModel):
    scenarioName: str = "Hyderabad Flood Emergency"
    parameters: Dict[str, Any] = Field(default_factory=dict)


class AssistantQueryRequest(BaseModel):
    query: str
    history: List[Dict[str, str]] = Field(default_factory=list)
    userRole: str = "coordinator"
    context: Dict[str, Any] = Field(default_factory=dict)
