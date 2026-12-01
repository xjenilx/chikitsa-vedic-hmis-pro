import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar, Clock, User, Plus, X, AlertCircle } from 'lucide-react';
import { getAppointments, addAppointment, updateAppointment, getPatients, getUsers, generateId, addNotification } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { Appointment, Patient, User as UserType, Role } from '../types';

const HOURS = Array.from({ length: 11 }, (_, i) => i + 8); // 8 AM – 6 PM

const STATUS_COLOR: Record<Appointment['status'], string> = {
  Scheduled: 'bg-blue-100 text-blue-700 border-blue-200',
  Completed: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-slate-100 text-slate-500 border-slate-200',
  'In-Progress': 'bg-amber-100 text-amber-700 border-amber-200',
};

const PRIORITY_COLOR: Record<Appointment['priority'], string> = {
  Routine: 'border-l-blue-400',
  Urgent: 'border-l-amber-400',
  Emergency: 'border-l-rose-500',
};

const AppointmentCalendar: React.FC = () => {
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<UserType[]>([]);
  const [weekOffset, setWeekOffset] = useState(0); // 0 = current week
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ patientId: '', doctorId: '', date: '', time: '09:00 AM', priority: 'Routine' as Appointment['priority'] });

  useEffect(() => {
    const refresh = () => { setAppointments(getAppointments()); setPatients(getPatients()); setDoctors(getUsers().filter(u => u.role === Role.DOCTOR)); };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('chikitsa-update', refresh); };
  }, []);

  // Compute the 7 days of the displayed week
  const weekDays = useMemo(() => {
    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - today.getDay() + 1 + weekOffset * 7); // Mon
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [weekOffset]);

  const aptsForDay = (date: Date) => {
    const iso = date.toISOString().split('T')[0];
    return appointments.filter(a => a.date === iso);
  };

  const handleBook = () => {
    if (!form.patientId || !form.doctorId || !form.date || !form.time) {
      toast.error('All fields are required.', 'Missing details'); return;
    }
    const p = patients.find(x => x.id === form.patientId);
    const d = doctors.find(x => x.id === form.doctorId);
    if (!p || !d) return;
    // Conflict check
    const conflict = appointments.find(a => a.doctorId === form.doctorId && a.date === form.date && a.time === form.time && a.status === 'Scheduled');
    if (conflict) { toast.error(`${d.name} already has an appointment at ${form.time} on ${form.date}.`, 'Time conflict'); return; }
    addAppointment({ id: generateId(), patientId: p.id, patientName: p.name, doctorId: d.id, date: form.date, time: form.time, status: 'Scheduled', priority: form.priority });
    addNotification({ title: 'Appointment Booked', message: `${p.name} with ${d.name} on ${form.date} at ${form.time}.`, timestamp: 'Just now', read: false, type: 'info' });
    toast.success(`Appointment booked for ${p.name}.`, 'Scheduled');
    setShowModal(false);
    setForm({ patientId: '', doctorId: '', date: '', time: '09:00 AM', priority: 'Routine' });
  };

  const cycleStatus = (apt: Appointment) => {
    const cycle: Record<Appointment['status'], Appointment['status']> = { Scheduled: 'In-Progress', 'In-Progress': 'Completed', Completed: 'Completed', Cancelled: 'Cancelled' };
    updateAppointment(apt.id, { status: cycle[apt.status] });
    toast.info(`${apt.patientName} → ${cycle[apt.status]}`, 'Status updated');
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const totalWeek = weekDays.reduce((s, d) => s + aptsForDay(d).length, 0);

  return (
    <div className="space-y-8 animate-fade-in pb-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-end gap-6">
        <div>
          <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">Appointment Calendar</h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4 flex items-center gap-3">
            <Calendar className="h-4 w-4 text-blue-500" /> Weekly View • Conflict Detection • Status Tracking
          </p>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={() => setWeekOffset(w => w - 1)} className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all"><ChevronLeft className="h-5 w-5 text-slate-500" /></button>
          <button onClick={() => setWeekOffset(0)} className="px-6 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-blue-600 transition-all">Today</button>
          <button onClick={() => setWeekOffset(w => w + 1)} className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all"><ChevronRight className="h-5 w-5 text-slate-500" /></button>
          <button onClick={() => setShowModal(true)} className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl hover:bg-blue-700 transition-all flex items-center gap-3">
            <Plus className="h-5 w-5" /> Book
          </button>
        </div>
      </div>

      {/* Week label + count */}
      <div className="flex items-center gap-4">
        <span className="font-black text-2xl text-slate-900 tracking-tighter">
          {weekDays[0].toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – {weekDays[6].toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
        </span>
        {totalWeek > 0 && <span className="px-4 py-1.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-black uppercase tracking-widest">{totalWeek} appointments</span>}
      </div>

      {/* Calendar Grid */}
      <div className="bg-white rounded-[3rem] shadow-sm border border-slate-100 overflow-hidden">
        {/* Day headers */}
        <div className="grid grid-cols-7 border-b border-slate-100">
          {weekDays.map((day, i) => {
            const isToday = day.toISOString().split('T')[0] === todayStr;
            const count = aptsForDay(day).length;
            return (
              <div key={i} className={`p-4 text-center border-r border-slate-50 last:border-r-0 ${isToday ? 'bg-blue-600 text-white' : 'bg-slate-50'}`}>
                <p className={`text-[10px] font-black uppercase tracking-widest ${isToday ? 'text-blue-100' : 'text-slate-400'}`}>{day.toLocaleDateString('en-IN', { weekday: 'short' })}</p>
                <p className={`text-2xl font-black mt-1 ${isToday ? 'text-white' : 'text-slate-900'}`}>{day.getDate()}</p>
                {count > 0 && <div className={`mx-auto mt-1.5 h-5 w-5 rounded-full flex items-center justify-center text-[9px] font-black ${isToday ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700'}`}>{count}</div>}
              </div>
            );
          })}
        </div>
        {/* Day columns */}
        <div className="grid grid-cols-7 min-h-[400px]">
          {weekDays.map((day, di) => {
            const dayApts = aptsForDay(day);
            const isToday = day.toISOString().split('T')[0] === todayStr;
            return (
              <div key={di} className={`border-r border-slate-50 last:border-r-0 p-3 space-y-2.5 ${isToday ? 'bg-blue-50/30' : ''}`}>
                {dayApts.length === 0
                  ? <div className="h-full flex items-center justify-center"><p className="text-slate-200 text-[9px] font-black uppercase rotate-90 tracking-widest">Free</p></div>
                  : dayApts.map(a => {
                    const doc = doctors.find(d => d.id === a.doctorId);
                    return (
                      <button key={a.id} onClick={() => cycleStatus(a)} title={`Click to advance status: ${a.status}`} className={`w-full text-left p-3 rounded-2xl border-l-4 text-[9px] font-bold leading-snug transition-all hover:shadow-md ${STATUS_COLOR[a.status]} ${PRIORITY_COLOR[a.priority]}`}>
                        <p className="font-black truncate">{a.patientName}</p>
                        <p className="opacity-70 truncate">{a.time}</p>
                        {doc && <p className="opacity-60 truncate">{doc.name}</p>}
                      </button>
                    );
                  })
                }
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-[10px] font-black uppercase tracking-widest">
        {Object.entries(STATUS_COLOR).map(([s, c]) => (
          <div key={s} className={`px-4 py-2 rounded-full border ${c}`}>{s}</div>
        ))}
        <span className="text-slate-400 self-center">Click appointment to advance status</span>
      </div>

      {/* Book Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><Calendar className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Book Appointment</h3>
              </div>
              <button onClick={() => setShowModal(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="p-10 space-y-5">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Patient</label>
                <select value={form.patientId} onChange={e => setForm(f => ({ ...f, patientId: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                  <option value="">Select…</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Doctor</label>
                <select value={form.doctorId} onChange={e => setForm(f => ({ ...f, doctorId: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                  <option value="">Select…</option>
                  {doctors.map(d => <option key={d.id} value={d.id}>{d.name}{d.specialization ? ` — ${d.specialization}` : ''}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Date</label>
                  <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} min={todayStr} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Time</label>
                  <select value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                    {['08:00 AM','08:30 AM','09:00 AM','09:30 AM','10:00 AM','10:30 AM','11:00 AM','11:30 AM','12:00 PM','12:30 PM','02:00 PM','02:30 PM','03:00 PM','03:30 PM','04:00 PM','04:30 PM','05:00 PM','05:30 PM'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Priority</label>
                <div className="grid grid-cols-3 gap-3">
                  {(['Routine', 'Urgent', 'Emergency'] as const).map(p => (
                    <button key={p} onClick={() => setForm(f => ({ ...f, priority: p }))} className={`py-3 rounded-2xl font-black uppercase text-[9px] tracking-widest transition-all border-2 ${form.priority === p ? 'bg-slate-900 text-white border-slate-900 shadow' : 'bg-slate-50 text-slate-500 border-slate-100 hover:border-slate-300'}`}>{p}</button>
                  ))}
                </div>
              </div>
              <button onClick={handleBook} className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-700 transition-all shadow-xl">Confirm Booking</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentCalendar;
