import React, { useState, useEffect, useMemo } from 'react';
import { Trash2, Plus, X, Search, Recycle, AlertTriangle, CheckCircle2, Scale, Factory } from 'lucide-react';
import { getWasteEntries, addWasteEntry, deleteWasteEntry, generateId, addNotification } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { EmptyState } from '../components/ui/Loading';
import { WasteEntry } from '../types';

const CATEGORY_META: Record<WasteEntry['category'], { color: string; desc: string; icon: string }> = {
  Yellow: { color: 'bg-amber-100 text-amber-700 border-amber-200', desc: 'Infectious / pathological', icon: '☣' },
  Red: { color: 'bg-rose-100 text-rose-700 border-rose-200', desc: 'Contaminated plastics', icon: '⚠' },
  Blue: { color: 'bg-blue-100 text-blue-700 border-blue-200', desc: 'Glass / sharps', icon: '🔪' },
  White: { color: 'bg-slate-100 text-slate-600 border-slate-200', desc: 'Sharps (needles)', icon: '💉' },
  Black: { color: 'bg-slate-900 text-white border-slate-700', desc: 'General non-clinical', icon: '🗑' },
};

const WasteManagement: React.FC = () => {
  const { toast } = useToast();
  const [entries, setEntries] = useState<WasteEntry[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ category: 'Yellow' as WasteEntry['category'], weight: 1, department: 'General Ward', disposalMethod: 'Incineration' as WasteEntry['disposalMethod'], compliant: true });

  useEffect(() => {
    const refresh = () => setEntries(getWasteEntries());
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('chikitsa-update', refresh); };
  }, []);

  const stats = useMemo(() => {
    const totalWeight = entries.reduce((s, e) => s + e.weight, 0);
    const byCategory: Record<string, number> = {};
    entries.forEach(e => { byCategory[e.category] = (byCategory[e.category] || 0) + e.weight; });
    const nonCompliant = entries.filter(e => !e.compliant).length;
    return { totalWeight, byCategory, nonCompliant };
  }, [entries]);

  const handleSubmit = () => {
    if (form.weight <= 0) { toast.error('Weight must be greater than zero.', 'Invalid'); return; }
    addWasteEntry({
      id: generateId(), category: form.category, weight: form.weight, department: form.department,
      disposalMethod: form.disposalMethod, loggedBy: 'Admin', date: new Date().toISOString().split('T')[0], compliant: form.compliant,
    });
    addNotification({
      title: 'Waste Logged',
      message: `${form.weight} kg ${form.category} category from ${form.department}.`,
      timestamp: 'Just now', read: false,
      type: !form.compliant ? 'warning' : 'info',
    });
    toast.success(`${form.weight} kg of ${form.category} waste logged.`, 'Entry recorded');
    setShowModal(false);
    setForm({ category: 'Yellow', weight: 1, department: 'General Ward', disposalMethod: 'Incineration', compliant: true });
  };

  const filtered = entries.filter(e =>
    e.department.toLowerCase().includes(search.toLowerCase()) || e.category.toLowerCase().includes(search.toLowerCase())
  );

  const DEPTS = ['General Ward', 'ICU', 'Operation Theatre', 'Emergency', 'Laboratory', 'Radiology', 'Kitchen'];

  return (
    <div className="space-y-10 animate-fade-in pb-24">
      <div className="flex flex-col sm:flex-row justify-between items-end gap-6">
        <div>
          <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">Biomedical Waste</h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4 flex items-center gap-3">
            <Recycle className="h-4 w-4 text-emerald-500" /> Colour-Coded Streams • Compliance • Disposal
          </p>
        </div>
        <button onClick={() => setShowModal(true)} className="bg-emerald-600 text-white px-10 py-5 rounded-[2.5rem] font-black uppercase text-xs tracking-widest shadow-2xl hover:bg-emerald-700 transition-all flex items-center gap-4">
          <Plus className="h-5 w-5" /> Log Waste
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-5">
          <div className="p-4 rounded-2xl bg-emerald-50 text-emerald-600"><Scale className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Total Weight</p><p className="text-2xl font-black text-slate-900">{stats.totalWeight.toFixed(1)} kg</p></div>
        </div>
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-5">
          <div className="p-4 rounded-2xl bg-blue-50 text-blue-600"><Factory className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Entries</p><p className="text-2xl font-black text-slate-900">{entries.length}</p></div>
        </div>
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-5">
          <div className="p-4 rounded-2xl bg-emerald-50 text-emerald-600"><CheckCircle2 className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Compliant</p><p className="text-2xl font-black text-slate-900">{entries.length - stats.nonCompliant}</p></div>
        </div>
        <div className={`p-6 rounded-[2.5rem] border shadow-sm flex items-center gap-5 ${stats.nonCompliant > 0 ? 'bg-rose-50 border-rose-100' : 'bg-white border-slate-100'}`}>
          <div className={`p-4 rounded-2xl ${stats.nonCompliant > 0 ? 'bg-rose-100 text-rose-600' : 'bg-slate-50 text-slate-400'}`}><AlertTriangle className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Non-Compliant</p><p className="text-2xl font-black text-slate-900">{stats.nonCompliant}</p></div>
        </div>
      </div>

      {/* Category breakdown */}
      {entries.length > 0 && (
        <div className="bg-white rounded-[3rem] p-8 border border-slate-100 shadow-sm">
          <h3 className="text-lg font-black text-slate-900 uppercase tracking-widest mb-6">Category Breakdown (kg)</h3>
          <div className="space-y-3">
            {Object.entries(stats.byCategory).map(([cat, w]) => (
              <div key={cat} className="flex items-center gap-4">
                <span className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border ${CATEGORY_META[cat as WasteEntry['category']]?.color || 'bg-slate-100'}`}>{cat}</span>
                <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full transition-all duration-1000" style={{ width: `${(w / stats.totalWeight) * 100}%` }} />
                </div>
                <span className="text-xs font-black text-slate-600 w-16 text-right">{w.toFixed(1)} kg</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 flex items-center gap-4 px-8 py-5">
        <Search className="h-5 w-5 text-slate-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by department or category…" className="flex-1 bg-transparent outline-none text-sm font-bold" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Recycle} title="No Waste Entries" description="Log biomedical waste to build the compliance register." action={{ label: 'Log Waste', onClick: () => setShowModal(true) }} />
      ) : (
        <div className="bg-white rounded-[4rem] shadow-sm border border-slate-100 overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-400 text-[10px] uppercase font-black tracking-widest border-b">
              <tr><th className="px-10 py-6">Date</th><th className="px-10 py-6">Category</th><th className="px-10 py-6">Weight</th><th className="px-10 py-6">Department</th><th className="px-10 py-6">Disposal</th><th className="px-10 py-6">Compliance</th><th className="px-10 py-6 text-right">Del</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(e => (
                <tr key={e.id} className="hover:bg-slate-50/50 transition-all">
                  <td className="px-10 py-6 text-sm font-bold text-slate-500">{e.date}</td>
                  <td className="px-10 py-6">
                    <span className={`px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border ${CATEGORY_META[e.category]?.color}`}>{CATEGORY_META[e.category]?.icon} {e.category}</span>
                  </td>
                  <td className="px-10 py-6 font-black text-slate-900">{e.weight} kg</td>
                  <td className="px-10 py-6 font-bold text-slate-600">{e.department}</td>
                  <td className="px-10 py-6 text-sm text-slate-500 font-medium">{e.disposalMethod}</td>
                  <td className="px-10 py-6">
                    {e.compliant
                      ? <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase"><CheckCircle2 className="h-3 w-3" /> OK</span>
                      : <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-[9px] font-black uppercase"><AlertTriangle className="h-3 w-3" /> Flag</span>}
                  </td>
                  <td className="px-10 py-6 text-right">
                    <button onClick={() => { deleteWasteEntry(e.id); toast.info('Entry removed.', 'Deleted'); }} className="p-3 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-2xl transition-all"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl"><Recycle className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Log Waste Entry</h3>
              </div>
              <button onClick={() => setShowModal(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="p-10 space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Category</label>
                <div className="grid grid-cols-1 gap-2">
                  {(Object.keys(CATEGORY_META) as WasteEntry['category'][]).map(c => (
                    <button key={c} onClick={() => setForm(f => ({ ...f, category: c }))} className={`flex items-center justify-between px-5 py-3 rounded-2xl border-2 transition-all ${form.category === c ? `${CATEGORY_META[c].color} shadow-lg` : 'bg-slate-50 border-slate-100 hover:border-slate-300'}`}>
                      <span className="font-black text-sm">{CATEGORY_META[c].icon} {c}</span>
                      <span className="text-[9px] font-bold uppercase tracking-widest opacity-70">{CATEGORY_META[c].desc}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Weight (kg)</label>
                  <input type="number" min="0.1" step="0.1" value={form.weight} onChange={e => setForm(f => ({ ...f, weight: Number(e.target.value) || 0 }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-emerald-500" />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Department</label>
                  <select value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-emerald-500">
                    {DEPTS.map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Disposal Method</label>
                <select value={form.disposalMethod} onChange={e => setForm(f => ({ ...f, disposalMethod: e.target.value as WasteEntry['disposalMethod'] }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-emerald-500">
                  {(['Incineration', 'Autoclave', 'Landfill', 'Recycle'] as const).map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={form.compliant} onChange={e => setForm(f => ({ ...f, compliant: e.target.checked }))} className="h-4 w-4 accent-emerald-600" />
                <span className="text-sm font-bold text-slate-600">BMW Rules 2016 compliant</span>
              </label>
              <button onClick={handleSubmit} className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-emerald-700 transition-all shadow-xl">Record Entry</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WasteManagement;
