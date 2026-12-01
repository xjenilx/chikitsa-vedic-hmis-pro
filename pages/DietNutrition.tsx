import React, { useState, useEffect } from 'react';
import { Apple, Plus, X, Flame, Ban, Search, Utensils, Trash2, Activity } from 'lucide-react';
import { getMealPlans, addMealPlan, deleteMealPlan, getPatients, generateId, addNotification } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { EmptyState } from '../components/ui/Loading';
import { MealPlan, Patient } from '../types';

const RESTRICTION_OPTIONS = ['Diabetic', 'Hypertension', 'Low-Sodium', 'Vegan', 'Lactose-Free', 'Gluten-Free', 'Soft Foods', 'Clear Liquids'];

const DietNutrition: React.FC = () => {
  const { toast } = useToast();
  const [plans, setPlans] = useState<MealPlan[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    patientId: '', calories: 2200, breakfast: '', lunch: '', dinner: '', snacks: '',
    restrictions: [] as string[], notes: '',
  });

  useEffect(() => {
    const refresh = () => { setPlans(getMealPlans()); setPatients(getPatients()); };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('chikitsa-update', refresh); };
  }, []);

  const handleSubmit = () => {
    if (!form.patientId) { toast.error('Select a patient.', 'Missing details'); return; }
    const p = patients.find(x => x.id === form.patientId);
    if (!p) return;
    addMealPlan({
      id: generateId(), patientId: p.id, patientName: p.name,
      dailyCalories: form.calories, breakfast: form.breakfast, lunch: form.lunch, dinner: form.dinner, snacks: form.snacks,
      restrictions: form.restrictions, notes: form.notes,
      createdDate: new Date().toISOString().split('T')[0], dietitianId: 'diet-1',
    });
    addNotification({ title: 'Meal Plan Created', message: `Diet plan for ${p.name} — ${form.calories} kcal/day.`, timestamp: 'Just now', read: false, type: 'success' });
    toast.success(`Meal plan created for ${p.name}.`, 'Plan saved');
    setShowModal(false);
    setForm({ patientId: '', calories: 2200, breakfast: '', lunch: '', dinner: '', snacks: '', restrictions: [], notes: '' });
  };

  const filtered = plans.filter(pl => pl.patientName.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-10 animate-fade-in pb-24">
      <div className="flex flex-col sm:flex-row justify-between items-end gap-6">
        <div>
          <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">Diet & Nutrition</h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4 flex items-center gap-3">
            <Apple className="h-4 w-4 text-emerald-500" /> Meal Plans • Calorie Targets • Dietary Restrictions
          </p>
        </div>
        <button onClick={() => setShowModal(true)} className="bg-emerald-600 text-white px-10 py-5 rounded-[2.5rem] font-black uppercase text-xs tracking-widest shadow-2xl hover:bg-emerald-700 transition-all flex items-center gap-4">
          <Plus className="h-5 w-5" /> New Meal Plan
        </button>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 flex items-center gap-4 px-8 py-5">
        <Search className="h-5 w-5 text-slate-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search meal plans by patient…" className="flex-1 bg-transparent outline-none text-sm font-bold" />
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{filtered.length} plans</span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Utensils} title="No Meal Plans" description="Create a diet plan to begin nutrition therapy." action={{ label: 'New Meal Plan', onClick: () => setShowModal(true) }} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {filtered.map(plan => (
            <div key={plan.id} className="bg-white rounded-[4rem] p-10 border border-slate-100 shadow-sm hover:shadow-2xl transition-all group relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:rotate-12 transition-transform text-emerald-500"><Apple className="h-40 w-40" /></div>
              <div className="relative z-10">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="text-3xl font-black text-slate-900 tracking-tighter leading-none">{plan.patientName}</h3>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Created {plan.createdDate}</p>
                  </div>
                  <div className="flex items-center gap-2 bg-amber-50 px-4 py-2 rounded-2xl border border-amber-100">
                    <Flame className="h-5 w-5 text-amber-500" />
                    <span className="font-black text-amber-700">{plan.dailyCalories} kcal</span>
                  </div>
                </div>
                {plan.restrictions.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-6">
                    {plan.restrictions.map(r => (
                      <span key={r} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-50 text-rose-700 text-[9px] font-black uppercase tracking-widest border border-rose-100">
                        <Ban className="h-3 w-3" /> {r}
                      </span>
                    ))}
                  </div>
                )}
                <div className="space-y-4">
                  {[
                    { meal: 'Breakfast', value: plan.breakfast },
                    { meal: 'Lunch', value: plan.lunch },
                    { meal: 'Dinner', value: plan.dinner },
                    { meal: 'Snacks', value: plan.snacks },
                  ].filter(m => m.value).map(m => (
                    <div key={m.meal} className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{m.meal}</p>
                      <p className="text-slate-700 font-medium text-sm">{m.value}</p>
                    </div>
                  ))}
                </div>
                {plan.notes && <p className="text-slate-500 text-sm italic mt-4">{plan.notes}</p>}
                <button onClick={() => { deleteMealPlan(plan.id); toast.info('Meal plan removed.', 'Deleted'); }} className="mt-6 p-3 bg-rose-50 text-rose-600 rounded-2xl hover:bg-rose-100 transition-all">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl"><Apple className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">New Meal Plan</h3>
              </div>
              <button onClick={() => setShowModal(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="p-10 space-y-5 max-h-[70vh] overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Patient</label>
                  <select value={form.patientId} onChange={e => setForm(f => ({ ...f, patientId: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-emerald-500">
                    <option value="">Select…</option>
                    {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Daily Calories</label>
                  <input type="number" value={form.calories} onChange={e => setForm(f => ({ ...f, calories: Number(e.target.value) || 0 }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-emerald-500" />
                </div>
              </div>
              {(['breakfast', 'lunch', 'dinner', 'snacks'] as const).map(meal => (
                <div key={meal}>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">{meal}</label>
                  <input value={form[meal]} onChange={e => setForm(f => ({ ...f, [meal]: e.target.value }))} placeholder={`e.g. Oats, fruits, ${'alu'}…`} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-emerald-500" />
                </div>
              ))}
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Dietary Restrictions</label>
                <div className="flex flex-wrap gap-2">
                  {RESTRICTION_OPTIONS.map(r => {
                    const active = form.restrictions.includes(r);
                    return (
                      <button key={r} onClick={() => setForm(f => ({ ...f, restrictions: active ? f.restrictions.filter(x => x !== r) : [...f.restrictions, r] }))} className={`px-4 py-2 rounded-full text-[9px] font-black uppercase tracking-widest transition-all border-2 ${active ? 'bg-rose-600 text-white border-rose-600' : 'bg-slate-50 text-slate-500 border-slate-100 hover:border-rose-300'}`}>{r}</button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Notes</label>
                <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-medium text-sm focus:ring-2 focus:ring-emerald-500 resize-none" />
              </div>
              <button onClick={handleSubmit} className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-emerald-700 transition-all shadow-xl">Create Plan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DietNutrition;
