import React, { useEffect, useState } from 'react';
import { Radio, AlertOctagon, CheckCircle2, Navigation } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const LiveTrackingPage: React.FC = () => {
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [roadName, setRoadName] = useState('');
  const [roadDesc, setRoadDesc] = useState('');
  const [feedback, setFeedback] = useState('');
  const { socket, user } = useAuth();

  const loadDeliveries = async () => {
    const res = await api.get('/orders/deliveries/all');
    setDeliveries(res.data.data.deliveries || []);
  };

  useEffect(() => {
    loadDeliveries();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => loadDeliveries();
    socket.on('delivery:updated', refresh);
    socket.on('delivery:created', refresh);
    socket.on('roadblock:created', refresh);
    return () => {
      socket.off('delivery:updated', refresh);
      socket.off('delivery:created', refresh);
      socket.off('roadblock:created', refresh);
    };
  }, [socket]);

  const updateDelivery = async (delivery: any, nextStatus: string, progressPct: number) => {
    const lat = (delivery.currentLocation.lat + delivery.dropoffLocation.lat) / 2;
    const lng = (delivery.currentLocation.lng + delivery.dropoffLocation.lng) / 2;
    await api.patch(`/orders/deliveries/${delivery._id}`, {
      status: nextStatus,
      progressPct,
      lat,
      lng,
      isSimulated: true,
      note: `Updated to ${nextStatus} (${progressPct}%)`,
    });
    loadDeliveries();
  };

  const reportRoadblock = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.post('/operations/roadblocks', {
      roadName,
      description: roadDesc,
      location: { lat: 17.392, lng: 78.472 },
      radiusKm: 1.2,
      severity: 'IMPASSABLE',
    });
    setRoadName('');
    setRoadDesc('');
    setFeedback(`Roadblock recorded. ${res.data.data.reroutedDeliveries.length} active delivery route(s) recalculated.`);
    loadDeliveries();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Live Delivery Tracking & Dynamic Replanning</h1>
        <p className="text-xs text-slate-400">
          Real-time GPS telemetry (simulated mode when browser geolocation is unavailable) & roadblock rerouting
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
          {feedback}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {deliveries.length === 0 ? (
            <div className="glass-panel rounded-xl p-6 text-xs text-slate-400">
              No active deliveries yet. Assign a driver and vehicle to an approved relief order.
            </div>
          ) : (
            deliveries.map((del) => (
              <div key={del._id} className="glass-panel rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Radio className="h-4 w-4 text-cyan-400" />
                      <span className="font-mono text-xs font-bold text-cyan-300">{del.deliveryCode}</span>
                      <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-bold text-blue-300">
                        {del.status}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-white">
                      {del.vehicleId?.registrationNumber} ({del.vehicleId?.type}) → {del.emergencyId?.title}
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      ETA: {del.etaMinutes} min · Progress: {del.progressPct}% ·{' '}
                      {del.currentLocation?.isSimulated ? 'Simulated GPS' : 'Live GPS'}
                    </div>
                  </div>

                  {['super_admin', 'coordinator', 'driver'].includes(user?.role || '') &&
                    del.status !== 'DELIVERED' && (
                      <div className="flex flex-wrap gap-2">
                        {del.status === 'ASSIGNED' && (
                          <button
                            onClick={() => updateDelivery(del, 'PICKED_UP', 25)}
                            className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                          >
                            Mark Picked Up
                          </button>
                        )}
                        {['PICKED_UP', 'REROUTED'].includes(del.status) && (
                          <button
                            onClick={() => updateDelivery(del, 'IN_TRANSIT', 65)}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                          >
                            <Navigation className="h-3.5 w-3.5" /> Update In Transit
                          </button>
                        )}
                        <button
                          onClick={() => updateDelivery(del, 'DELIVERED', 100)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Delivered
                        </button>
                      </div>
                    )}
                </div>

                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500 transition-all"
                    style={{ width: `${del.progressPct}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Report Roadblock Form */}
        <form onSubmit={reportRoadblock} className="glass-panel h-fit rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
            <AlertOctagon className="h-4 w-4" /> Report Roadblock & Reroute
          </div>
          <p className="text-xs text-slate-400">
            Reporting an impassable road automatically triggers route recalculation for active deliveries.
          </p>
          <div>
            <label className="block text-xs text-slate-300">Road / Corridor Name</label>
            <input
              required
              value={roadName}
              onChange={(e) => setRoadName(e.target.value)}
              placeholder="e.g., Tank Bund Causeway"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300">Hazard Description</label>
            <textarea
              required
              rows={2}
              value={roadDesc}
              onChange={(e) => setRoadDesc(e.target.value)}
              placeholder="Flooded bridge / fallen power lines"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-amber-500 py-2 text-xs font-bold text-slate-950 hover:opacity-90"
          >
            Report Roadblock & Recalculate Routes
          </button>
        </form>
      </div>
    </div>
  );
};
