import React, { useState, useEffect, useMemo } from 'react';
import { IndianRupee, Users, Calendar, CheckCircle2, X, Plus, Search, Download, Clock, AlertCircle, TrendingUp } from 'lucide-react';
import { getAttendanceRecords, addAttendanceRecord, getPayrollEntries, addPayrollEntry, updatePayrollEntry, getUsers, generateId, addNotification } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { EmptyState } from '../components/ui/Loading';
import { AttendanceRecord, PayrollEntry, User as UserType } from '../types';

const MONTHS = Array.from({ length: 12 }, (_, i) => {
  const d = new Date(); d.setMonth(i);
  return { value: `${new Date().getFullYear()}-${String(i + 1).padStart(2, '0')}`, label: d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) };
});

const STATUS_COLOR: Record<AttendanceRecord['status'], string> = {
  Present: 'bg-emerald-100 text-emerald-700',
  Absent: 'bg-rose-100 text-rose-700',
  'Half-Day': 'bg-amber-100 text-amber-700',
  Leave: 'bg-blue-100 text-blue-700',
};

const PAYROLL_STATUS_COLOR: Record<PayrollEntry['status'], string> = {
  Pending: 'bg-amber-100 text-amber-700',
  Processed: 'bg-blue-100 text-blue-700',
  Paid: 'bg-emerald-100 text-emerald-700',
};

const BASE_SALARY: Record<string, number> = {
  Admin: 55000, Doctor: 110000, Nurse: 42000, Pharmacist: 50000,
  Receptionist: 35000, 'Lab Technician': 40000, 'Blood Bank Manager': 45000,
  Housekeeping: 22000, Dietitian: 48000, 'ER Coordinator': 52000,
};

const PayrollAttendance: React.FC = () => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'attendance' | 'payroll'>('attendance');
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [payroll, setPayroll] = useState<PayrollEntry[]>([]);
  const [staff, setStaff] = useState<UserType[]>([]);
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split('T')[0]);
  const [monthFilter, setMonthFilter] = useState(`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`);
  const [search, setSearch] = useState('');
  const [showAttModal, setShowAttModal] = useState(false);
  const [attForm, setAttForm] = useState({ userId: '', status: 'Present' as AttendanceRecord['status'], checkIn: '', checkOut: '', notes: '' });

  useEffect(() => {
    const refresh = () => { setRecords(getAttendanceRecords()); setPayroll(getPayrollEntries()); setStaff(getUsers()); };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('chikitsa-update', refresh); };
  }, []);

  const dateRecords = records.filter(r => r.date === dateFilter && (r.userName.toLowerCase().includes(search.toLowerCase())));
  const monthPayroll = payroll.filter(p => p.month === monthFilter && (p.userName.toLowerCase().includes(search.toLowerCase())));

  const stats = useMemo(() => {
    const today = records.filter(r => r.date === dateFilter);
    const present = today.filter(r => r.status === 'Present').length;
    const absent = today.filter(r => r.status === 'Absent').length;
    const totalSalary = monthPayroll.reduce((s, p) => s + p.netSalary, 0);
    return { present, absent, total: today.length, totalSalary };
  }, [records, payroll, dateFilter, monthFilter, monthPayroll]);

  const handleMarkAttendance = () => {
    if (!attForm.userId) { toast.error('Select a staff member.', 'Missing details'); return; }
    const member = staff.find(u => u.id === attForm.userId);
    if (!member) return;
    // Check if already marked
    const existing = records.find(r => r.userId === attForm.userId && r.date === dateFilter);
    if (existing) { toast.error(`${member.name} already marked for today.`, 'Duplicate'); return; }
    addAttendanceRecord({
      id: generateId(), userId: member.id, userName: member.name, date: dateFilter,
      status: attForm.status, checkIn: attForm.checkIn || undefined, checkOut: attForm.checkOut || undefined, notes: attForm.notes || undefined,
    });
    toast.success(`${member.name} marked ${attForm.status}.`, 'Attendance recorded');
    setShowAttModal(false);
    setAttForm({ userId: '', status: 'Present', checkIn: '', checkOut: '', notes: '' });
  };

  const handleBulkMark = (status: AttendanceRecord['status']) => {
    const alreadyMarked = new Set(records.filter(r => r.date === dateFilter).map(r => r.userId));
    const unmarked = staff.filter(s => !alreadyMarked.has(s.id));
    if (unmarked.length === 0) { toast.info('All staff already marked.', 'Up to date'); return; }
    unmarked.forEach(s => addAttendanceRecord({
      id: generateId(), userId: s.id, userName: s.name, date: dateFilter, status,
    }));
    toast.success(`${unmarked.length} staff marked ${status}.`, 'Bulk mark done');
  };

  const handleGeneratePayroll = () => {
    const alreadyGenerated = payroll.filter(p => p.month === monthFilter);
    if (alreadyGenerated.length > 0) { toast.error('Payroll already generated for this month.', 'Exists'); return; }
    staff.forEach(s => {
      const base = BASE_SALARY[s.role] ?? 30000;
      const allowances = Math.round(base * 0.15);
      const deductions = Math.round(base * 0.12);
      addPayrollEntry({
        id: generateId(), userId: s.id, userName: s.name, role: s.role,
        month: monthFilter, basicSalary: base, allowances, deductions,
        netSalary: base + allowances - deductions, status: 'Pending',
      });
    });
    toast.success(`Payroll generated for ${staff.length} staff members.`, 'Payroll created');
  };

  const handleProcessPayroll = (id: string) => {
    updatePayrollEntry(id, { status: 'Paid', paymentDate: new Date().toISOString().split('T')[0] });
    addNotification({ title: 'Salary Disbursed', message: `Payroll entry ${id.slice(0, 6)} marked as Paid.`, timestamp: 'Just now', read: false, type: 'success' });
    toast.success('Salary marked as paid.', 'Processed');
  };

  const handleExportPayroll = () => {
    const header = 'Name,Role,Month,Basic,Allowances,Deductions,Net Salary,Status';
    const rows = monthPayroll.map(p => `${p.userName},${p.role},${p.month},${p.basicSalary},${p.allowances},${p.deductions},${p.netSalary},${p.status}`);
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Payroll_${monthFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Payroll exported as Payroll_${monthFilter}.csv`, 'Exported');
  };

  const fmtINR = (n: number) => `₹${n.toLocaleString('en-IN')}`;

  return (
    <div className="space-y-10 animate-fade-in pb-24">
      <div className="flex flex-col sm:flex-row justify-between items-end gap-6">
        <div>
          <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">HR Operations</h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4 flex items-center gap-3">
            <IndianRupee className="h-4 w-4 text-emerald-500" /> Attendance • Payroll • Salary Disbursement
          </p>
        </div>
        <div className="flex bg-white rounded-[2.5rem] shadow-sm border border-slate-100 p-2">
          <button onClick={() => setActiveTab('attendance')} className={`px-10 py-4 rounded-[2rem] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'attendance' ? 'bg-slate-900 text-white shadow-2xl' : 'text-slate-400 hover:text-slate-700'}`}>Attendance</button>
          <button onClick={() => setActiveTab('payroll')} className={`px-10 py-4 rounded-[2rem] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'payroll' ? 'bg-slate-900 text-white shadow-2xl' : 'text-slate-400 hover:text-slate-700'}`}>Payroll</button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-5">
          <div className="p-4 rounded-2xl bg-emerald-50 text-emerald-600"><CheckCircle2 className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Present Today</p><p className="text-2xl font-black text-slate-900">{stats.present}</p></div>
        </div>
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-5">
          <div className="p-4 rounded-2xl bg-rose-50 text-rose-600"><AlertCircle className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Absent Today</p><p className="text-2xl font-black text-slate-900">{stats.absent}</p></div>
        </div>
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-5">
          <div className="p-4 rounded-2xl bg-blue-50 text-blue-600"><Users className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Total Staff</p><p className="text-2xl font-black text-slate-900">{staff.length}</p></div>
        </div>
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-5">
          <div className="p-4 rounded-2xl bg-emerald-50 text-emerald-600"><IndianRupee className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Month Payroll</p><p className="text-xl font-black text-slate-900">{fmtINR(stats.totalSalary)}</p></div>
        </div>
      </div>

      {/* ── ATTENDANCE TAB ── */}
      {activeTab === 'attendance' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} className="bg-white rounded-2xl px-5 py-4 outline-none font-bold text-sm border border-slate-100 shadow-sm focus:ring-2 focus:ring-blue-500" />
            <div className="flex-1 bg-white rounded-[2.5rem] shadow-sm border border-slate-100 flex items-center gap-4 px-8 py-4">
              <Search className="h-5 w-5 text-slate-400" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search staff…" className="flex-1 bg-transparent outline-none text-sm font-bold" />
            </div>
            <div className="flex gap-3">
              <button onClick={() => handleBulkMark('Present')} className="bg-emerald-600 text-white px-6 py-4 rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-emerald-700 transition-all shadow-sm">Mark All Present</button>
              <button onClick={() => setShowAttModal(true)} className="bg-slate-900 text-white px-6 py-4 rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-blue-600 transition-all shadow-xl flex items-center gap-2"><Plus className="h-4 w-4" /> Add</button>
            </div>
          </div>

          {dateRecords.length === 0 ? (
            <EmptyState icon={Calendar} title="No Attendance Records" description={`No records for ${dateFilter}. Use 'Mark All Present' or add individually.`} action={{ label: 'Mark All Present', onClick: () => handleBulkMark('Present') }} />
          ) : (
            <div className="bg-white rounded-[4rem] shadow-sm border border-slate-100 overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-400 text-[10px] uppercase font-black tracking-widest border-b">
                  <tr><th className="px-10 py-6">Staff Member</th><th className="px-10 py-6">Role</th><th className="px-10 py-6">Status</th><th className="px-10 py-6">Check In</th><th className="px-10 py-6">Check Out</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dateRecords.map(r => (
                    <tr key={r.id} className="hover:bg-slate-50/50 transition-all">
                      <td className="px-10 py-6 font-black text-slate-900">{r.userName}</td>
                      <td className="px-10 py-6 text-sm text-slate-500 font-medium">{staff.find(u => u.id === r.userId)?.role || '—'}</td>
                      <td className="px-10 py-6"><span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${STATUS_COLOR[r.status]}`}>{r.status}</span></td>
                      <td className="px-10 py-6 text-sm font-bold text-slate-500">{r.checkIn || '—'}</td>
                      <td className="px-10 py-6 text-sm font-bold text-slate-500">{r.checkOut || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── PAYROLL TAB ── */}
      {activeTab === 'payroll' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <select value={monthFilter} onChange={e => setMonthFilter(e.target.value)} className="bg-white rounded-2xl px-5 py-4 outline-none font-bold text-sm border border-slate-100 shadow-sm focus:ring-2 focus:ring-blue-500">
              {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
            <div className="flex-1 bg-white rounded-[2.5rem] shadow-sm border border-slate-100 flex items-center gap-4 px-8 py-4">
              <Search className="h-5 w-5 text-slate-400" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search staff…" className="flex-1 bg-transparent outline-none text-sm font-bold" />
            </div>
            <div className="flex gap-3">
              <button onClick={handleExportPayroll} disabled={monthPayroll.length === 0} className="bg-white text-slate-700 px-6 py-4 rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-slate-50 transition-all border border-slate-200 shadow-sm flex items-center gap-2 disabled:opacity-50"><Download className="h-4 w-4" /> CSV</button>
              <button onClick={handleGeneratePayroll} className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-blue-600 transition-all shadow-xl flex items-center gap-2"><TrendingUp className="h-4 w-4" /> Generate</button>
            </div>
          </div>

          {monthPayroll.length === 0 ? (
            <EmptyState icon={IndianRupee} title="No Payroll Generated" description="Click 'Generate' to create payroll for the selected month." action={{ label: 'Generate Payroll', onClick: handleGeneratePayroll }} />
          ) : (
            <div className="bg-white rounded-[4rem] shadow-sm border border-slate-100 overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <p className="text-sm font-black text-slate-700 uppercase tracking-widest">{monthPayroll.length} employees • Total: {fmtINR(stats.totalSalary)}</p>
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{monthFilter}</span>
              </div>
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-400 text-[10px] uppercase font-black tracking-widest border-b">
                  <tr><th className="px-8 py-5">Name</th><th className="px-8 py-5">Role</th><th className="px-8 py-5">Basic</th><th className="px-8 py-5">Allow.</th><th className="px-8 py-5">Ded.</th><th className="px-8 py-5">Net</th><th className="px-8 py-5">Status</th><th className="px-8 py-5 text-right">Action</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {monthPayroll.map(p => (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition-all">
                      <td className="px-8 py-5 font-black text-slate-900">{p.userName}</td>
                      <td className="px-8 py-5 text-xs text-slate-500 font-medium">{p.role}</td>
                      <td className="px-8 py-5 font-bold text-slate-700">{fmtINR(p.basicSalary)}</td>
                      <td className="px-8 py-5 font-bold text-emerald-600">+{fmtINR(p.allowances)}</td>
                      <td className="px-8 py-5 font-bold text-rose-600">-{fmtINR(p.deductions)}</td>
                      <td className="px-8 py-5 font-black text-slate-900">{fmtINR(p.netSalary)}</td>
                      <td className="px-8 py-5"><span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${PAYROLL_STATUS_COLOR[p.status]}`}>{p.status}</span></td>
                      <td className="px-8 py-5 text-right">
                        {p.status !== 'Paid' ? (
                          <button onClick={() => handleProcessPayroll(p.id)} className="bg-emerald-600 text-white px-5 py-2 rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-emerald-700 transition-all">Pay</button>
                        ) : (
                          <span className="text-[9px] font-black text-emerald-600 uppercase">✓ Paid</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Mark Attendance Modal */}
      {showAttModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><Calendar className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Mark Attendance</h3>
              </div>
              <button onClick={() => setShowAttModal(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="p-10 space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Staff Member</label>
                <select value={attForm.userId} onChange={e => setAttForm(f => ({ ...f, userId: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                  <option value="">Select…</option>
                  {staff.filter(s => !records.find(r => r.userId === s.id && r.date === dateFilter)).map(s => (
                    <option key={s.id} value={s.id}>{s.name} — {s.role}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Status</label>
                <div className="grid grid-cols-2 gap-3">
                  {(['Present', 'Absent', 'Half-Day', 'Leave'] as const).map(s => (
                    <button key={s} onClick={() => setAttForm(f => ({ ...f, status: s }))} className={`py-3 rounded-2xl font-black uppercase text-[9px] tracking-widest transition-all border-2 ${attForm.status === s ? `${STATUS_COLOR[s]} border-current shadow` : 'bg-slate-50 border-slate-100 text-slate-500'}`}>{s}</button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Check In</label>
                  <input type="time" value={attForm.checkIn} onChange={e => setAttForm(f => ({ ...f, checkIn: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Check Out</label>
                  <input type="time" value={attForm.checkOut} onChange={e => setAttForm(f => ({ ...f, checkOut: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <button onClick={handleMarkAttendance} className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 transition-all shadow-xl">Record Attendance</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PayrollAttendance;
