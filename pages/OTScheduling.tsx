import React, { useState, useEffect } from 'react';
import { Scissors, Clock, CheckCircle2, AlertTriangle, Plus, X, Wrench, RefreshCw, User } from 'lucide-react';
import { getOperationTheatres, updateOperationTheatre, getUsers, addNotification } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { EmptyState } from '../components/ui/Loading';
import { OperationTheatre, User as UserType } from '../types';

const STATUS_META: Record<OperationTheatre['status'], { label: string; color: string; icon: React.ElementType; ring: string }> = {
  Ready:       { label: 'Ready',       color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2, ring: 'border-emerald-200' },
  'In-Use':    { label: 'In Use',      color: 'bg-blue-100 text-blue-700',       icon: Scissors,    ring: 'border-blue-200' },
  Maintenance: { label: 'Maintenance', color: 'bg-amber-100 text-amber-700',     icon: Wrench,       ring: 'border-amber-200' },
  Cleanup:     { label: 'Cleanup',     color: 'bg-slate-100 text-slate-600',     icon: RefreshCw,    ring: 'border-slate-200' },
};

const OTScheduling: React.FC = () => {
  const { toast } = useToast();
  const [ots, setOts] = useState<OperationTheatre[]>([]);
  const [surgeons, setSurgeons] = useState<UserType[]>([]);
  const [showScheduleModal, setShowScheduleModal] = useState<OperationTheatre | null>(null);
  const [showStatusModal, setShowStatusModal] = useState<OperationTheatre | null>(null);
  const [form, setForm] = useState({ procedure: '', surgeonId: '', scheduledDate: '', scheduledTime: '' });

  useEffect(() => {
    const refresh = () => {
      setOts(getOperationTheatres());
      setSurgeons(getUsers().filter(u => u.role === 'Doctor'));
    };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('chikitsa-update', refresh);
    };
  }, []);

  const handleSchedule = () => {
    if (!showScheduleModal) return;
    if (!form.procedure.trim() || !form.surgeonId) {
      toast.error('Enter a procedure and select a surgeon.', 'Missing details');
      return;
    }
    const surgeon = surgeons.find(s => s.id === form.surgeonId);
    updateOperationTheatre(showScheduleModal.id, {
      status: 'In-Use',
      scheduledProcedure: form.procedure.trim(),
      surgeonId: form.surgeonId,
      timestamp: form.scheduledDate && form.scheduledTime
        ? `${form.scheduledDate}T${form.scheduledTime}`
        : new Date().toISOString(),
    });
    addNotification({
      title: 'Procedure Scheduled',
      message: `${form.procedure.trim()} scheduled in ${showScheduleModal.name}${surgeon ? ` with ${surgeon.name}` : ''}.`,
      timestamp: 'Just now', read: false, type: 'info',
    });
    toast.success(`${form.procedure.trim()} scheduled in ${showScheduleModal.name}.`, 'OT booked');
    setShowScheduleModal(null);
    setForm({ procedure: '', surgeonId: '', scheduledDate: '', scheduledTime: '' });
  };

  const handleStatusChange = (ot: OperationTheatre, status: OperationTheatre['status']) => {
    const updates: Partial<OperationTheatre> = { status, timestamp: new Date().toISOString() };
    if (status === 'Ready' || status === 'Maintenance' || status === 'Cleanup') {
      updates.scheduledProcedure = undefined;
      updates.surgeonId = undefined;
    }
    updateOperationTheatre(ot.id, updates);
    addNotification({
      title: 'OT Status Updated',
      message: `${ot.name} is now ${status}.`,
      timestamp: 'Just now', read: false, type: 'success',
    });
    toast.success(`${ot.name} → ${status}`, 'Status updated');
    setShowStatusModal(null);
  };

  const inUse = ots.filter(o => o.status === 'In-Use').length;
  const ready = ots.filter(o => o.status === 'Ready').length;
  const maintenance = ots.filter(o => o.status === 'Maintenance' || o.status === 'Cleanup').length;

  return (
    <div className="space-y-10 animate-fade-in pb-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-end gap-6">
        <div>
          <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">OT Command</h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4 flex items-center gap-3">
            <Scissors className="h-4 w-4 text-blue-500" /> Theatre Allocation • Procedure Scheduling • Status Control
          </p>
        </div>
        <div className="flex gap-4">
          <button onClick={() => setOts(getOperationTheatres())} className="p-4 bg-white border border-slate-100 rounded-2xl text-slate-500 hover:text-blue-600 hover:border-blue-200 transition-all shadow-sm">
            <RefreshCw className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-6">
        {[
          { label: 'In Use', value: inUse, color: 'text-blue-600 bg-blue-50', icon: Scissors },
          { label: 'Available', value: ready, color: 'text-emerald-600 bg-emerald-50', icon: CheckCircle2 },
          { label: 'Offline', value: maintenance, color: 'text-amber-600 bg-amber-50', icon: Wrench },
        ].map(s => (
          <div key={s.label} className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-5">
            <div className={`p-4 rounded-2xl ${s.color}`}><s.icon className="h-6 w-6" /></div>
            <div>
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{s.label}</p>
              <p className="text-2xl font-black text-slate-900">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* OT Grid */}
      {ots.length === 0 ? (
        <EmptyState icon={Scissors} title="No Operation Theatres" description="OT configuration not found in the system." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {ots.map(ot => {
            const meta = STATUS_META[ot.status];
            const StatusIcon = meta.icon;
            const surgeon = surgeons.find(s => s.id === ot.surgeonId);
            const scheduledAt = ot.timestamp ? new Date(ot.timestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
            return (
              <div key={ot.id} className={`bg-white rounded-[4rem] p-10 border-4 shadow-sm relative overflow-hidden transition-all hover:shadow-2xl ${meta.ring}`}>
                {ot.status === 'In-Use' && <div className="absolute inset-0 border-4 border-blue-400/10 animate-pulse rounded-[4rem] pointer-events-none" />}
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Operation Theatre</p>
                    <h3 className="text-3xl font-black text-slate-900 tracking-tighter leading-none">{ot.name}</h3>
                  </div>
                  <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-[9px] font-black uppercase tracking-widest ${meta.color}`}>
                    <StatusIcon className="h-3.5 w-3.5" /> {meta.label}
                  </span>
                </div>

                {ot.scheduledProcedure && (
                  <div className="mb-6 bg-blue-50 rounded-2xl p-4 border border-blue-100">
                    <p className="text-[9px] font-black text-blue-500 uppercase tracking-widest mb-1">Scheduled Procedure</p>
                    <p className="font-black text-slate-900 leading-tight">{ot.scheduledProcedure}</p>
                    {surgeon && (
                      <p className="text-xs text-slate-500 font-medium mt-1 flex items-center gap-1">
                        <User className="h-3 w-3" /> {surgeon.name}
                      </p>
                    )}
                    <p className="text-[9px] text-slate-400 font-bold mt-1 flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {scheduledAt}
                    </p>
                  </div>
                )}

                <div className="flex gap-3 pt-4 border-t border-slate-50">
                  {ot.status === 'Ready' && (
                    <button onClick={() => setShowScheduleModal(ot)} className="flex-1 bg-blue-600 text-white py-3 rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-lg">
                      <Plus className="h-4 w-4" /> Schedule
                    </button>
                  )}
                  <button onClick={() => setShowStatusModal(ot)} className="flex-1 bg-slate-50 text-slate-500 py-3 rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-slate-100 transition-all flex items-center justify-center gap-2">
                    <RefreshCw className="h-4 w-4" /> Set Status
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule Procedure Modal */}
      {showScheduleModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><Scissors className="h-6 w-6" /></div>
                <div>
                  <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Schedule Procedure</h3>
                  <p className="text-xs text-slate-400 font-bold mt-0.5">{showScheduleModal.name}</p>
                </div>
              </div>
              <button onClick={() => setShowScheduleModal(null)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="p-10 space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Procedure Name</label>
                <input value={form.procedure} onChange={e => setForm(f => ({ ...f, procedure: e.target.value }))} placeholder="e.g., Coronary Bypass Grafting" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Lead Surgeon</label>
                <select value={form.surgeonId} onChange={e => setForm(f => ({ ...f, surgeonId: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                  <option value="">Select surgeon…</option>
                  {surgeons.map(s => <option key={s.id} value={s.id}>{s.name}{s.specialization ? ` — ${s.specialization}` : ''}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Date</label>
                  <input type="date" value={form.scheduledDate} onChange={e => setForm(f => ({ ...f, scheduledDate: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Time</label>
                  <input type="time" value={form.scheduledTime} onChange={e => setForm(f => ({ ...f, scheduledTime: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <button onClick={handleSchedule} className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-700 transition-all shadow-xl">Confirm & Book OT</button>
            </div>
          </div>
        </div>
      )}

      {/* Set Status Modal */}
      {showStatusModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Set Status</h3>
              <button onClick={() => setShowStatusModal(null)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="p-6 space-y-3">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2 pb-2">{showStatusModal.name}</p>
              {(['Ready', 'In-Use', 'Maintenance', 'Cleanup'] as OperationTheatre['status'][]).map(s => {
                const m = STATUS_META[s];
                const Icon = m.icon;
                return (
                  <button key={s} onClick={() => handleStatusChange(showStatusModal, s)} className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl font-black uppercase text-sm transition-all ${showStatusModal.status === s ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'}`}>
                    <Icon className="h-5 w-5" /> {m.label}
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

export default OTScheduling;
