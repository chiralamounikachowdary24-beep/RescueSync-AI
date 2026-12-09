# RescueSync AI — Multi-Agent Workflows

The Python AI microservice (`ai-service/`) implements a **LangGraph `StateGraph`** with `MemorySaver` checkpointing and parallel fan-out:

1. **Parallel Stage 1**: `Weather Intelligence Agent` + `Disaster Analysis Agent`
2. **Stage 2**: `Supplier Intelligence Agent`
   - Conditional Branch: If no qualified suppliers exist, escalate directly to `Central Coordinator Agent`.
3. **Parallel Stage 3**: `Route Intelligence Agent` (A* & Dijkstra) + `Fleet Allocation Agent`
4. **Stage 4**: `Resource & Relief Order Agent` (deterministic multi-supplier optimization, shortage detection)
5. **Stage 5**: `Central Coordinator Agent` (consolidates plan, requests human approval)

Every workflow is persisted in `Workflows` and `AgentExecutions` in MongoDB, and proposed relief orders are created in `PENDING_APPROVAL` status with deterministic `idempotencyKey`s (`<workflowId>-ORD-<idx>`) so retries never duplicate orders.
