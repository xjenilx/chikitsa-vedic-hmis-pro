import React, { useState } from 'react';
import {
  Microscope, Activity, FileText, Users, FlaskConical, Search, Plus, Trash2,
  CheckCircle2, AlertTriangle, ExternalLink, Globe, Sparkles, Loader2, X
} from 'lucide-react';
import { verifyResearchData } from '../services/geminiService';
import { addNotification, generateId } from '../services/mockDatabase';
import { useToast } from '../components/Toast';

type TrialStatus = 'Recruiting' | 'Active' | 'Completed' | 'Paused';
type ProtocolType = 'Clinical Trial' | 'Observational' | 'Systematic Review' | 'Case Series';

interface Trial {
  id: string;
  title: string;
  phase: string;
  status: TrialStatus;
  lead: string;
  subjects: number;
}

const STATUS_STYLES: Record<TrialStatus, string> = {
  Recruiting: 'bg-blue-100 text-blue-700',
  Active: 'bg-emerald-100 text-emerald-700',
  Completed: 'bg-slate-100 text-slate-600',
  Paused: 'bg-amber-100 text-amber-700',
};

const ResearchDashboard: React.FC = () => {
  const { toast } = useToast();
  const [verifyQuery, setVerifyQuery] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<{ text: string; sources: any[] } | null>(null);
  const [showProtocolModal, setShowProtocolModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: '',
    principalInvestigator: '',
    type: 'Clinical Trial' as ProtocolType,
    phase: 'Phase I',
    targetEnrollment: '',
    budget: '',
    hypothesis: '',
    duration: '',
  });
  const [trials, setTrials] = useState<Trial[]>([
    { id: 'CT-2023-001', title: 'CardioVeda Phase III', phase: 'Phase III', status: 'Recruiting', lead: 'Dr. Sarah Smith', subjects: 120 },
    { id: 'CT-2023-004', title: 'AI Neural Mapping', phase: 'Phase I', status: 'Active', lead: 'Dr. James Wilson', subjects: 45 },
  ]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyQuery) return;
    setIsVerifying(true);
    const res = await verifyResearchData(verifyQuery);
    setVerifyResult(res);
    setIsVerifying(false);
  };

  const handleDeleteTrial = (id: string) => {
    setTrials(prev => prev.filter(t => t.id !== id));
    toast.info('Protocol removed from registry.', 'Deleted');
  };

  const handleSubmitProtocol = async () => {
    if (!form.title.trim() || !form.principalInvestigator.trim()) {
      toast.error('Title and Principal Investigator are required.', 'Missing fields');
      return;
    }
    if (form.targetEnrollment && isNaN(Number(form.targetEnrollment))) {
      toast.error('Target enrollment must be a number.', 'Invalid value');
      return;
    }
    setIsSubmitting(true);
    await new Promise(r => setTimeout(r, 500));
    const newTrial: Trial = {
      id: `CT-${new Date().getFullYear()}-${generateId().slice(0, 3).toUpperCase()}`,
      title: form.title.trim(),
      phase: form.type === 'Clinical Trial' ? form.phase : form.type,
      status: 'Recruiting',
      lead: form.principalInvestigator.trim(),
      subjects: Number(form.targetEnrollment) || 0,
    };
    setTrials(prev => [newTrial, ...prev]);
    addNotification({
      title: 'New Research Protocol',
      message: `"${newTrial.title}" registered by ${newTrial.lead}. Status: Recruiting.`,
      timestamp: 'Just now',
      read: false,
      type: 'info',
    });
    toast.success(`Protocol ${newTrial.id} registered in the study registry.`, 'Protocol created');
    setShowProtocolModal(false);
    setIsSubmitting(false);
    setForm({ title: '', principalInvestigator: '', type: 'Clinical Trial', phase: 'Phase I', targetEnrollment: '', budget: '', hypothesis: '', duration: '' });
  };

  return (
    <div className="space-y-10 pb-20 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-end gap-6">
        <div>
          <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase leading-none">Research Hub</h2>
          <p className="text-slate-500 font-medium mt-3 italic">"Scientific rigor meeting clinical excellence."</p>
        </div>
        <button
          onClick={() => setShowProtocolModal(true)}
          className="bg-slate-900 text-white px-10 py-5 rounded-[2.5rem] font-black uppercase tracking-widest text-xs flex items-center gap-4 shadow-2xl shadow-slate-900/20 hover:bg-blue-600 transition-all"
        >
          <Plus className="h-6 w-6" /> New Protocol
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 bg-white rounded-[4rem] p-12 shadow-sm border border-slate-100 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-10 opacity-[0.03] pointer-events-none"><Globe className="h-80 w-80 rotate-12" /></div>
          <div className="relative z-10">
            <div className="flex items-center gap-3 text-indigo-600 font-black uppercase text-[10px] tracking-widest mb-8">
              <Sparkles className="h-5 w-5" /> Global Clinical Verification
            </div>
            <h3 className="text-3xl font-black text-slate-900 mb-4 tracking-tight leading-none">Validate Study Data</h3>
            <p className="text-slate-500 font-medium mb-10 max-w-lg">Using Google Search grounding to verify trial hypotheses against latest global medical evidence.</p>
            <form onSubmit={handleVerify} className="flex gap-4">
              <input
                className="flex-1 bg-slate-50 border-none px-8 py-5 rounded-[2rem] font-bold text-lg focus:ring-8 focus:ring-indigo-100 transition-all outline-none"
                placeholder="e.g., Efficacy of Sanskrit sound therapy in atrial recovery"
                value={verifyQuery}
                onChange={e => setVerifyQuery(e.target.value)}
              />
              <button
                type="submit"
                disabled={isVerifying}
                className="bg-indigo-600 text-white px-10 py-5 rounded-[2rem] font-black uppercase text-xs tracking-widest shadow-2xl shadow-indigo-600/20 hover:bg-indigo-700 transition-all disabled:opacity-50"
              >
                {isVerifying ? <Loader2 className="h-6 w-6 animate-spin" /> : 'Ground Data'}
              </button>
            </form>
          </div>
          {verifyResult && (
            <div className="mt-10 p-8 bg-slate-50 rounded-[3rem] border border-indigo-100 animate-fade-in relative z-10">
              <p className="text-slate-800 font-bold leading-relaxed">{verifyResult.text}</p>
              {verifyResult.sources.length > 0 && (
                <div className="mt-6 pt-6 border-t border-slate-200 flex flex-wrap gap-4">
                  {verifyResult.sources.map((chunk: any, idx: number) => chunk.web && (
                    <a key={idx} href={chunk.web.uri} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-[10px] font-black text-indigo-600 uppercase tracking-widest bg-white px-3 py-2 rounded-xl shadow-sm border hover:border-indigo-600 transition-all">
                      <ExternalLink className="h-3 w-3" /> {chunk.web.title}
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-8">
          <div className="bg-emerald-600 rounded-[3.5rem] p-10 text-white shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:rotate-12 transition-transform"><Activity className="h-48 w-48" /></div>
            <h3 className="text-4xl font-black mb-1">{trials.length + 126}</h3>
            <p className="text-[10px] font-black uppercase text-emerald-200 tracking-widest">Global Publications</p>
            <div className="mt-12 space-y-4">
              <div className="p-4 bg-white/10 rounded-2xl border border-white/10">
                <p className="text-xs font-black uppercase tracking-widest mb-1">Impact Factor</p>
                <p className="text-2xl font-black">9.4</p>
              </div>
              <div className="p-4 bg-white/10 rounded-2xl border border-white/10">
                <p className="text-xs font-black uppercase tracking-widest mb-1">Active Protocols</p>
                <p className="text-2xl font-black">{trials.filter(t => t.status !== 'Completed').length}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[4rem] shadow-sm border border-slate-100 p-12 overflow-hidden">
        <div className="flex justify-between items-center mb-10">
          <h3 className="text-2xl font-black text-slate-800 flex items-center gap-4">
            <FlaskConical className="h-8 w-8 text-indigo-600" /> Study Registry
          </h3>
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{trials.length} protocols</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-400 text-[10px] uppercase font-black tracking-widest border-b">
              <tr>
                <th className="px-8 py-5">Study ID</th>
                <th className="px-8 py-5">Protocol</th>
                <th className="px-8 py-5">Phase</th>
                <th className="px-8 py-5">Status</th>
                <th className="px-8 py-5">Subjects</th>
                <th className="px-8 py-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 font-medium">
              {trials.map(t => (
                <tr key={t.id} className="hover:bg-slate-50 transition-all">
                  <td className="px-8 py-8 font-mono text-[10px] font-black text-slate-400 uppercase">#{t.id}</td>
                  <td className="px-8 py-8">
                    <div>
                      <p className="font-black text-slate-800 text-lg leading-none mb-2">{t.title}</p>
                      <p className="text-[10px] font-black uppercase text-slate-400">Lead: {t.lead}</p>
                    </div>
                  </td>
                  <td className="px-8 py-8">
                    <span className="px-4 py-1.5 bg-slate-100 rounded-full text-[10px] font-black uppercase text-slate-600">{t.phase}</span>
                  </td>
                  <td className="px-8 py-8">
                    <span className={`px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest ${STATUS_STYLES[t.status]}`}>{t.status}</span>
                  </td>
                  <td className="px-8 py-8 font-black text-slate-700">{t.subjects || '—'}</td>
                  <td className="px-8 py-8 text-right">
                    <button onClick={() => handleDeleteTrial(t.id)} className="p-3 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-2xl transition-all">
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Protocol Modal */}
      {showProtocolModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl"><FlaskConical className="h-6 w-6" /></div>
                <div>
                  <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">New Research Protocol</h3>
                  <p className="text-xs text-slate-400 font-bold mt-0.5">Will be added to the Study Registry</p>
                </div>
              </div>
              <button onClick={() => setShowProtocolModal(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all">
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="p-10 space-y-5 max-h-[70vh] overflow-y-auto custom-scrollbar">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Protocol Title *</label>
                <input
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="e.g., Ashwagandha in Post-Operative Stress Recovery"
                  className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Principal Investigator *</label>
                <input
                  value={form.principalInvestigator}
                  onChange={e => setForm(f => ({ ...f, principalInvestigator: e.target.value }))}
                  placeholder="e.g., Dr. Sarah Smith"
                  className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Study Type</label>
                  <select
                    value={form.type}
                    onChange={e => setForm(f => ({ ...f, type: e.target.value as ProtocolType }))}
                    className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-indigo-500"
                  >
                    <option>Clinical Trial</option>
                    <option>Observational</option>
                    <option>Systematic Review</option>
                    <option>Case Series</option>
                  </select>
                </div>
                {form.type === 'Clinical Trial' && (
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Phase</label>
                    <select
                      value={form.phase}
                      onChange={e => setForm(f => ({ ...f, phase: e.target.value }))}
                      className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-indigo-500"
                    >
                      <option>Phase I</option>
                      <option>Phase II</option>
                      <option>Phase III</option>
                      <option>Phase IV</option>
                    </select>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Target Enrollment</label>
                  <input
                    type="number"
                    min="1"
                    value={form.targetEnrollment}
                    onChange={e => setForm(f => ({ ...f, targetEnrollment: e.target.value }))}
                    placeholder="e.g., 150"
                    className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Budget (₹)</label>
                  <input
                    value={form.budget}
                    onChange={e => setForm(f => ({ ...f, budget: e.target.value }))}
                    placeholder="e.g., 25,00,000"
                    className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Study Hypothesis / Objective</label>
                <textarea
                  value={form.hypothesis}
                  onChange={e => setForm(f => ({ ...f, hypothesis: e.target.value }))}
                  placeholder="Describe the primary hypothesis or research objective…"
                  rows={3}
                  className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-medium text-sm focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Estimated Duration</label>
                <input
                  value={form.duration}
                  onChange={e => setForm(f => ({ ...f, duration: e.target.value }))}
                  placeholder="e.g., 18 months"
                  className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <button
                onClick={handleSubmitProtocol}
                disabled={isSubmitting}
                className="w-full bg-indigo-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-indigo-700 transition-all shadow-xl disabled:opacity-60 flex items-center justify-center gap-3"
              >
                {isSubmitting ? <><Loader2 className="h-5 w-5 animate-spin" /> Registering…</> : 'Register Protocol'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResearchDashboard;
