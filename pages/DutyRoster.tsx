import React, { useState, useEffect } from 'react';
import { Calendar, UserPlus, Plus, MoreHorizontal, X, Clock, Users } from 'lucide-react';
import { getDutyRosters, getUsers, addDutyRoster } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { EmptyState } from '../components/ui/Loading';
import { DutyRoster as RosterType, User } from '../types';

const SHIFT_STYLES: Record<string, string> = {
  Morning: 'bg-amber-100 text-amber-700',
  Evening: 'bg-blue-100 text-blue-700',
  Night: 'bg-indigo-100 text-indigo-700',
};

const DutyRoster: React.FC = () => {
  const { toast } = useToast();
  const [rosters, setRosters] = useState<RosterType[]>([]);
  const [staff, setStaff] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState({ userId: '', shift: 'Morning', date: '' });

  useEffect(() => {
    const refresh = () => {
      setRosters(getDutyRosters());
      setStaff(getUsers());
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
    if (!form.userId || !form.date) {
      toast.error('Select a faculty member and a date.', 'Missing details');
      return;
    }
    const member = staff.find((u) => u.id === form.userId);
    if (!member) return;
    addDutyRoster({
      id: Math.random().toString(36).slice(2, 11),
      userId: member.id,
      userName: member.name,
      shift: form.shift as RosterType['shift'],
      date: form.date,
    });
    toast.success(`${member.name} scheduled for ${form.shift} shift on ${form.date}.`, 'Shift posted');
    setShowAddModal(false);
    setForm({ userId: '', shift: 'Morning', date: '' });
  };

  const filteredRosters = rosters
    .filter((r) => r.userName.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => a.date.localeCompare(b.date));

  const deptFor = (userId: string) => staff.find((u) => u.id === userId)?.department || 'Float Pool';

  return (
    <div className="space-y-12 animate-fade-in pb-24">
      <div className="flex flex-col sm:flex-row justify-between items-end gap-8">
        <div>
          <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">Duty Orchestration</h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4 flex items-center gap-3">
            <Users className="h-4 w-4 text-blue-500" /> Faculty Shifts • Coverage Mapping • Resilience Plan
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-slate-900 text-white px-10 py-5 rounded-[2.5rem] font-black uppercase text-xs tracking-widest shadow-2xl flex items-center gap-4 transition-all hover:bg-blue-600"
        >
          <Plus className="h-6 w-6" /> Schedule Shift
        </button>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 flex items-center gap-4 px-8 py-5">
        <UserPlus className="h-5 w-5 text-slate-400" />
        <input
          type="text"
          placeholder="Search faculty shifts..."
          className="flex-1 bg-transparent outline-none text-sm font-bold"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{filteredRosters.length} active</span>
      </div>

      <div className="bg-white rounded-[5rem] shadow-sm border border-slate-100 overflow-hidden">
        {filteredRosters.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="No Shifts Scheduled"
            description="The roster is empty. Schedule a faculty shift to build coverage."
            action={{ label: 'Schedule Shift', onClick: () => setShowAddModal(true) }}
          />
        ) : (
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-400 text-[10px] uppercase font-black tracking-widest border-b">
              <tr>
                <th className="px-12 py-8">Faculty Member</th>
                <th className="px-12 py-8">Department</th>
                <th className="px-12 py-8">Shift</th>
                <th className="px-12 py-8">Date</th>
                <th className="px-12 py-8 text-right">Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRosters.map((r) => {
                const member = staff.find((u) => u.id === r.userId);
                return (
                  <tr key={r.id} className="hover:bg-slate-50/50 transition-all group">
                    <td className="px-12 py-10">
                      <div className="flex items-center gap-8">
                        <img src={member?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${r.userName}`} className="h-16 w-16 rounded-[1.5rem] object-cover shadow-lg bg-slate-100" />
                        <div>
                          <p className="font-black text-xl text-slate-900">{r.userName}</p>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{member?.role || 'Staff'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-12 py-10"><span className="text-sm font-black text-slate-600 uppercase">{deptFor(r.userId)}</span></td>
                    <td className="px-12 py-10">
                      <span className={`px-6 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest ${SHIFT_STYLES[r.shift]}`}>{r.shift} Shift</span>
                    </td>
                    <td className="px-12 py-10"><span className="text-sm font-bold text-slate-700">{r.date}</span></td>
                    <td className="px-12 py-10 text-right">
                      <button className="p-4 bg-slate-50 hover:bg-slate-100 rounded-2xl transition-all">
                        <MoreHorizontal className="h-6 w-6 text-slate-400" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><Clock className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Schedule Shift</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-500" /></button>
            </div>
            <div className="p-10 space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Faculty Member</label>
                <select value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                  <option value="">Select member...</option>
                  {staff.map((u) => (<option key={u.id} value={u.id}>{u.name} — {u.role}</option>))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Shift</label>
                <select value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                  <option value="Morning">Morning</option>
                  <option value="Evening">Evening</option>
                  <option value="Night">Night</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Date</label>
                <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <button onClick={handleSchedule} className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 transition-all shadow-xl">
                Confirm Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DutyRoster;
