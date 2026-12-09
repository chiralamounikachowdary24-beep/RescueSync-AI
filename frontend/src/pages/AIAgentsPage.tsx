import React, { useEffect, useState } from 'react';
import { Bot, Send, Sparkles, CheckCircle2, Clock } from 'lucide-react';
import { api } from '../services/api';

export const AIAgentsPage: React.FC = () => {
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [selectedWf, setSelectedWf] = useState<any>(null);
  const [executions, setExecutions] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string; source?: string }[]>([
    {
      role: 'assistant',
      text: 'Hello Commander. Ask me about emergency priorities, available vehicles, water inventory, or operational status.',
    },
  ]);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    api.get('/ai/workflows').then((res) => {
      const list = res.data.data.workflows || [];
      setWorkflows(list);
      if (list[0]) selectWorkflow(list[0]);
    });
  }, []);

  const selectWorkflow = async (wf: any) => {
    setSelectedWf(wf);
    const res = await api.get(`/ai/workflows/${wf.workflowId}/executions`);
    setExecutions(res.data.data.executions || []);
  };

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    const userQ = query;
    setQuery('');
    setMessages((prev) => [...prev, { role: 'user', text: userQ }]);
    setAsking(true);
    try {
      const res = await api.post('/ai/assistant', { query: userQ });
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.data.data.answer, source: res.data.data.source },
      ]);
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', text: 'Unable to reach AI Assistant service.' }]);
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <div>
          <h1 className="text-xl font-bold text-white">AI Agent Command Center</h1>
          <p className="text-xs text-slate-400">
            LangGraph 7-agent execution traces, confidence scores & human-gated response plans
          </p>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {workflows.map((wf) => (
            <button
              key={wf._id}
              onClick={() => selectWorkflow(wf)}
              className={`shrink-0 rounded-xl border px-3 py-2 text-left text-xs ${
                selectedWf?.workflowId === wf.workflowId
                  ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-slate-900/70 text-slate-400'
              }`}
            >
              <div className="font-mono font-bold">{wf.workflowId}</div>
              <div className="text-[10px]">{wf.status} · {wf.durationMs}ms</div>
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {executions.length === 0 ? (
            <div className="glass-panel rounded-xl p-6 text-xs text-slate-400">
              No workflow executions selected yet. Launch 7-Agent AI Analysis from Disaster Management.
            </div>
          ) : (
            executions.map((ex) => (
              <div key={ex._id} className="glass-panel rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bot className="h-4 w-4 text-cyan-400" />
                    <span className="text-sm font-semibold text-white">{ex.agentName}</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Clock className="h-3 w-3" /> {ex.durationMs} ms
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> {Math.round((ex.confidence || 0.9) * 100)}% conf
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-xs text-slate-300">{ex.explanation}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Emergency AI Assistant */}
      <div className="glass-panel flex h-[74vh] flex-col rounded-2xl p-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Sparkles className="h-4 w-4 text-cyan-400" />
          <div>
            <div className="text-sm font-bold text-white">Emergency AI Assistant</div>
            <div className="text-[10px] text-slate-400">Database-grounded · Zero autonomous dispatch</div>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto py-3">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`rounded-xl p-3 text-xs ${
                m.role === 'user'
                  ? 'ml-6 bg-cyan-500/20 text-cyan-100'
                  : 'mr-4 border border-slate-800 bg-slate-900/80 text-slate-200'
              }`}
            >
              <div className="whitespace-pre-wrap">{m.text}</div>
              {m.source && <div className="mt-1 text-[10px] text-slate-500">Source: {m.source}</div>}
            </div>
          ))}
        </div>

        <form onSubmit={handleAsk} className="mt-2 flex gap-2 border-t border-slate-800 pt-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask about priorities, water stock, fleet..."
            className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={asking}
            className="rounded-lg bg-cyan-500 px-3 py-2 text-slate-950 hover:opacity-90 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
