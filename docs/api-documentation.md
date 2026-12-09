# RescueSync AI — API Documentation

Base URL: `http://localhost:5000/api/v1`

## Authentication
- `POST /auth/register` — Public registration (`supplier` or `driver` only).
- `POST /auth/login` — Returns JWT token & user profile.
- `GET /auth/me` — Returns current authenticated user.
- `GET /auth/users` — (`super_admin`) List all accounts.

## Emergencies
- `GET /emergencies` — Paginated list of emergencies.
- `POST /emergencies` — (`coordinator`, `super_admin`) Create emergency incident.
- `PATCH /emergencies/:id` — (`coordinator`, `super_admin`) Update severity/status.

## Suppliers, Warehouses & Inventory
- `GET /suppliers` — List verified suppliers.
- `GET /suppliers/warehouses` — List warehouses.
- `POST /suppliers/warehouses` — Create warehouse.
- `GET /suppliers/inventory` — List inventory with `totalQty`, `reservedQty`, `availableQty`.
- `POST /suppliers/inventory` — Upsert inventory (prevents `totalQty < reservedQty`).

## Fleet & Drivers
- `GET /fleet/vehicles` — List vehicles.
- `POST /fleet/vehicles` — Register vehicle.
- `GET /fleet/drivers` — List drivers.

## Relief Orders & Deliveries
- `GET /orders` — Role-scoped relief orders.
- `POST /orders` — Create order (with `idempotencyKey` deduplication).
- `POST /orders/:id/approve` — (`coordinator`, `super_admin`) Approve & atomically reserve inventory.
- `POST /orders/:id/reject` — Reject/Cancel & release reserved inventory.
- `POST /orders/:id/supplier-confirm` — (`supplier`) Accept/Ready order.
- `POST /orders/:id/assign-driver` — (`coordinator`) Validate vehicle capacity, assign driver, create delivery & route.
- `PATCH /orders/deliveries/:deliveryId` — Update GPS progress & confirm delivery.

## AI & Operations
- `POST /ai/workflows/run/:emergencyId` — Execute 7-agent LangGraph workflow.
- `POST /ai/optimize/compare` — Compare Basic, Priority, and Optimized allocation.
- `POST /ai/routes/calculate` — Calculate A* & Dijkstra routes avoiding roadblocks.
- `POST /ai/predict` — Predictive risk, demand & delay analytics.
- `POST /ai/simulation/run` — Run deterministic Digital Twin simulation.
- `POST /ai/assistant` — Database-grounded Emergency AI Assistant.
- `GET /operations/dashboard` — Live database-backed KPIs & charts.
- `POST /operations/roadblocks` — Report roadblock & recalculate active delivery routes.
