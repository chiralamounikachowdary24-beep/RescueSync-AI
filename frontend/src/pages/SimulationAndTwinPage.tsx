import React, { useState } from 'react';
import { PlayCircle, RotateCcw } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';
import { api } from '../services/api';

const SCENARIOS = [
  'Hyderabad Flood Emergency',
  'Cyclone Emergency',
  'Earthquake Relief Operation',
  'Major Supply Chain Disruption',
  'Multiple Simultaneous Emergencies',
];

export const SimulationAndTwinPage: React.FC<{ mode: 'simulation' | 'twin' }> = ({ mode }) => {
  const [scenarioName, setScenarioName] = useState(SCENARIOS[0]);
  const [params, setParams] = useState({
    severityMultiplier: 1.2,
    affectedPopulation: 3200,
    inventoryScalePct: 85,
    disabledRoadsCount: 2,
    vehicleBreakdownsCount: 1,
    weatherSeverity: 'HIGH',
    demandMultiplier: 1.1,
  });
  const [simResult, setSimResult] = useState<any>(null);
  const [running, setRunning] = useState(false);

  const runSim = async () => {
    setRunning(true);
    try {
      const res = await api.post('/ai/simulation/run', { scenarioName, parameters: params });
      setSimResult(res.data.data);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">
            {mode === 'twin' ? 'Digital Twin Logistics Network' : 'Disaster Simulation Engine'}
          </h1>
          <p className="text-xs text-slate-400">
            Deterministic simulation environment · Simulation records are isolated from live operational data
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setSimResult(null)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button
            onClick={runSim}
            disabled={running}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2 text-xs font-bold text-slate-950"
          >
            <PlayCircle className="h-4 w-4" /> {running ? 'Simulating...' : 'Run Simulation'}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="glass-panel space-y-4 rounded-2xl p-5">
          <div className="text-sm font-bold text-white">Scenario Controls</div>
          <div>
            <label className="block text-xs text-slate-300">Predefined Scenario</label>
            <select
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              {SCENARIOS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-300">Affected Population: {params.affectedPopulation.toLocaleString()}</label>
            <input
              type="range"
              min={500}
              max={15000}
              step={250}
              value={params.affectedPopulation}
              onChange={(e) => setParams({ ...params, affectedPopulation: Number(e.target.value) })}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300">Supplier Inventory Scale: {params.inventoryScalePct}%</label>
            <input
              type="range"
              min={20}
              max={150}
              value={params.inventoryScalePct}
              onChange={(e) => setParams({ ...params, inventoryScalePct: Number(e.target.value) })}
              className="w-full"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300">Disabled Roads</label>
              <input
                type="number"
                min={0}
                max={10}
                value={params.disabledRoadsCount}
                onChange={(e) => setParams({ ...params, disabledRoadsCount: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300">Vehicle Breakdowns</label>
              <input
                type="number"
                min={0}
                max={5}
                value={params.vehicleBreakdownsCount}
                onChange={(e) => setParams({ ...params, vehicleBreakdownsCount: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-2">
          {!simResult ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-xs text-slate-400">
              Configure scenario parameters and click <strong>Run Simulation</strong> to execute the Digital Twin.
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-4">
                {[
                  { label: 'Response Time', value: `${simResult.simulation.results.responseTimeMin} min` },
                  { label: 'Completion Rate', value: `${simResult.simulation.results.deliveryCompletionRatePct}%` },
                  { label: 'Resources Allocated', value: simResult.simulation.results.totalResourcesAllocated.toLocaleString() },
                  { label: 'Unfulfilled Demand', value: simResult.simulation.results.unfulfilledDemandUnits.toLocaleString() },
                ].map((m) => (
                  <div key={m.label} className="glass-panel rounded-xl p-4">
                    <div className="text-[11px] text-slate-400">{m.label}</div>
                    <div className="mt-1 text-lg font-bold text-cyan-300">{m.value}</div>
                  </div>
                ))}
              </div>

              <div className="glass-panel rounded-2xl p-5">
                <h3 className="text-sm font-bold text-white">Simulation Fulfillment Progression (Simulated)</h3>
                <div className="mt-4 h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={simResult.timeline}>
                      <XAxis dataKey="phase" stroke="#64748b" fontSize={11} />
                      <YAxis stroke="#64748b" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', fontSize: '12px' }} />
                      <Line type="monotone" dataKey="fulfillmentPct" name="Fulfillment %" stroke="#06b6d4" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
