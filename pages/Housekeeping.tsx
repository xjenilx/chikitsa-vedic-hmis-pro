import React, { useState, useEffect, useCallback } from 'react';
import { Brush, CheckCircle2, Clock, MapPin, AlertTriangle, Check, Plus, X } from 'lucide-react';
import { getHousekeepingTasks, updateHousekeepingTask, getBeds, updateBedStatus, addHousekeepingTask, generateId, getFeedbacks } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { HousekeepingTask, Bed } from '../types';

const Housekeeping: React.FC = () => {
  const { toast } = useToast();
  const [tasks, setTasks] = useState<HousekeepingTask[]>([]);
  const [beds, setBeds] = useState<Bed[]>([]);
  const [complaintCount, setComplaintCount] = useState(0);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({ bedId: '', type: 'Standard' as HousekeepingTask['type'] });

  const refresh = useCallback(() => {
    const allBeds = getBeds();
    setBeds(allBeds);
    setComplaintCount(getFeedbacks().length);

    // Auto-seed tasks for beds currently in Cleaning status that have no pending task
    const existing = getHousekeepingTasks();
    const cleaningBeds = allBeds.filter(b => b.status === 'Cleaning');
    let created = false;
    cleaningBeds.forEach(bed => {
      const hasTask = existing.some(t => t.bedId === bed.id && t.status !== 'Completed');
      if (!hasTask) {
        addHousekeepingTask({
          id: generateId(),
          bedId: bed.id,
          bedNumber: bed.number,
          status: 'Pending',
          timestamp: new Date().toISOString(),
          type: 'Standard',
        });
        created = true;
      }
    });
    setTasks(getHousekeepingTasks());
    if (created) window.dispatchEvent(new CustomEvent('chikitsa-update'));
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('chikitsa-update', refresh);
    };
  }, [refresh]);

  const handleComplete = (task: HousekeepingTask) => {
    updateHousekeepingTask(task.id, 'Completed');
    updateBedStatus(task.bedId, 'Available');
    toast.success(`Bed ${task.bedNumber} cleared and set to Available.`, 'Sanitation complete');
    refresh();
  };

  const handleAddTask = () => {
    if (!addForm.bedId) { toast.error('Select a bed.', 'Missing details'); return; }
    const bed = beds.find(b => b.id === addForm.bedId);
    if (!bed) return;
    addHousekeepingTask({ id: generateId(), bedId: bed.id, bedNumber: bed.number, status: 'Pending', timestamp: new Date().toISOString(), type: addForm.type });
    toast.success(`Sanitation task created for Bed ${bed.number}.`, 'Task added');
    setShowAddModal(false);
    setAddForm({ bedId: '', type: 'Standard' });
    refresh();
  };

  const activeTasks = tasks.filter(t => t.status !== 'Completed');
  const completedToday = tasks.filter(t => t.status === 'Completed').length;
  const totalTasks = tasks.length;
  const completionRate = totalTasks > 0 ? Math.round((completedToday / totalTasks) * 100) : 100;
  const avgTimeMinutes = activeTasks.length > 0
    ? Math.round(activeTasks.reduce((sum, t) => {
        const mins = (Date.now() - new Date(t.timestamp).getTime()) / 60000;
        return sum + Math.min(mins, 60);
      }, 0) / activeTasks.length)
    : 0;

  const gradeFromRate = (r: number) => r >= 90 ? 'A+' : r >= 75 ? 'A' : r >= 60 ? 'B' : 'C';

  return (
    <div className="space-y-12 animate-fade-in pb-24">
      <div className="flex flex-col sm:flex-row justify-between items-end gap-6">
        <div>
          <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">Sanitation Ops</h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4">Facility Hygiene • Real-time Turnovers</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-white p-2 rounded-[2rem] shadow-sm border border-slate-100 flex gap-6 px-6">
            <div className="text-center"><p className="text-2xl font-black text-slate-900">{beds.filter(b => b.status === 'Cleaning').length}</p><p className="text-[10px] uppercase font-black text-slate-400">In Turnover</p></div>
            <div className="w-px bg-slate-100" />
            <div className="text-center"><p className="text-2xl font-black text-slate-900">{activeTasks.length}</p><p className="text-[10px] uppercase font-black text-slate-400">Active Tasks</p></div>
          </div>
          <button onClick={() => setShowAddModal(true)} className="bg-slate-900 text-white p-4 rounded-[1.5rem] hover:bg-blue-600 transition-all shadow-xl">
            <Plus className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="bg-white rounded-[4rem] p-12 shadow-sm border border-slate-100">
          <h3 className="text-3xl font-black text-slate-800 mb-10 uppercase tracking-widest">Active Sanitation Log</h3>
          <div className="space-y-6">
            {activeTasks.length === 0 ? (
              <div className="text-center py-16">
                <CheckCircle2 className="h-16 w-16 text-emerald-200 mx-auto mb-4" />
                <p className="text-slate-300 uppercase font-black tracking-widest text-xs">All Zones Secured</p>
              </div>
            ) : activeTasks.map(task => {
              const bed = beds.find(b => b.id === task.bedId);
              const ageMinutes = Math.round((Date.now() - new Date(task.timestamp).getTime()) / 60000);
              return (
                <div key={task.id} className={`p-8 bg-slate-50 rounded-[3rem] border border-slate-100 flex justify-between items-center group hover:bg-white hover:shadow-2xl transition-all ${task.type === 'Emergency' ? 'border-rose-200' : ''}`}>
                  <div className="flex items-center gap-6">
                    <div className={`p-5 rounded-2xl ${task.type === 'Emergency' ? 'bg-rose-100 text-rose-600' : 'bg-blue-100 text-blue-600'}`}>
                      <Brush className="h-8 w-8" />
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <p className="text-sm font-black text-slate-900">Bed #{task.bedNumber}</p>
                        {bed && <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{bed.department}</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-3 py-1 rounded-xl text-[9px] font-black uppercase ${task.type === 'Emergency' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-500'}`}>{task.type}</span>
                        <span className="text-[9px] text-slate-400 font-bold flex items-center gap-1"><Clock className="h-3 w-3" />{ageMinutes}m ago</span>
                      </div>
                    </div>
                  </div>
                  <button onClick={() => handleComplete(task)} className="bg-emerald-600 text-white p-5 rounded-[2rem] shadow-xl hover:bg-emerald-700 transition-all active:scale-95">
                    <Check className="h-6 w-6" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-slate-900 rounded-[4rem] p-12 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none"><MapPin className="h-80 w-80 rotate-12" /></div>
            <h3 className="text-4xl font-black mb-8 uppercase tracking-tighter">Turnover Analytics</h3>
            <p className="text-slate-400 font-medium leading-relaxed mb-10">
              {avgTimeMinutes > 0 ? `Average active duration: ${avgTimeMinutes} min.` : 'All zones are currently clear.'} Completion rate is live from task data.
            </p>
            <div className="grid grid-cols-3 gap-4">
              <div className="p-6 bg-white/5 rounded-[2rem] border border-white/10 text-center">
                <p className={`font-black text-[10px] uppercase mb-2 ${completionRate >= 75 ? 'text-emerald-400' : 'text-amber-400'}`}>Grade</p>
                <p className="text-4xl font-black">{gradeFromRate(completionRate)}</p>
              </div>
              <div className="p-6 bg-white/5 rounded-[2rem] border border-white/10 text-center">
                <p className="text-blue-400 font-black text-[10px] uppercase mb-2">Done Today</p>
                <p className="text-4xl font-black">{completedToday}</p>
              </div>
              <div className="p-6 bg-white/5 rounded-[2rem] border border-white/10 text-center">
                <p className="text-amber-400 font-black text-[10px] uppercase mb-2">Feedbacks</p>
                <p className="text-4xl font-black">{complaintCount}</p>
              </div>
            </div>
            <div className="mt-8">
              <div className="flex justify-between text-[10px] font-black uppercase text-slate-400 mb-2">
                <span>Completion Rate</span><span>{completionRate}%</span>
              </div>
              <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                <div className={`h-full transition-all duration-1000 ${completionRate >= 75 ? 'bg-emerald-500' : 'bg-amber-500'}`} style={{ width: `${completionRate}%` }} />
              </div>
            </div>
          </div>

          {/* Completed tasks log */}
          {tasks.filter(t => t.status === 'Completed').length > 0 && (
            <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-100">
              <h3 className="text-xl font-black text-slate-800 mb-6 uppercase tracking-widest flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 text-emerald-500" /> Completed Today
              </h3>
              <div className="space-y-3">
                {tasks.filter(t => t.status === 'Completed').slice(-5).reverse().map(t => (
                  <div key={t.id} className="flex items-center justify-between p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      <span className="font-black text-sm text-slate-700">Bed #{t.bedNumber}</span>
                      <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase ${t.type === 'Emergency' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-500'}`}>{t.type}</span>
                    </div>
                    <span className="text-[9px] text-emerald-600 font-black uppercase">Cleared</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><Brush className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">New Sanitation Task</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="p-10 space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Select Bed</label>
                <select value={addForm.bedId} onChange={e => setAddForm(f => ({ ...f, bedId: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                  <option value="">Choose a bed…</option>
                  {beds.map(b => <option key={b.id} value={b.id}>Bed {b.number} — {b.department} ({b.status})</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Task Type</label>
                <div className="grid grid-cols-2 gap-3">
                  {(['Standard', 'Emergency'] as const).map(t => (
                    <button key={t} onClick={() => setAddForm(f => ({ ...f, type: t }))} className={`py-4 rounded-2xl font-black uppercase text-xs tracking-widest transition-all border-2 ${addForm.type === t ? 'bg-slate-900 text-white border-slate-900 shadow-xl' : 'bg-slate-50 text-slate-500 border-slate-100 hover:border-slate-300'}`}>{t}</button>
                  ))}
                </div>
              </div>
              <button onClick={handleAddTask} className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 transition-all shadow-xl">Create Task</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Housekeeping;
