import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Users,
  Warehouse,
  Truck,
  Boxes,
  ClipboardList,
  CheckCircle2,
  Clock,
  Activity,
  Bot,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const SEVERITY_COLORS: Record<string, string> = {
  LOW: '#38bdf8',
  MEDIUM: '#facc15',
  HIGH: '#fb923c',
  CRITICAL: '#f43f5e',
};

export const CommandCenterPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { socket, telemetryMode } = useAuth();

  const fetchStats = async () => {
    try {
      const res = await api.get('/operations/dashboard');
      setData(res.data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    if (telemetryMode !== 'rest') return;
    const id = setInterval(fetchStats, 15000);
    return () => clearInterval(id);
  }, [telemetryMode]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => fetchStats();
    socket.on('emergency:created', refresh);
    socket.on('emergency:updated', refresh);
    socket.on('workflow:completed', refresh);
    socket.on('order:updated', refresh);
    socket.on('delivery:updated', refresh);
    return () => {
      socket.off('emergency:created', refresh);
      socket.off('emergency:updated', refresh);
      socket.off('workflow:completed', refresh);
      socket.off('order:updated', refresh);
      socket.off('delivery:updated', refresh);
    };
  }, [socket]);

  if (loading || !data) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        Loading Emergency Operations Telemetry...
      </div>
    );
  }

  const { kpis, charts, recentWorkflows, activityFeed } = data;

  const statCards = [
    { label: 'Active Emergencies', value: kpis.activeEmergencies, sub: `${kpis.criticalEmergencies} Critical`, icon: AlertTriangle, color: 'text-rose-400' },
    { label: 'Affected Population', value: kpis.totalAffectedPopulation.toLocaleString(), sub: `Risk: ${kpis.riskLevel}`, icon: Users, color: 'text-amber-400' },
    { label: 'Available Suppliers', value: kpis.availableSuppliers, sub: 'Verified Relief Hubs', icon: Warehouse, color: 'text-cyan-400' },
    { label: 'Available Fleet', value: `${kpis.availableVehicles}/${kpis.totalVehicles}`, sub: 'Ready for Dispatch', icon: Truck, color: 'text-emerald-400' },
    { label: 'Available Inventory', value: kpis.totalAvailableInventory.toLocaleString(), sub: 'Units Across Hubs', icon: Boxes, color: 'text-blue-400' },
    { label: 'Pending Approvals', value: kpis.pendingOrders, sub: 'HITL Queue', icon: ClipboardList, color: 'text-purple-400' },
    { label: 'Completed Deliveries', value: kpis.successfulDeliveries, sub: `Avg ${kpis.avgDeliveryTimeMin} min`, icon: CheckCircle2, color: 'text-emerald-400' },
    { label: 'Allocation Efficiency', value: `${kpis.allocationEfficiencyPct}%`, sub: `${kpis.unfulfilledRequirements.toLocaleString()} unfulfilled`, icon: Clock, color: 'text-cyan-300' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-white">Emergency Operations Command Center</h1>
          <p className="text-xs text-slate-400">
            Real-time database-backed operational intelligence, resource telemetry & multi-agent status
          </p>
        </div>
        <div
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
            kpis.riskLevel === 'CRITICAL'
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
              : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
          }`}
        >
          <Activity className="h-4 w-4" />
          Current Risk Level: {kpis.riskLevel}
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="glass-panel rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{c.label}</span>
                <Icon className={`h-4 w-4 ${c.color}`} />
              </div>
              <div className="mt-2 text-2xl font-bold text-white">{c.value}</div>
              <div className="mt-1 text-[11px] text-slate-400">{c.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-panel rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white">Inventory Availability vs Reserved</h2>
          <p className="text-xs text-slate-400">Live warehouse stock distribution by category</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.inventoryByCategory}>
                <XAxis dataKey="category" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', fontSize: '12px' }}
                />
                <Bar dataKey="available" name="Available" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                <Bar dataKey="reserved" name="Reserved" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white">Emergency Severity Distribution</h2>
          <p className="text-xs text-slate-400">Active & historical incidents by severity tier</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.severityDistribution}
                  dataKey="count"
                  nameKey="severity"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                >
                  {charts.severityDistribution.map((entry: any) => (
                    <Cell key={entry.severity} fill={SEVERITY_COLORS[entry.severity] || '#38bdf8'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Panels: AI Workflows & Real Activity Feed */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-panel rounded-xl p-5">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-white">Recent AI Workflow Executions</h2>
          </div>
          <div className="mt-4 space-y-2.5">
            {recentWorkflows.length === 0 ? (
              <div className="rounded-lg border border-slate-800 p-4 text-xs text-slate-400">
                No AI workflows executed yet. Launch AI Analysis from Disaster Management.
              </div>
            ) : (
              recentWorkflows.map((wf: any) => (
                <div key={wf._id} className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2.5 text-xs">
                  <div>
                    <div className="font-mono font-semibold text-cyan-300">{wf.workflowId}</div>
                    <div className="text-slate-400">Stage: {wf.currentStage}</div>
                  </div>
                  <div className="text-right">
                    <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                      {wf.status}
                    </span>
                    <div className="mt-1 text-[10px] text-slate-500">{wf.durationMs} ms</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="glass-panel rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white">Operational Activity Feed (Audit Trail)</h2>
          <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
            {activityFeed.length === 0 ? (
              <div className="text-xs text-slate-400">No recorded events yet.</div>
            ) : (
              activityFeed.map((ev: any) => (
                <div key={ev._id} className="rounded-lg border border-slate-800/80 bg-slate-900/50 px-3 py-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-200">{ev.action}</span>
                    <span className="text-[10px] text-slate-500">
                      {new Date(ev.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    {ev.actorEmail || 'System'} · {ev.resourceType}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
