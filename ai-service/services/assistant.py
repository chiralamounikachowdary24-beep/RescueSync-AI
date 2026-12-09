from typing import Dict, Any, List
from services.gemini_service import generate_reasoning


def answer_coordinator_query(query: str, context: Dict[str, Any], user_role: str) -> Dict[str, Any]:
    emergencies = context.get("emergencies", [])
    suppliers = context.get("suppliers", [])
    inventory = context.get("inventory", [])
    vehicles = context.get("vehicles", [])
    orders = context.get("orders", [])
    deliveries = context.get("deliveries", [])

    q_lower = query.lower()

    # Build deterministic factual summary from real DB context
    active_ems = [e for e in emergencies if e.get("status") not in ("RESOLVED", "CLOSED")]
    top_em = max(active_ems, key=lambda e: e.get("priorityScore", 0), default=None)
    avail_vehicles = [v for v in vehicles if v.get("status") == "AVAILABLE"]
    water_items = [i for i in inventory if "water" in str(i.get("itemType", "")).lower()]
    top_water = max(water_items, key=lambda i: i.get("availableQty", 0), default=None)
    delayed_dels = [d for d in deliveries if d.get("status") in ("DELAYED", "REROUTED")]

    factual_lines = [
        f"Active Emergencies: {len(active_ems)} (total recorded: {len(emergencies)}).",
        f"Available Vehicles: {len(avail_vehicles)} of {len(vehicles)} total fleet units.",
        f"Relief Orders: {len(orders)} recent orders; Deliveries: {len(deliveries)} ({len(delayed_dels)} delayed/rerouted).",
    ]
    if top_em:
        factual_lines.append(
            f"Highest Priority Emergency: {top_em.get('incidentCode')} - {top_em.get('title')} "
            f"(Priority {top_em.get('priorityScore')}/100, Severity {top_em.get('severity')}, "
            f"Affected: {top_em.get('affectedPopulation')})."
        )
    if top_water:
        sup_name = top_water.get("supplierId", {}).get("name", "Supplier") if isinstance(top_water.get("supplierId"), dict) else "Supplier"
        factual_lines.append(
            f"Highest Drinking Water Stock: {sup_name} with {top_water.get('availableQty')} {top_water.get('unit')} available."
        )

    facts_block = "\n".join(factual_lines)

    # Targeted deterministic fallback
    if "priority" in q_lower or "immediate" in q_lower:
        fallback = (
            f"Based on live database records, the highest-priority emergency is {top_em.get('incidentCode')} "
            f"({top_em.get('title')}) with a priority score of {top_em.get('priorityScore')}/100 and "
            f"{top_em.get('affectedPopulation'):,} affected residents."
            if top_em else "There are currently no active emergencies in the database."
        )
    elif "vehicle" in q_lower:
        fallback = f"Currently {len(avail_vehicles)} out of {len(vehicles)} registered vehicles are AVAILABLE for dispatch."
    elif "water" in q_lower:
        fallback = (
            f"{factual_lines[-1]}" if top_water else "No drinking water inventory records are currently available."
        )
    elif "delay" in q_lower:
        fallback = f"There are currently {len(delayed_dels)} delayed or rerouted deliveries out of {len(deliveries)} tracked."
    else:
        fallback = f"Operational Summary (Database Facts):\n{facts_block}"

    prompt = (
        f"You are the RescueSync AI Emergency Operations Assistant speaking to a {user_role}.\n"
        f"ONLY use the verified database facts below. Do NOT fabricate numbers. Distinguish facts from estimates.\n"
        f"VERIFIED DATABASE CONTEXT:\n{facts_block}\n\n"
        f"USER QUESTION: {query}\n"
        f"Answer clearly and concisely:"
    )

    answer, source = generate_reasoning(prompt, fallback)
    return {
        "answer": answer,
        "source": source,
        "groundedFacts": factual_lines,
        "disclaimer": "Responses are grounded in authorized RescueSync database records. AI does not independently dispatch resources.",
    }
