import React, { useState, useEffect, useMemo } from 'react';
import { Cog, Plus, X, Search, Wrench, AlertTriangle, CheckCircle2, IndianRupee, CalendarClock, Truck, Monitor } from 'lucide-react';
import { getEquipmentAssets, addEquipmentAsset, updateEquipmentAsset, generateId, addNotification } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { EmptyState } from '../components/ui/Loading';
import { EquipmentAsset } from '../types';

const STATUS_META: Record<EquipmentAsset['status'], { badge: string; icon: React.ElementType; border: string }> = {
  Active: { badge: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2, border: 'border-emerald-200' },
  'Under-Maintenance': { badge: 'bg-amber-100 text-amber-700', icon: Wrench, border: 'border-amber-200' },
  'Critical-Fault': { badge: 'bg-rose-100 text-rose-700', icon: AlertTriangle, border: 'border-rose-200' },
  Decommissioned: { badge: 'bg-slate-100 text-slate-500', icon: X, border: 'border-slate-200' },
};

const TYPE_ICON: Record<EquipmentAsset['type'], React.ElementType> = {
  Machine: Cog, Vehicle: Truck, Fixture: Wrench, Instrument: Monitor, 'IT Equipment': Monitor,
};

const AssetTracker: React.FC = () => {
  const { toast } = useToast();
  const [assets, setAssets] = useState<EquipmentAsset[]>([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState<EquipmentAsset | null>(null);
  const [form, setForm] = useState({
    name: '', type: 'Machine' as EquipmentAsset['type'], department: 'General',
    serialNumber: '', vendor: '', cost: 0, purchaseDate: '',
  });

  useEffect(() => {
    const refresh = () => setAssets(getEquipmentAssets());
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('chikitsa-update', refresh); };
  }, []);

  const stats = useMemo(() => {
    const totalValue = assets.reduce((s, a) => s + a.cost, 0);
    const active = assets.filter(a => a.status === 'Active').length;
    const faults = assets.filter(a => a.status === 'Critical-Fault').length;
    const maintenance = assets.filter(a => a.status === 'Under-Maintenance').length;
    const overdue = assets.filter(a => new Date(a.nextServiceDue) < new Date()).length;
    return { totalValue, active, faults, maintenance, overdue };
  }, [assets]);

  const handleAdd = () => {
    if (!form.name.trim() || !form.serialNumber.trim()) { toast.error('Name and serial number are required.', 'Missing details'); return; }
    addEquipmentAsset({
      id: generateId(), name: form.name.trim(), type: form.type, status: 'Active', department: form.department,
      purchaseDate: form.purchaseDate || new Date().toISOString().split('T')[0],
      lastService: '—', nextServiceDue: '—', serialNumber: form.serialNumber.trim(),
      vendor: form.vendor.trim() || '—', cost: form.cost,
    });
    addNotification({ title: 'Asset Registered', message: `${form.name.trim()} (${form.serialNumber.trim()}) added to the registry.`, timestamp: 'Just now', read: false, type: 'info' });
    toast.success(`${form.name.trim()} registered.`, 'Asset added');
    setShowModal(false);
    setForm({ name: '', type: 'Machine', department: 'General', serialNumber: '', vendor: '', cost: 0, purchaseDate: '' });
  };

  const handleStatus = (status: EquipmentAsset['status']) => {
    if (!showStatusModal) return;
    updateEquipmentAsset(showStatusModal.id, { status });
    addNotification({ title: 'Asset Status Changed', message: `${showStatusModal.name} → ${status}.`, timestamp: 'Just now', read: false, type: status === 'Critical-Fault' ? 'alert' : 'info' });
    toast.success(`${showStatusModal.name} → ${status}`, 'Status updated');
    setShowStatusModal(null);
  };

  const filtered = assets.filter(a =>
    (a.name.toLowerCase().includes(search.toLowerCase()) || a.serialNumber.toLowerCase().includes(search.toLowerCase()) || a.vendor.toLowerCase().includes(search.toLowerCase())) &&
    (filterStatus === 'all' || a.status === filterStatus)
  );

  const fmtINR = (n: number) => `₹${n.toLocaleString('en-IN')}`;

  return (
    <div className="space-y-10 animate-fade-in pb-24">
      <div className="flex flex-col sm:flex-row justify-between items-end gap-6">
        <div>
          <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">Asset Command</h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4 flex items-center gap-3">
            <Cog className="h-4 w-4 text-blue-500" /> Equipment Registry • Service Schedules • Value Tracking
          </p>
        </div>
        <button onClick={() => setShowModal(true)} className="bg-blue-600 text-white px-10 py-5 rounded-[2.5rem] font-black uppercase text-xs tracking-widest shadow-2xl hover:bg-blue-700 transition-all flex items-center gap-4">
          <Plus className="h-5 w-5" /> Register Asset
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
        {[
          { label: 'Total Value', value: fmtINR(stats.totalValue), icon: IndianRupee, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Active', value: stats.active, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'In Maintenance', value: stats.maintenance, icon: Wrench, color: 'text-amber-600 bg-amber-50' },
          { label: 'Critical Faults', value: stats.faults, icon: AlertTriangle, color: stats.faults > 0 ? 'text-rose-600 bg-rose-50' : 'text-slate-400 bg-slate-50' },
          { label: 'Service Overdue', value: stats.overdue, icon: CalendarClock, color: stats.overdue > 0 ? 'text-rose-600 bg-rose-50' : 'text-slate-400 bg-slate-50' },
        ].map(s => (
          <div key={s.label} className="bg-white p-5 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-4">
            <div className={`p-3.5 rounded-2xl ${s.color}`}><s.icon className="h-5 w-5" /></div>
            <div className="min-w-0">
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{s.label}</p>
              <p className="text-xl font-black text-slate-900 truncate">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col sm:flex-row items-center gap-4 px-8 py-5">
        <Search className="h-5 w-5 text-slate-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, serial, or vendor…" className="flex-1 bg-transparent outline-none text-sm font-bold" />
        <div className="flex gap-2 flex-wrap">
          {['all', 'Active', 'Under-Maintenance', 'Critical-Fault', 'Decommissioned'].map(s => (
            <button key={s} onClick={() => setFilterStatus(s)} className={`px-4 py-2 rounded-full text-[9px] font-black uppercase tracking-widest transition-all ${filterStatus === s ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}>
              {s === 'all' ? 'All' : s.replace('-', ' ')}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Cog} title="No Assets Found" description="Register equipment to begin tracking." action={{ label: 'Register Asset', onClick: () => setShowModal(true) }} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
          {filtered.map(a => {
            const meta = STATUS_META[a.status];
            const StatusIcon = meta.icon;
            const TypeIcon = TYPE_ICON[a.type];
            const overdue = new Date(a.nextServiceDue) < new Date() && a.nextServiceDue !== '—';
            return (
              <div key={a.id} className={`bg-white rounded-[3.5rem] p-8 border-4 shadow-sm hover:shadow-2xl transition-all ${meta.border}`}>
                <div className="flex justify-between items-start mb-5">
                  <div className={`p-4 rounded-[1.8rem] bg-slate-900 text-white shadow-lg`}><TypeIcon className="h-7 w-7" /></div>
                  <button onClick={() => setShowStatusModal(a)} className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-[9px] font-black uppercase tracking-widest ${meta.badge}`}>
                    <StatusIcon className="h-3.5 w-3.5" /> {a.status.replace('-', ' ')}
                  </button>
                </div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tighter leading-none mb-2">{a.name}</h3>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-5">{a.type} • {a.department}</p>
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between"><span className="font-black text-slate-400 uppercase tracking-widest">Serial</span><span className="font-bold text-slate-700 font-mono">{a.serialNumber}</span></div>
                  <div className="flex justify-between"><span className="font-black text-slate-400 uppercase tracking-widest">Vendor</span><span className="font-bold text-slate-700">{a.vendor}</span></div>
                  <div className="flex justify-between"><span className="font-black text-slate-400 uppercase tracking-widest">Value</span><span className="font-black text-emerald-600">{fmtINR(a.cost)}</span></div>
                  <div className="flex justify-between"><span className="font-black text-slate-400 uppercase tracking-widest">Next Service</span>
                    <span className={`font-bold ${overdue ? 'text-rose-600' : 'text-slate-700'}`}>{a.nextServiceDue}{overdue ? ' ⚠' : ''}</span>
                  </div>
                </div>
                <button onClick={() => setShowStatusModal(a)} className="w-full mt-6 bg-slate-50 hover:bg-slate-100 text-slate-500 py-3 rounded-2xl font-black uppercase text-[9px] tracking-widest transition-all">Change Status</button>
              </div>
            );
          })}
        </div>
      )}

      {/* Add modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><Cog className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Register Asset</h3>
              </div>
              <button onClick={() => setShowModal(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="p-10 space-y-5">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Asset Name *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Ventilator – Dräger V500" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Type</label>
                  <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as EquipmentAsset['type'] }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                    {(['Machine', 'Vehicle', 'Fixture', 'Instrument', 'IT Equipment'] as const).map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Department</label>
                  <input value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Serial No. *</label>
                  <input value={form.serialNumber} onChange={e => setForm(f => ({ ...f, serialNumber: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Vendor</label>
                  <input value={form.vendor} onChange={e => setForm(f => ({ ...f, vendor: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Cost (₹)</label>
                  <input type="number" value={form.cost || ''} onChange={e => setForm(f => ({ ...f, cost: Number(e.target.value) || 0 }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Purchase Date</label>
                  <input type="date" value={form.purchaseDate} onChange={e => setForm(f => ({ ...f, purchaseDate: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <button onClick={handleAdd} className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-700 transition-all shadow-xl">Register</button>
            </div>
          </div>
        </div>
      )}

      {/* Status modal */}
      {showStatusModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Set Status</h3>
              <button onClick={() => setShowStatusModal(null)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="p-6 space-y-3">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2 pb-2">{showStatusModal.name}</p>
              {(Object.keys(STATUS_META) as EquipmentAsset['status'][]).map(s => {
                const m = STATUS_META[s];
                const Icon = m.icon;
                return (
                  <button key={s} onClick={() => handleStatus(s)} className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl font-black uppercase text-sm transition-all ${showStatusModal.status === s ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'}`}>
                    <Icon className="h-5 w-5" /> {s.replace('-', ' ')}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AssetTracker;
