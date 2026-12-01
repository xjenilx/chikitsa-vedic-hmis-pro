import React, { useState, useEffect } from 'react';
import {
  Activity, Download, X, Loader2, ShieldCheck, Volume2, Video as VideoIcon,
  MapPin, Search, ExternalLink, Zap, Waves, BrainCircuit, Droplet, Target,
  Calendar, Plus, Clock, CheckCircle2, AlertCircle
} from 'lucide-react';
import { getEMR, getPatients, getAppointments, addAppointment, getUsers, generateId } from '../services/mockDatabase';
import { MedicalRecord, Patient, User as UserType, Appointment } from '../types';
import { generateTherapyVideo, speakClinicalReport, discoveryNearbyCenters } from '../services/geminiService';
import { useToast } from '../components/Toast';

interface PatientDashboardProps {
  currentUser: UserType;
  activeTab?: string;
  setActiveTab: (tab: string) => void;
}

const PatientDashboard: React.FC<PatientDashboardProps> = ({ currentUser, activeTab = 'dashboard', setActiveTab }) => {
  const { toast } = useToast();
  const [myRecords, setMyRecords] = useState<MedicalRecord[]>([]);
  const [myProfile, setMyProfile] = useState<Patient | undefined>(undefined);
  const [myAppointments, setMyAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<UserType[]>([]);
  const [restorationScore, setRestorationScore] = useState(84);
  const [orbitAngle, setOrbitAngle] = useState(0);
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookForm, setBookForm] = useState({ doctorId: '', date: '', time: '', priority: 'Routine' as Appointment['priority'] });

  const [isNarrating, setIsNarrating] = useState<string | null>(null);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [discoveryResults, setDiscoveryResults] = useState<{text: string, sources: any[]} | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const patients = getPatients();
    const profile = patients.find(p => p.id === currentUser.id) || patients.find(p => p.id === 'p1') || patients[0];
    if (profile) {
      setMyProfile(profile);
      setMyRecords(getEMR().filter(r => r.patientId === profile.id));
      setMyAppointments(getAppointments().filter(a => a.patientId === profile.id));
    }
    setDoctors(getUsers().filter(u => u.role === 'Doctor'));
    const orbitInterval = setInterval(() => setOrbitAngle(prev => (prev + 1) % 360), 30);
    return () => clearInterval(orbitInterval);
  }, [currentUser]);

  const handleNarrate = async (record: MedicalRecord) => {
    if (isNarrating) return;
    setIsNarrating(record.id);
    const summary = await speakClinicalReport(`Clinical summary for ${record.date}. Diagnosis: ${record.diagnosis}. Your integrated prescription is ${record.prescription}.`);
    if (summary) {
      summary.onended = () => setIsNarrating(null);
      summary.start();
    } else {
      setIsNarrating(null);
    }
  };

  const handleBookAppointment = () => {
    if (!bookForm.doctorId || !bookForm.date || !bookForm.time) {
      toast.error('Select a doctor, date, and time.', 'Missing details');
      return;
    }
    const doctor = doctors.find(d => d.id === bookForm.doctorId);
    addAppointment({
      id: generateId(),
      patientId: myProfile?.id || 'p1',
      patientName: myProfile?.name || currentUser.name,
      doctorId: bookForm.doctorId,
      date: bookForm.date,
      time: bookForm.time,
      status: 'Scheduled',
      priority: bookForm.priority,
    });
    setMyAppointments(getAppointments().filter(a => a.patientId === (myProfile?.id || 'p1')));
    toast.success(`Appointment booked with ${doctor?.name || 'doctor'} on ${bookForm.date}.`, 'Booked');
    setShowBookModal(false);
    setBookForm({ doctorId: '', date: '', time: '', priority: 'Routine' });
  };

  const handleExportEMR = (record: MedicalRecord) => {
    const lines = [
      `CHIKITSA VEDIC HMIS — CLINICAL RECORD EXPORT`,
      `================================================`,
      `Patient   : ${myProfile?.name || currentUser.name}`,
      `Record ID : ${record.id}`,
      `Date      : ${record.date}`,
      ``,
      `DIAGNOSIS`,
      `---------`,
      record.diagnosis,
      ``,
      `SYMPTOMS`,
      `--------`,
      record.symptoms || '—',
      ``,
      `PRESCRIPTION`,
      `------------`,
      record.prescription,
      ``,
      `CLINICAL NOTES`,
      `--------------`,
      record.notes || '—',
      ``,
      record.vitals ? [
        `VITALS`,
        `------`,
        `Blood Pressure : ${record.vitals.bp}`,
        `Heart Rate     : ${record.vitals.hr} bpm`,
        `Temperature    : ${record.vitals.temp}`,
        `SpO2           : ${record.vitals.spo2}%`,
        `Respiration    : ${record.vitals.respiration} rpm`,
      ].join('\n') : '',
      ``,
      `================================================`,
      `Exported from Chikitsa Vedic HMIS on ${new Date().toLocaleString()}`,
    ].filter(l => l !== undefined).join('\n');

    const blob = new Blob([lines], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EMR_${record.id}_${record.date}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`EMR record downloaded as EMR_${record.id}_${record.date}.txt`, 'Exported');
  };

  const handleAnimateRecovery = async () => {
    const keySelected = await (window as any).aistudio?.hasSelectedApiKey();
    if (!keySelected && (window as any).aistudio?.openSelectKey) {
      await (window as any).aistudio.openSelectKey();
    }
    
    setIsGeneratingVideo(true);
    setShowVideoModal(true);
    const prompt = `A 3D clinical visualization of cellular respiratory recovery with glowing golden Vedic energy flowing through anatomical structures, high-fidelity render.`;
    const vid = await generateTherapyVideo(prompt);
    setVideoUrl(vid);
    setIsGeneratingVideo(false);
  };

  const RestorationOrbit = () => {
    const radius = 140;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - restorationScore / 100);
    return (
      <div className="relative h-80 w-80 flex items-center justify-center">
         <div className="absolute inset-0 bg-blue-500/10 rounded-full blur-[80px] animate-pulse"></div>
         <svg className="w-full h-full transform -rotate-90">
            <circle cx="160" cy="160" r={radius} stroke="currentColor" strokeWidth="2" fill="transparent" className="text-slate-100" />
            <circle 
              cx="160" cy="160" r={radius} stroke="currentColor" strokeWidth="12" fill="transparent" 
              strokeDasharray={circumference} 
              strokeDashoffset={offset} 
              className="text-blue-600 transition-all duration-1000 ease-out" 
              strokeLinecap="round"
            />
         </svg>
         <div 
           className="absolute h-10 w-10 bg-amber-500 rounded-2xl shadow-[0_0_30px_rgba(245,158,11,0.6)] flex items-center justify-center border-4 border-white z-20" 
           style={{ transform: `rotate(${orbitAngle}deg) translate(${radius}px) rotate(-${orbitAngle}deg)` }}
         >
           <Zap className="h-4 w-4 text-white" />
         </div>
         <div className="absolute flex flex-col items-center text-center">
            <p className="text-8xl font-black text-slate-900 tracking-tighter leading-none">{restorationScore}%</p>
            <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] mt-3">Vital Sync</p>
         </div>
      </div>
    );
  };

  if (activeTab === 'appointments') {
    const APT_STATUS: Record<string, string> = {
      Scheduled: 'bg-blue-100 text-blue-700',
      Completed: 'bg-emerald-100 text-emerald-700',
      Cancelled: 'bg-slate-100 text-slate-500',
      'In-Progress': 'bg-amber-100 text-amber-700',
    };
    return (
      <div className="space-y-10 animate-fade-in pb-20">
        <div className="flex flex-col sm:flex-row justify-between items-end gap-6">
          <div>
            <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase">My Appointments</h2>
            <p className="text-slate-500 font-bold text-[10px] uppercase tracking-[0.4em] mt-3">Scheduled visits, follow-ups & virtual consultations</p>
          </div>
          <button onClick={() => setShowBookModal(true)} className="bg-blue-600 text-white px-10 py-5 rounded-[2.5rem] font-black uppercase text-xs tracking-widest shadow-2xl hover:bg-blue-700 transition-all flex items-center gap-4">
            <Plus className="h-5 w-5" /> Book Appointment
          </button>
        </div>

        {myAppointments.length === 0 ? (
          <div className="py-24 text-center bg-white rounded-[4rem] border-2 border-dashed border-slate-100">
            <Calendar className="h-16 w-16 text-slate-200 mx-auto mb-6" />
            <p className="text-slate-400 font-black uppercase text-xs tracking-widest mb-8">No appointments scheduled</p>
            <button onClick={() => setShowBookModal(true)} className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 transition-all">Book Now</button>
          </div>
        ) : (
          <div className="space-y-5">
            {myAppointments.map(a => {
              const doc = doctors.find(d => d.id === a.doctorId);
              return (
                <div key={a.id} className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6 hover:shadow-xl transition-all">
                  <div className="flex items-center gap-6">
                    <div className="h-16 w-16 bg-blue-50 rounded-[1.5rem] flex items-center justify-center text-blue-600 shadow-sm flex-shrink-0">
                      <Calendar className="h-7 w-7" />
                    </div>
                    <div>
                      <p className="font-black text-xl text-slate-900 tracking-tighter leading-none mb-1">{doc?.name || `Doctor ${a.doctorId}`}</p>
                      <p className="text-xs text-slate-500 font-bold">{doc?.specialization || doc?.department || 'General'}</p>
                      <div className="flex items-center gap-3 mt-2">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        <span className="text-xs font-bold text-slate-500">{a.date} · {a.time}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 flex-shrink-0">
                    <span className={`px-5 py-2 rounded-2xl text-[9px] font-black uppercase tracking-widest ${APT_STATUS[a.status] || 'bg-slate-100 text-slate-500'}`}>{a.status}</span>
                    <span className={`px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest ${a.priority === 'Emergency' ? 'bg-rose-100 text-rose-700' : a.priority === 'Urgent' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>{a.priority}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Book Appointment Modal */}
        {showBookModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-lg rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
              <div className="p-8 border-b border-slate-100 flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><Calendar className="h-6 w-6" /></div>
                  <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Book Appointment</h3>
                </div>
                <button onClick={() => setShowBookModal(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-400" /></button>
              </div>
              <div className="p-10 space-y-6">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Doctor / Specialist</label>
                  <select value={bookForm.doctorId} onChange={e => setBookForm(f => ({ ...f, doctorId: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                    <option value="">Select a doctor…</option>
                    {doctors.map(d => <option key={d.id} value={d.id}>{d.name}{d.specialization ? ` — ${d.specialization}` : ''}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Date</label>
                    <input type="date" value={bookForm.date} onChange={e => setBookForm(f => ({ ...f, date: e.target.value }))} min={new Date().toISOString().split('T')[0]} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Time</label>
                    <input type="time" value={bookForm.time} onChange={e => setBookForm(f => ({ ...f, time: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Priority</label>
                  <div className="grid grid-cols-3 gap-3">
                    {(['Routine', 'Urgent', 'Emergency'] as const).map(p => (
                      <button key={p} onClick={() => setBookForm(f => ({ ...f, priority: p }))} className={`py-3 rounded-2xl font-black uppercase text-[9px] tracking-widest transition-all border-2 ${bookForm.priority === p ? 'bg-slate-900 text-white border-slate-900 shadow-xl' : 'bg-slate-50 text-slate-500 border-slate-100 hover:border-slate-300'}`}>{p}</button>
                    ))}
                  </div>
                </div>
                <button onClick={handleBookAppointment} className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-700 transition-all shadow-xl">Confirm Booking</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'records') {
    return (
      <div className="space-y-10 animate-fade-in pb-20">
        <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase">Clinical Vault</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
           {myRecords.length > 0 ? myRecords.map(r => (
             <div key={r.id} className="bg-white p-12 rounded-[4rem] shadow-sm border border-slate-100 flex flex-col justify-between group hover:shadow-2xl transition-all">
                <div className="space-y-6">
                   <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest bg-blue-50 px-4 py-2 rounded-full">{r.date}</span>
                      <button 
                        onClick={() => handleNarrate(r)} 
                        className={`p-3 rounded-2xl transition-all ${isNarrating === r.id ? 'bg-blue-600 text-white animate-pulse shadow-xl shadow-blue-500/30' : 'bg-slate-50 text-slate-400 hover:text-blue-600'}`}
                      >
                         <Volume2 className="h-6 w-6" />
                      </button>
                   </div>
                   <h3 className="text-3xl font-black text-slate-800 tracking-tight leading-none">{r.diagnosis}</h3>
                   <div className="bg-slate-50 p-6 rounded-[2.5rem] border border-slate-100 shadow-inner">
                      <p className="text-slate-500 font-bold italic text-sm">"{r.prescription}"</p>
                   </div>
                </div>
                <button onClick={() => handleExportEMR(r)} className="mt-10 w-full bg-slate-900 text-white py-6 rounded-[2rem] font-black uppercase text-xs tracking-widest hover:bg-blue-600 transition-all flex items-center justify-center gap-3">
                   <Download className="h-5 w-5" /> Export EMR Registry
                </button>
             </div>
           )) : (
             <div className="col-span-full py-20 text-center bg-white rounded-[4rem] border-2 border-dashed border-slate-100">
               <p className="text-slate-400 font-black uppercase text-xs tracking-widest">No Medical Records Found</p>
             </div>
           )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-16 animate-fade-in pb-24">
      <div className="flex flex-col md:flex-row justify-between items-end gap-10">
        <div className="flex items-center gap-12">
          <div className="relative">
             <div className="absolute -inset-4 bg-gradient-to-tr from-blue-600 via-emerald-500 to-amber-500 rounded-[4.5rem] blur-2xl opacity-20 animate-pulse"></div>
             <img src={myProfile?.avatar || currentUser.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.name}`} className="h-44 w-44 rounded-[4.5rem] object-cover relative z-10 border-8 border-white shadow-2xl" alt="Profile" />
          </div>
          <div>
            <h1 className="text-8xl font-black text-slate-900 tracking-tighter uppercase leading-[0.85] mb-6">{myProfile?.name || currentUser.name}</h1>
            <div className="flex items-center gap-8">
               <div className="bg-emerald-50 text-emerald-600 px-8 py-3 rounded-[2.5rem] text-[10px] font-black uppercase tracking-widest border border-emerald-100 flex items-center gap-4 shadow-sm">
                 <ShieldCheck className="h-6 w-6" /> Identity Secure
               </div>
            </div>
          </div>
        </div>
        <div className="flex gap-6">
           <button onClick={async () => { setIsSearching(true); const res = await discoveryNearbyCenters("Integrated screenings"); setDiscoveryResults(res); setIsSearching(false); }} disabled={isSearching} className="bg-white px-10 py-8 rounded-[3.5rem] shadow-sm border border-slate-100 flex items-center gap-3 text-emerald-600 font-black text-[10px] uppercase tracking-widest hover:shadow-2xl transition-all disabled:opacity-50">
             {isSearching ? <Loader2 className="h-6 w-6 animate-spin" /> : <MapPin className="h-6 w-6" />} Discover Hubs
           </button>
           <button onClick={handleAnimateRecovery} className="bg-slate-950 text-white px-14 py-10 rounded-[4rem] shadow-2xl font-black text-[10px] uppercase tracking-[0.5em] hover:bg-blue-600 transition-all flex items-center gap-6 group">
             <VideoIcon className="h-8 w-8 text-amber-500 group-hover:rotate-12 transition-transform"/> Recovery Lab
           </button>
        </div>
      </div>

      {discoveryResults && (
        <div className="bg-emerald-50 p-12 rounded-[5rem] border border-emerald-100 animate-fade-in relative overflow-hidden shadow-2xl">
           <div className="flex items-center justify-between mb-10">
              <h3 className="font-black text-emerald-900 uppercase text-sm tracking-widest flex items-center gap-4"><MapPin className="h-8 w-8"/> Nearby Hubs</h3>
              <button onClick={() => setDiscoveryResults(null)} className="p-4 hover:bg-emerald-100 rounded-full transition-all text-emerald-400"><X className="h-8 w-8"/></button>
           </div>
           <p className="text-emerald-800 font-bold text-xl leading-relaxed mb-10 max-w-5xl">{discoveryResults.text}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
         <div className="lg:col-span-5 bg-white rounded-[7rem] p-16 shadow-sm border border-slate-100 flex flex-col items-center justify-center space-y-16 min-h-[650px] relative overflow-hidden group">
            <RestorationOrbit />
            <div className="grid grid-cols-2 gap-12 w-full pt-16 border-t border-slate-50 relative z-10 text-center">
               <div><p className="text-6xl font-black text-slate-900 tracking-tighter">72</p><p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-3">BPM Pulse</p></div>
               <div><p className="text-6xl font-black text-slate-900 tracking-tighter">99<span className="text-2xl text-blue-500">%</span></p><p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-3">SPO2 Registry</p></div>
            </div>
         </div>

         <div className="lg:col-span-7 space-y-12">
            <div className="bg-slate-950 rounded-[7rem] p-16 text-white relative overflow-hidden flex flex-col justify-between min-h-[500px] shadow-2xl group border-8 border-slate-900">
               <div className="absolute top-0 right-0 p-16 opacity-10 pointer-events-none group-hover:rotate-12 transition-transform duration-1000"><Waves className="h-[600px] w-[600px] text-blue-400" /></div>
               <div>
                  <h3 className="text-7xl font-black mb-10 tracking-tighter uppercase text-blue-400">Restoration Pulse</h3>
                  <p className="text-slate-400 text-3xl font-medium max-w-2xl leading-relaxed">System telemetry confirms your status is within the <span className="text-white font-black italic">Emerald Threshold</span>. Cellular regeneration is active.</p>
               </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
               <div className="bg-amber-50 border-4 border-amber-100 p-16 rounded-[6rem] group hover:shadow-2xl transition-all cursor-pointer relative overflow-hidden">
                  <div className="p-10 bg-white rounded-[3rem] w-fit shadow-xl mb-12 text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-all"><Droplet className="h-12 w-12" /></div>
                  <h4 className="text-5xl font-black text-amber-900 mb-6 tracking-tighter">Vedic Markers</h4>
                  <p className="text-amber-700 font-medium text-xl leading-relaxed">Integrated Dosha mapping reveals stable Kapha harmony.</p>
               </div>
               <div className="bg-blue-50 border-4 border-blue-100 p-16 rounded-[6rem] group hover:shadow-2xl transition-all cursor-pointer relative overflow-hidden">
                  <div className="p-10 bg-white rounded-[3rem] w-fit shadow-xl mb-12 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all"><BrainCircuit className="h-12 w-12" /></div>
                  <h4 className="text-5xl font-black text-blue-900 mb-6 tracking-tighter">Neural Sync</h4>
                  <p className="text-blue-700 font-medium text-xl leading-relaxed">Cognitive baseline indicates high neurological stability.</p>
               </div>
            </div>
         </div>
      </div>

      {showVideoModal && (
        <div className="fixed inset-0 bg-slate-900/95 z-[200] flex items-center justify-center p-8 backdrop-blur-3xl">
           <div className="bg-white w-full max-w-4xl rounded-[6rem] overflow-hidden shadow-2xl animate-fade-in flex flex-col">
              <div className="p-10 border-b bg-slate-50 flex justify-between items-center">
                 <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase">Recovery Visualization</h2>
                 <button onClick={() => setShowVideoModal(false)} className="p-4 hover:bg-slate-200 rounded-full transition-all text-slate-400"><X className="h-8 w-8" /></button>
              </div>
              <div className="p-16 flex flex-col items-center justify-center min-h-[500px]">
                 {isGeneratingVideo ? (
                    <div className="text-center space-y-12">
                       <Loader2 className="h-24 w-24 animate-spin text-blue-600 mx-auto" />
                       <p className="text-4xl font-black text-slate-900 tracking-tighter">Synthesizing Recovery Node...</p>
                    </div>
                 ) : videoUrl ? (
                    <div className="w-full space-y-10 animate-fade-in text-center">
                       <video src={videoUrl} controls className="w-full rounded-[3.5rem] shadow-2xl border-4 border-slate-50" autoPlay loop muted />
                    </div>
                 ) : (
                    <p className="text-slate-400 font-black">Waiting for synthesis trigger...</p>
                 )}
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default PatientDashboard;