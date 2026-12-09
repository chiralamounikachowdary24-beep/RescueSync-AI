# RescueSync AI — Autonomous Multi-Agent Disaster Intelligence & Emergency Supply Chain Coordination Platform

A full-stack Emergency Operations Centre (EOC) platform combining **React + TypeScript + Tailwind + Leaflet + Socket.IO**, **Node.js + Express + MongoDB + Mongoose**, and a **Python FastAPI + LangGraph + Gemini** 7-agent AI microservice.

## Quick Start

### 1. Start the Python AI Microservice (Port 8000)
```powershell
cd rescuesync-ai/ai-service
.\.venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8000
```

### 2. Start the Express Backend (Port 5000)
```powershell
cd rescuesync-ai/backend
npm run dev
```
*(By default `USE_IN_MEMORY_DB=true` starts an in-memory MongoDB replica set and seeds the Hyderabad Flood demo scenario automatically. To use MongoDB Atlas, set `USE_IN_MEMORY_DB=false` and `MONGODB_URI` in `backend/.env`.)*

### 3. Start the React Frontend (Port 5173)
```powershell
cd rescuesync-ai/frontend
npm run dev
```

## Demo Credentials (Seeded)
- **Emergency Coordinator**: `coordinator@rescuesync.ai` / `Coord@1234`
- **Super Administrator**: `admin@rescuesync.ai` / `Admin@1234`
- **Supplier**: `supplier1@rescuesync.ai` / `Supply@1234`
- **Driver**: `driver1@rescuesync.ai` / `Driver@1234`

## Documentation
- [System Architecture](docs/architecture.md)
- [API Documentation](docs/api-documentation.md)
- [Database Design](docs/database-design.md)
- [Multi-Agent Workflows](docs/agent-workflows.md)
- [Testing Guide](docs/testing-guide.md)
