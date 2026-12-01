import React, { useState, useEffect } from 'react';
import { Truck, Plus, X, Radio, MapPin, Clock, AlertTriangle, CheckCircle2, Navigation } from 'lucide-react';
import { getAmbulances, getAmbulanceDispatches, addAmbulanceDispatch, updateAmbulanceDispatch, generateId, addNotification } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { EmptyState } from '../components/ui/Loading';
import { Ambulance, AmbulanceDispatch as DispatchType } from '../types';

const STATUS_META: Record<DispatchType['status'], { badge: string; next?: DispatchType['status'] }> = {
  Dispatched:   { badge: 'bg-blue-100 text-blue-700',    next: 'En-Route' },
  'En-Route':   { badge: 'bg-indigo-100 text-indigo-700', next: 'On-Scene' },
  'On-Scene':   { badge: 'bg-amber-100 text-amber-700',  next: 'Transporting' },
  Transporting: { badge: 'bg-rose-100 text-rose-700',    next: 'Completed' },
  Completed:    { badge: 'bg-emerald-100 text-emerald-700' },
  Cancelled:    { badge: 'bg-slate-100 text-slate-500' },
};

const PRIORITY_META: Record<DispatchType['priority'], string> = {
  Routine: 'bg-slate-100 text-slate-600',
  Urgent: 'bg-amber-100 text-amber-700',
  Critical: 'bg-rose-100 text-rose-700',
};

const AmbulanceDispatch: React.FC = () => {
  const { toast } = useToast();
  const [ambulances, setAmbulances] = useState<Ambulance[]>([]);
  const [dispatches, setDispatches] = useState<DispatchType[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ ambulanceId: '', patientName: '', pickupAddress: '', destination: 'Chikitsa MHBC Hospital', priority: 'Urgent' as DispatchType['priority'], notes: '' });

  useEffect(() => {
    const refresh = () => { setAmbulances(getAmbulances()); setDispatches(getAmbulanceDispatches()); };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('chikitsa-update', refresh); };
  }, []);

  const handleDispatch = () => {
    if (!form.ambulanceId || !form.patientName.trim() || !form.pickupAddress.trim()) {
      toast.error('Select ambulance, patient name, and pickup address.', 'Missing details');
      return;
    }
    const amb = ambulances.find(a => a.id === form.ambulanceId);
    if (!amb) return;
    addAmbulanceDispatch({
      id: generateId(), ambulanceId: form.ambulanceId, patientName: form.patientName.trim(),
      pickupAddress: form.pickupAddress.trim(), destination: form.destination,
      priority: form.priority, status: 'Dispatched',
      dispatchTime: new Date().toISOString(), driverId: amb.driverName,
      estimatedArrival: form.priority === 'Critical' ? '10 min' : form.priority === 'Urgent' ? '15 min' : '25 min',
      notes: form.notes.trim() || undefined,
    });
    addNotification({
      title: `Ambulance Dispatched — ${form.priority}`,
      message: `${amb.plate} en route to ${form.pickupAddress.trim()} for ${form.patientName.trim()}.`,
      timestamp: 'Just now', read: false, type: form.priority === 'Critical' ? 'alert' : 'warning',
    });
    toast.success(`${amb.plate} dispatched for ${form.patientName.trim()}.`, 'Dispatch confirmed');
    setShowModal(false);
    setForm({ ambulanceId: '', patientName: '', pickupAddress: '', destination: 'Chikitsa MHBC Hospital', priority: 'Urgent', notes: '' });
  };

  const advanceStatus = (d: DispatchType) => {
    const next = STATUS_META[d.status].next;
    if (!next) return;
    updateAmbulanceDispatch(d.id, { status: next });
    toast.info(`Mission ${d.id.slice(0, 6).toUpperCase()} → ${next}`, 'Status updated');
  };

  const cancelDispatch = (d: DispatchType) => {
    updateAmbulanceDispatch(d.id, { status: 'Cancelled' });
    toast.warning(`Dispatch for ${d.patientName} cancelled.`, 'Cancelled');
  };

  const active = dispatches.filter(d => !['Completed', 'Cancelled'].includes(d.status));
  const history = dispatches.filter(d => ['Completed', 'Cancelled'].includes(d.status));
  const availAmbs = ambulances.filter(a => a.status === 'Available');

  return (
    <div className="space-y-10 animate-fade-in pb-24">
      <div className="flex flex-col sm:flex-row justify-between items-end gap-6">
        <div>
          <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">Ambulance Dispatch</h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4 flex items-center gap-3">
            <Radio className="h-4 w-4 text-rose-500 animate-pulse" /> Live Dispatch • Mission Tracking • ER Coordination
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-white px-6 py-3 rounded-2xl border border-slate-100 shadow-sm text-center">
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Available</p>
            <p className="text-2xl font-black text-emerald-600">{availAmbs.length}</p>
          </div>
          <button onClick={() => setShowModal(true)} disabled={availAmbs.length === 0} className="bg-rose-600 text-white px-10 py-5 rounded-[2.5rem] font-black uppercase text-xs tracking-widest shadow-2xl hover:bg-rose-700 transition-all flex items-center gap-4 disabled:opacity-50">
            <Plus className="h-5 w-5" /> New Dispatch
          </button>
        </div>
      </div>

      {/* Ambulance status strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {ambulances.map(a => (
          <div key={a.id} className={`bg-white p-6 rounded-[2.5rem] border-4 shadow-sm flex items-center gap-5 ${a.status === 'Available' ? 'border-emerald-200' : a.status === 'On-Call' ? 'border-rose-200 animate-pulse' : 'border-amber-200'}`}>
            <div className={`p-4 rounded-2xl ${a.status === 'Available' ? 'bg-emerald-50 text-emerald-600' : a.status === 'On-Call' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'}`}><Truck className="h-7 w-7" /></div>
            <div className="min-w-0">
              <p className="font-black text-slate-900 truncate">{a.plate}</p>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{a.type} • {a.driverName}</p>
              <span className={`inline-block mt-1 px-3 py-1 rounded-full text-[9px] font-black uppercase ${a.status === 'Available' ? 'bg-emerald-100 text-emerald-700' : a.status === 'On-Call' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}`}>{a.status}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Active Missions */}
      {active.length > 0 && (
        <div className="space-y-6">
          <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase flex items-center gap-3">
            <Radio className="h-6 w-6 text-rose-500 animate-pulse" /> Active Missions ({active.length})
          </h3>
          {active.map(d => {
            const meta = STATUS_META[d.status];
            const amb = ambulances.find(a => a.id === d.ambulanceId);
            return (
              <div key={d.id} className={`bg-white p-8 rounded-[3.5rem] border-4 shadow-sm relative overflow-hidden ${d.priority === 'Critical' ? 'border-rose-300' : 'border-amber-200'}`}>
                {d.priority === 'Critical' && <div className="absolute inset-0 border-4 border-rose-400/10 animate-pulse rounded-[3.5rem] pointer-events-none" />}
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-6">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${PRIORITY_META[d.priority]}`}>{d.priority}</span>
                      <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${meta.badge}`}>{d.status}</span>
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">#{d.id.slice(0, 6).toUpperCase()}</span>
                    </div>
                    <h4 className="text-3xl font-black text-slate-900 tracking-tighter leading-none">{d.patientName}</h4>
                  </div>
                  <div className="flex gap-3">
                    {meta.next && (
                      <button onClick={() => advanceStatus(d)} className="bg-blue-600 text-white px-6 py-3 rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-blue-700 transition-all">→ {meta.next}</button>
                    )}
                    <button onClick={() => cancelDispatch(d)} className="bg-rose-50 text-rose-600 px-5 py-3 rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-rose-100 transition-all">Cancel</button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="flex items-center gap-2 text-slate-600"><MapPin className="h-4 w-4 text-slate-400 flex-shrink-0" /><span className="font-medium">{d.pickupAddress}</span></div>
                  <div className="flex items-center gap-2 text-slate-600"><Navigation className="h-4 w-4 text-blue-500 flex-shrink-0" /><span className="font-medium">{d.destination}</span></div>
                  <div className="flex items-center gap-2 text-slate-600"><Clock className="h-4 w-4 text-amber-500 flex-shrink-0" /><span className="font-medium">ETA: {d.estimatedArrival} • {amb?.plate || d.driverId}</span></div>
                </div>
                {d.notes && <p className="text-slate-500 italic text-sm mt-4">{d.notes}</p>}
              </div>
            );
          })}
        </div>
      )}

      {active.length === 0 && dispatches.length === 0 && (
        <EmptyState icon={Truck} title="No Active Dispatches" description="All units are standing by. Use New Dispatch to deploy an ambulance." action={{ label: 'New Dispatch', onClick: () => setShowModal(true) }} />
      )}

      {/* History */}
      {history.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xl font-black text-slate-900 tracking-tighter uppercase">Mission History</h3>
          <div className="bg-white rounded-[3rem] shadow-sm border border-slate-100 overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-400 text-[10px] uppercase font-black tracking-widest border-b">
                <tr><th className="px-8 py-5">Patient</th><th className="px-8 py-5">Priority</th><th className="px-8 py-5">Status</th><th className="px-8 py-5">Pickup</th><th className="px-8 py-5">Time</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map(d => (
                  <tr key={d.id} className="hover:bg-slate-50/50 transition-all">
                    <td className="px-8 py-5 font-black text-slate-900">{d.patientName}</td>
                    <td className="px-8 py-5"><span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase ${PRIORITY_META[d.priority]}`}>{d.priority}</span></td>
                    <td className="px-8 py-5"><span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase ${STATUS_META[d.status].badge}`}>{d.status}</span></td>
                    <td className="px-8 py-5 text-sm text-slate-500 font-medium max-w-xs truncate">{d.pickupAddress}</td>
                    <td className="px-8 py-5 text-sm text-slate-400 font-medium">{new Date(d.dispatchTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* New Dispatch Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl"><Truck className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">New Dispatch</h3>
              </div>
              <button onClick={() => setShowModal(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="p-10 space-y-5">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Ambulance Unit</label>
                <select value={form.ambulanceId} onChange={e => setForm(f => ({ ...f, ambulanceId: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-rose-500">
                  <option value="">Select unit…</option>
                  {availAmbs.map(a => <option key={a.id} value={a.id}>{a.plate} — {a.type} — {a.driverName}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Patient / Case Name</label>
                <input value={form.patientName} onChange={e => setForm(f => ({ ...f, patientName: e.target.value }))} placeholder="e.g. Ramesh Sharma / RTA Victim" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-rose-500" />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Pickup Address</label>
                <input value={form.pickupAddress} onChange={e => setForm(f => ({ ...f, pickupAddress: e.target.value }))} placeholder="e.g. Near City Bus Stand, Varanasi" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-rose-500" />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Priority</label>
                <div className="grid grid-cols-3 gap-3">
                  {(['Routine', 'Urgent', 'Critical'] as const).map(p => (
                    <button key={p} onClick={() => setForm(f => ({ ...f, priority: p }))} className={`py-3 rounded-2xl font-black uppercase text-[9px] tracking-widest transition-all border-2 ${form.priority === p ? `${PRIORITY_META[p]} border-current shadow` : 'bg-slate-50 border-slate-100 text-slate-500'}`}>{p}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Clinical Notes</label>
                <input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="e.g. Chest pain, possible MI" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-rose-500" />
              </div>
              <button onClick={handleDispatch} className="w-full bg-rose-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-rose-700 transition-all shadow-xl">Dispatch Now</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AmbulanceDispatch;
