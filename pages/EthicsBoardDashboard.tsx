import React, { useState } from 'react';
import {
  ShieldCheck, Scale, FileText, Users, AlertTriangle, CheckCircle2,
  XCircle, Calendar, MessageSquare, Info, ChevronRight, Plus, X, Loader2
} from 'lucide-react';
import { addNotification, generateId } from '../services/mockDatabase';
import { useToast } from '../components/Toast';

type ReviewPriority = 'Routine' | 'Urgent' | 'Critical';
type ReviewType = 'Clinical Trial Approval' | 'Guideline Review' | 'Governance' | 'Patient Rights' | 'Research Ethics';

interface EthicsCase {
  id: string;
  title: string;
  type: string;
  status: 'Approved' | 'In Review' | 'Urgent';
  date: string;
}

const PRIORITY_STYLES: Record<ReviewPriority, string> = {
  Routine: 'bg-slate-100 text-slate-700',
  Urgent: 'bg-amber-100 text-amber-700',
  Critical: 'bg-rose-100 text-rose-700',
};

const EthicsBoardDashboard: React.FC = () => {
  const { toast } = useToast();
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: '',
    type: 'Clinical Trial Approval' as ReviewType,
    priority: 'Routine' as ReviewPriority,
    description: '',
    submitter: '',
    institution: '',
  });
  const [cases, setCases] = useState<EthicsCase[]>([
    { id: 'EB-2024-001', title: 'Phase III Trial: CardioVeda', type: 'Clinical Trial Approval', status: 'Approved', date: '2024-03-15' },
    { id: 'EB-2024-005', title: 'Integrated Pediatrics Protocol', type: 'Guideline Review', status: 'In Review', date: '2024-05-20' },
    { id: 'EB-2024-009', title: 'Data Privacy for Telemetry', type: 'Governance', status: 'Urgent', date: '2024-05-24' },
  ]);

  const handleSubmitReview = async () => {
    if (!form.title.trim() || !form.submitter.trim() || !form.description.trim()) {
      toast.error('Title, submitter name, and description are required.', 'Missing fields');
      return;
    }
    setIsSubmitting(true);
    // Simulate a brief submission delay for authenticity
    await new Promise(r => setTimeout(r, 600));
    const newCase: EthicsCase = {
      id: `EB-${new Date().getFullYear()}-${generateId().slice(0, 3).toUpperCase()}`,
      title: form.title.trim(),
      type: form.type,
      status: form.priority === 'Critical' ? 'Urgent' : 'In Review',
      date: new Date().toISOString().split('T')[0],
    };
    setCases(prev => [newCase, ...prev]);
    addNotification({
      title: 'Ethics Review Requested',
      message: `"${newCase.title}" submitted by ${form.submitter.trim()} as ${form.priority} priority.`,
      timestamp: 'Just now',
      read: false,
      type: form.priority === 'Critical' ? 'alert' : form.priority === 'Urgent' ? 'warning' : 'info',
    });
    toast.success(`Review request ${newCase.id} submitted to the Ethics Board.`, 'Request filed');
    setShowReviewModal(false);
    setIsSubmitting(false);
    setForm({ title: '', type: 'Clinical Trial Approval', priority: 'Routine', description: '', submitter: '', institution: '' });
  };

  const statusStyles: Record<string, string> = {
    Approved: 'bg-emerald-100 text-emerald-700',
    'In Review': 'bg-amber-100 text-amber-700',
    Urgent: 'bg-rose-100 text-rose-700',
  };
  const iconStyles: Record<string, string> = {
    Approved: 'bg-emerald-100 text-emerald-600',
    'In Review': 'bg-amber-100 text-amber-600',
    Urgent: 'bg-rose-100 text-rose-600',
  };

  return (
    <div className="space-y-10 pb-20 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-end gap-6">
        <div>
          <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase">Ethics Board</h2>
          <p className="text-slate-500 font-medium mt-1">Guardians of patient dignity, research integrity, and Vedic sanctity.</p>
        </div>
        <button
          onClick={() => setShowReviewModal(true)}
          className="bg-amber-600 text-white px-8 py-4 rounded-[2.5rem] font-black uppercase tracking-widest text-xs flex items-center gap-3 shadow-2xl hover:bg-amber-700 transition-all"
        >
          <Scale className="h-5 w-5" /> Request Review
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-8 space-y-8">
          <div className="bg-white rounded-[4rem] p-12 shadow-sm border border-slate-100">
            <h3 className="text-2xl font-black text-slate-800 mb-10 uppercase tracking-widest border-b pb-4">
              Active Reviews <span className="text-slate-300 font-medium">({cases.length})</span>
            </h3>
            <div className="space-y-6">
              {cases.map(c => (
                <div key={c.id} className="p-8 bg-slate-50 rounded-[3rem] border border-slate-100 flex justify-between items-center group hover:bg-white hover:shadow-xl transition-all">
                  <div className="flex items-center gap-6">
                    <div className={`p-4 rounded-2xl ${iconStyles[c.status]}`}>
                      <FileText className="h-8 w-8" />
                    </div>
                    <div>
                      <p className="text-sm font-black text-slate-400 uppercase tracking-widest">#{c.id}</p>
                      <h4 className="text-2xl font-black text-slate-800 leading-tight">{c.title}</h4>
                      <p className="text-xs font-bold text-slate-500 mt-1">{c.type} • Submitted {c.date}</p>
                    </div>
                  </div>
                  <span className={`px-6 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest flex-shrink-0 ${statusStyles[c.status]}`}>
                    {c.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-slate-900 rounded-[3rem] p-10 text-white relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:rotate-12 transition-transform"><Calendar className="h-48 w-48" /></div>
              <h3 className="text-2xl font-black mb-6 text-amber-400">Board Meeting</h3>
              <p className="text-slate-400 font-medium mb-8">Quarterly review of institutional protocols and research safety.</p>
              <div className="flex justify-between items-center pt-6 border-t border-white/5">
                <div>
                  <p className="text-xs font-black uppercase text-slate-500 tracking-widest">Date</p>
                  <p className="font-black">Oct 30, 2024</p>
                </div>
                <button className="bg-white/10 p-4 rounded-2xl hover:bg-white/20 transition-all"><ChevronRight className="h-5 w-5" /></button>
              </div>
            </div>
            <div className="bg-white rounded-[3rem] p-10 border border-slate-100 shadow-sm flex flex-col justify-between">
              <div className="flex items-center gap-4 text-amber-600 mb-8">
                <Scale className="h-10 w-10" />
                <h3 className="text-2xl font-black text-slate-800">Compliance Rate</h3>
              </div>
              <div className="space-y-4">
                <p className="text-5xl font-black text-slate-900">100%</p>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Regulatory Adherence</p>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 w-full" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-4">
          <div className="bg-white rounded-[4rem] p-10 shadow-sm border border-slate-100">
            <h3 className="text-xl font-black text-slate-800 mb-8 uppercase tracking-widest flex items-center gap-3">
              <Users className="h-6 w-6 text-amber-600" /> Board Members
            </h3>
            <div className="space-y-8">
              {[
                { name: 'Dr. Sarah Smith', role: 'Lead Ethicist', seed: 'u1' },
                { name: 'Prof. Samuel K.', role: 'Academic Dean', seed: 'u2' },
                { name: 'Justice R. Varma', role: 'Legal Counsel', seed: 'u4' },
              ].map(m => (
                <div key={m.name} className="flex items-center gap-4">
                  <img src={`https://i.pravatar.cc/150?u=${m.seed}`} className="h-14 w-14 rounded-[1.5rem] object-cover" alt={m.name} />
                  <div>
                    <p className="font-black text-slate-800">{m.name}</p>
                    <p className="text-[10px] font-black uppercase text-slate-400">{m.role}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-12 p-8 bg-amber-50 rounded-[2.5rem] border border-amber-100">
              <p className="text-amber-800 font-bold italic leading-relaxed text-sm">"Integrity is the bedrock of healing."</p>
            </div>
          </div>
        </div>
      </div>

      {/* Request Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl"><Scale className="h-6 w-6" /></div>
                <div>
                  <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Request Ethics Review</h3>
                  <p className="text-xs text-slate-400 font-bold mt-0.5">Submissions are reviewed within 72 hours</p>
                </div>
              </div>
              <button onClick={() => setShowReviewModal(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all">
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="p-10 space-y-5 max-h-[70vh] overflow-y-auto custom-scrollbar">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Case Title *</label>
                <input
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="e.g., Phase II Trial: NeuroPrecision Protocol"
                  className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Review Type</label>
                  <select
                    value={form.type}
                    onChange={e => setForm(f => ({ ...f, type: e.target.value as ReviewType }))}
                    className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-amber-500"
                  >
                    <option>Clinical Trial Approval</option>
                    <option>Guideline Review</option>
                    <option>Governance</option>
                    <option>Patient Rights</option>
                    <option>Research Ethics</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Priority</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Routine', 'Urgent', 'Critical'] as ReviewPriority[]).map(p => (
                      <button
                        key={p}
                        onClick={() => setForm(f => ({ ...f, priority: p }))}
                        className={`py-3 rounded-xl font-black uppercase text-[9px] tracking-widest transition-all border-2 ${form.priority === p ? `${PRIORITY_STYLES[p]} border-current shadow` : 'bg-slate-50 text-slate-400 border-slate-100 hover:border-slate-300'}`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Description *</label>
                <textarea
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Describe the ethical concern, proposed study design, or governance issue…"
                  rows={4}
                  className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-medium text-sm focus:ring-2 focus:ring-amber-500 resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Submitter Name *</label>
                  <input
                    value={form.submitter}
                    onChange={e => setForm(f => ({ ...f, submitter: e.target.value }))}
                    placeholder="Dr. / Prof. / Mr."
                    className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Institution / Department</label>
                  <input
                    value={form.institution}
                    onChange={e => setForm(f => ({ ...f, institution: e.target.value }))}
                    placeholder="e.g., Cardiology, MHBC"
                    className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
              <button
                onClick={handleSubmitReview}
                disabled={isSubmitting}
                className="w-full bg-amber-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-amber-700 transition-all shadow-xl disabled:opacity-60 flex items-center justify-center gap-3"
              >
                {isSubmitting ? <><Loader2 className="h-5 w-5 animate-spin" /> Submitting…</> : 'Submit to Ethics Board'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EthicsBoardDashboard;
