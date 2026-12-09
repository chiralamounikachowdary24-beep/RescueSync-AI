import React, { useEffect, useState } from 'react';
import { Truck, Plus } from 'lucide-react';
import { api } from '../services/api';

export const FleetPage: React.FC = () => {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ registrationNumber: '', type: 'Truck', capacityKg: 5000 });

  const loadFleet = async () => {
    const res = await api.get('/fleet/vehicles');
    setVehicles(res.data.data.vehicles || []);
  };

  useEffect(() => {
    loadFleet();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/fleet/vehicles', {
      registrationNumber: form.registrationNumber,
      type: form.type,
      capacityKg: Number(form.capacityKg),
    });
    setShowAdd(false);
    setForm({ registrationNumber: '', type: 'Truck', capacityKg: 5000 });
    loadFleet();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Fleet & Driver Management</h1>
          <p className="text-xs text-slate-400">Monitor vehicle capacities, fuel levels, and dispatch availability</p>
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950"
        >
          <Plus className="h-4 w-4" /> Register Vehicle
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="glass-panel grid gap-4 rounded-2xl p-5 md:grid-cols-4">
          <input
            required
            placeholder="Reg. No (e.g. TS09ER9911)"
            value={form.registrationNumber}
            onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
          />
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
          >
            {['Truck', 'Van', 'Ambulance', 'Boat', 'Helicopter', 'Heavy_Carrier'].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <input
            type="number"
            min={100}
            value={form.capacityKg}
            onChange={(e) => setForm({ ...form, capacityKg: Number(e.target.value) })}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
          />
          <button type="submit" className="rounded-lg bg-emerald-500 py-2 text-xs font-bold text-slate-950">
            Save Vehicle
          </button>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {vehicles.map((v) => (
          <div key={v._id} className="glass-panel rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-cyan-400" />
                <span className="font-mono text-sm font-bold text-white">{v.registrationNumber}</span>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  v.status === 'AVAILABLE'
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                {v.status}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-300">
              Type: <strong>{v.type}</strong> · Capacity: <strong>{v.capacityKg.toLocaleString()} kg</strong>
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Location: {v.currentLocation?.label || 'Hyderabad Yard'} · Fuel: {v.fuelLevelPct}%
            </div>
            {v.driverId?.userId && (
              <div className="mt-2 text-[11px] text-cyan-300">
                Driver: {v.driverId.userId.name} ({v.driverId.userId.phone})
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
