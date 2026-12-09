import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapContainer, TileLayer, CircleMarker, Polyline, Popup } from 'react-leaflet';
import {
  ShieldAlert,
  Bot,
  Map as MapIcon,
  Truck,
  Cpu,
  CheckCircle2,
  ArrowRight,
  Layers,
  Activity,
  CloudRain,
  Warehouse,
  Navigation,
  Radio,
  Boxes,
  TrendingUp,
  PlayCircle,
  Menu,
  X,
  Eye,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface AgentNode {
  id: number;
  name: string;
  responsibility: string;
  shortDesc: string;
  status: string;
  details: string;
  inputs: string;
  outputs: string;
}

const SEVEN_AGENTS: AgentNode[] = [
  {
    id: 1,
    name: 'Weather Intelligence',
    responsibility: 'Meteorological Risk Ingestion',
    shortDesc: 'Analyses rainfall, wind speed & storm thresholds via OpenWeatherMap / simulation.',
    status: 'ONLINE',
    details: 'Continuously evaluates precipitation (mm/hr), wind velocity, and storm alerts around incident coordinates.',
    inputs: 'Incident Lat/Lng, OpenWeatherMap API / Simulation Adapter',
    outputs: 'Structured WeatherRiskAssessment (LOW/MODERATE/HIGH/SEVERE)',
  },
  {
    id: 2,
    name: 'Disaster Analysis',
    responsibility: 'Severity & Demand Estimation',
    shortDesc: 'Classifies disaster impact, affected population & computes priority scores.',
    status: 'ONLINE',
    details: 'Combines category, affected population exposure, and Gemini reasoning to estimate essential relief quantities.',
    inputs: 'Incident Report, Population Data, Weather Risk',
    outputs: 'Priority Score (0-100), Estimated Supply Requirements',
  },
  {
    id: 3,
    name: 'Supplier Intelligence',
    responsibility: 'Warehouse & Stock Discovery',
    shortDesc: 'Locates nearby verified suppliers, checks live stock & splits multi-hub loads.',
    status: 'ONLINE',
    details: 'Queries MongoDB Inventory & Warehouse collections to rank suppliers by distance and reliability.',
    inputs: 'Supply Requirements, Supplier & Inventory Collections',
    outputs: 'Ranked Supplier Candidates & Shortage Flags',
  },
  {
    id: 4,
    name: 'Route Intelligence',
    responsibility: 'Hazard-Aware Pathfinding',
    shortDesc: 'Computes Dijkstra & A* routes while avoiding confirmed roadblocks.',
    status: 'ONLINE',
    details: 'Evaluates distance, travel time, hazard exposure cost, and vehicle suitability on the logistics graph.',
    inputs: 'Origin/Destination, Roadblocks, Hazard Zones',
    outputs: 'Optimal Route + Scored Alternative Candidates',
  },
  {
    id: 5,
    name: 'Fleet Allocation',
    responsibility: 'Vehicle & Driver Matching',
    shortDesc: 'Matches vehicle capacity, terrain capability & driver availability.',
    status: 'ONLINE',
    details: 'Filters available trucks, boats, and carriers against cargo weight and flood-zone terrain constraints.',
    inputs: 'Order Weight (kg), Fleet & Driver Status',
    outputs: 'Recommended Vehicle & Driver Assignments',
  },
  {
    id: 6,
    name: 'Resource Optimisation',
    responsibility: 'Deterministic Load Balancing',
    shortDesc: 'Prevents over-allocation, detects shortages & proposes relief orders.',
    status: 'ONLINE',
    details: 'Runs deterministic multi-supplier optimization to maximize fulfillment % and minimize total distance.',
    inputs: 'Ranked Suppliers, Available Stock, Fleet Capacity',
    outputs: 'Idempotent Relief Order Proposals',
  },
  {
    id: 7,
    name: 'Coordinator',
    responsibility: 'LangGraph Orchestration & HITL',
    shortDesc: 'Consolidates all agent outputs & gates execution behind human approval.',
    status: 'ACTIVE',
    details: 'Manages parallel LangGraph StateGraph execution, resolves conflicts, and requests human sign-off.',
    inputs: 'All 6 Specialist Agent Outputs',
    outputs: 'Final Emergency Response Plan (Awaiting Approval)',
  },
];

const WORKFLOW_STAGES = [
  { step: '01', title: 'Emergency Detection', icon: ShieldAlert },
  { step: '02', title: 'Disaster Assessment', icon: Activity },
  { step: '03', title: 'Weather Analysis', icon: CloudRain },
  { step: '04', title: 'Supplier Matching', icon: Warehouse },
  { step: '05', title: 'Route Optimisation', icon: Navigation },
  { step: '06', title: 'Resource Allocation', icon: Cpu },
  { step: '07', title: 'Human Approval', icon: ShieldCheck },
  { step: '08', title: 'Live Delivery Tracking', icon: Radio },
];

const CAPABILITIES = [
  {
    icon: TrendingUp,
    title: 'Predictive Disaster Intelligence',
    desc: 'Statistical risk scoring, 72-hour supply demand forecasting, and route delay prediction.',
  },
  {
    icon: Bot,
    title: 'Multi-Agent AI Collaboration',
    desc: 'Seven specialized LangGraph nodes executing in parallel with persistent workflow logs.',
  },
  {
    icon: Cpu,
    title: 'Intelligent Resource Optimisation',
    desc: 'Compares Basic, Priority, and Multi-Supplier Optimized allocation with atomic stock locks.',
  },
  {
    icon: Navigation,
    title: 'Hazard-Aware Route Planning',
    desc: 'Dijkstra and A* graph search avoiding confirmed roadblocks and flood hazard zones.',
  },
  {
    icon: Truck,
    title: 'Real-Time Fleet Tracking',
    desc: 'Socket.IO live GPS telemetry, capacity checks, and dynamic route recalculation.',
  },
  {
    icon: Layers,
    title: 'Digital Twin Disaster Simulation',
    desc: 'Deterministic scenario engine to stress-test flood, cyclone, and supply disruption plans.',
  },
];

const SIM_SCENARIOS = [
  { name: 'Hyderabad Flood Emergency', pop: '2,400', rate: '94.0%', resp: '18.0 min', routes: '2 reroutes' },
  { name: 'Cyclone Response', pop: '5,800', rate: '86.0%', resp: '28.0 min', routes: '3 reroutes' },
  { name: 'Earthquake Relief', pop: '7,200', rate: '78.0%', resp: '34.0 min', routes: '4 reroutes' },
  { name: 'Supply Chain Disruption', pop: '3,500', rate: '72.0%', resp: '25.0 min', routes: '1 reroute' },
];

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<AgentNode | null>(null);
  const [selectedSim, setSelectedSim] = useState(SIM_SCENARIOS[0]);
  const [overview, setOverview] = useState<any>(null);
  const [isLiveDb, setIsLiveDb] = useState(false);

  useEffect(() => {
    api
      .get('/operations/public-overview')
      .then((res) => {
        setOverview(res.data.data);
        setIsLiveDb(true);
      })
      .catch(() => {
        setIsLiveDb(false);
      });
  }, []);

  const kpis = overview?.kpis || {
    activeEmergencies: 1,
    resourcesAvailable: 33750,
    connectedSuppliers: 2,
    activeDeliveryVehicles: 3,
    aiAgentsCount: 7,
    completedDeliveries: 0,
  };

  const mapEmergencies = overview?.mapPreview?.emergencies || [
    { _id: 'demo-em', incidentCode: 'INC-2026-4102', title: 'Musi River Basin Flash Flood', severity: 'CRITICAL', location: { lat: 17.3713, lng: 78.4912 } },
  ];
  const mapSuppliers = overview?.mapPreview?.suppliers || [
    { _id: 'demo-s1', name: 'Deccan Relief Logistics', location: { lat: 17.4435, lng: 78.3772 } },
    { _id: 'demo-s2', name: 'MedCare & Aqua Aid', location: { lat: 17.4399, lng: 78.4983 } },
  ];
  const mapVehicles = overview?.mapPreview?.vehicles || [
    { _id: 'demo-v1', registrationNumber: 'TS09ER4501', status: 'AVAILABLE', currentLocation: { lat: 17.435, lng: 78.395 } },
    { _id: 'demo-v2', registrationNumber: 'TS10ER8820', status: 'AVAILABLE', currentLocation: { lat: 17.425, lng: 78.492 } },
  ];

  const feedEvents = overview?.events?.length
    ? overview.events.slice(0, 4)
    : [
        { _id: 'e1', action: 'EMERGENCY_DETECTED', resourceType: 'Musi River Flood (DEMO)' },
        { _id: 'e2', action: 'WEATHER_THRESHOLD_ALERT', resourceType: 'Heavy Rainfall 72mm/hr' },
        { _id: 'e3', action: 'SUPPLIER_STOCK_VERIFIED', resourceType: '2 Hubs · 33,750 Units' },
      ];

  const launchTarget = user ? '/app/command-center' : '/auth';

  return (
    <div id="overview" className="min-h-screen bg-[#070B14] text-[#F8FAFC]">
      {/* 2. ADVANCED NAVBAR */}
      <header className="sticky top-0 z-50 border-b border-slate-800/70 bg-[#070B14]/85 backdrop-blur-md">
        <div className="mx-auto flex w-[90%] max-w-[1500px] items-center justify-between py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#20D9F2] to-[#3478F6] text-xs font-extrabold text-[#070B14]">
              RS
            </div>
            <span className="text-base font-bold tracking-tight text-white">RescueSync AI</span>
            <span className="hidden rounded border border-[#20D9F2]/30 bg-[#20D9F2]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#20D9F2] sm:inline-block">
              EOC PLATFORM
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-medium text-[#94A3B8] lg:flex">
            <a href="#overview" className="hover:text-[#20D9F2]">Overview</a>
            <a href="#architecture" className="hover:text-[#20D9F2]">AI Architecture</a>
            <a href="#features" className="hover:text-[#20D9F2]">Features</a>
            <Link to={launchTarget} className="hover:text-[#20D9F2]">Live Operations</Link>
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            <Link
              to="/auth"
              className="rounded-lg border border-slate-700/80 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#20D9F2]/50 hover:text-[#20D9F2]"
            >
              Sign In
            </Link>
            <Link
              to="/auth?mode=register"
              className="rounded-lg bg-gradient-to-r from-[#20D9F2] to-[#3478F6] px-3.5 py-1.5 text-xs font-bold text-[#070B14] hover:opacity-95"
            >
              Partner Registration
            </Link>
          </div>

          <button
            onClick={() => setMobileMenu(!mobileMenu)}
            className="rounded-lg border border-slate-800 p-1.5 text-slate-300 lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenu && (
          <div className="border-t border-slate-800 bg-[#0C1423] px-6 py-4 space-y-3 text-xs lg:hidden">
            <div className="flex flex-col gap-2 text-slate-300">
              <a href="#overview" onClick={() => setMobileMenu(false)}>Overview</a>
              <a href="#architecture" onClick={() => setMobileMenu(false)}>AI Architecture</a>
              <a href="#features" onClick={() => setMobileMenu(false)}>Features</a>
              <Link to={launchTarget} onClick={() => setMobileMenu(false)}>Live Operations</Link>
            </div>
            <div className="flex gap-2 pt-2">
              <Link to="/auth" className="flex-1 rounded-lg border border-slate-700 py-2 text-center font-semibold">Sign In</Link>
              <Link to="/auth?mode=register" className="flex-1 rounded-lg bg-gradient-to-r from-[#20D9F2] to-[#3478F6] py-2 text-center font-bold text-[#070B14]">Register</Link>
            </div>
          </div>
        )}
      </header>

      {/* 3. REDESIGNED HERO SECTION (2-COLUMN BALANCED LAYOUT) */}
      <section className="border-b border-slate-800/60 bg-gradient-to-b from-[#070B14] via-[#0C1423]/60 to-[#070B14] py-8 lg:py-12">
        <div className="mx-auto grid w-[90%] max-w-[1500px] items-center gap-8 lg:grid-cols-12">
          {/* LEFT COLUMN */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#20D9F2]/30 bg-[#20D9F2]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#20D9F2]">
              <Activity className="h-3.5 w-3.5" />
              Autonomous Multi-Agent Emergency Intelligence
            </div>

            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-[#F8FAFC] sm:text-5xl">
              Intelligence That Coordinates Relief.{' '}
              <span className="bg-gradient-to-r from-[#20D9F2] to-[#3478F6] bg-clip-text text-transparent">
                When Every Second Matters.
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#94A3B8] sm:text-base">
              RescueSync AI combines autonomous multi-agent intelligence, predictive disaster analytics, intelligent
              resource allocation and hazard-aware logistics to coordinate emergency response operations.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to={launchTarget}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20D9F2] to-[#3478F6] px-5 py-3 text-xs font-bold text-[#070B14] shadow-md shadow-[#20D9F2]/15 hover:opacity-95 sm:text-sm"
              >
                Launch Emergency Operations Center
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#architecture"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#101B2B] px-5 py-3 text-xs font-semibold text-slate-200 hover:border-[#20D9F2]/50 sm:text-sm"
              >
                Explore AI Architecture
              </a>
            </div>

            {/* Three Compact Trust Indicators */}
            <div className="mt-6 flex flex-wrap items-center gap-5 border-t border-slate-800/80 pt-5 text-xs text-[#94A3B8]">
              <span className="inline-flex items-center gap-1.5">
                <Bot className="h-4 w-4 text-[#20D9F2]" /> 7 Specialised AI Agents
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Radio className="h-4 w-4 text-[#3478F6]" /> Real-Time Logistics
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" /> Human-Controlled Dispatch
              </span>
            </div>
          </motion.div>

          {/* RIGHT COLUMN: LIVE EMERGENCY INTELLIGENCE VISUALIZATION */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6"
          >
            <div className="relative overflow-hidden rounded-2xl border border-slate-700/60 bg-[#0C1423] shadow-2xl">
              {/* Top Visualization Header */}
              <div className="flex items-center justify-between border-b border-slate-800 bg-[#101B2B]/90 px-4 py-2.5 text-[11px]">
                <div className="flex items-center gap-2 font-semibold text-white">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#20D9F2]" />
                  Live Emergency GIS & Agent Telemetry
                </div>
                <span className="rounded bg-[#20D9F2]/10 px-2 py-0.5 font-mono text-[10px] text-[#20D9F2]">
                  {isLiveDb ? 'LIVE MONGODB FEED' : 'DEMO MODE'}
                </span>
              </div>

              {/* Interactive Leaflet Map */}
              <div className="relative h-[300px] w-full sm:h-[340px]">
                <MapContainer
                  center={[17.405, 78.455]}
                  zoom={11}
                  scrollWheelZoom={false}
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer
                    attribution="&copy; OpenStreetMap"
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  {mapEmergencies.map((em: any) => (
                    <CircleMarker
                      key={em._id}
                      center={[em.location.lat, em.location.lng]}
                      radius={10}
                      pathOptions={{ color: '#f43f5e', fillColor: '#f43f5e', fillOpacity: 0.7 }}
                    >
                      <Popup>
                        <div className="text-xs text-slate-900">
                          <strong>{em.incidentCode}</strong>: {em.title}
                        </div>
                      </Popup>
                    </CircleMarker>
                  ))}
                  {mapSuppliers.map((sup: any) => (
                    <CircleMarker
                      key={sup._id}
                      center={[sup.location.lat, sup.location.lng]}
                      radius={7}
                      pathOptions={{ color: '#10b981', fillColor: '#10b981', fillOpacity: 0.85 }}
                    >
                      <Popup>
                        <div className="text-xs text-slate-900">
                          <strong>Supplier:</strong> {sup.name}
                        </div>
                      </Popup>
                    </CircleMarker>
                  ))}
                  {mapVehicles.map((veh: any) => (
                    <CircleMarker
                      key={veh._id}
                      center={[veh.currentLocation.lat, veh.currentLocation.lng]}
                      radius={5}
                      pathOptions={{ color: '#20D9F2', fillColor: '#20D9F2', fillOpacity: 0.9 }}
                    >
                      <Popup>
                        <div className="text-xs text-slate-900">
                          <strong>Vehicle:</strong> {veh.registrationNumber} ({veh.status})
                        </div>
                      </Popup>
                    </CircleMarker>
                  ))}
                  <Polyline
                    positions={[
                      [17.4435, 78.3772],
                      [17.4259, 78.4508],
                      [17.3713, 78.4912],
                    ]}
                    pathOptions={{ color: '#20D9F2', weight: 3, dashArray: '6 6' }}
                  />
                </MapContainer>

                {/* Floating Central AI Coordination Indicator */}
                <div className="pointer-events-none absolute right-3 top-3 z-[400] rounded-xl border border-[#20D9F2]/40 bg-[#070B14]/90 px-3 py-2 text-[11px] backdrop-blur-md">
                  <div className="flex items-center gap-1.5 font-semibold text-[#20D9F2]">
                    <Bot className="h-3.5 w-3.5" /> Coordinator Agent Active
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-300">7 Nodes Synchronized · HITL Gated</div>
                </div>
              </div>

              {/* Bottom Floating Agent Status & Live Feed Strip */}
              <div className="grid gap-3 border-t border-slate-800 bg-[#101B2B]/95 p-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Active Agent Status
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['Weather', 'Disaster', 'Supplier', 'Route A*', 'Fleet', 'Resource'].map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#070B14] px-2 py-0.5 text-[10px] text-slate-200"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Operational Event Feed
                  </div>
                  {feedEvents.slice(0, 2).map((ev: any) => (
                    <div key={ev._id} className="truncate font-mono text-[10px] text-[#20D9F2]">
                      • {ev.action} ({ev.resourceType})
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 4. LIVE INTELLIGENCE STRIP */}
      <section className="border-b border-slate-800/70 bg-[#0C1423] py-3">
        <div className="mx-auto flex w-[90%] max-w-[1500px] flex-wrap items-center justify-between gap-3 text-[11px]">
          {[
            { label: 'Emergency Monitoring', status: isLiveDb ? `${kpis.activeEmergencies} Active` : 'DEMO MODE', ok: true },
            { label: 'Weather Intelligence', status: 'Adapter Ready', ok: true },
            { label: 'AI Agent Network', status: '7/7 Nodes Ready', ok: true },
            { label: 'Supply Chain Status', status: `${kpis.connectedSuppliers} Hubs Online`, ok: true },
            { label: 'Route Intelligence', status: 'A* & Dijkstra', ok: true },
            { label: 'Communication Status', status: 'Socket.IO JWT', ok: true },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="text-[#94A3B8]">{item.label}:</span>
              <span className="font-semibold text-white">{item.status}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 5. ADVANCED STATISTICS SECTION (6 COMPACT KPI CARDS) */}
      <section className="py-10">
        <div className="mx-auto w-[90%] max-w-[1500px]">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Active Emergencies', value: kpis.activeEmergencies, sub: isLiveDb ? 'Live MongoDB' : 'Demo Mode', icon: ShieldAlert, color: 'text-rose-400' },
              { label: 'Resources Available', value: kpis.resourcesAvailable.toLocaleString(), sub: 'Verified Stock Units', icon: Boxes, color: 'text-[#20D9F2]' },
              { label: 'Connected Suppliers', value: kpis.connectedSuppliers, sub: 'Regional Warehouses', icon: Warehouse, color: 'text-emerald-400' },
              { label: 'Active Delivery Vehicles', value: kpis.activeDeliveryVehicles, sub: 'Fleet Units Ready', icon: Truck, color: 'text-[#3478F6]' },
              { label: 'AI Agents', value: kpis.aiAgentsCount, sub: 'LangGraph Nodes', icon: Bot, color: 'text-purple-400' },
              { label: 'Completed Deliveries', value: kpis.completedDeliveries, sub: 'Verified Fulfilled', icon: CheckCircle2, color: 'text-emerald-400' },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="rounded-xl border border-slate-800/80 bg-[#101B2B] p-4 transition-colors hover:border-[#20D9F2]/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#94A3B8]">{kpi.label}</span>
                    <Icon className={`h-4 w-4 ${kpi.color}`} />
                  </div>
                  <div className="mt-2 text-2xl font-bold text-[#F8FAFC]">{kpi.value}</div>
                  <div className="mt-0.5 text-[10px] text-[#94A3B8]">{kpi.sub}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. SEVEN-AGENT ARCHITECTURE SECTION */}
      <section id="architecture" className="border-y border-slate-800/60 bg-[#0C1423]/70 py-12">
        <div className="mx-auto w-[90%] max-w-[1500px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#20D9F2]">
                LangGraph StateGraph Architecture
              </div>
              <h2 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
                Seven-Agent Autonomous Coordination Network
              </h2>
            </div>
            <div className="rounded-xl border border-[#20D9F2]/40 bg-[#101B2B] px-4 py-2 text-xs font-semibold text-[#20D9F2]">
              Central Hub: RESCUESYNC COORDINATOR AGENT
            </div>
          </div>

          {/* Visual Coordinator Hub + Animated Connectors */}
          <div className="mt-8 rounded-2xl border border-slate-800 bg-[#070B14] p-5">
            <div className="mb-6 flex flex-col items-center">
              <div className="flex items-center gap-2.5 rounded-xl border border-[#20D9F2]/60 bg-gradient-to-r from-[#20D9F2]/15 to-[#3478F6]/15 px-5 py-3 shadow-lg">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#20D9F2]" />
                <Bot className="h-5 w-5 text-[#20D9F2]" />
                <span className="text-xs font-bold tracking-wider text-white sm:text-sm">
                  RESCUESYNC COORDINATOR AGENT (CENTRAL ORCHESTRATOR)
                </span>
              </div>
              <svg className="h-8 w-full max-w-4xl" viewBox="0 0 800 32" preserveAspectRatio="none">
                <line x1="400" y1="0" x2="100" y2="32" stroke="#20D9F2" strokeOpacity="0.45" strokeWidth="1.5" className="animate-dash" />
                <line x1="400" y1="0" x2="250" y2="32" stroke="#20D9F2" strokeOpacity="0.45" strokeWidth="1.5" className="animate-dash" />
                <line x1="400" y1="0" x2="400" y2="32" stroke="#3478F6" strokeOpacity="0.55" strokeWidth="1.5" className="animate-dash" />
                <line x1="400" y1="0" x2="550" y2="32" stroke="#20D9F2" strokeOpacity="0.45" strokeWidth="1.5" className="animate-dash" />
                <line x1="400" y1="0" x2="700" y2="32" stroke="#20D9F2" strokeOpacity="0.45" strokeWidth="1.5" className="animate-dash" />
              </svg>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-2 lg:grid lg:grid-cols-7 lg:overflow-visible">
              {SEVEN_AGENTS.map((agent) => (
                <div
                  key={agent.id}
                  className="min-w-[220px] flex-1 rounded-xl border border-slate-800 bg-[#101B2B] p-4 transition-all hover:border-[#20D9F2]/50 lg:min-w-0"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold text-[#20D9F2]">NODE 0{agent.id}</span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                      {agent.status}
                    </span>
                  </div>
                  <h3 className="mt-2 text-xs font-bold text-white">{agent.name}</h3>
                  <div className="mt-0.5 text-[10px] font-medium text-[#3478F6]">{agent.responsibility}</div>
                  <p className="mt-2 text-[11px] leading-relaxed text-[#94A3B8]">{agent.shortDesc}</p>
                  <button
                    onClick={() => setSelectedAgent(agent)}
                    className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#20D9F2] hover:underline"
                  >
                    <Eye className="h-3 w-3" /> View details
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. HOW RESCUESYNC WORKS (8-STAGE CONNECTED WORKFLOW TIMELINE) */}
      <section className="py-12">
        <div className="mx-auto w-[90%] max-w-[1500px]">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">How RescueSync AI Works</h2>
          <p className="mt-1 text-xs text-[#94A3B8] sm:text-sm">
            End-to-end human-gated autonomous pipeline from incident detection to verified delivery
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-8">
            {WORKFLOW_STAGES.map((st, idx) => {
              const Icon = st.icon;
              return (
                <div
                  key={st.step}
                  className="relative flex flex-col justify-between rounded-xl border border-slate-800 bg-[#101B2B] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold text-[#20D9F2]">{st.step}</span>
                    <Icon className="h-4 w-4 text-[#3478F6]" />
                  </div>
                  <div className="mt-3 text-xs font-semibold text-white">{st.title}</div>
                  {idx < WORKFLOW_STAGES.length - 1 && (
                    <div className="mt-2 hidden text-[10px] font-mono text-[#20D9F2]/60 lg:block">→ NEXT</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. CORE PLATFORM CAPABILITIES (6 FEATURE CARDS) */}
      <section id="features" className="border-y border-slate-800/60 bg-[#0C1423]/70 py-12">
        <div className="mx-auto w-[90%] max-w-[1500px]">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">Core Platform Capabilities</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="group rounded-xl border border-slate-800 bg-[#101B2B] p-5 transition-all hover:-translate-y-0.5 hover:border-[#20D9F2]/40"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#20D9F2]/10 text-[#20D9F2]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-white group-hover:text-[#20D9F2]">{cap.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">{cap.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. EMERGENCY SIMULATION PREVIEW ("SIMULATE. ANALYSE. RESPOND.") */}
      <section className="py-12">
        <div className="mx-auto w-[90%] max-w-[1500px] rounded-2xl border border-slate-800 bg-gradient-to-r from-[#0C1423] to-[#101B2B] p-6 lg:p-8">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#20D9F2]">
                Digital Twin & Disaster Simulation
              </div>
              <h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                Simulate. Analyse. Respond.
              </h2>
              <p className="mt-3 text-xs leading-relaxed text-[#94A3B8] sm:text-sm">
                Test emergency logistics under severe weather, roadblock disruptions, and constrained inventory using
                our deterministic Digital Twin engine before deploying live teams.
              </p>
              <Link
                to={user ? '/app/simulation' : '/auth'}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20D9F2] to-[#3478F6] px-5 py-2.5 text-xs font-bold text-[#070B14]"
              >
                <PlayCircle className="h-4 w-4" /> Open Disaster Simulation Engine
              </Link>
            </div>

            <div className="lg:col-span-7">
              <div className="grid gap-3 sm:grid-cols-2">
                {SIM_SCENARIOS.map((sc) => (
                  <button
                    key={sc.name}
                    onClick={() => setSelectedSim(sc)}
                    className={`rounded-xl border p-4 text-left transition-all ${
                      selectedSim.name === sc.name
                        ? 'border-[#20D9F2] bg-[#070B14]'
                        : 'border-slate-800 bg-[#070B14]/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold text-white">{sc.name}</div>
                    <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-[#94A3B8]">
                      <span>Pop: <strong className="text-slate-200">{sc.pop}</strong></span>
                      <span>Fulfillment: <strong className="text-[#20D9F2]">{sc.rate}</strong></span>
                      <span>Resp: <strong className="text-emerald-400">{sc.resp}</strong></span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#0C1423] py-6">
        <div className="mx-auto flex w-[90%] max-w-[1500px] flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="text-sm font-bold text-white">RescueSync AI — National Emergency Operations Platform</div>
            <div className="text-[11px] text-[#94A3B8]">
              React · TypeScript · Tailwind · Express · MongoDB · Socket.IO · FastAPI · LangGraph · Gemini
            </div>
          </div>
          <div className="text-[11px] text-[#94A3B8]">
            Lead Architect Account: <span className="text-[#20D9F2]">chiralamounikachowdary24@gmail.com</span>
          </div>
        </div>
      </footer>

      {/* Agent Details Modal */}
      {selectedAgent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-[#101B2B] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="text-xs font-mono font-bold text-[#20D9F2]">AGENT 0{selectedAgent.id}</div>
              <button
                onClick={() => setSelectedAgent(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <h3 className="mt-1 text-lg font-bold text-white">{selectedAgent.name}</h3>
            <div className="text-xs font-medium text-[#3478F6]">{selectedAgent.responsibility}</div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300">{selectedAgent.details}</p>
            <div className="mt-4 space-y-2 rounded-xl border border-slate-800 bg-[#070B14] p-3 text-xs">
              <div><strong className="text-[#20D9F2]">Inputs:</strong> <span className="text-slate-300">{selectedAgent.inputs}</span></div>
              <div><strong className="text-emerald-400">Outputs:</strong> <span className="text-slate-300">{selectedAgent.outputs}</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
