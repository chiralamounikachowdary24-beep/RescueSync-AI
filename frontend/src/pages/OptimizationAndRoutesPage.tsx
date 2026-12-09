import React, { useEffect, useState } from 'react';
import { Cpu, Navigation } from 'lucide-react';
import { api } from '../services/api';

export const OptimizationAndRoutesPage: React.FC<{ mode: 'optimization' | 'routes' }> = ({ mode }) => {
  const [emergencies, setEmergencies] = useState<any[]>([]);
  const [selectedEm, setSelectedEm] = useState('');
  const [optData, setOptData] = useState<any>(null);
  const [routeData, setRouteData] = useState<any>(null);

  useEffect(() => {
    api.get('/emergencies').then((res) => {
      const list = res.data.data.emergencies || [];
      setEmergencies(list);
      if (list[0]) setSelectedEm(list[0]._id);
    });
  }, []);

  const runOptimization = async () => {
    if (!selectedEm) return;
    const res = await api.post('/ai/optimize/compare', { emergencyId: selectedEm });
    setOptData(res.data.data);
  };

  const runRouteCalc = async () => {
    const res = await api.post('/ai/routes/calculate', {
      origin: { lat: 17.4435, lng: 78.3772, label: 'Madhapur Hub' },
      destination: { lat: 17.3713, lng: 78.4912, label: 'Chaderghat Flood Zone' },
      vehicleType: 'Heavy_Carrier',
    });
    setRouteData(res.data.data);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">
            {mode === 'optimization' ? 'Resource Optimisation Engine' : 'Route Intelligence (Dijkstra & A*)'}
          </h1>
          <p className="text-xs text-slate-400">
            {mode === 'optimization'
              ? 'Deterministic comparison of Basic, Priority-Based, and Optimized Multi-Supplier allocation'
              : 'Multi-route scoring with roadblock avoidance and hazard exposure cost'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'optimization' ? (
            <>
              <select
                value={selectedEm}
                onChange={(e) => setSelectedEm(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
              >
                {emergencies.map((e) => (
                  <option key={e._id} value={e._id}>
                    {e.incidentCode} - {e.title}
                  </option>
                ))}
              </select>
              <button
                onClick={runOptimization}
                className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950"
              >
                <Cpu className="h-4 w-4" /> Compare Strategies
              </button>
            </>
          ) : (
            <button
              onClick={runRouteCalc}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950"
            >
              <Navigation className="h-4 w-4" /> Calculate A* vs Dijkstra Routes
            </button>
          )}
        </div>
      </div>

      {mode === 'optimization' && optData && (
        <div className="space-y-4">
          <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-4 text-xs text-cyan-200">
            <strong>Recommendation ({optData.recommendedStrategy}):</strong> {optData.explanation}
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {optData.comparison.map((c: any) => (
              <div key={c.name} className="glass-panel rounded-2xl p-5">
                <div className="text-sm font-bold text-white">{c.name}</div>
                <div className="mt-3 space-y-2 text-xs text-slate-300">
                  <div className="flex justify-between"><span>Fulfillment:</span> <strong className="text-cyan-300">{c.fulfillmentPct}%</strong></div>
                  <div className="flex justify-between"><span>Total Distance:</span> <strong>{c.totalDistanceKm} km</strong></div>
                  <div className="flex justify-between"><span>Est. Duration:</span> <strong>{c.estimatedDurationMin} min</strong></div>
                  <div className="flex justify-between"><span>Vehicle Util:</span> <strong>{c.resourceUtilizationPct}%</strong></div>
                  <div className="flex justify-between"><span>Unfulfilled:</span> <strong className="text-amber-300">{c.unfulfilledCount} units</strong></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {mode === 'routes' && routeData && (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
            {routeData.safetyDisclaimer}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {routeData.alternatives.map((r: any, idx: number) => (
              <div key={idx} className="glass-panel rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white">{r.label}</span>
                  <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-bold text-cyan-300">
                    Score: {r.totalScore}
                  </span>
                </div>
                <div className="mt-3 space-y-1.5 text-xs text-slate-300">
                  <div>Algorithm: <strong>{r.algorithm}</strong></div>
                  <div>Distance: <strong>{r.distanceKm} km</strong> · Est. Duration: <strong>{r.durationMin} min</strong></div>
                  <div>Hazard Exposure Cost: <strong>{r.hazardScore}</strong> · Avoids Roadblocks: <strong>{r.avoidsRoadblocks ? 'Yes' : 'No'}</strong></div>
                  <div className="text-[11px] text-slate-400">Path: {r.nodes?.join(' → ')}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
