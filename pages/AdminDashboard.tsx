import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell, LineChart, Line, PieChart, Pie } from 'recharts';
import { Users, DollarSign, Activity, Truck, UserPlus, Search, X, Edit2, Trash2, Bed, AlertTriangle, TrendingUp, Shield } from 'lucide-react';
import { getPatients, getUsers, getBedStatus, getAmbulances, getBeds, addUser, generateId, getBills, getFeedbacks, updateAmbulance, updateUser as dbUpdateUser } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { User, Role, Ambulance, Bed as BedType } from '../types';

type Tab = 'overview' | 'beds' | 'staff' | 'ambulance';

const STATUS_BADGE: Record<string, string> = {
  Available:   'bg-emerald-100 text-emerald-700 border-emerald-200',
  Occupied:    'bg-blue-100 text-blue-700 border-blue-200',
  Cleaning:    'bg-amber-100 text-amber-700 border-amber-200',
  Maintenance: 'bg-orange-100 text-orange-700 border-orange-200',
  Reserved:    'bg-purple-100 text-purple-700 border-purple-200',
};

const AMB_BADGE: Record<string, string> = {
  Available:   'bg-emerald-100 text-emerald-700 border-emerald-200',
  'On-Call':   'bg-blue-100 text-blue-700 border-blue-200',
  Maintenance: 'bg-amber-100 text-amber-700 border-amber-200',
};

const KpiCard: React.FC<{ label: string; value: string | number; sub?: string; icon: React.ElementType; color: string; trend?: string }> = ({ label, value, sub, icon: Icon, color, trend }) => (
  <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-5">
    <div className="flex items-center justify-between mb-3">
      <span className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</span>
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="h-4.5 w-4.5" />
      </div>
    </div>
    <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
    {(sub || trend) && (
      <p className={`text-xs mt-1 ${trend?.startsWith('+') ? 'text-emerald-600' : 'text-gray-400'}`}>
        {trend || sub}
      </p>
    )}
  </div>
);

const AdminDashboard: React.FC = () => {
  const [tab, setTab] = useState<Tab>('overview');
  const [users, setUsers] = useState<User[]>([]);
  const [patientsCount, setPatientsCount] = useState(0);
  const [ambulances, setAmbulances] = useState<Ambulance[]>([]);
  const [bedStatus, setBedStatus] = useState<any[]>([]);
  const [beds, setBeds] = useState<BedType[]>([]);
  const [liveRevenue, setLiveRevenue] = useState(0);
  const [liveComplaints, setLiveComplaints] = useState(0);
  const [searchStaff, setSearchStaff] = useState('');
  const [searchBeds, setSearchBeds] = useState('');
  const [showOnboard, setShowOnboard] = useState(false);
  const [showEditStaff, setShowEditStaff] = useState<User | null>(null);
  const [editForm, setEditForm] = useState({ name: '', role: Role.DOCTOR, email: '', department: '', specialization: '', status: 'Online' as User['status'] });
  const [newStaff, setNewStaff] = useState({ name: '', role: Role.DOCTOR, email: '', department: '', specialization: '' });
  const { toast } = useToast();

  useEffect(() => {
    refresh();
    const id = window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  function refresh() {
    setUsers(getUsers());
    setPatientsCount(getPatients().length);
    setAmbulances(getAmbulances());
    setBedStatus(getBedStatus());
    setBeds(getBeds());
    const bills = getBills();
    setLiveRevenue(bills.reduce((s, b) => s + (b.status !== 'Unpaid' ? b.total : 0), 0));
    setLiveComplaints(getFeedbacks().length);
  }

  const totalBeds = beds.length;
  const occupiedBeds = beds.filter(b => b.status === 'Occupied').length;
  const occupancyPct = totalBeds ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
  const alertBeds = beds.filter(b => b.vitalsAlert);
  const availAmbs = ambulances.filter(a => a.status === 'Available').length;

  const handleOnboard = () => {
    if (!newStaff.name.trim() || !newStaff.email.trim()) { toast.error('Name and email are required.', 'Validation'); return; }
    addUser({ id: generateId(), name: newStaff.name.trim(), role: newStaff.role, email: newStaff.email.trim(), department: newStaff.department || undefined, specialization: newStaff.specialization || undefined, status: 'Online', avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(newStaff.name)}&backgroundColor=b6e3f4` });
    toast.success(`${newStaff.name.trim()} added to staff registry.`, 'Staff added');
    setShowOnboard(false);
    setNewStaff({ name: '', role: Role.DOCTOR, email: '', department: '', specialization: '' });
    refresh();
  };

  const handleSaveEdit = () => {
    if (!showEditStaff || !editForm.name.trim()) { toast.error('Name is required.', 'Validation'); return; }
    dbUpdateUser({ id: showEditStaff.id, name: editForm.name.trim(), role: editForm.role, email: editForm.email.trim(), department: editForm.department || undefined, status: editForm.status as User['status'] });
    toast.success('Staff record updated.', 'Saved');
    setShowEditStaff(null);
    refresh();
  };

  const handleInterceptAmb = (amb: Ambulance) => {
    const next: Record<Ambulance['status'], Ambulance['status']> = { Available: 'On-Call', 'On-Call': 'Available', Maintenance: 'Available' };
    updateAmbulance(amb.id, { status: next[amb.status] });
    toast.info(`${amb.plate} → ${next[amb.status]}`, 'Status updated');
    refresh();
  };

  const filteredStaff = users.filter(u =>
    u.name.toLowerCase().includes(searchStaff.toLowerCase()) ||
    u.role.toLowerCase().includes(searchStaff.toLowerCase()) ||
    (u.department || '').toLowerCase().includes(searchStaff.toLowerCase())
  );

  const filteredBeds = beds.filter(b =>
    b.number.includes(searchBeds) ||
    b.department.toLowerCase().includes(searchBeds.toLowerCase()) ||
    (b.patientName || '').toLowerCase().includes(searchBeds.toLowerCase())
  );

  const TABS: { id: Tab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'beds', label: `Beds (${beds.length})` },
    { id: 'staff', label: `Staff (${users.length})` },
    { id: 'ambulance', label: `Ambulance (${ambulances.length})` },
  ];

  const inputCls = 'w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all';

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Hospital Dashboard</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Chikitsa MHBC Hospital · Real-time operations</p>
        </div>
        <div className="text-xs text-gray-400 dark:text-gray-500 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-md px-3 py-1.5">
          {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Total Patients" value={patientsCount} sub="Registered in system" icon={Users} color="bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" />
        <KpiCard label="Total Doctors" value={users.filter(u => u.role === 'Doctor').length} sub={`${users.filter(u => u.role === 'Doctor' && u.status === 'Online').length} on duty`} icon={Activity} color="bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" />
        <KpiCard label="Total Revenue" value={liveRevenue > 0 ? `₹${(liveRevenue / 1000).toFixed(0)}K` : '₹0'} sub="Settled invoices" icon={DollarSign} color="bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400" />
        <KpiCard label="Bed Occupancy" value={`${occupancyPct}%`} sub={`${occupiedBeds} / ${totalBeds} beds occupied`} icon={Bed} color={occupancyPct > 80 ? 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400' : 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400'} />
      </div>

      {/* Alert strip */}
      {alertBeds.length > 0 && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg px-4 py-3 flex items-start gap-3">
          <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-red-800 dark:text-red-300">Vitals Alert — {alertBeds.length} bed{alertBeds.length > 1 ? 's' : ''} require immediate attention</p>
            <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">{alertBeds.map(b => `Bed ${b.number} · ${b.patientName}`).join(' · ')}</p>
          </div>
        </div>
      )}

      {/* Tab bar */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg">
        <div className="flex border-b border-gray-200 dark:border-gray-800 px-4">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`px-4 py-3 text-sm font-medium border-b-2 transition-all -mb-px ${tab === t.id ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-5">

          {/* ── OVERVIEW ── */}
          {tab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Bed flow chart */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">Bed Occupancy by Department</h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={bedStatus} barSize={28}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                      <XAxis dataKey="department" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 } as any} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 } as any} />
                      <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', fontSize: 12 }} />
                      <Bar dataKey="total" radius={[4, 4, 0, 0]}>
                        {bedStatus.map((e, i) => <Cell key={i} fill={e.surgeScore > 75 ? '#ef4444' : '#3b82f6'} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex items-center gap-4 mt-3 text-xs text-gray-500 dark:text-gray-400">
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-blue-500 inline-block" /> Normal</span>
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-red-500 inline-block" /> High surge (&gt;75%)</span>
                </div>
              </div>

              {/* Quick stats */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Live Resource Status</h3>
                {[
                  { label: 'Ambulance availability', value: `${availAmbs} / ${ambulances.length} units`, pct: ambulances.length ? Math.round((availAmbs / ambulances.length) * 100) : 0, color: 'bg-emerald-500' },
                  { label: 'Bed occupancy', value: `${occupiedBeds} / ${totalBeds} beds`, pct: occupancyPct, color: occupancyPct > 80 ? 'bg-red-500' : 'bg-blue-500' },
                  { label: 'Staff on duty', value: `${users.filter(u => u.status === 'Online').length} / ${users.length} staff`, pct: users.length ? Math.round((users.filter(u => u.status === 'Online').length / users.length) * 100) : 0, color: 'bg-indigo-500' },
                ].map(r => (
                  <div key={r.label} className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-4">
                    <div className="flex justify-between items-center mb-2">
                      <p className="text-sm text-gray-700 dark:text-gray-300 font-medium">{r.label}</p>
                      <span className="text-xs font-semibold text-gray-900 dark:text-white">{r.value}</span>
                    </div>
                    <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-700 ${r.color}`} style={{ width: `${r.pct}%` }} />
                    </div>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{r.pct}% utilisation</p>
                  </div>
                ))}

                {/* Dept breakdown table */}
                <div className="border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-800">
                      <tr><th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400">Department</th><th className="text-right px-4 py-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400">Total</th><th className="text-right px-4 py-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400">Available</th></tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {bedStatus.slice(0, 5).map((d, i) => (
                        <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                          <td className="px-4 py-2.5 text-gray-900 dark:text-white font-medium">{d.department}</td>
                          <td className="px-4 py-2.5 text-right text-gray-600 dark:text-gray-300">{d.total}</td>
                          <td className="px-4 py-2.5 text-right"><span className={`font-semibold ${d.available === 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>{d.available}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ── BEDS ── */}
          {tab === 'beds' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-xs">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input value={searchBeds} onChange={e => setSearchBeds(e.target.value)} placeholder="Search beds…" className={`${inputCls} pl-9`} />
                </div>
                <div className="flex gap-2 ml-auto">
                  {Object.keys(STATUS_BADGE).map(s => <span key={s} className={`px-2.5 py-1 rounded-full text-[11px] font-medium border ${STATUS_BADGE[s]}`}>{beds.filter(b => b.status === s).length} {s}</span>)}
                </div>
              </div>

              <div className="border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800">
                    <tr>
                      {['Bed No.', 'Department', 'Type', 'Patient', 'Status', 'Priority'].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {filteredBeds.length === 0 ? (
                      <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-400">No beds match the search.</td></tr>
                    ) : filteredBeds.map(b => (
                      <tr key={b.id} className={`hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors ${b.vitalsAlert ? 'bg-red-50/50 dark:bg-red-950/10' : ''}`}>
                        <td className="px-4 py-3 font-mono font-medium text-gray-900 dark:text-white">{b.number}</td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{b.department}</td>
                        <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{b.type}</td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{b.patientName || <span className="text-gray-400">—</span>}</td>
                        <td className="px-4 py-3"><span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${STATUS_BADGE[b.status] || 'bg-gray-100 text-gray-600'}`}>{b.status}</span></td>
                        <td className="px-4 py-3">
                          {b.vitalsAlert
                            ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200 text-[11px] font-medium"><AlertTriangle className="h-3 w-3" /> Vitals Alert</span>
                            : b.priority ? <span className="text-xs text-gray-500 dark:text-gray-400">{b.priority}</span> : <span className="text-gray-300">—</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── STAFF ── */}
          {tab === 'staff' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-xs">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input value={searchStaff} onChange={e => setSearchStaff(e.target.value)} placeholder="Search staff…" className={`${inputCls} pl-9`} />
                </div>
                <button onClick={() => setShowOnboard(true)} className="ml-auto flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-all shadow-sm">
                  <UserPlus className="h-4 w-4" /> Add Staff
                </button>
              </div>

              <div className="border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800">
                    <tr>
                      {['Name', 'Role', 'Specialization', 'Department', 'Email', 'Status', ''].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {filteredStaff.length === 0 ? (
                      <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-400">No staff match the search.</td></tr>
                    ) : filteredStaff.map(u => (
                      <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {u.avatar
                              ? <img src={u.avatar} className="w-8 h-8 rounded-full object-cover flex-shrink-0 ring-1 ring-gray-200 dark:ring-gray-700" alt={u.name} />
                              : <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-xs font-bold text-blue-700 dark:text-blue-300 flex-shrink-0">{u.name[0]}</div>}
                            <span className="font-medium text-gray-900 dark:text-white">{u.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3"><span className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-2 py-0.5 rounded font-medium">{u.role}</span></td>
                        <td className="px-4 py-3 text-xs text-gray-500 dark:text-gray-400">{u.specialization || <span className="text-gray-300">—</span>}</td>
                        <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{u.department || '—'}</td>
                        <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{u.email || '—'}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${u.status === 'Online' ? 'bg-emerald-500' : u.status === 'Emergency' ? 'bg-red-500' : 'bg-amber-500'}`} />
                            <span className="text-xs text-gray-500 dark:text-gray-400">{u.status}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => { setEditForm({ name: u.name, role: u.role, email: u.email || '', department: u.department || '', specialization: u.specialization || '', status: u.status }); setShowEditStaff(u); }} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-all"><Edit2 className="h-3.5 w-3.5" /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── AMBULANCE ── */}
          {tab === 'ambulance' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                {[{ s: 'Available', c: 'emerald' }, { s: 'On-Call', c: 'blue' }, { s: 'Maintenance', c: 'amber' }].map(({ s, c }) => (
                  <div key={s} className={`px-3 py-1.5 rounded-md border text-xs font-medium ${AMB_BADGE[s]}`}>
                    {ambulances.filter(a => a.status === s).length} {s}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {ambulances.map(amb => (
                  <div key={amb.id} className={`bg-white dark:bg-gray-900 border rounded-lg p-4 transition-all hover:shadow-md ${amb.status === 'On-Call' ? 'border-blue-200 dark:border-blue-800' : 'border-gray-200 dark:border-gray-800'}`}>
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${amb.status === 'Available' ? 'bg-emerald-50 dark:bg-emerald-900/20' : amb.status === 'On-Call' ? 'bg-blue-50 dark:bg-blue-900/20' : 'bg-amber-50 dark:bg-amber-900/20'}`}>
                          <Truck className={`h-5 w-5 ${amb.status === 'Available' ? 'text-emerald-600' : amb.status === 'On-Call' ? 'text-blue-600' : 'text-amber-600'}`} />
                        </div>
                        <div>
                          <p className="font-mono font-semibold text-sm text-gray-900 dark:text-white">{amb.plate}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{amb.type}</p>
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${AMB_BADGE[amb.status]}`}>{amb.status}</span>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1 mb-4">
                      <p>Driver: <span className="font-medium text-gray-700 dark:text-gray-300">{amb.driverName}</span></p>
                      {amb.traumaLevel && <p>Trauma: <span className={`font-medium ${amb.traumaLevel === 'Critical' ? 'text-red-600 dark:text-red-400' : 'text-gray-700 dark:text-gray-300'}`}>{amb.traumaLevel}</span></p>}
                    </div>
                    {amb.status !== 'Maintenance' && (
                      <button onClick={() => handleInterceptAmb(amb)} className="w-full text-xs font-medium py-2 rounded-md border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">
                        {amb.status === 'Available' ? 'Dispatch' : 'Mark Available'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Add Staff Modal ── */}
      {showOnboard && (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4" onClick={() => setShowOnboard(false)}>
          <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-xl shadow-xl border border-gray-200 dark:border-gray-800 overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">Add Staff Member</h3>
              <button onClick={() => setShowOnboard(false)} className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div><label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Full Name *</label><input value={newStaff.name} onChange={e => setNewStaff(s => ({ ...s, name: e.target.value }))} className={inputCls} placeholder="Dr. ..." /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Role</label>
                  <select value={newStaff.role} onChange={e => setNewStaff(s => ({ ...s, role: e.target.value as Role }))} className={inputCls}>
                    {Object.values(Role).filter(r => r !== Role.PATIENT).map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div><label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Department</label><input value={newStaff.department} onChange={e => setNewStaff(s => ({ ...s, department: e.target.value }))} className={inputCls} placeholder="e.g. Cardiology" /></div>
              </div>
              <div><label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Specialization</label><input value={newStaff.specialization} onChange={e => setNewStaff(s => ({ ...s, specialization: e.target.value }))} className={inputCls} placeholder="e.g. Interventional Cardiology" /></div>
              <div><label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Email *</label><input type="email" value={newStaff.email} onChange={e => setNewStaff(s => ({ ...s, email: e.target.value }))} className={inputCls} placeholder="name@chikitsa.com" /></div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowOnboard(false)} className="flex-1 px-4 py-2 text-sm font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                <button onClick={handleOnboard} className="flex-1 px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-all shadow-sm">Add Member</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Edit Staff Modal ── */}
      {showEditStaff && (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4" onClick={() => setShowEditStaff(null)}>
          <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-xl shadow-xl border border-gray-200 dark:border-gray-800 overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">Edit Staff — {showEditStaff.name}</h3>
              <button onClick={() => setShowEditStaff(null)} className="p-1.5 rounded-md text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div><label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Name</label><input value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} className={inputCls} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Role</label>
                  <select value={editForm.role} onChange={e => setEditForm(f => ({ ...f, role: e.target.value as Role }))} className={inputCls}>
                    {Object.values(Role).map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div><label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Status</label>
                  <select value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as User['status'] }))} className={inputCls}>
                    {['Online', 'In Consultation', 'Away', 'On Break', 'Emergency'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div><label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Department</label><input value={editForm.department} onChange={e => setEditForm(f => ({ ...f, department: e.target.value }))} className={inputCls} /></div>
              <div><label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Email</label><input value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} className={inputCls} /></div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowEditStaff(null)} className="flex-1 px-4 py-2 text-sm font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                <button onClick={handleSaveEdit} className="flex-1 px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-all shadow-sm">Save Changes</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
