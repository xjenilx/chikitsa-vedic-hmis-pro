import React, { useState, useEffect } from 'react';
import {
  Activity, Download, X, Loader2, ShieldCheck, Volume2,
  Calendar, Plus, Clock, CheckCircle2, AlertCircle,
  Phone, User, FileText, Stethoscope, Pill, ChevronRight,
  MapPin, Heart, Info
} from 'lucide-react';
import {
  getEMR, getPatients, getAppointments, addAppointment,
  getUsers, generateId, cancelAppointment, rescheduleAppointment
} from '../services/mockDatabase';
import { MedicalRecord, Patient, User as UserType, Appointment, Role } from '../types';
import { speakClinicalReport } from '../services/geminiService';
import { useToast } from '../components/Toast';

interface PatientDashboardProps {
  currentUser: UserType;
  activeTab?: string;
  setActiveTab: (tab: string) => void;
}

const STATUS_BADGE: Record<string, string> = {
  Scheduled: 'bg-blue-100 text-blue-700',
  Completed: 'bg-emerald-100 text-emerald-700',
  Cancelled: 'bg-gray-100 text-gray-500',
  'In-Progress': 'bg-amber-100 text-amber-700',
};

const PRIORITY_BADGE: Record<string, string> = {
  Routine: 'bg-gray-100 text-gray-600',
  Urgent: 'bg-amber-100 text-amber-700',
  Emergency: 'bg-red-100 text-red-700',
};

const inputCls = 'w-full px-3 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all';

const PatientDashboard: React.FC<PatientDashboardProps> = ({ currentUser, activeTab = 'dashboard', setActiveTab }) => {
  const { toast } = useToast();
  const [myRecords, setMyRecords] = useState<MedicalRecord[]>([]);
  const [myProfile, setMyProfile] = useState<Patient | undefined>(undefined);
  const [myAppointments, setMyAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<UserType[]>([]);
  const [isNarrating, setIsNarrating] = useState<string | null>(null);
  const [showBookModal, setShowBookModal] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState<Appointment | null>(null);
  const [bookForm, setBookForm] = useState({ doctorId: '', date: '', time: '09:00 AM', priority: 'Routine' as Appointment['priority'] });
  const [rescheduleForm, setRescheduleForm] = useState({ date: '', time: '09:00 AM' });

  useEffect(() => {
    const refresh = () => {
      const patients = getPatients();
      const profile = patients.find(p => p.id === currentUser.id) || patients.find(p => p.id === 'p1') || patients[0];
      if (profile) {
        setMyProfile(profile);
        setMyRecords(getEMR().filter(r => r.patientId === profile.id));
        setMyAppointments(getAppointments().filter(a => a.patientId === profile.id));
      }
      setDoctors(getUsers().filter(u => u.role === Role.DOCTOR));
    };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('chikitsa-update', refresh); };
  }, [currentUser]);

  const handleNarrate = async (record: MedicalRecord) => {
    if (isNarrating) return;
    setIsNarrating(record.id);
    try {
      const src = await speakClinicalReport(`Clinical summary for ${record.date}. Diagnosis: ${record.diagnosis}. Prescription: ${record.prescription}.`);
      if (src) {
        src.onended = () => setIsNarrating(null);
        src.start();
      } else { setIsNarrating(null); }
    } catch { setIsNarrating(null); }
  };

  const handleExportEMR = (record: MedicalRecord) => {
    const lines = [
      `CHIKITSA — CLINICAL RECORD EXPORT`,
      `=====================================`,
      `Patient   : ${myProfile?.name || currentUser.name}`,
      `Record ID : ${record.id}`,
      `Date      : ${record.date}`,
      ``,
      `DIAGNOSIS`,
      record.diagnosis,
      ``,
      `SYMPTOMS`,
      record.symptoms || '—',
      ``,
      `PRESCRIPTION`,
      record.prescription,
      ``,
      `CLINICAL NOTES`,
      record.notes || '—',
      ``,
      `=====================================`,
      `Exported from Chikitsa on ${new Date().toLocaleString()}`,
    ].join('\n');
    const blob = new Blob([lines], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EMR_${record.id}_${record.date}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Record downloaded.', 'Exported');
  };

  const handleBookAppointment = () => {
    if (!bookForm.doctorId || !bookForm.date || !bookForm.time) { toast.error('Select a doctor, date, and time.', 'Missing details'); return; }
    const doctor = doctors.find(d => d.id === bookForm.doctorId);
    addAppointment({ id: generateId(), patientId: myProfile?.id || 'p1', patientName: myProfile?.name || currentUser.name, doctorId: bookForm.doctorId, date: bookForm.date, time: bookForm.time, status: 'Scheduled', priority: bookForm.priority });
    toast.success(`Appointment booked with ${doctor?.name || 'doctor'} on ${bookForm.date}.`, 'Booked');
    setShowBookModal(false);
    setBookForm({ doctorId: '', date: '', time: '09:00 AM', priority: 'Routine' });
    setMyAppointments(getAppointments().filter(a => a.patientId === (myProfile?.id || 'p1')));
  };

  const handleCancel = (apt: Appointment) => {
    if (!window.confirm(`Cancel appointment with ${doctors.find(d => d.id === apt.doctorId)?.name || 'doctor'} on ${apt.date}?`)) return;
    cancelAppointment(apt.id);
    toast.success('Appointment cancelled.', 'Cancelled');
    setMyAppointments(getAppointments().filter(a => a.patientId === (myProfile?.id || 'p1')));
  };

  const handleReschedule = () => {
    if (!showRescheduleModal) return;
    if (!rescheduleForm.date || !rescheduleForm.time) { toast.error('Select a new date and time.', 'Missing'); return; }
    rescheduleAppointment(showRescheduleModal.id, rescheduleForm.date, rescheduleForm.time);
    toast.success(`Rescheduled to ${rescheduleForm.date} at ${rescheduleForm.time}.`, 'Rescheduled');
    setShowRescheduleModal(null);
    setRescheduleForm({ date: '', time: '09:00 AM' });
    setMyAppointments(getAppointments().filter(a => a.patientId === (myProfile?.id || 'p1')));
  };

  /* ── Health Overview tab (dashboard) ── */
  if (activeTab === 'dashboard') {
    const upcoming = myAppointments.filter(a => a.status === 'Scheduled').length;
    const totalRecords = myRecords.length;
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Health Overview</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Welcome back, {myProfile?.name || currentUser.name}</p>
        </div>

        {/* Profile card */}
        {myProfile && (
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-5">
            <div className="flex items-start gap-5">
              <img src={myProfile.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(myProfile.name)}&background=1d4ed8&color=fff`} className="w-16 h-16 rounded-full object-cover ring-4 ring-gray-100 dark:ring-gray-700 flex-shrink-0" alt={myProfile.name} />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">{myProfile.name}</h2>
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      <span className="text-sm text-gray-500">{myProfile.age} years · {myProfile.gender}</span>
                      <span className="text-xs bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 px-2 py-0.5 rounded font-semibold">{myProfile.bloodGroup}</span>
                      <span className={`text-xs px-2 py-0.5 rounded font-medium ${myProfile.type === 'IPD' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>{myProfile.type}</span>
                      <span className={`text-xs px-2 py-0.5 rounded font-medium ${myProfile.insuranceStatus === 'Verified' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{myProfile.insuranceStatus} Insurance</span>
                    </div>
                  </div>
                  <button onClick={() => setActiveTab('appointments')} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm flex-shrink-0">
                    <Plus className="h-4 w-4" /> Book Appointment
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-gray-400 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Contact</p>
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{myProfile.contact}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-gray-400 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Address</p>
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{myProfile.address || '—'}</p>
                    </div>
                  </div>
                  {myProfile.emergencyContact && (
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-red-600 dark:text-red-400">Emergency Contact</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{myProfile.emergencyContact}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* KPIs */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 flex items-center gap-4">
            <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center"><Calendar className="h-4 w-4 text-blue-600" /></div>
            <div><p className="text-xs text-gray-500">Upcoming</p><p className="text-xl font-bold text-gray-900 dark:text-white">{upcoming}</p></div>
          </div>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 flex items-center gap-4">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center"><FileText className="h-4 w-4 text-indigo-600" /></div>
            <div><p className="text-xs text-gray-500">Medical Records</p><p className="text-xl font-bold text-gray-900 dark:text-white">{totalRecords}</p></div>
          </div>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 flex items-center gap-4">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center"><ShieldCheck className="h-4 w-4 text-emerald-600" /></div>
            <div><p className="text-xs text-gray-500">Insurance</p><p className="text-sm font-bold text-gray-900 dark:text-white">{myProfile?.insuranceStatus || '—'}</p></div>
          </div>
        </div>

        {/* Recent appointments */}
        {myAppointments.filter(a => a.status === 'Scheduled').length > 0 && (
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Upcoming Appointments</h3>
              <button onClick={() => setActiveTab('appointments')} className="text-xs text-blue-600 hover:text-blue-700 font-medium">View all →</button>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {myAppointments.filter(a => a.status === 'Scheduled').slice(0, 3).map(a => {
                const doc = doctors.find(d => d.id === a.doctorId);
                return (
                  <div key={a.id} className="flex items-center justify-between px-5 py-4">
                    <div className="flex items-center gap-4">
                      <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center"><Calendar className="h-4 w-4 text-blue-600" /></div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">{doc?.name || 'Doctor'}</p>
                        <p className="text-xs text-gray-500">{doc?.specialization || doc?.department || 'General'} · {a.date} at {a.time}</p>
                      </div>
                    </div>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${PRIORITY_BADGE[a.priority]}`}>{a.priority}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ── Appointments tab ── */
  if (activeTab === 'appointments') {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">My Appointments</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Book, cancel, or reschedule your appointments</p>
          </div>
          <button onClick={() => setShowBookModal(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">
            <Plus className="h-4 w-4" /> Book Appointment
          </button>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
          {myAppointments.length === 0 ? (
            <div className="py-16 text-center">
              <Calendar className="h-10 w-10 text-gray-200 dark:text-gray-700 mx-auto mb-3" />
              <p className="text-sm text-gray-400">No appointments yet</p>
              <button onClick={() => setShowBookModal(true)} className="mt-3 text-sm text-blue-600 hover:text-blue-700 font-medium">Book your first appointment →</button>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>{['Doctor', 'Date & Time', 'Priority', 'Status', 'Actions'].map(h => <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {myAppointments.map(a => {
                  const doc = doctors.find(d => d.id === a.doctorId);
                  return (
                    <tr key={a.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="px-5 py-4">
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">{doc?.name || 'Doctor'}</p>
                          <p className="text-xs text-gray-400">{doc?.specialization || doc?.department || 'General'}</p>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-900 dark:text-white">{a.date}</p>
                        <p className="text-xs text-gray-400 flex items-center gap-1"><Clock className="h-3 w-3" />{a.time}</p>
                      </td>
                      <td className="px-5 py-4"><span className={`text-xs font-medium px-2 py-0.5 rounded-full ${PRIORITY_BADGE[a.priority]}`}>{a.priority}</span></td>
                      <td className="px-5 py-4"><span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_BADGE[a.status]}`}>{a.status}</span></td>
                      <td className="px-5 py-4">
                        {a.status === 'Scheduled' && (
                          <div className="flex gap-2">
                            <button onClick={() => { setShowRescheduleModal(a); setRescheduleForm({ date: a.date, time: a.time }); }} className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline">Reschedule</button>
                            <span className="text-gray-200">|</span>
                            <button onClick={() => handleCancel(a)} className="text-xs font-medium text-red-500 hover:text-red-600 hover:underline">Cancel</button>
                          </div>
                        )}
                        {a.status !== 'Scheduled' && <span className="text-xs text-gray-300">—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Book Modal */}
        {showBookModal && (
          <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4" onClick={() => setShowBookModal(false)}>
            <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-xl shadow-xl border border-gray-200 dark:border-gray-800 overflow-hidden" onClick={e => e.stopPropagation()}>
              <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Book Appointment</h3>
                <button onClick={() => setShowBookModal(false)} className="p-1.5 rounded text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"><X className="h-4 w-4" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Doctor / Specialist</label>
                  <select value={bookForm.doctorId} onChange={e => setBookForm(f => ({ ...f, doctorId: e.target.value }))} className={inputCls}>
                    <option value="">Select a doctor…</option>
                    {doctors.map(d => <option key={d.id} value={d.id}>{d.name}{d.specialization ? ` — ${d.specialization}` : d.department ? ` — ${d.department}` : ''}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Date</label>
                    <input type="date" value={bookForm.date} onChange={e => setBookForm(f => ({ ...f, date: e.target.value }))} min={new Date().toISOString().split('T')[0]} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Time Slot</label>
                    <select value={bookForm.time} onChange={e => setBookForm(f => ({ ...f, time: e.target.value }))} className={inputCls}>
                      {['09:00 AM','09:30 AM','10:00 AM','10:30 AM','11:00 AM','11:30 AM','12:00 PM','02:00 PM','02:30 PM','03:00 PM','03:30 PM','04:00 PM','04:30 PM','05:00 PM'].map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Priority</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Routine','Urgent','Emergency'] as const).map(p => (
                      <button key={p} type="button" onClick={() => setBookForm(f => ({ ...f, priority: p }))} className={`py-2 rounded-md text-xs font-semibold border-2 transition-all ${bookForm.priority === p ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-gray-300'}`}>{p}</button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-3 pt-1">
                  <button onClick={() => setShowBookModal(false)} className="flex-1 px-4 py-2 text-sm font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                  <button onClick={handleBookAppointment} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">Confirm Booking</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Reschedule Modal */}
        {showRescheduleModal && (
          <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4" onClick={() => setShowRescheduleModal(null)}>
            <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-xl shadow-xl border border-gray-200 dark:border-gray-800 overflow-hidden" onClick={e => e.stopPropagation()}>
              <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Reschedule Appointment</h3>
                <button onClick={() => setShowRescheduleModal(null)} className="p-1.5 rounded text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"><X className="h-4 w-4" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 text-xs text-blue-700 dark:text-blue-300">
                  Current: {showRescheduleModal.date} at {showRescheduleModal.time}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">New Date</label>
                    <input type="date" value={rescheduleForm.date} onChange={e => setRescheduleForm(f => ({ ...f, date: e.target.value }))} min={new Date().toISOString().split('T')[0]} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">New Time</label>
                    <select value={rescheduleForm.time} onChange={e => setRescheduleForm(f => ({ ...f, time: e.target.value }))} className={inputCls}>
                      {['09:00 AM','09:30 AM','10:00 AM','10:30 AM','11:00 AM','11:30 AM','12:00 PM','02:00 PM','02:30 PM','03:00 PM','03:30 PM','04:00 PM','04:30 PM','05:00 PM'].map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 pt-1">
                  <button onClick={() => setShowRescheduleModal(null)} className="flex-1 px-4 py-2 text-sm font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                  <button onClick={handleReschedule} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">Reschedule</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ── Medical Records tab ── */
  if (activeTab === 'records') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Medical Records</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Your complete clinical history</p>
        </div>

        {myRecords.length === 0 ? (
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg py-16 text-center">
            <FileText className="h-10 w-10 text-gray-200 dark:text-gray-700 mx-auto mb-3" />
            <p className="text-sm text-gray-400">No medical records found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {myRecords.map(r => (
              <div key={r.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
                {/* Record header */}
                <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gray-50 dark:bg-gray-800/50">
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-indigo-600" />
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">{r.diagnosis}</p>
                      <p className="text-xs text-gray-400">{r.date}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleNarrate(r)} disabled={!!isNarrating} className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${isNarrating === r.id ? 'bg-indigo-100 text-indigo-700 animate-pulse' : 'border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
                      <Volume2 className="h-3.5 w-3.5" /> {isNarrating === r.id ? 'Playing…' : 'Narrate'}
                    </button>
                    <button onClick={() => handleExportEMR(r)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition-all">
                      <Download className="h-3.5 w-3.5" /> Download
                    </button>
                  </div>
                </div>
                {/* Record details */}
                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {r.symptoms && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Symptoms</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">{r.symptoms}</p>
                    </div>
                  )}
                  {r.prescription && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 flex items-center gap-1"><Pill className="h-3 w-3" /> Prescription</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300 italic">"{r.prescription}"</p>
                    </div>
                  )}
                  {r.notes && (
                    <div className="sm:col-span-2">
                      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Clinical Notes</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">{r.notes}</p>
                    </div>
                  )}
                  {r.vitals && (
                    <div className="sm:col-span-2">
                      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Vitals</p>
                      <div className="grid grid-cols-5 gap-2">
                        {[
                          { label: 'BP', value: r.vitals.bp },
                          { label: 'HR', value: `${r.vitals.hr} bpm` },
                          { label: 'Temp', value: r.vitals.temp },
                          { label: 'SpO2', value: `${r.vitals.spo2}%` },
                          { label: 'RR', value: `${r.vitals.respiration}/min` },
                        ].map(v => (
                          <div key={v.label} className="bg-gray-50 dark:bg-gray-800 rounded p-2 text-center">
                            <p className="text-xs text-gray-400">{v.label}</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{v.value}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
};

export default PatientDashboard;
