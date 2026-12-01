import React, { useState, useEffect } from 'react';
import { Hash, Plus, Bell, X, ChevronRight, Clock, CheckCircle2, Users, Volume2, Trash2 } from 'lucide-react';
import { getQueueTokens, addQueueToken, updateQueueToken, clearQueueForDay, getPatients, getUsers, generateId, addNotification } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { QueueToken, Patient, Role, User as UserType } from '../types';

const STATUS_META: Record<QueueToken['status'], { badge: string; ring: string }> = {
  Waiting:  { badge: 'bg-blue-100 text-blue-700',   ring: 'border-blue-200' },
  Called:   { badge: 'bg-amber-100 text-amber-700', ring: 'border-amber-300 animate-pulse' },
  Serving:  { badge: 'bg-emerald-100 text-emerald-700', ring: 'border-emerald-300' },
  Done:     { badge: 'bg-slate-100 text-slate-500', ring: 'border-slate-200' },
  'No-Show':{ badge: 'bg-rose-100 text-rose-600',   ring: 'border-rose-200' },
};

const DEPTS = ['OPD General', 'Cardiology', 'Neurology', 'Pediatrics', 'Emergency', 'Lab', 'Pharmacy'];

const QueueBoard: React.FC = () => {
  const { toast } = useToast();
  const [tokens, setTokens] = useState<QueueToken[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<UserType[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ patientName: '', department: 'OPD General', doctorId: '' });
  const [announceToken, setAnnounceToken] = useState<QueueToken | null>(null);

  useEffect(() => {
    const refresh = () => { setTokens(getQueueTokens()); setPatients(getPatients()); setDoctors(getUsers().filter(u => u.role === Role.DOCTOR)); };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('chikitsa-update', refresh); };
  }, []);

  const nextTokenNumber = () => {
    const today = new Date().toISOString().split('T')[0];
    const todayTokens = tokens.filter(t => t.createdAt.startsWith(today));
    return todayTokens.length + 1;
  };

  const handleIssue = () => {
    if (!form.patientName.trim()) { toast.error('Enter patient name.', 'Missing details'); return; }
    const num = nextTokenNumber();
    const token: QueueToken = {
      id: generateId(), tokenNumber: num, patientName: form.patientName.trim(),
      department: form.department, doctorId: form.doctorId || undefined,
      status: 'Waiting', createdAt: new Date().toISOString(),
      estimatedWait: tokens.filter(t => t.status === 'Waiting').length * 10,
    };
    addQueueToken(token);
    toast.success(`Token #${num} issued for ${form.patientName.trim()}.`, 'Token issued');
    setShowModal(false);
    setForm({ patientName: '', department: 'OPD General', doctorId: '' });
  };

  const callNext = () => {
    const nextWaiting = tokens.find(t => t.status === 'Waiting');
    if (!nextWaiting) { toast.warning('No waiting patients.', 'Queue empty'); return; }
    updateQueueToken(nextWaiting.id, { status: 'Called', calledAt: new Date().toISOString() });
    setAnnounceToken(nextWaiting);
    addNotification({ title: 'Patient Called', message: `Token #${nextWaiting.tokenNumber} — ${nextWaiting.patientName} — ${nextWaiting.department}`, timestamp: 'Just now', read: false, type: 'info' });
    setTimeout(() => setAnnounceToken(null), 5000);
    toast.info(`Calling Token #${nextWaiting.tokenNumber} — ${nextWaiting.patientName}`, 'Next!');
  };

  const cycleStatus = (t: QueueToken) => {
    const next: Record<QueueToken['status'], QueueToken['status']> = { Waiting: 'Called', Called: 'Serving', Serving: 'Done', Done: 'Done', 'No-Show': 'No-Show' };
    updateQueueToken(t.id, { status: next[t.status] });
  };

  const markNoShow = (t: QueueToken) => { updateQueueToken(t.id, { status: 'No-Show' }); toast.warning(`Token #${t.tokenNumber} marked no-show.`, 'No-Show'); };

  const waiting = tokens.filter(t => t.status === 'Waiting');
  const active = tokens.filter(t => t.status === 'Called' || t.status === 'Serving');
  const done = tokens.filter(t => t.status === 'Done' || t.status === 'No-Show');

  return (
    <div className="space-y-10 animate-fade-in pb-24">
      {/* Announce overlay */}
      {announceToken && (
        <div className="fixed inset-0 z-[200] bg-slate-950/95 flex items-center justify-center animate-fade-in" onClick={() => setAnnounceToken(null)}>
          <div className="text-center text-white space-y-8">
            <Volume2 className="h-24 w-24 text-amber-500 mx-auto animate-bounce" />
            <div>
              <p className="text-[16px] font-black uppercase tracking-[0.5em] text-amber-400">Now Calling</p>
              <p className="text-[120px] font-black tracking-tighter leading-none">#{announceToken.tokenNumber}</p>
              <p className="text-5xl font-black tracking-tighter text-slate-300">{announceToken.patientName}</p>
              <p className="text-2xl text-slate-500 mt-4 uppercase tracking-widest font-black">{announceToken.department}</p>
            </div>
            <p className="text-slate-600 text-sm uppercase tracking-widest">Click to dismiss</p>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-end gap-6">
        <div>
          <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">Patient Queue</h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4 flex items-center gap-3">
            <Hash className="h-4 w-4 text-blue-500" /> Token System • Live Board • Announcements
          </p>
        </div>
        <div className="flex gap-4">
          <button onClick={() => { if (window.confirm('Clear all tokens for today?')) { clearQueueForDay(); toast.info('Queue cleared.', 'Reset'); }}} className="bg-slate-100 text-slate-600 px-6 py-4 rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-rose-50 hover:text-rose-700 transition-all">
            <Trash2 className="h-4 w-4" />
          </button>
          <button onClick={callNext} disabled={waiting.length === 0} className="bg-amber-500 text-slate-950 px-10 py-5 rounded-[2.5rem] font-black uppercase text-xs tracking-widest shadow-2xl hover:bg-amber-600 transition-all flex items-center gap-4 disabled:opacity-50">
            <Bell className="h-5 w-5" /> Call Next
          </button>
          <button onClick={() => setShowModal(true)} className="bg-blue-600 text-white px-10 py-5 rounded-[2.5rem] font-black uppercase text-xs tracking-widest shadow-2xl hover:bg-blue-700 transition-all flex items-center gap-4">
            <Plus className="h-5 w-5" /> Issue Token
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-6">
        <div className="bg-blue-600 text-white p-8 rounded-[3rem] shadow-2xl text-center">
          <p className="text-[9px] font-black uppercase tracking-widest text-blue-200 mb-2">Waiting</p>
          <p className="text-7xl font-black">{waiting.length}</p>
          {waiting.length > 0 && <p className="text-blue-200 text-sm mt-2">~{waiting.length * 10} min wait</p>}
        </div>
        <div className="bg-amber-500 text-slate-950 p-8 rounded-[3rem] shadow-2xl text-center">
          <p className="text-[9px] font-black uppercase tracking-widest text-amber-900 mb-2">Being Served</p>
          <p className="text-7xl font-black">{active.length}</p>
        </div>
        <div className="bg-emerald-600 text-white p-8 rounded-[3rem] shadow-2xl text-center">
          <p className="text-[9px] font-black uppercase tracking-widest text-emerald-200 mb-2">Completed</p>
          <p className="text-7xl font-black">{done.filter(t => t.status === 'Done').length}</p>
        </div>
      </div>

      {/* Called / Serving */}
      {active.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xl font-black text-slate-900 tracking-tighter uppercase flex items-center gap-3"><Bell className="h-6 w-6 text-amber-500" /> Currently Called</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {active.map(t => (
              <div key={t.id} className={`bg-white p-6 rounded-[2.5rem] border-4 shadow-sm flex justify-between items-center ${STATUS_META[t.status].ring}`}>
                <div className="flex items-center gap-5">
                  <div className="h-16 w-16 bg-amber-100 rounded-[1.5rem] flex items-center justify-center font-black text-2xl text-amber-700">#{t.tokenNumber}</div>
                  <div>
                    <p className="font-black text-xl text-slate-900 leading-none">{t.patientName}</p>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">{t.department}</p>
                  </div>
                </div>
                <button onClick={() => cycleStatus(t)} className="bg-emerald-600 text-white p-4 rounded-2xl hover:bg-emerald-700 transition-all shadow-lg">
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Waiting list */}
      {waiting.length > 0 && (
        <div className="bg-white rounded-[4rem] shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-lg font-black text-slate-900 uppercase tracking-widest flex items-center gap-3"><Clock className="h-5 w-5 text-blue-600" /> Waiting ({waiting.length})</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {waiting.map((t, i) => (
              <div key={t.id} className="flex items-center justify-between px-8 py-5 hover:bg-slate-50/50 transition-all">
                <div className="flex items-center gap-5">
                  <span className="h-10 w-10 bg-blue-50 rounded-2xl flex items-center justify-center font-black text-blue-700 text-sm">#{t.tokenNumber}</span>
                  <div>
                    <p className="font-black text-slate-900">{t.patientName}</p>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{t.department} • ~{(i + 1) * 10} min</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => cycleStatus(t)} className="bg-amber-500 text-slate-950 px-5 py-2 rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-amber-600 transition-all">Call</button>
                  <button onClick={() => markNoShow(t)} className="bg-rose-50 text-rose-600 px-5 py-2 rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-rose-100 transition-all">No-Show</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tokens.length === 0 && (
        <div className="bg-white rounded-[4rem] p-20 text-center border-2 border-dashed border-slate-100">
          <Users className="h-16 w-16 text-slate-200 mx-auto mb-6" />
          <p className="text-slate-400 font-black uppercase text-xs tracking-widest">Queue is empty — issue a token to begin</p>
        </div>
      )}

      {/* Issue Token Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><Hash className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Issue Token #{nextTokenNumber()}</h3>
              </div>
              <button onClick={() => setShowModal(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="p-10 space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Patient Name</label>
                <input value={form.patientName} onChange={e => setForm(f => ({ ...f, patientName: e.target.value }))} placeholder="Enter name or select from list" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" list="patient-list" />
                <datalist id="patient-list">{patients.map(p => <option key={p.id} value={p.name} />)}</datalist>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Department</label>
                <select value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                  {DEPTS.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Doctor (optional)</label>
                <select value={form.doctorId} onChange={e => setForm(f => ({ ...f, doctorId: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                  <option value="">Any available</option>
                  {doctors.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <button onClick={handleIssue} className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-700 transition-all shadow-xl">Issue Token</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QueueBoard;
