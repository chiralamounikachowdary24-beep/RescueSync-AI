import React, { useEffect, useState } from 'react';
import { Warehouse, Boxes, Plus } from 'lucide-react';
import { api } from '../services/api';

export const SuppliersAndInventoryPage: React.FC<{ mode: 'suppliers' | 'inventory' }> = ({ mode }) => {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [showAddInv, setShowAddInv] = useState(false);
  const [form, setForm] = useState({
    warehouseId: '',
    itemType: 'Drinking Water',
    category: 'Water',
    unit: 'liters',
    unitWeightKg: 1,
    totalQty: 1000,
  });

  const loadData = async () => {
    const [sRes, wRes, iRes] = await Promise.all([
      api.get('/suppliers'),
      api.get('/suppliers/warehouses'),
      api.get('/suppliers/inventory'),
    ]);
    setSuppliers(sRes.data.data.suppliers || []);
    const whList = wRes.data.data.warehouses || [];
    setWarehouses(whList);
    if (whList[0] && !form.warehouseId) {
      setForm((f) => ({ ...f, warehouseId: whList[0]._id }));
    }
    setInventory(iRes.data.data.inventory || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveStock = async (e: React.FormEvent) => {
    e.preventDefault();
    const wh = warehouses.find((w) => w._id === form.warehouseId);
    await api.post('/suppliers/inventory', {
      ...form,
      supplierId: wh?.supplierId?._id || wh?.supplierId,
      totalQty: Number(form.totalQty),
      unitWeightKg: Number(form.unitWeightKg),
    });
    setShowAddInv(false);
    loadData();
  };

  if (mode === 'suppliers') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-white">Supplier Network & Warehouses</h1>
          <p className="text-xs text-slate-400">Verified relief organizations and regional storage hubs</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {suppliers.map((s) => (
            <div key={s._id} className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Warehouse className="h-4 w-4 text-cyan-400" />
                  <h3 className="text-base font-bold text-white">{s.name}</h3>
                </div>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  Reliability {Math.round((s.reliabilityScore || 0.9) * 100)}%
                </span>
              </div>
              <div className="mt-2 text-xs text-slate-400">
                {s.location.address}, {s.location.city} · {s.contactPhone}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(s.categories || []).map((c: string) => (
                  <span key={c} className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                    {c}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <h2 className="text-sm font-bold text-white">Registered Warehouses</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {warehouses.map((w) => (
              <div key={w._id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs">
                <div className="font-mono text-[11px] text-cyan-400">{w.code}</div>
                <div className="font-semibold text-white">{w.name}</div>
                <div className="text-slate-400">{w.location.city} · {w.capacitySqFt.toLocaleString()} sq ft</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Inventory Management</h1>
          <p className="text-xs text-slate-400">Real-time available vs reserved emergency stock across warehouses</p>
        </div>
        <button
          onClick={() => setShowAddInv(!showAddInv)}
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950"
        >
          <Plus className="h-4 w-4" /> Update / Add Stock
        </button>
      </div>

      {showAddInv && (
        <form onSubmit={handleSaveStock} className="glass-panel grid gap-4 rounded-2xl p-5 md:grid-cols-3">
          <div>
            <label className="block text-xs text-slate-300">Warehouse</label>
            <select
              value={form.warehouseId}
              onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              {warehouses.map((w) => (
                <option key={w._id} value={w._id}>{w.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-300">Item Type</label>
            <input
              required
              value={form.itemType}
              onChange={(e) => setForm({ ...form, itemType: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              {['Water', 'Food', 'Medical', 'Shelter', 'Equipment', 'Clothing'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-300">Total Quantity</label>
            <input
              type="number"
              min={0}
              value={form.totalQty}
              onChange={(e) => setForm({ ...form, totalQty: Number(e.target.value) })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300">Unit</label>
            <input
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            />
          </div>
          <div className="flex items-end">
            <button type="submit" className="w-full rounded-lg bg-emerald-500 py-2 text-xs font-bold text-slate-950">
              Save Inventory
            </button>
          </div>
        </form>
      )}

      <div className="glass-panel overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-900/80 text-slate-400">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Supplier / Warehouse</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Reserved</th>
                <th className="px-4 py-3">Available</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {inventory.map((it) => (
                <tr key={it._id} className="hover:bg-slate-900/40">
                  <td className="px-4 py-3 font-semibold text-white flex items-center gap-2">
                    <Boxes className="h-3.5 w-3.5 text-cyan-400" /> {it.itemType}
                  </td>
                  <td className="px-4 py-3 text-slate-300">{it.category}</td>
                  <td className="px-4 py-3 text-slate-400">
                    {it.supplierId?.name} · {it.warehouseId?.name}
                  </td>
                  <td className="px-4 py-3">{it.totalQty.toLocaleString()} {it.unit}</td>
                  <td className="px-4 py-3 text-amber-300">{it.reservedQty.toLocaleString()}</td>
                  <td className="px-4 py-3 font-bold text-emerald-300">{it.availableQty.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
