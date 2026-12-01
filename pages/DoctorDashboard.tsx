
import React, { useState, useEffect } from 'react';
import { 
  Activity, Heart, Thermometer, Droplet, Brain, Zap, ShieldCheck, 
  Loader2, Search, Sparkles, ChevronRight, Video, 
  Mic, Clock, AlertTriangle, CheckCircle2, History, Share2, ClipboardList, Volume2, ShieldAlert,
  FileDown, Microscope, Stethoscope, Camera, Siren, ScanLine, BrainCircuit, Waves, Target
} from 'lucide-react';
import {
  getAppointments, getPatients, getEMR, addMedicalRecord, generateId, addNotification
} from '../services/mockDatabase';
import { Appointment, MedicalRecord, Patient } from '../types';
import { predictHealthRisk, mapClinicalToVedic, checkDrugInteractions, analyzeRadiologyScan } from '../services/geminiService';
import { useToast } from '../components/Toast';

const DoctorDashboard: React.FC<{ view: 'appointments' | 'emr', readOnly?: boolean }> = ({ view, readOnly = false }) => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patientsList, setPatientsList] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [riskAssessment, setRiskAssessment] = useState<{score: number, reason: string, interventions: string[]} | null>(null);
  const [vedicInsight, setVedicInsight] = useState<any>(null);
  const [safetyCheck, setSafetyCheck] = useState<any>(null);
  const [visionAnalysis, setVisionAnalysis] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [diagnosis, setDiagnosis] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    const refresh = () => {
      setAppointments(getAppointments());
      setPatientsList(getPatients());
    };
    refresh();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  const loadPatientConsole = async (p: Patient) => {
    setSelectedPatientId(p.id);
    setIsAnalyzing(true);
    const history = getEMR().filter(r => r.patientId === p.id);
    const [risk, vedic, safety] = await Promise.all([
      predictHealthRisk(history, p),
      mapClinicalToVedic("Post-surgical cardiac stability", { bp: '118/74', hr: 68 }),
      checkDrugInteractions(["Arjunarishta", "Aspirin"], ["Post-MI Recovery"])
    ]);
    setRiskAssessment(risk);
    setVedicInsight(vedic);
    setSafetyCheck(safety);
    setIsAnalyzing(false);
  };

  const handleFinalize = () => {
    if (!patient) {
      toast.error('Select a patient from the registry first.', 'No patient selected');
      return;
    }
    if (!diagnosis.trim()) {
      toast.error('Enter a primary diagnosis before finalizing.', 'Diagnosis required');
      return;
    }
    addMedicalRecord({
      id: generateId(),
      patientId: patient.id,
      doctorId: 'd1',
      date: new Date().toISOString().slice(0, 10),
      diagnosis: diagnosis.trim(),
      symptoms: riskAssessment?.reason || '',
      prescription: '',
      notes: clinicalNotes.trim(),
    });
    toast.success('Encounter finalized and synced to the universal registry.', 'Record saved');
    addNotification({ title: 'Encounter Finalized', message: `New EMR entry saved for ${patient.name}: ${diagnosis.trim()}.`, timestamp: 'Just now', read: false, type: 'success' });
    setDiagnosis('');
    setClinicalNotes('');
  };

  const patient = patientsList.find(p => p.id === selectedPatientId);

  if (view === 'appointments') {
    return (
      <div className="space-y-12 animate-fade-in pb-20">
        <h2 className="text-7xl font-black text-slate-900 tracking-tighter uppercase leading-none">Clinical Queue</h2>
        <div className="grid gap-10">
          {appointments.length > 0 ? appointments.map((apt) => (
             <div key={apt.id} className="bg-white p-12 rounded-[5rem] border border-slate-100 flex items-center justify-between group hover:shadow-2xl transition-all border-l-[30px] border-l-blue-600 shadow-sm">
               <div className="flex items-center gap-16">
                 <div className="h-32 w-32 bg-blue-50 rounded-[3.5rem] flex items-center justify-center text-blue-600 font-black text-4xl shadow-inner border border-blue-100/50">{apt.time.split(' ')[0]}</div>
                 <div>
                    <h3 className="text-5xl font-black text-slate-800 tracking-tighter leading-none mb-3">{apt.patientName}</h3>
                    <div className="flex items-center gap-4">
                       <span className={`px-4 py-1.5 rounded-2xl text-[10px] font-black uppercase tracking-widest ${apt.priority === 'Urgent' ? 'bg-rose-100 text-rose-600' : 'bg-slate-100 text-slate-400'}`}>{apt.priority} Registry</span>
                       <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Appointment Node #{apt.id.toUpperCase()}</p>
                    </div>
                 </div>
               </div>
               <button onClick={() => loadPatientConsole(patientsList.find(p => p.id === apt.patientId)!)} className="bg-slate-900 text-white px-16 py-8 rounded-[3.5rem] font-black uppercase text-xs tracking-[0.3em] hover:bg-blue-600 transition-all flex items-center gap-4 shadow-2xl shadow-slate-900/20 active:scale-95">Open Console <ChevronRight className="h-6 w-6"/></button>
             </div>
          )) : (
             <div className="p-32 text-center bg-white rounded-[6rem] border-2 border-dashed border-slate-200">
                <div className="p-12 bg-slate-50 rounded-[4rem] inline-block mb-10 text-slate-200 shadow-inner"><ClipboardList className="h-20 w-20" /></div>
                <p className="text-slate-300 font-black uppercase text-xs tracking-[0.5em]">Clinical Queue Dormant • Pulling New Registry Nodes</p>
             </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pb-24">
      <div className="lg:col-span-8 space-y-12">
        {patient ? (
          <div className="bg-white rounded-[6rem] p-16 shadow-sm border border-slate-100 relative overflow-hidden transition-all duration-1000">
            <div className="flex justify-between items-start mb-20">
              <div>
                <h2 className="text-7xl font-black text-slate-900 tracking-tighter mb-6 leading-none">{patient.name}</h2>
                <div className="flex items-center gap-6">
                  <span className="bg-blue-50 text-blue-600 px-6 py-3 rounded-[1.8rem] text-[10px] font-black uppercase tracking-widest border border-blue-100 shadow-sm">{patient.age}Y • {patient.gender.toUpperCase()} • {patient.bloodGroup}</span>
                  <div className="flex items-center gap-3"><div className="h-3 w-3 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Institutional Identity Verified</p></div>
                </div>
              </div>
              {isAnalyzing && (
                <div className="px-10 py-6 bg-slate-900 text-white rounded-[3rem] flex items-center gap-5 shadow-2xl animate-pulse">
                   <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
                   <span className="text-[10px] font-black uppercase tracking-[0.3em]">AI Synthesis Active</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-20">
               <div className="bg-slate-950 p-12 rounded-[5rem] text-white relative overflow-hidden group min-h-[350px] flex flex-col justify-between shadow-2xl">
                  <div className="absolute top-0 right-0 p-10 opacity-10 pointer-events-none group-hover:rotate-12 transition-transform duration-1000"><Zap className="h-80 w-80 text-amber-500" /></div>
                  <h4 className="text-amber-500 font-black uppercase text-[10px] tracking-[0.4em] mb-12 flex items-center gap-4"><Sparkles className="h-6 w-6"/> Vedic Precision Insight</h4>
                  <div className="relative z-10">
                     <p className="text-slate-300 font-medium text-xl leading-relaxed italic">"{vedicInsight?.insight || "Synthesizing Dosha telemetry from clinical biomarkers..."}"</p>
                  </div>
                  <div className="mt-12 flex gap-4">
                     {vedicInsight?.biomarkers && Object.entries(vedicInsight.biomarkers).map(([key, val]: any) => (
                        <div key={key} className="flex-1 bg-white/5 border border-white/10 p-4 rounded-3xl text-center">
                           <p className="text-[8px] font-black uppercase text-slate-500 tracking-widest">{key}</p>
                           <p className="text-xl font-black">{val}%</p>
                        </div>
                     ))}
                  </div>
               </div>
               <div className="bg-slate-50 p-12 rounded-[5rem] border border-slate-100 relative overflow-hidden group min-h-[350px] flex flex-col justify-between shadow-inner">
                  <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none group-hover:scale-110 transition-all duration-1000"><ScanLine className="h-80 w-80 text-blue-600" /></div>
                  <h4 className="text-blue-600 font-black uppercase text-[10px] tracking-[0.4em] mb-12 flex items-center gap-4"><BrainCircuit className="h-6 w-6"/> Neural Diagnostic Flow</h4>
                  <div className="space-y-6">
                     <p className="text-slate-500 font-bold text-lg leading-relaxed">{riskAssessment?.reason || "Calibrating institutional risk score..."}</p>
                     <div className="h-4 bg-slate-200 rounded-full overflow-hidden shadow-inner"><div className="h-full bg-blue-600 transition-all duration-1000 shadow-[0_0_20px_rgba(37,99,235,0.5)]" style={{width: `${riskAssessment?.score || 0}%`}}></div></div>
                  </div>
                  <div className="mt-10 flex flex-wrap gap-2">
                     {riskAssessment?.interventions?.map((tag: string, i: number) => (
                        <span key={i} className="px-4 py-2 bg-white text-[8px] font-black uppercase tracking-widest rounded-xl border border-slate-100 shadow-sm text-slate-500">{tag}</span>
                     ))}
                  </div>
               </div>
            </div>

            <div className="space-y-8">
              <div className="relative">
                 <Target className="absolute left-10 top-12 h-10 w-10 text-slate-200" />
                 <input value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} className="w-full bg-slate-50 pl-24 pr-12 py-12 rounded-[4rem] focus:ring-8 focus:ring-blue-100 outline-none font-black text-4xl text-slate-900 transition-all border-none placeholder:text-slate-200 shadow-inner" placeholder="Primary Diagnostic Node..." />
              </div>
              <textarea value={clinicalNotes} onChange={(e) => setClinicalNotes(e.target.value)} className="w-full bg-slate-50 p-16 rounded-[5rem] h-80 focus:ring-8 focus:ring-blue-100 outline-none font-bold text-2xl text-slate-800 transition-all border-none shadow-inner resize-none" placeholder="Integrated Precision Ledger & Vedic Protocol Mapping..." />
              <button onClick={handleFinalize} className="w-full bg-slate-900 text-white py-12 rounded-[4.5rem] font-black uppercase tracking-[0.4em] text-sm hover:bg-blue-600 transition-all shadow-2xl flex items-center justify-center gap-6 group">
                 Finalize Encounter & Sync Universal Registry <ChevronRight className="h-8 w-8 group-hover:translate-x-3 transition-transform"/>
              </button>
            </div>
          </div>
        ) : (
          <div className="h-[900px] bg-white rounded-[7rem] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-300 font-black uppercase text-xs tracking-[0.5em] gap-12 animate-pulse shadow-sm">
             <div className="p-16 bg-slate-50 rounded-[5rem] shadow-inner"><Stethoscope className="h-32 w-32" /></div>
             Institutional Node Awaiting Selection
          </div>
        )}
      </div>

      <div className="lg:col-span-4 space-y-12">
         <div className="bg-white rounded-[5rem] p-16 shadow-sm border border-slate-100 sticky top-10 h-fit">
            <div className="flex justify-between items-center mb-16">
               <h3 className="text-3xl font-black uppercase tracking-tighter flex items-center gap-6"><History className="h-8 w-8 text-blue-600" /> Patient Registry</h3>
               <div className="h-10 w-10 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300"><Search className="h-5 w-5" /></div>
            </div>
            <div className="space-y-6 max-h-[700px] overflow-y-auto custom-scrollbar pr-6">
               {patientsList.map(p => (
                  <button key={p.id} onClick={() => loadPatientConsole(p)} className={`w-full text-left p-10 rounded-[3.5rem] transition-all flex items-center gap-10 border-4 shadow-sm ${selectedPatientId === p.id ? 'bg-blue-600 text-white border-blue-600 shadow-2xl scale-[1.05] -translate-x-4' : 'bg-slate-50 border-transparent hover:border-slate-200'}`}>
                     <div className={`h-24 w-24 rounded-[2.5rem] flex items-center justify-center font-black text-4xl shadow-inner transition-colors ${selectedPatientId === p.id ? 'bg-white/20' : 'bg-white text-slate-400'}`}>{p.name[0]}</div>
                     <div className="flex-1">
                        <p className="font-black text-3xl tracking-tighter leading-none mb-2">{p.name}</p>
                        <p className={`text-[10px] font-black uppercase tracking-widest ${selectedPatientId === p.id ? 'text-blue-100' : 'text-slate-400'}`}>{p.age}Y • {p.bloodGroup} Registry</p>
                        {selectedPatientId === p.id && <div className="mt-4 flex gap-2"><div className="h-1 w-full bg-white/20 rounded-full overflow-hidden"><div className="h-full bg-white animate-progress w-[65%]"></div></div></div>}
                     </div>
                  </button>
               ))}
            </div>
         </div>
      </div>
    </div>
  );
};

export default DoctorDashboard;
