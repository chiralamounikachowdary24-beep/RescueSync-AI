# RescueSync AI — Database Design

RescueSync AI uses **MongoDB** with **Mongoose** across 20 structured collections:

1. `Users` — Accounts, hashed passwords (`select: false`), roles (`super_admin`, `coordinator`, `supplier`, `driver`).
2. `Emergencies` — Incident codes, category, GeoJSON-style coordinates, affected population, severity, priority score, required resources.
3. `Suppliers` — Registered relief organizations, reliability scores, locations.
4. `Warehouses` — Storage facilities linked to suppliers.
5. `Inventory` — Stock items with `totalQty`, `reservedQty`, `availableQty` (validated non-negative).
6. `Vehicles` — Fleet types, `capacityKg`, terrain capabilities, status.
7. `Drivers` — Driver profiles, license numbers, live/simulated GPS coordinates.
8. `ReliefOrders` — 11-status lifecycle, unique `idempotencyKey`, `inventoryReserved` flag, full status history.
9. `Deliveries` — Active shipments, ETA, progress %, checkpoints.
10. `Routes` — Selected & alternative A*/Dijkstra routes, waypoints, hazard scores.
11. `WeatherRecords` — OpenWeatherMap or clearly labeled simulated weather observations.
12. `AgentExecutions` — Per-agent execution logs, duration, confidence, explanation.
13. `Workflows` — Persistent LangGraph workflow state & human approval status.
14. `Notifications` — Role-targeted and user-targeted real-time alerts.
15. `Roadblocks` — Confirmed/reported road blockages with radius & severity.
16. `HazardZones` — Flood/hazard polygons and circular exclusion zones.
17. `AuditLogs` — Immutable audit trail for all critical actions.
18. `Simulations` — Isolated Digital Twin simulation runs & parameters.
19. `SimulationEvents` — Tick-by-tick simulation timeline events.
20. `Reports` — Generated operational reports (JSON/CSV/PDF).
