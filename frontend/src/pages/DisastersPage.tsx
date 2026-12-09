import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Bot, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { Emergency } from '../types';

export const DisastersPage: React.FC = () => {
  const [emergencies, setEmergencies] = useState<Emergency[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    category: 'Flood',
    description: '',
    address: 'Hyderabad Central',
    district: 'Hyderabad',
    state: 'Telangana',
    lat: 17.385,
    lng: 78.4867,
    affectedPopulation: 1500,
    severity: 'HIGH',
  });

  const loadEmergencies = async () => {
    const res = await api.get('/emergencies');
    setEmergencies(res.data.data.emergencies || []);
  };

  useEffect(() => {
    loadEmergencies();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/emergencies', {
      title: form.title,
      category: form.category,
      description: form.description,
      location: {
        lat: Number(form.lat),
        lng: Number(form.lng),
        address: form.address,
        district: form.district,
        state: form.state,
      },
      affectedPopulation: Number(form.affectedPopulation),
      severity: form.severity,
    });
    setShowForm(false);
    setForm({ ...form, title: '', description: '' });
    loadEmergencies();
  };

  const launchAIWorkflow = async (emergencyId: string) => {
    setRunningId(emergencyId);
    setMessage('');
    try {
      const res = await api.post(`/ai/workflows/run/${emergencyId}`);
      const wf = res.data.data.workflow;
      setMessage(`Workflow ${wf.workflowId} completed (${res.data.data.proposedOrders.length} relief orders proposed for approval).`);
      loadEmergencies();
    } catch (err: any) {
      setMessage(err?.response?.data?.error?.message || 'Failed to execute AI workflow');
    } finally {
      setRunningId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Disaster & Emergency Intelligence</h1>
          <p className="text-xs text-slate-400">Report incidents and trigger the 7-agent LangGraph response workflow</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2 text-xs font-bold text-slate-950"
        >
          <Plus className="h-4 w-4" /> Report Emergency
        </button>
      </div>

      {message && (
        <div className="flex items-center justify-between rounded-xl border border-cyan-500/40 bg-cyan-500/10 p-3 text-xs text-cyan-200">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-cyan-400" /> {message}
          </span>
          <button onClick={() => navigate('/app/orders')} className="font-semibold underline">
            Review Orders →
          </button>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleCreate} className="glass-panel grid gap-4 rounded-2xl p-5 md:grid-cols-3">
          <div className="md:col-span-2">
            <label className="block text-xs text-slate-300">Incident Title</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              placeholder="e.g., Godavari Basin Flash Flood"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            >
              {['Flood', 'Cyclone', 'Earthquake', 'Landslide', 'Wildfire', 'Heavy Rainfall', 'Infrastructure Failure', 'Supply Chain Disruption'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs text-slate-300">Description</label>
            <textarea
              required
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              placeholder="Situation report and immediate hazards..."
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300">Affected Population</label>
            <input
              type="number"
              min={1}
              value={form.affectedPopulation}
              onChange={(e) => setForm({ ...form, affectedPopulation: Number(e.target.value) })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300">Severity</label>
            <select
              value={form.severity}
              onChange={(e) => setForm({ ...form, severity: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            >
              {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-300">District / Address</label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="md:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-300">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950">
              Create Incident
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4">
        {emergencies.map((em) => (
          <div key={em._id} className="glass-panel rounded-2xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-cyan-400">{em.incidentCode}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      em.severity === 'CRITICAL'
                        ? 'bg-rose-500/20 text-rose-300'
                        : em.severity === 'HIGH'
                        ? 'bg-orange-500/20 text-orange-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {em.severity}
                  </span>
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">{em.status}</span>
                </div>
                <h3 className="mt-1 text-base font-bold text-white">{em.title}</h3>
                <p className="mt-1 text-xs text-slate-400">{em.description}</p>
                <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-300">
                  <span>Location: {em.location.address}, {em.location.district}</span>
                  <span>Population: {em.affectedPopulation.toLocaleString()}</span>
                  <span>Priority Score: <strong className="text-cyan-300">{em.priorityScore}/100</strong></span>
                </div>
              </div>

              <button
                onClick={() => launchAIWorkflow(em._id)}
                disabled={runningId === em._id}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2 text-xs font-bold text-slate-950 disabled:opacity-50"
              >
                <Bot className="h-4 w-4" />
                {runningId === em._id ? 'Running 7 Agents...' : 'Launch 7-Agent AI Analysis'}
              </button>
            </div>

            {em.aiSummary && (
              <div className="mt-3 rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-3 text-xs text-slate-300">
                <strong className="text-cyan-300">AI Assessment (Confidence {Math.round((em.aiConfidence || 0.88) * 100)}%):</strong>{' '}
                {em.aiSummary}
              </div>
            )}

            <div className="mt-4 grid gap-2 sm:grid-cols-4">
              {em.requiredResources.map((r) => (
                <div key={r.itemType} className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 text-xs">
                  <div className="font-medium text-slate-200">{r.itemType}</div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    Req: {r.requiredQty.toLocaleString()} {r.unit} · Fulfilled: {r.fulfilledQty.toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
