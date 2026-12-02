import React, { useState, useEffect } from 'react';
import { Search, Loader2, AlertTriangle, CheckCircle2, ChevronRight, Sparkles, User, FileText, Activity, Stethoscope, Zap, Brain } from 'lucide-react';
import { getAppointments, getPatients, getEMR, addMedicalRecord, generateId, addNotification } from '../services/mockDatabase';
import { Appointment, MedicalRecord, Patient } from '../types';
import { predictHealthRisk, mapClinicalToVedic, checkDrugInteractions } from '../services/geminiService';
import { useToast } from '../components/Toast';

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

const DoctorDashboard: React.FC<{ view: 'appointments' | 'emr'; readOnly?: boolean }> = ({ view, readOnly = false }) => {
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patientsList, setPatientsList] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [riskAssessment, setRiskAssessment] = useState<{ score: number; reason: string; interventions: string[] } | null>(null);
  const [vedicInsight, setVedicInsight] = useState<{ insight: string; biomarkers: { vata: number; pitta: number; kapha: number } } | null>(null);
  const [safetyCheck, setSafetyCheck] = useState<{ risk: string; details: string } | null>(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [searchPatient, setSearchPatient] = useState('');

  useEffect(() => {
    const refresh = () => { setAppointments(getAppointments()); setPatientsList(getPatients()); };
    refresh();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  const loadPatientConsole = async (p: Patient) => {
    setSelectedPatientId(p.id);
    setIsAnalyzing(true);
    setRiskAssessment(null); setVedicInsight(null); setSafetyCheck(null);
    const history = getEMR().filter(r => r.patientId === p.id);
    const [risk, vedic, safety] = await Promise.all([
      predictHealthRisk(history, p),
      mapClinicalToVedic(history[0]?.symptoms || 'General assessment', {}),
      checkDrugInteractions(history.map(r => r.prescription?.split(' ')[0]).filter(Boolean) as string[], []),
    ]);
    setRiskAssessment(risk);
    setVedicInsight(vedic);
    setSafetyCheck(safety);
    setIsAnalyzing(false);
  };

  const handleFinalize = () => {
    const patient = patientsList.find(p => p.id === selectedPatientId);
    if (!patient) { toast.error('Select a patient first.', 'No patient'); return; }
    if (!diagnosis.trim()) { toast.error('Enter a primary diagnosis.', 'Required'); return; }
    addMedicalRecord({ id: generateId(), patientId: patient.id, doctorId: 'd1', date: new Date().toISOString().slice(0, 10), diagnosis: diagnosis.trim(), symptoms: riskAssessment?.reason || '', prescription: '', notes: clinicalNotes.trim() });
    addNotification({ title: 'Encounter Finalized', message: `EMR saved for ${patient.name}: ${diagnosis.trim()}`, timestamp: 'Just now', read: false, type: 'success' });
    toast.success('Encounter saved and synced to medical records.', 'Record saved');
    setDiagnosis(''); setClinicalNotes('');
  };

  const patient = patientsList.find(p => p.id === selectedPatientId);
  const filteredPatients = patientsList.filter(p => p.name.toLowerCase().includes(searchPatient.toLowerCase()));

  /* ── Appointments view ── */
  if (view === 'appointments') {
    const today = appointments.filter(a => a.status !== 'Cancelled');
    const pending = today.filter(a => a.status === 'Scheduled').length;
    const done = today.filter(a => a.status === 'Completed').length;

    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">Patient Queue</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          </div>
          <div className="flex gap-3">
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg px-4 py-2 text-center">
              <p className="text-lg font-bold text-gray-900 dark:text-white">{pending}</p>
              <p className="text-xs text-gray-500">Pending</p>
            </div>
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg px-4 py-2 text-center">
              <p className="text-lg font-bold text-emerald-600">{done}</p>
              <p className="text-xs text-gray-500">Done</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
              <tr>
                {['Patient', 'Time', 'Priority', 'Status', 'Action'].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {appointments.length === 0 ? (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-sm text-gray-400">No appointments scheduled.</td></tr>
              ) : appointments.map(apt => (
                <tr key={apt.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-xs font-bold text-blue-700 dark:text-blue-300 flex-shrink-0">{apt.patientName[0]}</div>
                      <span className="font-medium text-gray-900 dark:text-white">{apt.patientName}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-gray-600 dark:text-gray-300">{apt.time}</td>
                  <td className="px-5 py-4"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${PRIORITY_BADGE[apt.priority]}`}>{apt.priority}</span></td>
                  <td className="px-5 py-4"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_BADGE[apt.status]}`}>{apt.status}</span></td>
                  <td className="px-5 py-4">
                    <button
                      onClick={() => { const p = patientsList.find(p => p.id === apt.patientId); if (p) loadPatientConsole(p); }}
                      disabled={apt.status === 'Completed'}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 disabled:bg-gray-100 disabled:text-gray-400 text-white rounded-md transition-all"
                    >
                      Open Console <ChevronRight className="h-3 w-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  /* ── EMR view ── */
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Patient list */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Patient Registry</h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
            <input value={searchPatient} onChange={e => setSearchPatient(e.target.value)} placeholder="Search patients…" className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-md bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-gray-100 dark:divide-gray-800">
          {filteredPatients.map(p => (
            <button key={p.id} onClick={() => loadPatientConsole(p)} className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors ${selectedPatientId === p.id ? 'bg-blue-50 dark:bg-blue-900/20 border-r-2 border-blue-600' : ''}`}>
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${selectedPatientId === p.id ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}>{p.name[0]}</div>
              <div className="min-w-0">
                <p className={`text-sm font-medium truncate ${selectedPatientId === p.id ? 'text-blue-700 dark:text-blue-300' : 'text-gray-900 dark:text-white'}`}>{p.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{p.age}y · {p.bloodGroup} · {p.type}</p>
              </div>
              {isAnalyzing && selectedPatientId === p.id && <Loader2 className="h-4 w-4 animate-spin text-blue-600 ml-auto flex-shrink-0" />}
            </button>
          ))}
        </div>
      </div>

      {/* Console */}
      <div className="lg:col-span-2 space-y-4">
        {!patient ? (
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg flex flex-col items-center justify-center py-20 text-center">
            <Stethoscope className="h-12 w-12 text-gray-200 dark:text-gray-700 mb-4" />
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Select a patient to open the clinical console</p>
          </div>
        ) : (
          <>
            {/* Patient header */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-lg font-bold text-blue-700 dark:text-blue-300">{patient.name[0]}</div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">{patient.name}</h2>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-gray-500">{patient.age} years · {patient.gender}</span>
                      <span className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-2 py-0.5 rounded font-medium">{patient.bloodGroup}</span>
                      <span className={`text-xs px-2 py-0.5 rounded font-medium ${patient.type === 'IPD' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>{patient.type}</span>
                    </div>
                  </div>
                </div>
                {isAnalyzing && (
                  <div className="flex items-center gap-2 text-xs text-blue-600 font-medium">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Analysing…
                  </div>
                )}
              </div>
            </div>

            {/* AI insights row */}
            {(riskAssessment || vedicInsight || safetyCheck) && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {riskAssessment && (
                  <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Activity className="h-4 w-4 text-blue-600" />
                      <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Health Risk</p>
                    </div>
                    <div className="flex items-center gap-3 mb-2">
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">{riskAssessment.score}%</p>
                      <div className="flex-1 h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${riskAssessment.score > 60 ? 'bg-red-500' : riskAssessment.score > 30 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${riskAssessment.score}%` }} />
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{riskAssessment.reason}</p>
                    {riskAssessment.interventions.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {riskAssessment.interventions.slice(0, 3).map((tag, i) => (
                          <span key={i} className="text-[10px] bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 px-1.5 py-0.5 rounded">{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {vedicInsight && (
                  <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Brain className="h-4 w-4 text-indigo-600" />
                      <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Vedic Profile</p>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-300 mb-3 italic">"{vedicInsight.insight}"</p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {Object.entries(vedicInsight.biomarkers).map(([k, v]) => (
                        <div key={k} className="bg-gray-50 dark:bg-gray-800 rounded p-2 text-center">
                          <p className="text-xs font-bold text-gray-900 dark:text-white capitalize">{k}</p>
                          <p className="text-sm font-bold text-indigo-600">{v as number}%</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {safetyCheck && (
                  <div className={`bg-white dark:bg-gray-900 border rounded-lg p-4 ${safetyCheck.risk === 'High' ? 'border-red-200 dark:border-red-800' : 'border-gray-200 dark:border-gray-800'}`}>
                    <div className="flex items-center gap-2 mb-3">
                      {safetyCheck.risk === 'High' ? <AlertTriangle className="h-4 w-4 text-red-600" /> : <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                      <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Drug Safety</p>
                    </div>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${safetyCheck.risk === 'High' ? 'bg-red-100 text-red-700' : safetyCheck.risk === 'Medium' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{safetyCheck.risk} Risk</span>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">{safetyCheck.details}</p>
                  </div>
                )}
              </div>
            )}

            {/* Encounter form */}
            {!readOnly && (
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-5 space-y-4">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                  <FileText className="h-4 w-4 text-gray-400" /> New Encounter Note
                </h3>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Primary Diagnosis *</label>
                  <input value={diagnosis} onChange={e => setDiagnosis(e.target.value)} placeholder="e.g. Acute Myocardial Infarction, Stage II" className="w-full px-3 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Clinical Notes &amp; Treatment Plan</label>
                  <textarea value={clinicalNotes} onChange={e => setClinicalNotes(e.target.value)} rows={4} placeholder="Observations, treatment plan, follow-up instructions…" className="w-full px-3 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
                </div>
                <div className="flex gap-3 pt-1">
                  <button onClick={handleFinalize} className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">
                    <CheckCircle2 className="h-4 w-4" /> Finalize Encounter
                  </button>
                  <button onClick={() => { if (patient) loadPatientConsole(patient); }} disabled={isAnalyzing} className="flex items-center gap-2 px-5 py-2.5 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition-all disabled:opacity-50">
                    <Sparkles className="h-4 w-4 text-indigo-500" /> {isAnalyzing ? 'Analysing…' : 'Run AI Analysis'}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default DoctorDashboard;
