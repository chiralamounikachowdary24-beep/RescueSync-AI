# RescueSync AI — Testing Guide

## 1. Backend Integration Tests (Vitest + Supertest + In-Memory MongoDB Replica Set)
```powershell
cd rescuesync-ai/backend
npm test
```
Covers:
- Public registration RBAC enforcement (blocks `coordinator` / `super_admin` signup)
- JWT login & role-based route protection (403 checks)
- Scenario A: Full Flood Relief lifecycle (Create Emergency -> Create Order -> Approve & Reserve Stock -> Supplier Accept -> Assign Driver -> Deliver)
- Scenario B & E: Insufficient stock rejection (409 Conflict)
- Scenario D: Roadblock reporting & active route recalculation
- Scenario H: Duplicate order idempotency key deduplication

## 2. AI Service Tests (Pytest)
```powershell
cd rescuesync-ai/ai-service
.\.venv\Scripts\pytest.exe
```
Covers:
- `/health` endpoint
- Full 7-agent LangGraph workflow execution
- Conditional branch when no suppliers exist
- A* vs Dijkstra route calculation with roadblock avoidance
- Optimization comparison (Basic vs Priority vs Optimized)
- Predictive analytics & deterministic Digital Twin simulation

## 3. Frontend Component Tests (Vitest + React Testing Library)
```powershell
cd rescuesync-ai/frontend
npm test
```
