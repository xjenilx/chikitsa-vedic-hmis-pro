import React, { useState, useEffect } from 'react';
import { Plus, X, Search, Clock, Users, MoreHorizontal } from 'lucide-react';
import { getDutyRosters, getUsers, addDutyRoster, generateId } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { DutyRoster as RosterType, User } from '../types';

const SHIFT_BADGE: Record<string, string> = {
  Morning: 'bg-amber-100 text-amber-700 border-amber-200',
  Evening: 'bg-blue-100 text-blue-700 border-blue-200',
  Night:   'bg-indigo-100 text-indigo-700 border-indigo-200',
};

const DutyRoster: React.FC = () => {
  const { toast } = useToast();
  const [rosters, setRosters] = useState<RosterType[]>([]);
  const [staff, setStaff] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ userId: '', shift: 'Morning' as RosterType['shift'], date: new Date().toISOString().split('T')[0] });

  useEffect(() => {
    const refresh = () => { setRosters(getDutyRosters()); setStaff(getUsers()); };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('chikitsa-update', refresh); };
  }, []);

  const handleSchedule = () => {
    if (!form.userId || !form.date) { toast.error('Select a staff member and date.', 'Missing details'); return; }
    const member = staff.find(u => u.id === form.userId);
    if (!member) return;
    addDutyRoster({ id: generateId(), userId: member.id, userName: member.name, shift: form.shift, date: form.date });
    toast.success(`${member.name} scheduled for ${form.shift} shift on ${form.date}.`, 'Shift scheduled');
    setShowModal(false);
    setForm({ userId: '', shift: 'Morning', date: new Date().toISOString().split('T')[0] });
  };

  const filtered = rosters
    .filter(r => r.userName.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => a.date.localeCompare(b.date));

  const deptOf = (uid: string) => staff.find(u => u.id === uid)?.department || '—';

  const inputCls = 'w-full px-3 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all';

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Staff Duty Roster</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Shift scheduling and coverage management</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">
          <Plus className="h-4 w-4" /> Schedule Shift
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4">
        {(['Morning','Evening','Night'] as const).map(shift => {
          const count = rosters.filter(r => r.shift === shift && r.date === new Date().toISOString().split('T')[0]).length;
          return (
            <div key={shift} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 flex items-center gap-4">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 bg-gray-50 dark:bg-gray-800"><Clock className="h-4 w-4 text-gray-500" /></div>
              <div>
                <p className="text-xs text-gray-500">{shift} Shift (today)</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">{count}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center gap-3">
          <Search className="h-4 w-4 text-gray-400 flex-shrink-0" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search staff shifts…" className="flex-1 bg-transparent outline-none text-sm text-gray-900 dark:text-white placeholder:text-gray-400" />
          <span className="text-xs text-gray-400">{filtered.length} shifts</span>
        </div>
        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Users className="h-10 w-10 text-gray-200 dark:text-gray-700 mx-auto mb-3" />
            <p className="text-sm text-gray-400">No shifts scheduled{search ? ' matching search' : ''}.</p>
            {!search && <button onClick={() => setShowModal(true)} className="mt-3 text-sm text-blue-600 hover:text-blue-700 font-medium">Schedule the first shift →</button>}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>{['Staff Member', 'Role', 'Department', 'Shift', 'Date'].map(h => <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {filtered.map(r => {
                const member = staff.find(u => u.id === r.userId);
                return (
                  <tr key={r.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {member?.avatar
                          ? <img src={member.avatar} className="w-8 h-8 rounded-full object-cover flex-shrink-0 ring-1 ring-gray-200 dark:ring-gray-700" alt={r.userName} />
                          : <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-xs font-bold text-blue-700 dark:text-blue-300 flex-shrink-0">{r.userName[0]}</div>}
                        <span className="font-medium text-gray-900 dark:text-white">{r.userName}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs"><span className="bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-2 py-0.5 rounded font-medium">{member?.role || '—'}</span></td>
                    <td className="px-5 py-4 text-gray-500 dark:text-gray-400">{deptOf(r.userId)}</td>
                    <td className="px-5 py-4"><span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${SHIFT_BADGE[r.shift]}`}>{r.shift}</span></td>
                    <td className="px-5 py-4 text-gray-600 dark:text-gray-300 font-medium">{r.date}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Schedule Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-xl shadow-xl border border-gray-200 dark:border-gray-800 overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Schedule Shift</h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Staff Member</label>
                <select value={form.userId} onChange={e => setForm(f => ({ ...f, userId: e.target.value }))} className={inputCls}>
                  <option value="">Select member…</option>
                  {staff.map(u => <option key={u.id} value={u.id}>{u.name} — {u.role}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Shift</label>
                  <select value={form.shift} onChange={e => setForm(f => ({ ...f, shift: e.target.value as RosterType['shift'] }))} className={inputCls}>
                    <option>Morning</option><option>Evening</option><option>Night</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Date</label>
                  <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} className={inputCls} />
                </div>
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 text-sm font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                <button onClick={handleSchedule} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">Schedule</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DutyRoster;
