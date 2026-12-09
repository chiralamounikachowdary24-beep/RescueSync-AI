import React, { useEffect, useState } from 'react';
import { Bell, FileBarChart, Download, ScrollText, Settings, CheckCircle2 } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { api } from '../services/api';

export const NotificationsPage: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const load = () => api.get('/operations/notifications').then((r) => setItems(r.data.data.notifications || []));
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-white">Notifications & Alerts</h1>
      <div className="space-y-2.5">
        {items.map((n) => (
          <div key={n._id} className="glass-panel flex items-center justify-between rounded-xl p-4">
            <div className="flex items-start gap-3">
              <Bell className="mt-0.5 h-4 w-4 text-cyan-400" />
              <div>
                <div className="text-sm font-semibold text-white">{n.title}</div>
                <div className="text-xs text-slate-400">{n.message}</div>
              </div>
            </div>
            {!n.isRead && (
              <button
                onClick={async () => {
                  await api.patch(`/operations/notifications/${n._id}/read`);
                  load();
                }}
                className="rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-cyan-300"
              >
                Mark Read
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const ReportsPage: React.FC = () => {
  const [reports, setReports] = useState<any[]>([]);
  const load = () => api.get('/operations/reports').then((r) => setReports(r.data.data.reports || []));
  useEffect(() => { load(); }, []);

  const createReport = async () => {
    await api.post('/operations/reports/generate', { reportType: 'OPERATIONAL_SUMMARY', format: 'JSON' });
    load();
  };

  const exportCSV = (rpt: any) => {
    const rows = (rpt.dataSnapshot?.emergencies || []).map((e: any) =>
      `${e.incidentCode},"${e.title}",${e.category},${e.severity},${e.affectedPopulation},${e.status}`
    );
    const csv = ['IncidentCode,Title,Category,Severity,AffectedPopulation,Status', ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rpt.reportCode}.csv`;
    a.click();
  };

  const exportPDF = (rpt: any) => {
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text(`RescueSync AI — ${rpt.reportCode}`, 14, 18);
    doc.setFontSize(10);
    doc.text(`Generated: ${rpt.dataSnapshot?.generatedAt}`, 14, 26);
    doc.text(`Emergencies: ${rpt.dataSnapshot?.emergenciesCount} | Orders: ${rpt.dataSnapshot?.ordersCount} | Deliveries: ${rpt.dataSnapshot?.deliveriesCount}`, 14, 34);
    let y = 44;
    for (const e of (rpt.dataSnapshot?.emergencies || []).slice(0, 10)) {
      doc.text(`- ${e.incidentCode}: ${e.title} (${e.severity}, ${e.status})`, 14, y);
      y += 7;
    }
    doc.save(`${rpt.reportCode}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Reports & Analytics</h1>
          <p className="text-xs text-slate-400">Generate operational summaries and export to CSV or PDF</p>
        </div>
        <button
          onClick={createReport}
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950"
        >
          <FileBarChart className="h-4 w-4" /> Generate Operational Report
        </button>
      </div>

      <div className="space-y-3">
        {reports.map((r) => (
          <div key={r._id} className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
            <div>
              <div className="font-mono text-xs font-bold text-cyan-300">{r.reportCode}</div>
              <div className="text-sm font-semibold text-white">{r.title}</div>
              <div className="text-xs text-slate-400">
                Emergencies: {r.dataSnapshot?.emergenciesCount} · Orders: {r.dataSnapshot?.ordersCount}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => exportCSV(r)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-500"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
              <button
                onClick={() => exportPDF(r)}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-500 px-3 py-1.5 text-xs font-bold text-slate-950"
              >
                <Download className="h-3.5 w-3.5" /> PDF
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  useEffect(() => {
    api.get('/operations/audit-logs').then((r) => setLogs(r.data.data.logs || []));
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-white">System Audit Logs</h1>
      <div className="glass-panel overflow-hidden rounded-2xl">
        <div className="divide-y divide-slate-800">
          {logs.map((l) => (
            <div key={l._id} className="flex items-center justify-between px-4 py-3 text-xs">
              <div className="flex items-center gap-2">
                <ScrollText className="h-3.5 w-3.5 text-cyan-400" />
                <span className="font-semibold text-white">{l.action}</span>
                <span className="text-slate-400">({l.resourceType})</span>
              </div>
              <div className="text-slate-400">
                {l.actorEmail || 'System'} · {new Date(l.createdAt).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const SystemSettingsPage: React.FC = () => {
  const [health, setHealth] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);

  useEffect(() => {
    api.get('/operations/system-health').then((r) => setHealth(r.data.data));
    api.get('/auth/users').then((r) => setUsers(r.data.data.users || []));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Settings className="h-5 w-5 text-cyan-400" />
        <h1 className="text-xl font-bold text-white">System Settings & Service Health</h1>
      </div>

      {health && (
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { name: 'Express API Gateway', status: health.backend },
            { name: 'MongoDB Database', status: health.database },
            { name: 'FastAPI LangGraph AI', status: health.aiService },
          ].map((s) => (
            <div key={s.name} className="glass-panel rounded-xl p-4">
              <div className="text-xs text-slate-400">{s.name}</div>
              <div className="mt-1 flex items-center gap-2 text-sm font-bold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" /> {s.status}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="glass-panel rounded-2xl p-5">
        <h2 className="text-sm font-bold text-white">Platform Accounts</h2>
        <div className="mt-3 space-y-2">
          {users.map((u) => (
            <div key={u._id} className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs">
              <div>
                <span className="font-semibold text-white">{u.name}</span>{' '}
                <span className="text-slate-400">({u.email})</span>
              </div>
              <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-cyan-300">
                {u.role}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
