# RescueSync AI — System Architecture

## High-Level Microservice Architecture

```mermaid
flowchart TD
    UI["React + Vite + TypeScript + Leaflet + Socket.IO Client"] -->|REST HTTPS / JWT| API["Express API Gateway (Node.js + TypeScript)"]
    UI <-->|WebSocket JWT Rooms| IO["Socket.IO Real-Time Server"]
    API --> AUTH["JWT Auth & 4-Role RBAC Middleware"]
    AUTH --> BIZ["Business Services (Orders, Inventory, Fleet, Operations)"]
    BIZ --> DB[("MongoDB Atlas / Mongoose (20 Collections)")]
    API -->|HTTP JSON| AI["Python FastAPI AI Microservice"]
    AI --> LG["LangGraph StateGraph Orchestrator"]
    LG --> A1["Weather Agent"]
    LG --> A2["Disaster Analysis Agent"]
    LG --> A3["Supplier Intelligence Agent"]
    LG --> A4["Route Intelligence Agent (A* / Dijkstra)"]
    LG --> A5["Fleet Allocation Agent"]
    LG --> A6["Resource & Relief Order Agent"]
    LG --> A7["Central Coordinator Agent (HITL Gate)"]
    A1 --> EXT1["OpenWeatherMap / Simulation Adapter"]
    A7 --> GEM["Google Gemini API / Deterministic Reasoning"]
```

## Security & Reliability Controls
- **Authentication**: JWT Bearer tokens with `bcryptjs` password hashing.
- **Authorization**: Strict RBAC (`super_admin`, `coordinator`, `supplier`, `driver`); public registration only allows `supplier` or `driver`.
- **Human-in-the-Loop**: AI agents propose orders in `PENDING_APPROVAL` status; only human coordinators can approve and trigger atomic stock reservation.
- **Idempotency**: Every relief order uses a unique `idempotencyKey` to prevent duplicate creation on workflow retries.
