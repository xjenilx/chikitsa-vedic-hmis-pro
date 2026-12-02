import React, { useState, useEffect } from 'react';
import { Hash, Plus, Bell, X, ChevronRight, Clock, CheckCircle2, Users, Volume2, Trash2, Search } from 'lucide-react';
import { getQueueTokens, addQueueToken, updateQueueToken, clearQueueForDay, getPatients, getUsers, generateId, addNotification } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { QueueToken, Patient, Role, User as UserType } from '../types';

const STATUS_META: Record<QueueToken['status'], { badge: string; next?: QueueToken['status'] }> = {
  Waiting:   { badge: 'bg-blue-100 text-blue-700 border-blue-200',     next: 'Called' },
  Called:    { badge: 'bg-amber-100 text-amber-700 border-amber-200',   next: 'Serving' },
  Serving:   { badge: 'bg-emerald-100 text-emerald-700 border-emerald-200', next: 'Done' },
  Done:      { badge: 'bg-gray-100 text-gray-500 border-gray-200' },
  'No-Show': { badge: 'bg-red-100 text-red-600 border-red-200' },
};

const DEPTS = ['OPD General', 'Cardiology', 'Neurology', 'Pediatrics', 'Emergency', 'Lab', 'Pharmacy'];

const QueueBoard: React.FC = () => {
  const { toast } = useToast();
  const [tokens, setTokens] = useState<QueueToken[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<UserType[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showAnnounce, setShowAnnounce] = useState<QueueToken | null>(null);
  const [form, setForm] = useState({ patientName: '', department: 'OPD General', doctorId: '' });

  useEffect(() => {
    const refresh = () => { setTokens(getQueueTokens()); setPatients(getPatients()); setDoctors(getUsers().filter(u => u.role === Role.DOCTOR)); };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('chikitsa-update', refresh); };
  }, []);

  const today = new Date().toISOString().split('T')[0];
  const nextNumber = () => tokens.filter(t => t.createdAt.startsWith(today)).length + 1;

  const handleIssue = () => {
    if (!form.patientName.trim()) { toast.error('Enter patient name.', 'Missing'); return; }
    const num = nextNumber();
    addQueueToken({ id: generateId(), tokenNumber: num, patientName: form.patientName.trim(), department: form.department, doctorId: form.doctorId || undefined, status: 'Waiting', createdAt: new Date().toISOString(), estimatedWait: tokens.filter(t => t.status === 'Waiting').length * 10 });
    toast.success(`Token #${num} issued for ${form.patientName.trim()}.`, 'Token issued');
    setShowModal(false);
    setForm({ patientName: '', department: 'OPD General', doctorId: '' });
  };

  const callNext = () => {
    const next = tokens.find(t => t.status === 'Waiting');
    if (!next) { toast.warning('No patients waiting.', 'Queue empty'); return; }
    updateQueueToken(next.id, { status: 'Called', calledAt: new Date().toISOString() });
    setShowAnnounce(next);
    addNotification({ title: 'Patient Called', message: `Token #${next.tokenNumber} — ${next.patientName} — ${next.department}`, timestamp: 'Just now', read: false, type: 'info' });
    setTimeout(() => setShowAnnounce(null), 6000);
    toast.info(`Calling #${next.tokenNumber} — ${next.patientName}`, 'Next!');
  };

  const advance = (t: QueueToken) => {
    const nextStatus = STATUS_META[t.status].next;
    if (nextStatus) updateQueueToken(t.id, { status: nextStatus });
  };

  const markNoShow = (t: QueueToken) => { updateQueueToken(t.id, { status: 'No-Show' }); toast.warning(`#${t.tokenNumber} marked no-show.`, 'No-Show'); };

  const waiting = tokens.filter(t => t.status === 'Waiting');
  const active  = tokens.filter(t => t.status === 'Called' || t.status === 'Serving');
  const done    = tokens.filter(t => t.status === 'Done' || t.status === 'No-Show');

  const inputCls = 'w-full px-3 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all';

  return (
    <>
      {/* Full-screen announce overlay */}
      {showAnnounce && (
        <div className="fixed inset-0 z-[200] bg-blue-900/95 flex items-center justify-center cursor-pointer" onClick={() => setShowAnnounce(null)}>
          <div className="text-center text-white space-y-4">
            <Volume2 className="h-14 w-14 text-blue-300 mx-auto animate-pulse" />
            <p className="text-lg font-semibold text-blue-200">Now Calling</p>
            <p className="text-8xl font-black tracking-tighter">#{showAnnounce.tokenNumber}</p>
            <p className="text-3xl font-bold text-blue-100">{showAnnounce.patientName}</p>
            <p className="text-lg text-blue-300">{showAnnounce.department}</p>
            <p className="text-xs text-blue-400 mt-6">Click to dismiss</p>
          </div>
        </div>
      )}

      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">Patient Queue</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Token management and queue control</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => { if (window.confirm('Clear all tokens for today?')) { clearQueueForDay(); toast.info('Queue cleared.', 'Reset'); } }} className="p-2.5 border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-md transition-all" title="Clear queue">
              <Trash2 className="h-4 w-4" />
            </button>
            <button onClick={callNext} disabled={waiting.length === 0} className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white text-sm font-semibold rounded-md transition-all shadow-sm">
              <Bell className="h-4 w-4" /> Call Next
            </button>
            <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">
              <Plus className="h-4 w-4" /> Issue Token
            </button>
          </div>
        </div>

        {/* KPI strip */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-blue-600 text-white rounded-lg p-4 text-center">
            <p className="text-xs font-semibold text-blue-200 mb-1">Waiting</p>
            <p className="text-4xl font-bold">{waiting.length}</p>
            {waiting.length > 0 && <p className="text-xs text-blue-200 mt-1">~{waiting.length * 10} min</p>}
          </div>
          <div className="bg-amber-500 text-white rounded-lg p-4 text-center">
            <p className="text-xs font-semibold text-amber-100 mb-1">Being Served</p>
            <p className="text-4xl font-bold">{active.length}</p>
          </div>
          <div className="bg-emerald-600 text-white rounded-lg p-4 text-center">
            <p className="text-xs font-semibold text-emerald-100 mb-1">Completed</p>
            <p className="text-4xl font-bold">{done.filter(t => t.status === 'Done').length}</p>
          </div>
        </div>

        {/* Currently called/serving */}
        {active.length > 0 && (
          <div className="bg-white dark:bg-gray-900 border border-amber-200 dark:border-amber-800 rounded-lg overflow-hidden">
            <div className="px-5 py-3 bg-amber-50 dark:bg-amber-900/20 border-b border-amber-200 dark:border-amber-800">
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-2"><Bell className="h-4 w-4" /> Currently Called</p>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {active.map(t => (
                <div key={t.id} className="flex items-center justify-between px-5 py-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center text-amber-700 dark:text-amber-300 font-bold text-sm flex-shrink-0">#{t.tokenNumber}</div>
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">{t.patientName}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{t.department}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_META[t.status].badge}`}>{t.status}</span>
                    {STATUS_META[t.status].next && (
                      <button onClick={() => advance(t)} className="p-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md transition-all"><ChevronRight className="h-4 w-4" /></button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Waiting list */}
        {waiting.length > 0 && (
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-800">
              <p className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2"><Clock className="h-4 w-4 text-blue-500" /> Waiting ({waiting.length})</p>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {waiting.map((t, i) => (
                <div key={t.id} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <span className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-700 dark:text-blue-300 text-xs font-bold flex-shrink-0">#{t.tokenNumber}</span>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{t.patientName}</p>
                      <p className="text-xs text-gray-400">{t.department} · ~{(i + 1) * 10} min</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => advance(t)} className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded-md transition-all">Call</button>
                    <button onClick={() => markNoShow(t)} className="px-3 py-1.5 border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 text-xs font-medium rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">No-Show</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tokens.length === 0 && (
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg py-16 text-center">
            <Users className="h-10 w-10 text-gray-200 dark:text-gray-700 mx-auto mb-3" />
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Queue is empty</p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Issue a token to start the queue</p>
          </div>
        )}

        {/* Issue Token Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
            <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-xl shadow-xl border border-gray-200 dark:border-gray-800 overflow-hidden" onClick={e => e.stopPropagation()}>
              <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Issue Token #{nextNumber()}</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Add patient to the queue</p>
                </div>
                <button onClick={() => setShowModal(false)} className="p-1.5 rounded text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"><X className="h-4 w-4" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Patient Name</label>
                  <input value={form.patientName} onChange={e => setForm(f => ({ ...f, patientName: e.target.value }))} placeholder="Enter name or select from list" className={inputCls} list="pt-list" autoFocus />
                  <datalist id="pt-list">{patients.map(p => <option key={p.id} value={p.name} />)}</datalist>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Department</label>
                  <select value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} className={inputCls}>
                    {DEPTS.map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Doctor (optional)</label>
                  <select value={form.doctorId} onChange={e => setForm(f => ({ ...f, doctorId: e.target.value }))} className={inputCls}>
                    <option value="">Any available</option>
                    {doctors.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="flex gap-3 pt-1">
                  <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 text-sm font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                  <button onClick={handleIssue} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">Issue Token</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default QueueBoard;
