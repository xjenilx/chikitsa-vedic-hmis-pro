import React, { useState, useEffect } from 'react';
import {
  Plus, Search, Edit2, X, Clock, BedDouble, QrCode, Loader2, ShieldCheck,
  DollarSign, Users, Building2, Brush, MessageSquare, Ticket, FileText,
  TrendingUp, Star, Phone, UserPlus, Save
} from 'lucide-react';
import {
  getPatients, addPatient, generateId, getBeds, getFeedbacks, addFeedback,
  createBill, getBills, updatePatient, addNotification, recordPayment
} from '../services/mockDatabase';
import { Patient, Role, Gender, Bed, Feedback, Bill } from '../types';import { simulateInsurancePreAuth } from '../services/geminiService';
import { useToast } from '../components/Toast';
import { EmptyState } from '../components/ui/Loading';
import { validate } from '../services/validation';

const ReceptionDashboard: React.FC<{ userRole: Role }> = ({ userRole }) => {
  const { toast } = useToast();
  const [activeSubTab, setActiveSubTab] = useState<'patients' | 'hospitality' | 'billing'>('patients');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [beds, setBeds] = useState<Bed[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [insurancePredict, setInsurancePredict] = useState<any>(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [showBillModal, setShowBillModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState<Bill | null>(null);
  const [paymentForm, setPaymentForm] = useState({ method: 'Cash' as Bill['paymentMethod'], txnId: '' });
  const [formErrors, setFormErrors] = useState<Partial<Record<'name' | 'age' | 'contact', string>>>({});
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [guestForm, setGuestForm] = useState({ patientId: '', guestName: '', relation: 'Spouse', validHours: 24 });
  const [newPatient, setNewPatient] = useState<Partial<Patient>>({
    name: '', age: 0, gender: Gender.MALE, bloodGroup: 'O+', type: 'OPD', insuranceStatus: 'None', contact: ''
  });
  const [billForm, setBillForm] = useState({ patientId: '', description: '', amount: 0 });

  useEffect(() => {
    const refresh = () => {
      setPatients(getPatients());
      setBeds(getBeds());
      setFeedbacks(getFeedbacks());
      setBills(getBills());
    };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('chikitsa-update', refresh);
    };
  }, []);

  const handleInsuranceCheck = async () => {
    setInsurancePredict({ status: 'Simulating...' });
    const res = await simulateInsurancePreAuth(125000, "Spinal Fusion Surgery", "HDFC Ergo");
    setInsurancePredict(res);
  };

  const resetForm = () => {
    setNewPatient({ name: '', age: 0, gender: Gender.MALE, bloodGroup: 'O+', type: 'OPD', insuranceStatus: 'None', contact: '' });
    setFormErrors({});
  };

  const handleRegisterPatient = (e: React.FormEvent) => {
    e.preventDefault();
    const { errors, isValid } = validate(
      { name: String(newPatient.name ?? ''), age: String(newPatient.age ?? ''), contact: String(newPatient.contact ?? '') },
      {
        name: [(v) => !v.trim() ? 'Name is required' : undefined],
        age: [(v) => !v || Number(v) <= 0 ? 'Enter a valid age' : undefined],
        contact: [(v) => !v || !/^[+]?[\d\s-]{7,15}$/.test(v) ? 'Enter a valid contact number' : undefined],
      },
    );
    setFormErrors(errors as any);
    if (!isValid) {
      toast.error(Object.values(errors)[0] || 'Please fix the highlighted fields.', 'Validation');
      return;
    }
    const patient: Patient = {
      ...newPatient,
      id: `P-${generateId().toUpperCase()}`,
      registeredDate: new Date().toISOString().split('T')[0],
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(newPatient.name || '')}&backgroundColor=b6e3f4`
    } as Patient;
    addPatient(patient);
    toast.success(`${patient.name} registered to the institutional registry.`, 'Patient added');
    addNotification({ title: 'New Patient Registered', message: `${patient.name} added to the registry as ${patient.type}.`, timestamp: 'Just now', read: false, type: 'info' });
    setIsRegistering(false);
    resetForm();
  };

  const handleSaveEdit = () => {
    if (!editingPatient) return;
    if (!editingPatient.name.trim()) {
      toast.error('Name cannot be empty.', 'Validation');
      return;
    }
    updatePatient(editingPatient.id, {
      name: editingPatient.name,
      type: editingPatient.type,
      insuranceStatus: editingPatient.insuranceStatus,
      contact: editingPatient.contact,
    });
    toast.success(`${editingPatient.name}'s record updated.`, 'Saved');
    setEditingPatient(null);
  };

  const handleCreateBill = () => {
    if (!billForm.patientId || !billForm.description.trim() || billForm.amount <= 0) {
      toast.error('Select a patient, enter a description and a valid amount.', 'Missing details');
      return;
    }
    const patient = patients.find((p) => p.id === billForm.patientId);
    if (!patient) return;
    const bill: Bill = {
      id: `INV-${generateId().toUpperCase()}`,
      patientId: patient.id,
      patientName: patient.name,
      date: new Date().toISOString().split('T')[0],
      items: [{ description: billForm.description, cost: billForm.amount }],
      total: billForm.amount,
      status: 'Unpaid',
    };
    createBill(bill);
    toast.success(`Invoice ${bill.id} generated for ${patient.name}.`, 'Invoice created');
    addNotification({ title: 'Invoice Generated', message: `${bill.id} for ₹${bill.total.toLocaleString()} created for ${patient.name}.`, timestamp: 'Just now', read: false, type: 'info' });
    setShowBillModal(false);
    setBillForm({ patientId: '', description: '', amount: 0 });
  };

  const handleRecordPayment = () => {
    if (!showPaymentModal) return;
    if (!paymentForm.txnId.trim()) {
      toast.error('Enter a transaction ID or reference number.', 'Missing details');
      return;
    }
    recordPayment(showPaymentModal.id, paymentForm.method, paymentForm.txnId.trim());
    addNotification({
      title: 'Payment Recorded',
      message: `${showPaymentModal.id} settled via ${paymentForm.method}. Txn: ${paymentForm.txnId.trim()}.`,
      timestamp: 'Just now', read: false, type: 'success',
    });
    toast.success(`Payment recorded for invoice ${showPaymentModal.id}.`, 'Invoice paid');
    setShowPaymentModal(null);
    setPaymentForm({ method: 'Cash', txnId: '' });
  };

  const handlePrintBill = (b: Bill) => {
    const lines = [
      `╔══════════════════════════════════════════════╗`,
      `║           CHIKITSA — PAYMENT RECEIPT          ║`,
      `╚══════════════════════════════════════════════╝`,
      ``,
      `Invoice No : ${b.id}`,
      `Patient    : ${b.patientName}`,
      `Date       : ${b.date}`,
      ``,
      `── ITEMS ──────────────────────────────────────`,
      ...b.items.map(item => `  ${item.description.padEnd(30)} ₹${item.cost.toLocaleString()}`),
      ``,
      `── TOTAL ──────────────────────────────────────`,
      `  GRAND TOTAL                       ₹${b.total.toLocaleString()}`,
      ``,
      `  Payment Status : ${b.status}`,
      b.paymentMethod ? `  Payment Method : ${b.paymentMethod}` : '',
      b.transactionId  ? `  Transaction ID : ${b.transactionId}` : '',
      b.tpaStatus      ? `  TPA Status     : ${b.tpaStatus}` : '',
      ``,
      `════════════════════════════════════════════════`,
      `  Thank you for choosing Chikitsa Hospital.`,
      `  Generated: ${new Date().toLocaleString('en-IN')}`,
    ].filter(l => l !== undefined).join('\n');
    const blob = new Blob([lines], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Receipt_${b.id}_${b.patientName.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Receipt downloaded for ${b.id}.`, 'Printed');
  };

  const SentimentWidget = () => (
    <div className="bg-indigo-600 p-12 rounded-[4rem] text-white shadow-2xl relative overflow-hidden group">
       <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:rotate-12 transition-transform"><MessageSquare className="h-64 w-64" /></div>
       <div className="relative z-10">
          <div className="flex items-center gap-4 mb-10"><div className="p-4 bg-white/10 rounded-2xl border border-white/10"><TrendingUp className="h-8 w-8 text-amber-400"/></div><h3 className="text-4xl font-black tracking-tighter uppercase">NPS Sentiment</h3></div>
          <div className="grid grid-cols-2 gap-8 mb-10">
             <div className="p-8 bg-white/5 rounded-[2.5rem] border border-white/10"><p className="text-[10px] font-black uppercase text-slate-400 mb-2">Institutional NPS</p><p className="text-5xl font-black">78</p></div>
             <div className="p-8 bg-white/5 rounded-[2.5rem] border border-white/10"><p className="text-[10px] font-black uppercase text-slate-400 mb-2">Accreditation</p><p className="text-5xl font-black">NABH</p></div>
          </div>
          <div className="space-y-4">
             {feedbacks.slice(0, 2).map(f => (
                <div key={f.id} className="p-6 bg-white/5 rounded-2xl border border-white/10 italic text-sm">"{f.comment}"</div>
             ))}
             {feedbacks.length === 0 && <div className="p-6 bg-white/5 rounded-2xl border border-white/10 italic text-sm text-slate-300">No feedback yet.</div>}
          </div>
       </div>
    </div>
  );

  return (
    <div className="space-y-12 animate-fade-in pb-24">
      <div className="flex flex-col md:flex-row justify-between items-end gap-6">
        <div>
          <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">Institutional Node</h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4">Registry Control • Hospitality Flow • Revenue Node</p>
        </div>
        <div className="flex bg-white rounded-[2.5rem] shadow-sm border border-slate-100 p-2">
          {['patients', 'hospitality', 'billing'].map(tab => (
            <button key={tab} onClick={() => setActiveSubTab(tab as any)} className={`px-12 py-4 rounded-[2rem] text-[10px] font-black uppercase tracking-widest transition-all ${activeSubTab === tab ? 'bg-slate-900 text-white shadow-2xl' : 'text-slate-400 hover:text-slate-600'}`}>{tab}</button>
          ))}
        </div>
      </div>

      {activeSubTab === 'patients' && (
        <div className="space-y-12">
          <div className="flex gap-8">
            <div className="flex-1 bg-white p-8 rounded-[3rem] shadow-sm border border-slate-100 flex items-center gap-10 group">
               <Search className="h-10 w-10 text-slate-200 group-focus-within:text-blue-600 transition-all" />
               <input placeholder="Search patients by name..." className="w-full bg-transparent outline-none font-black text-3xl placeholder:text-slate-200" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
            <button 
              onClick={() => setIsRegistering(true)}
              className="bg-blue-600 text-white px-12 py-6 rounded-[3rem] font-black uppercase text-xs tracking-widest shadow-2xl hover:bg-blue-700 transition-all flex items-center gap-4"
            >
              <UserPlus className="h-6 w-6" /> Register Patient
            </button>
          </div>

          <div className="bg-white rounded-[5rem] shadow-sm border border-slate-100 overflow-hidden">
            {patients.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase())).length === 0 ? (
              <EmptyState icon={Users} title="No Patients" description="No patients match the search. Register a new patient to begin." action={{ label: 'Register Patient', onClick: () => setIsRegistering(true) }} />
            ) : (
             <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-400 text-[10px] font-black uppercase tracking-widest border-b">
                   <tr><th className="px-12 py-10">Patient Identity</th><th className="px-12 py-10">Accreditation</th><th className="px-12 py-10 text-center">Status</th><th className="px-12 py-10 text-right">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                   {patients.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase())).map(p => (
                     <tr key={p.id} className="hover:bg-slate-50/50 transition-all group">
                        <td className="px-12 py-12">
                           <div className="flex items-center gap-10">
                              <div className="h-24 w-24 bg-slate-900 rounded-[2.2rem] flex items-center justify-center text-white font-black text-4xl shadow-2xl group-hover:scale-105 transition-transform overflow-hidden">
                                {p.avatar ? <img src={p.avatar} alt={p.name} className="w-full h-full object-cover" /> : p.name.charAt(0)}
                              </div>
                              <div>
                                 <p className="font-black text-3xl text-slate-900 tracking-tighter leading-none mb-3">{p.name}</p>
                                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-3"><Ticket className="h-3 w-3"/> ID: {p.id.toUpperCase()}</p>
                              </div>
                           </div>
                        </td>
                        <td className="px-12 py-12"><p className="text-sm font-black text-slate-700 uppercase">{p.insuranceProvider || 'Direct'}</p><span className={`px-5 py-1.5 rounded-2xl text-[8px] font-black uppercase tracking-widest ${p.insuranceStatus === 'Verified' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{p.insuranceStatus}</span></td>
                        <td className="px-12 py-12 text-center"><span className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest ${p.type === 'IPD' ? 'bg-blue-900 text-white' : 'bg-slate-100 text-slate-400'}`}>{p.type} Registry</span></td>
                        <td className="px-12 py-12 text-right"><button onClick={() => setEditingPatient(p)} className="p-6 bg-slate-50 hover:bg-blue-600 hover:text-white rounded-[2.2rem] transition-all"><Edit2 className="h-6 w-6" /></button></td>
                     </tr>
                   ))}
                </tbody>
             </table>
            )}
          </div>
        </div>
      )}

      {/* New Patient Registration Modal */}
      {isRegistering && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
           <div className="bg-white w-full max-w-4xl rounded-[5rem] overflow-hidden flex flex-col shadow-2xl animate-fade-in">
              <div className="p-12 border-b bg-slate-50 flex justify-between items-center">
                 <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase">New Registry Node</h2>
                 <button onClick={() => { setIsRegistering(false); resetForm(); }} className="p-4 hover:bg-slate-200 rounded-full transition-all"><X className="h-8 w-8 text-slate-400" /></button>
              </div>
              <form onSubmit={handleRegisterPatient} className="p-16 space-y-12">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-4">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Full Legal Name</label>
                       <input 
                         className={`w-full bg-slate-50 border-none px-8 py-6 rounded-[2rem] font-bold text-xl outline-none focus:ring-4 ${formErrors.name ? 'ring-4 ring-rose-200' : 'focus:ring-blue-100'}`}
                         placeholder="Enter name"
                         value={newPatient.name}
                         onChange={e => setNewPatient({...newPatient, name: e.target.value})}
                       />
                       {formErrors.name && <p className="text-rose-500 text-xs font-bold">{formErrors.name}</p>}
                    </div>
                    <div className="space-y-4">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Biological Age</label>
                       <input 
                         type="number"
                         className={`w-full bg-slate-50 border-none px-8 py-6 rounded-[2rem] font-bold text-xl outline-none ${formErrors.age ? 'ring-4 ring-rose-200' : 'focus:ring-4 focus:ring-blue-100'}`}
                         placeholder="Enter age"
                         value={newPatient.age || ''}
                         onChange={e => setNewPatient({...newPatient, age: parseInt(e.target.value) || 0})}
                       />
                       {formErrors.age && <p className="text-rose-500 text-xs font-bold">{formErrors.age}</p>}
                    </div>
                    <div className="space-y-4">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Contact Number</label>
                       <input 
                         className={`w-full bg-slate-50 border-none px-8 py-6 rounded-[2rem] font-bold text-xl outline-none ${formErrors.contact ? 'ring-4 ring-rose-200' : 'focus:ring-4 focus:ring-blue-100'}`}
                         placeholder="e.g. 9876543210"
                         value={newPatient.contact}
                         onChange={e => setNewPatient({...newPatient, contact: e.target.value})}
                       />
                       {formErrors.contact && <p className="text-rose-500 text-xs font-bold">{formErrors.contact}</p>}
                    </div>
                    <div className="space-y-4">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Registry Sector</label>
                       <select 
                         className="w-full bg-slate-50 border-none px-8 py-6 rounded-[2rem] font-bold text-xl outline-none focus:ring-4 focus:ring-blue-100 appearance-none"
                         value={newPatient.type}
                         onChange={e => setNewPatient({...newPatient, type: e.target.value as any})}
                       >
                         <option value="OPD">Outpatient (OPD)</option>
                         <option value="IPD">Inpatient (IPD)</option>
                         <option value="ER">Emergency (ER)</option>
                       </select>
                    </div>
                    <div className="space-y-4">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Hematology Group</label>
                       <select 
                         className="w-full bg-slate-50 border-none px-8 py-6 rounded-[2rem] font-bold text-xl outline-none focus:ring-4 focus:ring-blue-100 appearance-none"
                         value={newPatient.bloodGroup}
                         onChange={e => setNewPatient({...newPatient, bloodGroup: e.target.value})}
                       >
                         {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(g => <option key={g} value={g}>{g}</option>)}
                       </select>
                    </div>
                    <div className="space-y-4">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Gender</label>
                       <select 
                         className="w-full bg-slate-50 border-none px-8 py-6 rounded-[2rem] font-bold text-xl outline-none focus:ring-4 focus:ring-blue-100 appearance-none"
                         value={newPatient.gender}
                         onChange={e => setNewPatient({...newPatient, gender: e.target.value as Gender})}
                       >
                         <option value={Gender.MALE}>Male</option>
                         <option value={Gender.FEMALE}>Female</option>
                         <option value={Gender.OTHER}>Other</option>
                       </select>
                    </div>
                 </div>
                 <button className="w-full bg-slate-900 text-white py-8 rounded-[2.5rem] font-black uppercase tracking-widest text-sm hover:bg-blue-600 transition-all flex items-center justify-center gap-4">
                   <Save className="h-6 w-6" /> Finalize Registration
                 </button>
              </form>
           </div>
        </div>
      )}

      {/* Edit Patient Modal */}
      {editingPatient && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[4rem] overflow-hidden shadow-2xl animate-fade-in">
            <div className="p-8 border-b bg-slate-50 flex justify-between items-center">
              <h2 className="text-2xl font-black text-slate-900 tracking-tighter uppercase">Edit Patient</h2>
              <button onClick={() => setEditingPatient(null)} className="p-3 hover:bg-slate-200 rounded-full transition-all"><X className="h-6 w-6 text-slate-400" /></button>
            </div>
            <div className="p-10 space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Name</label>
                <input value={editingPatient.name} onChange={(e) => setEditingPatient({ ...editingPatient, name: e.target.value })} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Contact</label>
                <input value={editingPatient.contact || ''} onChange={(e) => setEditingPatient({ ...editingPatient, contact: e.target.value })} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Type</label>
                  <select value={editingPatient.type} onChange={(e) => setEditingPatient({ ...editingPatient, type: e.target.value as Patient['type'] })} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                    <option value="OPD">OPD</option><option value="IPD">IPD</option><option value="ER">ER</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Insurance</label>
                  <select value={editingPatient.insuranceStatus} onChange={(e) => setEditingPatient({ ...editingPatient, insuranceStatus: e.target.value as Patient['insuranceStatus'] })} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                    <option value="Verified">Verified</option><option value="Pending">Pending</option><option value="Rejected">Rejected</option><option value="None">None</option>
                  </select>
                </div>
              </div>
              <button onClick={handleSaveEdit} className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 transition-all shadow-xl">Save Changes</button>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'hospitality' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
           <div className="lg:col-span-4 space-y-10"><SentimentWidget /></div>
           <div className="lg:col-span-8 bg-white rounded-[4rem] p-16 shadow-sm border border-slate-100">
              <h3 className="text-4xl font-black text-slate-900 mb-16 uppercase tracking-tighter">Guest Logistics Hub</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="p-10 bg-slate-50 rounded-[3.5rem] border border-slate-100 flex flex-col justify-between group hover:bg-white hover:shadow-2xl transition-all">
                    <div>
                       <div className="p-6 bg-amber-500 rounded-[2rem] text-white w-fit shadow-xl mb-10"><Ticket className="h-10 w-10"/></div>
                       <h4 className="text-3xl font-black text-slate-800 leading-none mb-4">Relative Pass Management</h4>
                       <p className="text-slate-500 font-medium leading-relaxed">Issue institutional guest passes linked to IPD bed registries.</p>
                    </div>
                    <button onClick={() => setShowGuestModal(true)} className="mt-12 w-full bg-slate-900 text-white py-6 rounded-[2rem] font-black uppercase text-xs tracking-widest hover:bg-amber-600 transition-all flex items-center justify-center gap-3"><QrCode className="h-5 w-5" /> Generate Virtual Pass</button>
                 </div>
                 <div className="p-10 bg-slate-50 rounded-[3.5rem] border border-slate-100 flex flex-col justify-between group hover:bg-white hover:shadow-2xl transition-all">
                    <div>
                       <div className="p-6 bg-blue-600 rounded-[2rem] text-white w-fit shadow-xl mb-10"><Brush className="h-10 w-10"/></div>
                       <h4 className="text-3xl font-black text-slate-800 leading-none mb-4">Linen & Laundry Control</h4>
                       <p className="text-slate-500 font-medium leading-relaxed">Real-time status of hospital-grade hygiene supply cycles.</p>
                    </div>
                    <button onClick={() => toast.info('Supply audit log is maintained under Sanitation.', 'Info')} className="mt-12 w-full bg-slate-100 text-slate-400 py-6 rounded-[2rem] font-black uppercase text-xs tracking-widest hover:bg-slate-200 transition-all">Supply Audit Log</button>
                 </div>
              </div>
           </div>
        </div>
      )}

      {activeSubTab === 'billing' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
           <div className="lg:col-span-4 bg-slate-900 rounded-[4rem] p-16 text-white shadow-2xl relative overflow-hidden flex flex-col justify-between min-h-[650px]">
              <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none"><DollarSign className="h-96 w-96 rotate-12" /></div>
              <div className="relative z-10">
                 <h3 className="text-4xl font-black mb-6 uppercase tracking-tighter">Settlement Core</h3>
                 <p className="text-slate-400 font-medium leading-relaxed">Predict TPA insurance settlement success and generate GST compliant invoices.</p>
              </div>
              <div className="space-y-8 relative z-10">
                 <div className="bg-white/5 p-10 rounded-[3rem] border border-white/10 backdrop-blur-3xl">
                    <p className="text-amber-500 font-black uppercase text-[10px] mb-6 tracking-widest">TPA Simulator</p>
                    <button onClick={handleInsuranceCheck} className="w-full bg-amber-500 text-slate-950 py-6 rounded-[2rem] font-black uppercase text-xs tracking-widest shadow-2xl hover:scale-105 transition-all">Launch Simulation</button>
                    {insurancePredict && (
                       <div className="mt-8 space-y-4 animate-fade-in">
                          <div className="flex justify-between items-center text-xs font-bold"><span>Probability</span><span className="text-amber-400 font-black">{insurancePredict.probability || 0}%</span></div>
                          <p className="text-xs text-slate-400 italic font-medium leading-relaxed">"{insurancePredict.notes}"</p>
                       </div>
                    )}
                 </div>
                 <button onClick={() => setShowBillModal(true)} className="w-full bg-blue-600 text-white py-6 rounded-[2rem] font-black uppercase text-xs tracking-widest shadow-2xl hover:bg-blue-700 transition-all flex items-center justify-center gap-3"><Plus className="h-5 w-5" /> Generate Invoice</button>
              </div>
           </div>
           <div className="lg:col-span-8 bg-white rounded-[4rem] p-16 shadow-sm border border-slate-100">
              <h3 className="text-4xl font-black text-slate-900 mb-16 uppercase tracking-tighter">Institutional Revenue Ledger</h3>
              {bills.length === 0 ? (
                <EmptyState icon={DollarSign} title="No Invoices" description="No invoices have been generated yet. Use Generate Invoice to create one." action={{ label: 'Generate Invoice', onClick: () => setShowBillModal(true) }} />
              ) : (
              <div className="space-y-8">
                 {bills.map(b => (
                    <div key={b.id} className="bg-slate-50 p-10 rounded-[3.5rem] border border-slate-100 flex items-center justify-between group hover:bg-white hover:shadow-2xl transition-all">
                       <div className="flex items-center gap-10">
                          <div className="p-6 bg-white rounded-[1.8rem] text-slate-900 shadow-sm border border-slate-100"><Building2 className="h-10 w-10"/></div>
                          <div>
                             <p className="font-black text-2xl text-slate-800">{b.id}</p>
                             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{b.patientName} • {b.date} • Status: {b.status}</p>
                          </div>
                       </div>
                       <div className="flex items-center gap-6">
                         <p className="text-4xl font-black text-slate-900 tracking-tighter">₹{b.total.toLocaleString()}.00</p>
                         <button
                           onClick={() => handlePrintBill(b)}
                           className="bg-slate-100 text-slate-700 px-5 py-2 rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-slate-200 transition-all shadow-sm whitespace-nowrap"
                           title="Download receipt"
                         >
                           🖨 Print
                         </button>
                         {b.status !== 'Paid' && (
                           <button
                             onClick={() => { setShowPaymentModal(b); setPaymentForm({ method: 'Cash', txnId: '' }); }}
                             className="bg-emerald-600 text-white px-6 py-3 rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-emerald-700 transition-all shadow-lg whitespace-nowrap"
                           >
                             Record Payment
                           </button>
                         )}
                         {b.status === 'Paid' && (
                           <span className="px-5 py-2 rounded-2xl bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase tracking-widest">Paid</span>
                         )}
                       </div>
                    </div>
                 ))}
              </div>
              )}
           </div>
        </div>
      )}

      {/* Generate Invoice Modal */}
      {showBillModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[4rem] overflow-hidden shadow-2xl animate-fade-in">
            <div className="p-8 border-b bg-slate-50 flex justify-between items-center">
              <h2 className="text-2xl font-black text-slate-900 tracking-tighter uppercase">Generate Invoice</h2>
              <button onClick={() => setShowBillModal(false)} className="p-3 hover:bg-slate-200 rounded-full transition-all"><X className="h-6 w-6 text-slate-400" /></button>
            </div>
            <div className="p-10 space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Patient</label>
                <select value={billForm.patientId} onChange={(e) => setBillForm({ ...billForm, patientId: e.target.value })} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                  <option value="">Select patient...</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Description</label>
                <input value={billForm.description} onChange={(e) => setBillForm({ ...billForm, description: e.target.value })} placeholder="e.g. Consultation + Diagnostics" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Amount (₹)</label>
                <input type="number" min={0} value={billForm.amount || ''} onChange={(e) => setBillForm({ ...billForm, amount: Number(e.target.value) || 0 })} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <button onClick={handleCreateBill} className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 transition-all shadow-xl">Create Invoice</button>
            </div>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[4rem] overflow-hidden shadow-2xl animate-fade-in">
            <div className="p-8 border-b bg-slate-50 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-black text-slate-900 tracking-tighter uppercase">Record Payment</h2>
                <p className="text-xs text-slate-400 font-bold mt-1">{showPaymentModal.id} · ₹{showPaymentModal.total.toLocaleString()}</p>
              </div>
              <button onClick={() => setShowPaymentModal(null)} className="p-3 hover:bg-slate-200 rounded-full transition-all"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="p-8 space-y-5">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Payment Method</label>
                <div className="grid grid-cols-2 gap-3">
                  {(['Cash', 'Card', 'UPI', 'Insurance'] as const).map(m => (
                    <button
                      key={m}
                      onClick={() => setPaymentForm(f => ({ ...f, method: m }))}
                      className={`py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all border-2 ${paymentForm.method === m ? 'bg-slate-900 text-white border-slate-900 shadow-xl' : 'bg-slate-50 text-slate-500 border-slate-100 hover:border-slate-300'}`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Transaction ID / Reference</label>
                <input
                  value={paymentForm.txnId}
                  onChange={e => setPaymentForm(f => ({ ...f, txnId: e.target.value }))}
                  placeholder="e.g. UPI-2024-XXXX or CASH-RECEIPT-001"
                  className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <button onClick={handleRecordPayment} className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-emerald-700 transition-all shadow-xl">
                Confirm Settlement
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Guest Pass Modal */}
      {showGuestModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[4rem] overflow-hidden shadow-2xl animate-fade-in">
            <div className="p-8 border-b bg-slate-50 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl"><QrCode className="h-6 w-6" /></div>
                <h2 className="text-xl font-black text-slate-900 tracking-tighter uppercase">Guest Pass</h2>
              </div>
              <button onClick={() => setShowGuestModal(false)} className="p-3 hover:bg-slate-200 rounded-full transition-all"><X className="h-6 w-6 text-slate-400" /></button>
            </div>
            <div className="p-8 space-y-5">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Patient (IPD)</label>
                <select value={guestForm.patientId} onChange={e => setGuestForm(f => ({ ...f, patientId: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-amber-500">
                  <option value="">Select patient…</option>
                  {patients.filter(p => p.type === 'IPD').map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Guest Name</label>
                  <input value={guestForm.guestName} onChange={e => setGuestForm(f => ({ ...f, guestName: e.target.value }))} placeholder="Visitor's name" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-amber-500" />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Relation</label>
                  <select value={guestForm.relation} onChange={e => setGuestForm(f => ({ ...f, relation: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-amber-500">
                    {['Spouse', 'Parent', 'Child', 'Sibling', 'Friend', 'Other'].map(r => <option key={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Valid For (hours)</label>
                <select value={guestForm.validHours} onChange={e => setGuestForm(f => ({ ...f, validHours: Number(e.target.value) }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-amber-500">
                  {[2, 4, 8, 12, 24, 48].map(h => <option key={h} value={h}>{h} hours</option>)}
                </select>
              </div>
              {guestForm.patientId && guestForm.guestName && (
                <div className="bg-amber-50 rounded-[2rem] p-6 border border-amber-100 text-center">
                  <p className="text-[9px] font-black text-amber-500 uppercase tracking-widest mb-3">Virtual Pass QR</p>
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(`CHIKITSA GUEST PASS | Guest: ${guestForm.guestName} | For: ${patients.find(p => p.id === guestForm.patientId)?.name || ''} | Relation: ${guestForm.relation} | Valid: ${guestForm.validHours}h | Issued: ${new Date().toLocaleString()}`)}`}
                    className="h-40 w-40 mx-auto rounded-2xl shadow-lg"
                    alt="Guest Pass QR"
                  />
                  <p className="text-xs font-black text-amber-700 mt-3">{guestForm.guestName} · {guestForm.relation} · {guestForm.validHours}h</p>
                </div>
              )}
              <button
                onClick={() => {
                  if (!guestForm.patientId || !guestForm.guestName.trim()) { toast.error('Select patient and enter guest name.', 'Missing details'); return; }
                  toast.success(`Guest pass issued for ${guestForm.guestName} — valid ${guestForm.validHours} hours.`, 'Pass issued');
                  addNotification({ title: 'Guest Pass Issued', message: `${guestForm.guestName} (${guestForm.relation}) admitted to visit ${patients.find(p => p.id === guestForm.patientId)?.name}.`, timestamp: 'Just now', read: false, type: 'info' });
                  setShowGuestModal(false);
                  setGuestForm({ patientId: '', guestName: '', relation: 'Spouse', validHours: 24 });
                }}
                className="w-full bg-amber-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-amber-700 transition-all shadow-xl"
              >
                Issue Pass
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReceptionDashboard;
