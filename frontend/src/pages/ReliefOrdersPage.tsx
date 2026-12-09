import React, { useEffect, useState } from 'react';
import { Check, X, Truck, PackageCheck } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const ReliefOrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const { user } = useAuth();

  const loadData = async () => {
    const [ordRes, vehRes] = await Promise.all([
      api.get('/orders'),
      api.get('/fleet/vehicles?status=AVAILABLE'),
    ]);
    setOrders(ordRes.data.data.orders || []);
    setVehicles(vehRes.data.data.vehicles || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAction = async (fn: () => Promise<any>) => {
    setError('');
    try {
      await fn();
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Action failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Relief Orders & Human-in-the-Loop Approval</h1>
        <p className="text-xs text-slate-400">
          Review AI-proposed orders, atomically reserve inventory, confirm supplier readiness, and dispatch fleet
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {orders.length === 0 ? (
          <div className="glass-panel rounded-xl p-6 text-xs text-slate-400">
            No relief orders found. Run AI Analysis on an emergency to generate relief order proposals.
          </div>
        ) : (
          orders.map((ord) => (
            <div key={ord._id} className="glass-panel rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-cyan-400">{ord.orderCode}</span>
                    <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-bold text-cyan-300">
                      {ord.status}
                    </span>
                    {ord.inventoryReserved && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">
                        Stock Reserved
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-sm font-semibold text-white">
                    Supplier: {ord.supplierId?.name || 'Supplier'} → {ord.emergencyId?.title || 'Emergency'}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    Weight: {ord.totalWeightKg} kg · Est. Distance: {ord.estimatedDistanceKm} km · ETA: {ord.estimatedDurationMin} min
                  </div>
                  {ord.aiRationale && (
                    <div className="mt-2 text-xs text-slate-300">
                      <strong className="text-cyan-300">AI Rationale:</strong> {ord.aiRationale}
                    </div>
                  )}
                </div>

                {/* Role-gated Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  {['super_admin', 'coordinator'].includes(user?.role || '') &&
                    ['AI_PROPOSED', 'PENDING_APPROVAL'].includes(ord.status) && (
                      <>
                        <button
                          onClick={() => handleAction(() => api.post(`/orders/${ord._id}/approve`, {}))}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                        >
                          <Check className="h-3.5 w-3.5" /> Approve & Reserve Stock
                        </button>
                        <button
                          onClick={() => handleAction(() => api.post(`/orders/${ord._id}/reject`, { reason: 'Rejected by Coordinator' }))}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300"
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </button>
                      </>
                    )}

                  {['super_admin', 'coordinator', 'supplier'].includes(user?.role || '') &&
                    ord.status === 'APPROVED' && (
                      <button
                        onClick={() => handleAction(() => api.post(`/orders/${ord._id}/supplier-confirm`, { decision: 'ACCEPT' }))}
                        className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                      >
                        <PackageCheck className="h-3.5 w-3.5" /> Supplier Accept
                      </button>
                    )}

                  {['super_admin', 'coordinator'].includes(user?.role || '') &&
                    ['APPROVED', 'SUPPLIER_ACCEPTED', 'READY_FOR_PICKUP'].includes(ord.status) && (
                      <div className="flex items-center gap-2">
                        <select
                          value={selectedVehicle[ord._id] || vehicles[0]?._id || ''}
                          onChange={(e) => setSelectedVehicle({ ...selectedVehicle, [ord._id]: e.target.value })}
                          className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                        >
                          {vehicles.map((v) => (
                            <option key={v._id} value={v._id}>
                              {v.registrationNumber} ({v.type}, {v.capacityKg}kg)
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() =>
                            handleAction(() =>
                              api.post(`/orders/${ord._id}/assign-driver`, {
                                vehicleId: selectedVehicle[ord._id] || vehicles[0]?._id,
                              })
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                        >
                          <Truck className="h-3.5 w-3.5" /> Assign & Dispatch
                        </button>
                      </div>
                    )}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {ord.items.map((it: any, i: number) => (
                  <span key={i} className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1 text-xs text-slate-200">
                    {it.itemType}: <strong>{it.quantity.toLocaleString()}</strong> {it.unit}
                  </span>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
