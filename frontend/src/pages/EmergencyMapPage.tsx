import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline } from 'react-leaflet';
import L from 'leaflet';
import { Layers, AlertOctagon } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

// Fix default Leaflet marker icons in Vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

export const EmergencyMapPage: React.FC = () => {
  const [emergencies, setEmergencies] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [roadblocks, setRoadblocks] = useState<any[]>([]);
  const [hazardZones, setHazardZones] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [layers, setLayers] = useState({
    emergencies: true,
    suppliers: true,
    vehicles: true,
    roadblocks: true,
    hazards: true,
    routes: true,
  });
  const { socket } = useAuth();

  const loadMapData = async () => {
    const [emRes, supRes, vehRes, rbRes, hzRes, delRes] = await Promise.all([
      api.get('/emergencies'),
      api.get('/suppliers'),
      api.get('/fleet/vehicles'),
      api.get('/operations/roadblocks'),
      api.get('/operations/hazard-zones'),
      api.get('/orders/deliveries/all'),
    ]);
    setEmergencies(emRes.data.data.emergencies || []);
    setSuppliers(supRes.data.data.suppliers || []);
    setVehicles(vehRes.data.data.vehicles || []);
    setRoadblocks(rbRes.data.data.roadblocks || []);
    setHazardZones(hzRes.data.data.hazardZones || []);
    setDeliveries(delRes.data.data.deliveries || []);
  };

  useEffect(() => {
    loadMapData();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => loadMapData();
    socket.on('delivery:updated', refresh);
    socket.on('roadblock:created', refresh);
    socket.on('emergency:created', refresh);
    socket.on('vehicle:updated', refresh);
    return () => {
      socket.off('delivery:updated', refresh);
      socket.off('roadblock:created', refresh);
      socket.off('emergency:created', refresh);
      socket.off('vehicle:updated', refresh);
    };
  }, [socket]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Real-Time GIS Emergency Map</h1>
          <p className="text-xs text-slate-400">
            Live OpenStreetMap telemetry · Simulated GPS coordinates are explicitly labeled
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs text-slate-400">
            <Layers className="h-3.5 w-3.5" /> Layers:
          </span>
          {Object.entries(layers).map(([key, val]) => (
            <button
              key={key}
              onClick={() => setLayers((prev) => ({ ...prev, [key]: !val }))}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium capitalize ${
                val
                  ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-700 bg-slate-900 text-slate-500'
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      <div className="glass-panel overflow-hidden rounded-2xl" style={{ height: '68vh' }}>
        <MapContainer center={[17.395, 78.475]} zoom={12} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {layers.hazards &&
            hazardZones.map((hz) => (
              <Circle
                key={hz._id}
                center={[hz.center.lat, hz.center.lng]}
                radius={(hz.radiusKm || 2) * 1000}
                pathOptions={{ color: '#f43f5e', fillColor: '#f43f5e', fillOpacity: 0.18 }}
              >
                <Popup>
                  <div className="text-xs text-slate-900">
                    <strong>Hazard: {hz.name}</strong>
                    <div>Type: {hz.hazardType} ({hz.severity})</div>
                  </div>
                </Popup>
              </Circle>
            ))}

          {layers.roadblocks &&
            roadblocks.map((rb) => (
              <Circle
                key={rb._id}
                center={[rb.location.lat, rb.location.lng]}
                radius={(rb.radiusKm || 0.8) * 1000}
                pathOptions={{ color: '#f97316', fillColor: '#f97316', fillOpacity: 0.35 }}
              >
                <Popup>
                  <div className="text-xs text-slate-900">
                    <div className="flex items-center gap-1 font-bold text-orange-700">
                      <AlertOctagon className="h-3 w-3" /> Roadblock: {rb.roadName}
                    </div>
                    <div>{rb.description}</div>
                    <div>Status: {rb.verificationStatus}</div>
                  </div>
                </Popup>
              </Circle>
            ))}

          {layers.emergencies &&
            emergencies.map((em) => (
              <Marker key={em._id} position={[em.location.lat, em.location.lng]}>
                <Popup>
                  <div className="text-xs text-slate-900">
                    <strong>{em.incidentCode}: {em.title}</strong>
                    <div>Category: {em.category} · Severity: {em.severity}</div>
                    <div>Affected: {em.affectedPopulation.toLocaleString()}</div>
                    <div>Status: {em.status}</div>
                  </div>
                </Popup>
              </Marker>
            ))}

          {layers.suppliers &&
            suppliers.map((sup) => (
              <Circle
                key={sup._id}
                center={[sup.location.lat, sup.location.lng]}
                radius={450}
                pathOptions={{ color: '#10b981', fillColor: '#10b981', fillOpacity: 0.6 }}
              >
                <Popup>
                  <div className="text-xs text-slate-900">
                    <strong>Supplier: {sup.name}</strong>
                    <div>{sup.location.address}</div>
                  </div>
                </Popup>
              </Circle>
            ))}

          {layers.vehicles &&
            vehicles.map((veh) => (
              <Circle
                key={veh._id}
                center={[veh.currentLocation.lat, veh.currentLocation.lng]}
                radius={300}
                pathOptions={{ color: '#06b6d4', fillColor: '#06b6d4', fillOpacity: 0.8 }}
              >
                <Popup>
                  <div className="text-xs text-slate-900">
                    <strong>Vehicle: {veh.registrationNumber}</strong>
                    <div>{veh.type} · {veh.capacityKg} kg</div>
                    <div>Status: {veh.status}</div>
                    <div>{veh.currentLocation.isSimulated ? '(Simulated GPS)' : '(Live GPS)'}</div>
                  </div>
                </Popup>
              </Circle>
            ))}

          {layers.routes &&
            deliveries.map((del) =>
              del.routeId?.waypoints ? (
                <Polyline
                  key={del._id}
                  positions={del.routeId.waypoints}
                  pathOptions={{ color: del.status === 'REROUTED' ? '#facc15' : '#38bdf8', weight: 4 }}
                />
              ) : null
            )}
        </MapContainer>
      </div>
    </div>
  );
};
