import React, { useState, useEffect } from 'react';
import { FileText, Plus, X, CheckCircle2, Sparkles, Loader2, Printer, BedDouble, Search, Download } from 'lucide-react';
import { getPatients, getEMR, getBeds, updateBedStatus, getDischargeSummaries, addDischargeSummary, updateDischargeSummary, generateId, addNotification, getBills } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { EmptyState } from '../components/ui/Loading';
import { DischargeSummary, Patient, Bed, MedicalRecord, Bill } from '../types';
import { generateDischargeSummary as aiDischarge } from '../services/geminiService';
import { useAuth } from '../contexts/AuthContext';

const DischargeManagement: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [beds, setBeds] = useState<Bed[]>([]);
  const [summaries, setSummaries] = useState<DischargeSummary[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [form, setForm] = useState({ patientId: '', admissionDate: '', dischargeDate: new Date().toISOString().split('T')[0], finalDiagnosis: '', treatmentSummary: '', medicationsOnDischarge: '', followUpInstructions: '' });

  useEffect(() => {
    const refresh = () => { setPatients(getPatients()); setBeds(getBeds()); setSummaries(getDischargeSummaries()); setBills(getBills()); };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('chikitsa-update', refresh); };
  }, []);

  const ipdPatients = patients.filter(p => p.type === 'IPD');
  const unpaidBills = (pid: string) => bills.filter(b => b.patientId === pid && b.status !== 'Paid');
  const emrFor = (pid: string): MedicalRecord[] => getEMR().filter(r => r.patientId === pid);

  const handleGenerateAI = async () => {
    if (!form.patientId) { toast.error('Select a patient first.', 'Missing patient'); return; }
    const patient = patients.find(p => p.id === form.patientId);
    if (!patient) return;
    setAiLoading(true);
    const aiText = await aiDischarge(patient, emrFor(patient.id));
    setAiLoading(false);
    setForm(f => ({ ...f, treatmentSummary: aiText.slice(0, 600) }));
    toast.success('AI draft generated into treatment summary.', 'AI complete');
  };

  const handleFinalize = () => {
    if (!form.patientId || !form.finalDiagnosis.trim()) { toast.error('Select patient and enter final diagnosis.', 'Missing details'); return; }
    const patient = patients.find(p => p.id === form.patientId);
    if (!patient) return;
    const unpaid = unpaidBills(patient.id);
    if (unpaid.length > 0) {
      toast.warning(`${unpaid.length} unpaid invoice(s) — clear billing before discharge.`, 'Billing hold');
    }
    const bed = beds.find(b => b.patientName === patient.name);
    addDischargeSummary({
      id: generateId(), patientId: patient.id, patientName: patient.name,
      doctorId: user?.id || 'd1',
      admissionDate: form.admissionDate || patient.registeredDate,
      dischargeDate: form.dischargeDate,
      finalDiagnosis: form.finalDiagnosis.trim(),
      treatmentSummary: form.treatmentSummary.trim(),
      medicationsOnDischarge: form.medicationsOnDischarge.trim(),
      followUpInstructions: form.followUpInstructions.trim(),
      status: 'Finalized',
    });
    // Free the bed if occupied
    if (bed) updateBedStatus(bed.id, 'Available');
    addNotification({
      title: 'Patient Discharged',
      message: `${patient.name} discharged — bed ${bed ? bed.number : 'N/A'} released. Diagnosis: ${form.finalDiagnosis.trim()}.`,
      timestamp: 'Just now', read: false, type: 'success',
    });
    toast.success(`Discharge finalized for ${patient.name}.${bed ? ` Bed ${bed.number} freed.` : ''}`, 'Discharged');
    setShowModal(false);
    setForm({ patientId: '', admissionDate: '', dischargeDate: new Date().toISOString().split('T')[0], finalDiagnosis: '', treatmentSummary: '', medicationsOnDischarge: '', followUpInstructions: '' });
  };

  const handlePrint = (s: DischargeSummary) => {
    const text = [
      `CHIKITSA VEDIC HMIS — DISCHARGE SUMMARY`,
      `========================================`,
      `Patient       : ${s.patientName} (${s.patientId})`,
      `Admitted      : ${s.admissionDate}`,
      `Discharged    : ${s.dischargeDate}`,
      ``,
      `FINAL DIAGNOSIS`,
      `---------------`,
      s.finalDiagnosis,
      ``,
      `TREATMENT SUMMARY`,
      `-----------------`,
      s.treatmentSummary || '—',
      ``,
      `DISCHARGE MEDICATIONS`,
      `---------------------`,
      s.medicationsOnDischarge || '—',
      ``,
      `FOLLOW-UP INSTRUCTIONS`,
      `----------------------`,
      s.followUpInstructions || '—',
      ``,
      `Status: ${s.status}`,
      `========================================`,
      `Generated by Chikitsa Vedic HMIS on ${new Date().toLocaleString()}`,
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Discharge_${s.patientName.replace(/\s+/g, '_')}_${s.dischargeDate}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Discharge slip downloaded.', 'Exported');
  };

  const filtered = summaries.filter(s => s.patientName.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-10 animate-fade-in pb-24">
      <div className="flex flex-col sm:flex-row justify-between items-end gap-6">
        <div>
          <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">Discharge Suite</h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4 flex items-center gap-3">
            <FileText className="h-4 w-4 text-blue-500" /> AI Summaries • Bed Release • Print Slips
          </p>
        </div>
        <button onClick={() => setShowModal(true)} disabled={ipdPatients.length === 0} className="bg-blue-600 text-white px-10 py-5 rounded-[2.5rem] font-black uppercase text-xs tracking-widest shadow-2xl hover:bg-blue-700 transition-all flex items-center gap-4 disabled:opacity-50">
          <Plus className="h-5 w-5" /> New Discharge
        </button>
      </div>

      {/* Billing hold alerts */}
      {ipdPatients.filter(p => unpaidBills(p.id).length > 0).length > 0 && (
        <div className="bg-amber-50 border-2 border-amber-200 p-6 rounded-[2.5rem] flex items-center gap-4">
          <span className="p-3 bg-amber-100 text-amber-700 rounded-2xl"><FileText className="h-6 w-6" /></span>
          <div>
            <p className="font-black text-amber-900 uppercase text-xs tracking-widest">Billing Hold — {ipdPatients.filter(p => unpaidBills(p.id).length > 0).length} patient(s) have unpaid invoices</p>
            <p className="text-sm text-amber-700 font-medium mt-1">{ipdPatients.filter(p => unpaidBills(p.id).length > 0).map(p => p.name).join(', ')} — settle billing before discharge.</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 flex items-center gap-4 px-8 py-5">
        <Search className="h-5 w-5 text-slate-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search discharge records…" className="flex-1 bg-transparent outline-none text-sm font-bold" />
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{filtered.length} records</span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={FileText} title="No Discharge Records" description="Finalize an inpatient's discharge to generate the summary." action={{ label: 'New Discharge', onClick: () => setShowModal(true) }} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {filtered.map(s => (
            <div key={s.id} className="bg-white rounded-[3.5rem] p-10 border border-slate-100 shadow-sm hover:shadow-2xl transition-all">
              <div className="flex justify-between items-start mb-5">
                <div>
                  <h3 className="text-3xl font-black text-slate-900 tracking-tighter leading-none">{s.patientName}</h3>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">{s.admissionDate} → {s.dischargeDate}</p>
                </div>
                <span className="px-4 py-1.5 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5"><CheckCircle2 className="h-3 w-3" /> {s.status}</span>
              </div>
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 mb-4">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Final Diagnosis</p>
                <p className="font-black text-slate-900">{s.finalDiagnosis}</p>
              </div>
              {s.treatmentSummary && (
                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 mb-4">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Treatment Summary</p>
                  <p className="text-slate-700 text-sm font-medium leading-relaxed line-clamp-4">{s.treatmentSummary}</p>
                </div>
              )}
              <div className="flex gap-3">
                <button onClick={() => handlePrint(s)} className="flex-1 bg-slate-900 text-white py-3 rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-blue-600 transition-all flex items-center justify-center gap-2"><Download className="h-4 w-4" /> Download Slip</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Discharge Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-101 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><FileText className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Discharge Patient</h3>
              </div>
              <button onClick={() => setShowModal(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="p-10 space-y-5 max-h-[75vh] overflow-y-auto custom-scrollbar">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Inpatient</label>
                <select value={form.patientId} onChange={e => setForm(f => ({ ...f, patientId: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                  <option value="">Select IPD patient…</option>
                  {ipdPatients.map(p => (
                    <option key={p.id} value={p.id}>{p.name} {unpaidBills(p.id).length > 0 ? '⚠ unpaid bill' : ''}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Admission Date</label>
                  <input type="date" value={form.admissionDate} onChange={e => setForm(f => ({ ...f, admissionDate: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Discharge Date</label>
                  <input type="date" value={form.dischargeDate} onChange={e => setForm(f => ({ ...f, dischargeDate: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Final Diagnosis *</label>
                <input value={form.finalDiagnosis} onChange={e => setForm(f => ({ ...f, finalDiagnosis: e.target.value }))} placeholder="e.g. Post-MI Recovery — Stable" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <div className="flex justify-between items-center mb-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Treatment Summary</label>
                  <button onClick={handleGenerateAI} disabled={aiLoading || !form.patientId} className="text-[9px] font-black text-indigo-600 uppercase tracking-widest hover:underline disabled:opacity-50 flex items-center gap-1.5">
                    {aiLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />} AI Draft
                  </button>
                </div>
                <textarea value={form.treatmentSummary} onChange={e => setForm(f => ({ ...f, treatmentSummary: e.target.value }))} rows={4} placeholder="Course in hospital, procedures, response to treatment…" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-medium text-sm focus:ring-2 focus:ring-blue-500 resize-none" />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Discharge Medications</label>
                <input value={form.medicationsOnDischarge} onChange={e => setForm(f => ({ ...f, medicationsOnDischarge: e.target.value }))} placeholder="e.g. Arjunarishta 20ml BD × 30 days" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Follow-Up Instructions</label>
                <textarea value={form.followUpInstructions} onChange={e => setForm(f => ({ ...f, followUpInstructions: e.target.value }))} rows={2} placeholder="e.g. Review in Cardiology OPD after 2 weeks" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-medium text-sm focus:ring-2 focus:ring-blue-500 resize-none" />
              </div>
              <button onClick={handleFinalize} className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-700 transition-all shadow-xl">Finalize & Release Bed</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DischargeManagement;
