import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import { 
  Users, DollarSign, Activity, Shield, Siren, ShieldAlert, Waves, Layers, Navigation, Truck, UserPlus, Search, X 
} from 'lucide-react';
import { getPatients, getUsers, getBedStatus, getAmbulances, getBeds, addUser, generateId, getBills, getFeedbacks, updateAmbulance, updateUser as dbUpdateUser } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { User, Role, Ambulance, Bed } from '../types';

const VisualBedNode: React.FC<{ bed: Bed }> = ({ bed }) => {
  const statusColors: any = {
    'Available': 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    'Occupied': 'bg-blue-600/10 text-blue-400 border-blue-600/20',
    'Maintenance': 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    'Cleaning': 'bg-slate-400/10 text-slate-400 border-slate-400/20',
    'Reserved': 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
  };

  return (
    <div className={`p-6 rounded-[2.5rem] border-2 transition-all group relative overflow-hidden ${statusColors[bed.status]} ${bed.priority === 'Critical' ? 'animate-pulse shadow-[0_0_30px_rgba(239,68,68,0.2)] border-rose-600/50' : ''}`}>
      <div className="flex justify-between items-start mb-4">
        <p className="text-[10px] font-black uppercase tracking-widest opacity-60">#{bed.number}</p>
        <div className={`h-2.5 w-2.5 rounded-full ${bed.status === 'Available' ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]' : 'bg-blue-500'}`}></div>
      </div>
      <div className="relative z-10">
        <h4 className="font-black text-xl tracking-tighter leading-none mb-1 text-slate-900">{bed.patientName || 'Vacant Node'}</h4>
        <p className="text-[8px] font-bold uppercase tracking-widest opacity-50">{bed.department} • {bed.type}</p>
      </div>
      {bed.vitalsAlert && (
        <div className="absolute top-0 right-0 p-2 text-rose-600">
          <ShieldAlert className="h-5 w-5 animate-bounce" />
        </div>
      )}
    </div>
  );
};

const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'pulse' | 'hr' | 'trauma' | 'ward'>('pulse');
  const [users, setUsers] = useState<User[]>([]);
  const [patientsCount, setPatientsCount] = useState(0);
  const [ambulances, setAmbulances] = useState<Ambulance[]>([]);
  const [bedStatus, setBedStatus] = useState<any[]>([]);
  const [beds, setBeds] = useState<Bed[]>([]);
  const [surgeAlert, setSurgeAlert] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showOnboard, setShowOnboard] = useState(false);
  const [showEditStaff, setShowEditStaff] = useState<User | null>(null);
  const [editStaffForm, setEditStaffForm] = useState({ name: '', role: Role.DOCTOR, email: '', department: '', status: 'Online' as User['status'] });
  const [newStaff, setNewStaff] = useState({ name: '', role: Role.DOCTOR, email: '', department: '' });
  const [liveRevenue, setLiveRevenue] = useState(0);
  const [liveComplaints, setLiveComplaints] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    refresh();
    const handleRefresh = () => refresh();
    window.addEventListener('storage', handleRefresh);
    const surgeInterval = setInterval(() => setSurgeAlert(prev => !prev), 2000);
    return () => {
      window.removeEventListener('storage', handleRefresh);
      clearInterval(surgeInterval);
    }
  }, []);

  const refresh = () => {
    setUsers(getUsers());
    setPatientsCount(getPatients().length);
    setAmbulances(getAmbulances());
    setBedStatus(getBedStatus());
    setBeds(getBeds());
    // Live revenue: sum of all paid + partial bills
    const bills = getBills();
    setLiveRevenue(bills.reduce((sum, b) => sum + (b.status !== 'Unpaid' ? b.total : 0), 0));
    // Complaints count from feedback
    setLiveComplaints(getFeedbacks().length);
  };

  const handleOnboard = () => {
    if (!newStaff.name.trim() || !newStaff.email.trim()) {
      toast.error('Name and email are required.', 'Missing details');
      return;
    }
    addUser({
      id: generateId(),
      name: newStaff.name.trim(),
      role: newStaff.role,
      email: newStaff.email.trim(),
      department: newStaff.department || undefined,
      status: 'Online',
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(newStaff.name)}`,
    });
    toast.success(`${newStaff.name.trim()} onboarded to the faculty registry.`, 'Staff added');
    setShowOnboard(false);
    setNewStaff({ name: '', role: Role.DOCTOR, email: '', department: '' });
  };

  const handleInterceptAmbulance = (amb: Ambulance) => {
    const nextStatus: Record<Ambulance['status'], Ambulance['status']> = {
      Available: 'On-Call',
      'On-Call': 'Available',
      Maintenance: 'Available',
    };
    updateAmbulance(amb.id, { status: nextStatus[amb.status] });
    toast.info(`${amb.plate} → ${nextStatus[amb.status]}`, 'Ambulance status updated');
    refresh();
  };

  const handleEditStaff = (u: User) => {
    setEditStaffForm({ name: u.name, role: u.role, email: u.email || '', department: u.department || '', status: u.status });
    setShowEditStaff(u);
  };

  const handleSaveEdit = () => {
    if (!showEditStaff) return;
    if (!editStaffForm.name.trim()) { toast.error('Name is required.', 'Validation'); return; }
    dbUpdateUser({ id: showEditStaff.id, name: editStaffForm.name.trim(), role: editStaffForm.role, email: editStaffForm.email.trim(), department: editStaffForm.department || undefined, status: editStaffForm.status as User['status'] });
    toast.success(`${editStaffForm.name.trim()} profile updated.`, 'Saved');
    setShowEditStaff(null);
    refresh();
  };

  const handleDeleteStaff = (u: User) => {
    if (!window.confirm(`Remove ${u.name} from the faculty registry?`)) return;
    // Filter them out of localStorage directly
    const updated = getUsers().filter(x => x.id !== u.id);
    localStorage.setItem('chikitsa_pro_v3_users', JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('chikitsa-update'));
    toast.success(`${u.name} removed from registry.`, 'Deleted');
    refresh();
  };

  return (
    <div className="space-y-12 pb-24 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-end gap-8">
        <div>
           <h2 className="text-7xl font-black text-slate-900 tracking-tighter uppercase leading-none">Command Hub</h2>
           <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4">Nerve Center • Institutional Nerve System • Live Metrics</p>
        </div>
        <div className="flex bg-white rounded-[2.5rem] p-3 shadow-sm border border-slate-100">
           {[
             { id: 'pulse', icon: Activity, label: 'Pulse' },
             { id: 'ward', icon: Layers, label: 'Visual Ward' },
             { id: 'hr', icon: Users, label: 'Faculty' },
             { id: 'trauma', icon: Siren, label: 'Trauma' }
           ].map(t => (
             <button key={t.id} onClick={() => setActiveTab(t.id as any)} className={`px-10 py-5 rounded-[2rem] text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-3 ${activeTab === t.id ? 'bg-slate-900 text-white shadow-2xl' : 'text-slate-400 hover:text-slate-600'}`}>
               <t.icon className="h-4 w-4" /> {t.label}
             </button>
           ))}
        </div>
      </div>

      {activeTab === 'pulse' && (
        <div className="space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { title: 'Total Census', value: patientsCount, icon: Users, color: 'text-blue-600' },
              { title: 'Surge Capacity', value: `${bedStatus.length ? Math.round(bedStatus.reduce((s, d) => s + (d.total > 0 ? ((d.total - d.available) / d.total) * 100 : 0), 0) / bedStatus.length) : 0}%`, icon: Activity, color: 'text-amber-600' },
              { title: 'Revenue Settled', value: liveRevenue > 0 ? `₹${(liveRevenue/100000).toFixed(1)}L` : '₹0', icon: DollarSign, color: 'text-emerald-600' },
              { title: 'Feedback Count', value: liveComplaints, icon: Shield, color: 'text-indigo-600' }
            ].map((stat, i) => (
              <div key={i} className="bg-white p-12 rounded-[4rem] border border-slate-100 relative overflow-hidden group hover:shadow-2xl transition-all">
                <div className={`absolute top-0 right-0 p-8 opacity-5 group-hover:rotate-12 transition-all ${stat.color}`}><stat.icon className="h-48 w-48" /></div>
                <div className="relative z-10">
                  <div className={`p-6 rounded-[2.2rem] shadow-inner bg-slate-50 ${stat.color} w-fit mb-12`}><stat.icon className="h-8 w-8" /></div>
                  <h3 className="text-6xl font-black text-slate-900 tracking-tighter mb-2">{stat.value}</h3>
                  <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{stat.title}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-8 bg-white p-16 rounded-[5rem] shadow-sm border border-slate-100 min-h-[550px] flex flex-col">
              <h3 className="text-3xl font-black text-slate-800 mb-12 uppercase tracking-tighter">Institutional Bed Flow</h3>
              <div className="flex-1 w-full" style={{ minHeight: '400px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bedStatus}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9"/>
                    <XAxis 
                      dataKey="department" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 'bold'} as any}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{fill: '#94a3b8', fontSize: 10} as any}
                    />
                    <Tooltip 
                      cursor={{fill: '#f8fafc'}} 
                      contentStyle={{borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.1)'}}
                    />
                    <Bar dataKey="total" fill="#0f172a" radius={[20, 20, 0, 0]} barSize={60}>
                       {bedStatus.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.surgeScore > 75 ? '#f43f5e' : '#0f172a'} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="lg:col-span-4 bg-slate-950 p-16 rounded-[5rem] text-white relative overflow-hidden shadow-2xl flex flex-col justify-between">
              <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none"><Waves className="h-96 w-96 text-blue-500 rotate-45" /></div>
              <div>
                <h3 className="text-4xl font-black mb-6 uppercase tracking-tighter text-blue-500">Resource Pulse</h3>
                <p className="text-slate-400 font-medium leading-relaxed">Medical Oxygen, Reserve Blood, and Power grid status.</p>
              </div>
              <div className="space-y-8">
                <div className="bg-white/5 p-10 rounded-[3rem] border border-white/10">
                  <p className="text-blue-500 font-black uppercase text-[10px] mb-2 tracking-widest">Global O2 Reserve</p>
                  <p className="text-5xl font-black">94.2%</p>
                </div>
                <div className="bg-white/5 p-10 rounded-[3rem] border border-white/10">
                   <p className="text-amber-500 font-black uppercase text-[10px] mb-2 tracking-widest">Surge Buffer</p>
                   <p className="text-5xl font-black">28% <span className="text-xs text-rose-500">RESTRICTED</span></p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'ward' && (
        <div className="animate-fade-in space-y-12">
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {Array.from(new Set(beds.map(b => b.department))).map(dept => (
                <div key={dept} className="bg-white p-12 rounded-[5rem] border border-slate-100 shadow-sm flex flex-col">
                   <h3 className="text-3xl font-black text-slate-900 mb-10 uppercase tracking-tighter">{dept} Sector</h3>
                   <div className="grid grid-cols-2 gap-4">
                      {beds.filter(b => b.department === dept).map(bed => (
                        <VisualBedNode key={bed.id} bed={bed} />
                      ))}
                   </div>
                </div>
              ))}
           </div>
        </div>
      )}

      {activeTab === 'trauma' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 animate-fade-in">
           <div className="lg:col-span-4 space-y-12">
              <div className="bg-rose-600 rounded-[5rem] p-16 text-white shadow-2xl relative overflow-hidden group">
                 <div className={`absolute top-0 right-0 p-12 opacity-10 transition-all ${surgeAlert ? 'scale-125 rotate-12' : 'scale-100 rotate-0'}`}><Siren className="h-80 w-80" /></div>
                 <h3 className="text-5xl font-black mb-3 uppercase tracking-tighter leading-none">ER Trauma Node</h3>
                 <p className="text-rose-200 font-black text-[10px] uppercase tracking-widest mb-16">High Priority Alert Sector 4</p>
                 <div className="space-y-6 relative z-10">
                    <div className="flex justify-between items-center bg-white/10 p-8 rounded-[2.5rem] border border-white/10 backdrop-blur-md"><span className="text-xs font-black uppercase tracking-widest">Active Triage</span><span className="text-5xl font-black">{String(ambulances.filter(a => a.status === 'On-Call').length).padStart(2, '0')}</span></div>
                    <div className="flex justify-between items-center bg-white/10 p-8 rounded-[2.5rem] border border-white/10 backdrop-blur-md"><span className="text-xs font-black uppercase tracking-widest">Transit Nodes</span><span className="text-5xl font-black">{String(ambulances.filter(a => a.traumaLevel === 'Critical' || a.traumaLevel === 'Mass-Casualty').length).padStart(2, '0')}</span></div>
                 </div>
              </div>
           </div>
           <div className="lg:col-span-8 bg-white rounded-[5rem] p-16 shadow-sm border border-slate-100 min-h-[700px] flex flex-col">
              <div className="flex justify-between items-center mb-12">
                 <h3 className="text-4xl font-black text-slate-900 uppercase tracking-tighter flex items-center gap-6"><Navigation className="h-10 w-10 text-rose-600" /> Trauma Radar</h3>
                 <div className="px-6 py-2 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-100">Live Telemetry Link Active</div>
              </div>
              <div className="flex-1 bg-slate-950 rounded-[4rem] border-4 border-white shadow-2xl relative flex items-center justify-center p-12 overflow-hidden">
                 <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&q=80&w=2000')] bg-cover opacity-10 grayscale"></div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full relative z-10">
                    {ambulances.map(amb => (
                       <div key={amb.id} className="p-12 bg-white rounded-[4rem] shadow-xl border border-slate-50 group hover:scale-105 transition-all">
                          <div className="flex justify-between items-start mb-10">
                            <div className="p-6 bg-slate-900 rounded-[2.2rem] text-white shadow-lg"><Truck className="h-10 w-10" /></div>
                            <span className={`px-5 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest ${amb.status === 'Available' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{amb.status}</span>
                          </div>
                          <p className="text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">Pilot: {amb.driverName}</p>
                          <p className="font-black text-slate-800 text-4xl tracking-tighter">{amb.plate}</p>
                          <div className="mt-12 pt-10 border-t border-slate-50 flex justify-between items-center">
                             <div className="flex items-center gap-2"><div className="h-2 w-2 bg-rose-600 rounded-full animate-ping"></div><p className="text-[10px] font-black text-rose-600 uppercase tracking-widest">{amb.traumaLevel} Trauma</p></div>
                             <button onClick={() => handleInterceptAmbulance(amb)} className="text-[10px] font-black text-blue-600 uppercase underline decoration-2 underline-offset-4 hover:text-blue-800 transition-colors">Intercept Signal</button>
                          </div>
                       </div>
                    ))}
                 </div>
              </div>
           </div>
        </div>
      )}

      {activeTab === 'hr' && (
        <div className="space-y-12 animate-fade-in">
           <div className="flex gap-8">
              <div className="flex-1 bg-white px-12 py-8 rounded-[3.5rem] border border-slate-100 shadow-sm flex items-center gap-8 group">
                 <Search className="h-10 w-10 text-slate-200 group-focus-within:text-blue-600 transition-all" />
                 <input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full outline-none font-black text-3xl placeholder:text-slate-200 bg-transparent" placeholder="Faculty Registry Filter..." />
              </div>
              <button onClick={() => setShowOnboard(true)} className="bg-blue-600 text-white px-16 py-8 rounded-[3.5rem] font-black uppercase text-xs tracking-widest shadow-2xl flex items-center gap-4 hover:bg-blue-700 transition-all shadow-blue-600/20"><UserPlus className="h-8 w-8" /> Onboard Staff</button>
           </div>
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
              {users.filter(u => u.name.toLowerCase().includes(searchTerm.toLowerCase()) || u.role.toLowerCase().includes(searchTerm.toLowerCase())).map(u => (
                <div key={u.id} className="bg-white p-12 rounded-[5rem] border border-slate-100 hover:shadow-2xl transition-all group relative overflow-hidden">
                   <div className="flex items-center gap-10 mb-12">
                      <div className="relative">
                        <div className={`absolute -inset-2 rounded-full blur-lg opacity-40 transition-all ${u.status === 'Online' ? 'bg-emerald-500' : 'bg-amber-500'}`}></div>
                        <img src={u.avatar} className="h-32 w-32 rounded-[3.5rem] object-cover relative z-10 border-4 border-white shadow-2xl" />
                      </div>
                      <div>
                         <h4 className="font-black text-4xl text-slate-900 tracking-tighter leading-none">{u.name}</h4>
                         <div className="flex items-center gap-3 mt-4">
                            <span className={`h-3 w-3 rounded-full ${u.status === 'Online' || u.status === 'Emergency' ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]' : 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]'}`}></span>
                            <p className="text-[10px] font-black uppercase text-blue-600 tracking-widest">{u.role} • {u.status}</p>
                         </div>
                      </div>
                   </div>
                   <div className="space-y-6 pt-10 border-t border-slate-50">
                      <div className="flex justify-between items-center"><span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Resilience Threshold</span><span className={`font-black text-xl tracking-tighter ${u.burnoutRisk && u.burnoutRisk > 30 ? 'text-rose-600' : 'text-emerald-600'}`}>{u.burnoutRisk || 0}%</span></div>
                      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden shadow-inner"><div className={`h-full transition-all duration-1000 ${u.burnoutRisk && u.burnoutRisk > 30 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{width: `${u.burnoutRisk || 0}%`}}></div></div>
                   <div className="flex gap-3 pt-6 mt-2">
                     <button onClick={() => handleEditStaff(u)} className="flex-1 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 text-slate-500 py-3 rounded-2xl font-black uppercase text-[9px] tracking-widest transition-all">Edit</button>
                     <button onClick={() => handleDeleteStaff(u)} className="flex-1 bg-slate-50 hover:bg-rose-50 hover:text-rose-700 text-slate-500 py-3 rounded-2xl font-black uppercase text-[9px] tracking-widest transition-all">Remove</button>
                   </div>
                   </div>
                </div>
              ))}
           </div>
        </div>
      )}

      {showOnboard && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><UserPlus className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Onboard Faculty</h3>
              </div>
              <button onClick={() => setShowOnboard(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-500" /></button>
            </div>
            <div className="p-10 space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Full Name</label>
                <input value={newStaff.name} onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" placeholder="Dr. ..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Role</label>
                  <select value={newStaff.role} onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value as Role })} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                    <option value={Role.DOCTOR}>Doctor</option>
                    <option value={Role.NURSE}>Nurse</option>
                    <option value={Role.PHARMACIST}>Pharmacist</option>
                    <option value={Role.RECEPTIONIST}>Receptionist</option>
                    <option value={Role.LAB_TECHNICIAN}>Lab Technician</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Department</label>
                  <input value={newStaff.department} onChange={(e) => setNewStaff({ ...newStaff, department: e.target.value })} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" placeholder="e.g. Cardiology" />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Email</label>
                <input value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" placeholder="name@chikitsa.com" />
              </div>
              <button onClick={handleOnboard} className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 transition-all shadow-xl">
                Add to Registry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Staff Modal */}
      {showEditStaff && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><Users className="h-6 w-6" /></div>
                <div>
                  <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Edit Faculty</h3>
                  <p className="text-xs text-slate-400 font-bold mt-0.5">{showEditStaff.id}</p>
                </div>
              </div>
              <button onClick={() => setShowEditStaff(null)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-500" /></button>
            </div>
            <div className="p-10 space-y-5">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Full Name</label>
                <input value={editStaffForm.name} onChange={e => setEditStaffForm(f => ({ ...f, name: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Role</label>
                  <select value={editStaffForm.role} onChange={e => setEditStaffForm(f => ({ ...f, role: e.target.value as Role }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                    {Object.values(Role).map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Status</label>
                  <select value={editStaffForm.status} onChange={e => setEditStaffForm(f => ({ ...f, status: e.target.value as User['status'] }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                    <option>Online</option><option>In Consultation</option><option>Away</option><option>On Break</option><option>Emergency</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Department</label>
                <input value={editStaffForm.department} onChange={e => setEditStaffForm(f => ({ ...f, department: e.target.value }))} placeholder="e.g. Cardiology" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Email</label>
                <input value={editStaffForm.email} onChange={e => setEditStaffForm(f => ({ ...f, email: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <button onClick={handleSaveEdit} className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 transition-all shadow-xl">Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;