import React, { useState, useEffect, useMemo } from 'react';
import { Star, MessageSquare, TrendingUp, Quote, Plus, X, Search, ThumbsUp, ThumbsDown } from 'lucide-react';
import { getPatientFeedbacks, addPatientFeedback, getPatients, getUsers, generateId } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { EmptyState } from '../components/ui/Loading';
import { PatientFeedback, Patient, Role, User } from '../types';

const StarRow: React.FC<{ value: number; onChange?: (v: number) => void; readonly?: boolean }> = ({ value, onChange, readonly }) => (
  <div className="flex gap-1">
    {[1, 2, 3, 4, 5].map(s => (
      <button key={s} disabled={readonly} onClick={() => onChange?.(s)} className={`${onChange ? 'cursor-pointer hover:scale-110' : ''} transition-transform disabled:cursor-default`}>
        <Star className={`h-6 w-6 ${s <= value ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`} />
      </button>
    ))}
  </div>
);

const FeedbackPortal: React.FC = () => {
  const { toast } = useToast();
  const [feedbacks, setFeedbacks] = useState<PatientFeedback[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [filterRating, setFilterRating] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ patientId: '', rating: 5, department: 'General', doctorId: '', comment: '', anonymous: false });

  useEffect(() => {
    const refresh = () => {
      setFeedbacks(getPatientFeedbacks());
      setPatients(getPatients());
      setDoctors(getUsers().filter(u => u.role === Role.DOCTOR));
    };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('chikitsa-update', refresh); };
  }, []);

  const stats = useMemo(() => {
    const total = feedbacks.length;
    const avg = total ? feedbacks.reduce((s, f) => s + f.rating, 0) / total : 0;
    const promoters = feedbacks.filter(f => f.rating >= 5).length;
    const detractors = feedbacks.filter(f => f.rating <= 2).length;
    const nps = total ? Math.round(((promoters - detractors) / total) * 100) : 0;
    const dist = [1, 2, 3, 4, 5].map(r => feedbacks.filter(f => f.rating === r).length);
    return { total, avg, nps, dist };
  }, [feedbacks]);

  const handleSubmit = () => {
    if (!form.comment.trim()) { toast.error('Please write a comment.', 'Missing details'); return; }
    const p = patients.find(x => x.id === form.patientId);
    addPatientFeedback({
      id: generateId(),
      patientId: form.anonymous ? 'anon' : (form.patientId || 'anon'),
      patientName: form.anonymous ? 'Anonymous' : (p?.name || 'Anonymous'),
      rating: form.rating,
      department: form.department,
      doctorId: form.doctorId || undefined,
      comment: form.comment.trim(),
      date: new Date().toISOString().split('T')[0],
      anonymous: form.anonymous,
    });
    toast.success('Thank you! Your feedback has been recorded.', 'Feedback submitted');
    setShowModal(false);
    setForm({ patientId: '', rating: 5, department: 'General', doctorId: '', comment: '', anonymous: false });
  };

  const filtered = feedbacks.filter(f =>
    f.patientName.toLowerCase().includes(search.toLowerCase()) &&
    (filterRating === null || f.rating === filterRating)
  ).sort((a, b) => b.date.localeCompare(a.date));

  const DEPTS = ['General', 'Cardiology', 'Neurology', 'Pediatrics', 'Emergency', 'Radiology', 'Pharmacy', 'Diet & Nutrition'];

  return (
    <div className="space-y-10 animate-fade-in pb-24">
      <div className="flex flex-col sm:flex-row justify-between items-end gap-6">
        <div>
          <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">Feedback Portal</h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4 flex items-center gap-3">
            <MessageSquare className="h-4 w-4 text-amber-500" /> Patient Voice • Ratings • Net Promoter
          </p>
        </div>
        <button onClick={() => setShowModal(true)} className="bg-amber-500 text-slate-950 px-10 py-5 rounded-[2.5rem] font-black uppercase text-xs tracking-widest shadow-2xl hover:bg-amber-600 transition-all flex items-center gap-4">
          <Plus className="h-5 w-5" /> Give Feedback
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-5">
          <div className="p-4 rounded-2xl bg-amber-50 text-amber-600"><Star className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Avg Rating</p><p className="text-2xl font-black text-slate-900">{stats.avg.toFixed(1)} / 5</p></div>
        </div>
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-5">
          <div className="p-4 rounded-2xl bg-emerald-50 text-emerald-600"><TrendingUp className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">NPS Score</p><p className="text-2xl font-black text-slate-900">{stats.nps}</p></div>
        </div>
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-5">
          <div className="p-4 rounded-2xl bg-blue-50 text-blue-600"><ThumbsUp className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Promoters</p><p className="text-2xl font-black text-slate-900">{feedbacks.filter(f => f.rating >= 5).length}</p></div>
        </div>
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-5">
          <div className="p-4 rounded-2xl bg-rose-50 text-rose-600"><ThumbsDown className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Detractors</p><p className="text-2xl font-black text-slate-900">{feedbacks.filter(f => f.rating <= 2).length}</p></div>
        </div>
      </div>

      {/* Rating distribution */}
      {stats.total > 0 && (
        <div className="bg-white rounded-[3rem] p-8 border border-slate-100 shadow-sm">
          <h3 className="text-lg font-black text-slate-900 uppercase tracking-widest mb-6">Rating Distribution</h3>
          <div className="space-y-3">
            {[5, 4, 3, 2, 1].map(r => (
              <div key={r} className="flex items-center gap-4">
                <span className="text-xs font-black text-slate-500 w-6">{r}★</span>
                <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-400 rounded-full transition-all duration-1000" style={{ width: `${stats.total ? (stats.dist[r - 1] / stats.total) * 100 : 0}%` }} />
                </div>
                <span className="text-xs font-bold text-slate-400 w-8 text-right">{stats.dist[r - 1]}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col sm:flex-row items-center gap-4 px-8 py-5">
        <Search className="h-5 w-5 text-slate-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search feedback…" className="flex-1 bg-transparent outline-none text-sm font-bold" />
        <div className="flex gap-2">
          <button onClick={() => setFilterRating(null)} className={`px-4 py-2 rounded-full text-[9px] font-black uppercase tracking-widest transition-all ${filterRating === null ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}>All</button>
          {[5, 4, 3, 2, 1].map(r => (
            <button key={r} onClick={() => setFilterRating(r)} className={`px-3 py-2 rounded-full text-[9px] font-black uppercase tracking-widest transition-all ${filterRating === r ? 'bg-amber-500 text-slate-950' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}>{r}★</button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Quote} title="No Feedback Yet" description="Feedback submitted by patients will appear here." action={{ label: 'Give Feedback', onClick: () => setShowModal(true) }} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map(f => (
            <div key={f.id} className="bg-white rounded-[3rem] p-8 border border-slate-100 shadow-sm hover:shadow-xl transition-all">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="font-black text-slate-900">{f.anonymous ? 'Anonymous Patient' : f.patientName}</p>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{f.department} • {f.date}</p>
                </div>
                <StarRow value={f.rating} readonly />
              </div>
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                <Quote className="h-4 w-4 text-slate-300 mb-2" />
                <p className="text-slate-700 font-medium text-sm leading-relaxed italic">"{f.comment}"</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Submit modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl"><MessageSquare className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Share Your Experience</h3>
              </div>
              <button onClick={() => setShowModal(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="p-10 space-y-6">
              <div className="text-center py-4 bg-slate-50 rounded-[2rem] border border-slate-100">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">How was your experience?</p>
                <div className="flex justify-center"><StarRow value={form.rating} onChange={v => setForm(f => ({ ...f, rating: v }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Department</label>
                  <select value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-amber-500">
                    {DEPTS.map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Your Name (optional)</label>
                  <select value={form.patientId} onChange={e => setForm(f => ({ ...f, patientId: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-amber-500">
                    <option value="">Anonymous</option>
                    {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Comment</label>
                <textarea value={form.comment} onChange={e => setForm(f => ({ ...f, comment: e.target.value }))} rows={3} placeholder="Tell us about your visit…" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-medium text-sm focus:ring-2 focus:ring-amber-500 resize-none" />
              </div>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={form.anonymous} onChange={e => setForm(f => ({ ...f, anonymous: e.target.checked }))} className="h-4 w-4 accent-amber-500" />
                <span className="text-sm font-bold text-slate-600">Submit anonymously</span>
              </label>
              <button onClick={handleSubmit} className="w-full bg-amber-500 text-slate-950 py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-amber-600 transition-all shadow-xl">Submit Feedback</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FeedbackPortal;
