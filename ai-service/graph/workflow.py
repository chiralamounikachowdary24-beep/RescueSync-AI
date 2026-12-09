import operator
from typing import TypedDict, Annotated, List, Dict, Any
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.memory import MemorySaver
from agents.seven_agents import (
    weather_intelligence_agent,
    disaster_analysis_agent,
    supplier_intelligence_agent,
    route_intelligence_agent,
    fleet_allocation_agent,
    resource_relief_order_agent,
    central_coordinator_agent,
)


class RescueGraphState(TypedDict):
    workflowId: str
    emergency: Dict[str, Any]
    suppliers: List[Dict[str, Any]]
    inventory: List[Dict[str, Any]]
    vehicles: List[Dict[str, Any]]
    roadblocks: List[Dict[str, Any]]
    hazardZones: List[Dict[str, Any]]
    weather_result: Dict[str, Any]
    disaster_result: Dict[str, Any]
    supplier_result: Dict[str, Any]
    route_result: Dict[str, Any]
    fleet_result: Dict[str, Any]
    resource_result: Dict[str, Any]
    proposed_orders: List[Dict[str, Any]]
    final_response_plan: Dict[str, Any]
    agent_logs: Annotated[List[Dict[str, Any]], operator.add]


def _check_suppliers_branch(state: RescueGraphState) -> str:
    sup_res = state.get("supplier_result", {})
    if not sup_res.get("qualifiedSuppliers"):
        return "coordinator_escalate"
    return "parallel_logistics"


def _join_parallel_initial(state: RescueGraphState) -> Dict[str, Any]:
    return {}


def _join_parallel_logistics(state: RescueGraphState) -> Dict[str, Any]:
    return {}


def build_rescue_workflow():
    builder = StateGraph(RescueGraphState)

    builder.add_node("weather_agent", weather_intelligence_agent)
    builder.add_node("disaster_agent", disaster_analysis_agent)
    builder.add_node("initial_sync", _join_parallel_initial)
    builder.add_node("supplier_agent", supplier_intelligence_agent)
    builder.add_node("route_agent", route_intelligence_agent)
    builder.add_node("fleet_agent", fleet_allocation_agent)
    builder.add_node("logistics_sync", _join_parallel_logistics)
    builder.add_node("resource_agent", resource_relief_order_agent)
    builder.add_node("coordinator_agent", central_coordinator_agent)

    # Parallel fan-out: Weather + Disaster
    builder.add_edge(START, "weather_agent")
    builder.add_edge(START, "disaster_agent")
    builder.add_edge("weather_agent", "initial_sync")
    builder.add_edge("disaster_agent", "initial_sync")

    builder.add_edge("initial_sync", "supplier_agent")

    # Conditional branch: if no suppliers, escalate directly to coordinator; otherwise fan out Route + Fleet
    builder.add_conditional_edges(
        "supplier_agent",
        _check_suppliers_branch,
        {
            "coordinator_escalate": "coordinator_agent",
            "parallel_logistics": "route_agent",
        },
    )
    builder.add_edge("supplier_agent", "fleet_agent")
    builder.add_edge("route_agent", "logistics_sync")
    builder.add_edge("fleet_agent", "logistics_sync")

    builder.add_edge("logistics_sync", "resource_agent")
    builder.add_edge("resource_agent", "coordinator_agent")
    builder.add_edge("coordinator_agent", END)

    memory = MemorySaver()
    return builder.compile(checkpointer=memory)


rescue_graph = build_rescue_workflow()


def execute_rescue_workflow(payload: Dict[str, Any]) -> Dict[str, Any]:
    initial_state: RescueGraphState = {
        "workflowId": payload["workflowId"],
        "emergency": payload["emergency"],
        "suppliers": payload.get("suppliers", []),
        "inventory": payload.get("inventory", []),
        "vehicles": payload.get("vehicles", []),
        "roadblocks": payload.get("roadblocks", []),
        "hazardZones": payload.get("hazardZones", []),
        "weather_result": {},
        "disaster_result": {},
        "supplier_result": {},
        "route_result": {},
        "fleet_result": {},
        "resource_result": {},
        "proposed_orders": [],
        "final_response_plan": {},
        "agent_logs": [],
    }

    config = {"configurable": {"thread_id": payload["workflowId"]}}
    final_state = rescue_graph.invoke(initial_state, config=config)

    return {
        "workflowId": payload["workflowId"],
        "agentExecutions": final_state.get("agent_logs", []),
        "agentResults": {
            "weather": final_state.get("weather_result", {}),
            "disaster": final_state.get("disaster_result", {}),
            "supplier": final_state.get("supplier_result", {}),
            "route": final_state.get("route_result", {}),
            "fleet": final_state.get("fleet_result", {}),
            "resource": final_state.get("resource_result", {}),
        },
        "proposedOrders": final_state.get("proposed_orders", []),
        "finalResponsePlan": final_state.get("final_response_plan", {}),
    }
