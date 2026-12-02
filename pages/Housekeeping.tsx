import React, { useState, useEffect, useCallback } from 'react';
import { Brush, CheckCircle2, Clock, AlertTriangle, Plus, X, Search, TrendingUp } from 'lucide-react';
import { getHousekeepingTasks, updateHousekeepingTask, getBeds, updateBedStatus, addHousekeepingTask, generateId, getFeedbacks } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { HousekeepingTask, Bed } from '../types';

const TYPE_BADGE: Record<HousekeepingTask['type'], string> = {
  Standard:  'bg-blue-100 text-blue-700 border-blue-200',
  Emergency: 'bg-red-100 text-red-700 border-red-200',
};

const Housekeeping: React.FC = () => {
  const { toast } = useToast();
  const [tasks, setTasks] = useState<HousekeepingTask[]>([]);
  const [beds, setBeds] = useState<Bed[]>([]);
  const [feedbackCount, setFeedbackCount] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ bedId: '', type: 'Standard' as HousekeepingTask['type'] });

  const refresh = useCallback(() => {
    const allBeds = getBeds();
    setBeds(allBeds);
    setFeedbackCount(getFeedbacks().length);
    // Auto-seed tasks for beds in Cleaning status
    const existing = getHousekeepingTasks();
    allBeds.filter(b => b.status === 'Cleaning').forEach(bed => {
      if (!existing.some(t => t.bedId === bed.id && t.status !== 'Completed')) {
        addHousekeepingTask({ id: generateId(), bedId: bed.id, bedNumber: bed.number, status: 'Pending', timestamp: new Date().toISOString(), type: 'Standard' });
      }
    });
    setTasks(getHousekeepingTasks());
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('chikitsa-update', refresh); };
  }, [refresh]);

  const handleComplete = (task: HousekeepingTask) => {
    updateHousekeepingTask(task.id, 'Completed');
    updateBedStatus(task.bedId, 'Available');
    toast.success(`Bed ${task.bedNumber} cleared and set to Available.`, 'Complete');
    refresh();
  };

  const handleAdd = () => {
    if (!form.bedId) { toast.error('Select a bed.', 'Missing'); return; }
    const bed = beds.find(b => b.id === form.bedId);
    if (!bed) return;
    addHousekeepingTask({ id: generateId(), bedId: bed.id, bedNumber: bed.number, status: 'Pending', timestamp: new Date().toISOString(), type: form.type });
    toast.success(`Task created for Bed ${bed.number}.`, 'Task added');
    setShowModal(false);
    setForm({ bedId: '', type: 'Standard' });
    refresh();
  };

  const active  = tasks.filter(t => t.status !== 'Completed');
  const done    = tasks.filter(t => t.status === 'Completed');
  const pct     = tasks.length ? Math.round((done.length / tasks.length) * 100) : 100;

  const inputCls = 'w-full px-3 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all';

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Housekeeping</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Sanitation tasks and bed turnover management</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">
          <Plus className="h-4 w-4" /> New Task
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 flex items-center gap-4">
          <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center"><Clock className="h-4 w-4 text-amber-600" /></div>
          <div><p className="text-xs text-gray-500">In Turnover</p><p className="text-xl font-bold text-gray-900 dark:text-white">{beds.filter(b => b.status === 'Cleaning').length}</p></div>
        </div>
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 flex items-center gap-4">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${active.length > 0 ? 'bg-red-50 dark:bg-red-900/20' : 'bg-gray-50 dark:bg-gray-800'}`}><AlertTriangle className={`h-4 w-4 ${active.length > 0 ? 'text-red-600' : 'text-gray-400'}`} /></div>
          <div><p className="text-xs text-gray-500">Active Tasks</p><p className={`text-xl font-bold ${active.length > 0 ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-white'}`}>{active.length}</p></div>
        </div>
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 flex items-center gap-4">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center"><CheckCircle2 className="h-4 w-4 text-emerald-600" /></div>
          <div><p className="text-xs text-gray-500">Completed</p><p className="text-xl font-bold text-gray-900 dark:text-white">{done.length}</p></div>
        </div>
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 flex items-center gap-4">
          <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center"><TrendingUp className="h-4 w-4 text-blue-600" /></div>
          <div>
            <p className="text-xs text-gray-500">Completion</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white">{pct}%</p>
          </div>
        </div>
      </div>

      {/* Active tasks */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Active Sanitation Tasks</h3>
        </div>
        {active.length === 0 ? (
          <div className="py-12 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-200 dark:text-emerald-800 mx-auto mb-3" />
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">All zones are clear</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {active.map(task => {
              const bed = beds.find(b => b.id === task.bedId);
              const ageMin = Math.round((Date.now() - new Date(task.timestamp).getTime()) / 60000);
              return (
                <div key={task.id} className={`flex items-center justify-between px-5 py-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors ${task.type === 'Emergency' ? 'border-l-4 border-red-500' : ''}`}>
                  <div className="flex items-center gap-4">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${task.type === 'Emergency' ? 'bg-red-50 dark:bg-red-900/20' : 'bg-blue-50 dark:bg-blue-900/20'}`}>
                      <Brush className={`h-4 w-4 ${task.type === 'Emergency' ? 'text-red-600' : 'text-blue-600'}`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">Bed {task.bedNumber}</span>
                        {bed && <span className="text-xs text-gray-400">{bed.department}</span>}
                        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${TYPE_BADGE[task.type]}`}>{task.type}</span>
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1"><Clock className="h-3 w-3" /> {ageMin}m ago</p>
                    </div>
                  </div>
                  <button onClick={() => handleComplete(task)} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">
                    <CheckCircle2 className="h-4 w-4" /> Complete
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Completed today */}
      {done.length > 0 && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Completed ({done.length})</h3>
          </div>
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {done.slice(-6).reverse().map(t => (
              <div key={t.id} className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Bed {t.bedNumber}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded border ${TYPE_BADGE[t.type]}`}>{t.type}</span>
                </div>
                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">Cleared</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Task Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-xl shadow-xl border border-gray-200 dark:border-gray-800 overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">New Sanitation Task</h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Select Bed</label>
                <select value={form.bedId} onChange={e => setForm(f => ({ ...f, bedId: e.target.value }))} className={inputCls}>
                  <option value="">Choose a bed…</option>
                  {beds.map(b => <option key={b.id} value={b.id}>Bed {b.number} — {b.department} ({b.status})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Task Type</label>
                <div className="grid grid-cols-2 gap-3">
                  {(['Standard', 'Emergency'] as const).map(t => (
                    <button key={t} type="button" onClick={() => setForm(f => ({ ...f, type: t }))} className={`py-2.5 rounded-md text-sm font-semibold border-2 transition-all ${form.type === t ? (t === 'Emergency' ? 'bg-red-600 text-white border-red-600' : 'bg-blue-600 text-white border-blue-600') : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-gray-300'}`}>{t}</button>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 text-sm font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                <button onClick={handleAdd} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">Create Task</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Housekeeping;
