import React, { useState, useEffect } from 'react';
import { Droplet, Plus, Minus, RefreshCw, AlertTriangle, Search, X, ClipboardList, Heart } from 'lucide-react';
import { getBloodStock, updateBloodStock, getBloodDonations, addBloodDonation, addNotification } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { BloodStock } from '../types';

const BloodBank: React.FC = () => {
  const { toast } = useToast();
  const [stock, setStock] = useState<BloodStock[]>([]);
  const [donations, setDonations] = useState<Array<{ id: string; donor: string; group: string; units: number; date: string }>>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDonateModal, setShowDonateModal] = useState(false);
  const [form, setForm] = useState({ donor: '', group: 'O+', units: 1 });

  useEffect(() => {
    const refresh = () => {
      setStock(getBloodStock());
      setDonations(getBloodDonations());
    };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('chikitsa-update', refresh);
    };
  }, []);

  const handleAdjust = (group: string, change: number) => {
    updateBloodStock(group, change);
    const updated = getBloodStock().find(b => b.group === group);
    if (updated && updated.units < 5 && change < 0) {
      addNotification({ title: 'Critical Blood Stock', message: `${group} reserve critically low at ${updated.units} unit(s).`, timestamp: 'Just now', read: false, type: 'alert' });
    }
    toast.info(`${group} reserve ${change > 0 ? 'increased' : 'decreased'} by 1 unit.`, 'Inventory updated');
  };

  const handleDonate = () => {
    if (!form.donor.trim()) {
      toast.error('Enter a donor name.', 'Missing donor');
      return;
    }
    if (form.units < 1) {
      toast.error('Donation must be at least 1 unit.', 'Invalid units');
      return;
    }
    addBloodDonation(form.donor.trim(), form.group, form.units);
    toast.success(`${form.units} unit(s) of ${form.group} logged from ${form.donor.trim()}.`, 'Donation recorded');
    addNotification({ title: 'Blood Donation Logged', message: `${form.units} unit(s) of ${form.group} recorded from ${form.donor.trim()}.`, timestamp: 'Just now', read: false, type: 'success' });
    setShowDonateModal(false);
    setForm({ donor: '', group: 'O+', units: 1 });
  };

  const filteredStock = stock.filter((b) => b.group.toLowerCase().includes(searchTerm.toLowerCase()));
  const totalUnits = stock.reduce((sum, b) => sum + b.units, 0);
  const criticalGroups = stock.filter((b) => b.units < 5).length;

  return (
    <div className="space-y-12 animate-fade-in pb-24">
      <div className="flex flex-col sm:flex-row justify-between items-end gap-8">
        <div>
          <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">Vedic Life Reservoir</h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4 flex items-center gap-3">
            <Droplet className="h-4 w-4 text-rose-500" /> Precision Hematology • Strategic Reserve
          </p>
        </div>
        <button
          onClick={() => setShowDonateModal(true)}
          className="bg-rose-600 text-white px-12 py-6 rounded-[3rem] font-black uppercase text-xs tracking-widest shadow-2xl shadow-rose-500/20 flex items-center gap-4 transition-all hover:bg-rose-700"
        >
          <ClipboardList className="h-6 w-6" /> New Donation Batch
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-6">
          <div className="p-4 bg-rose-50 rounded-2xl text-rose-600"><Droplet className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Total Units</p><p className="text-2xl font-black text-slate-900">{totalUnits}</p></div>
        </div>
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-6">
          <div className="p-4 bg-amber-50 rounded-2xl text-amber-600"><AlertTriangle className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Critical Groups</p><p className="text-2xl font-black text-slate-900">{criticalGroups}</p></div>
        </div>
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-6">
          <div className="p-4 bg-emerald-50 rounded-2xl text-emerald-600"><Heart className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Donations Logged</p><p className="text-2xl font-black text-slate-900">{donations.length}</p></div>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 flex items-center gap-4 px-8 py-5">
        <Search className="h-5 w-5 text-slate-400" />
        <input type="text" placeholder="Search blood groups..." className="flex-1 bg-transparent outline-none text-sm font-bold" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        <RefreshCw className="h-5 w-5 text-slate-300 cursor-pointer hover:text-blue-600 transition-colors" onClick={() => { setStock(getBloodStock()); toast.info('Inventory refreshed.', 'Sync'); }} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
        {filteredStock.map((b) => (
          <div key={b.group} className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-2xl transition-all">
            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:rotate-12 transition-transform text-rose-600"><Droplet className="h-48 w-48" /></div>
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-8">
                <div className="h-20 w-20 bg-rose-50 text-rose-600 rounded-[2rem] flex items-center justify-center font-black text-3xl shadow-inner">{b.group}</div>
                {b.units < 5 && <span className="bg-rose-100 text-rose-700 px-4 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest animate-pulse border border-rose-200">Critical Low</span>}
              </div>
              <div className="flex items-end gap-4 mb-8">
                <p className="text-6xl font-black text-slate-900 tracking-tighter">{b.units}</p>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Units</p>
              </div>
              <div className="flex gap-4 pt-6 border-t border-slate-50">
                <button onClick={() => handleAdjust(b.group, 1)} className="flex-1 bg-slate-50 hover:bg-emerald-50 text-slate-400 hover:text-emerald-600 p-4 rounded-2xl transition-all flex items-center justify-center"><Plus className="h-6 w-6" /></button>
                <button onClick={() => handleAdjust(b.group, -1)} className="flex-1 bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 p-4 rounded-2xl transition-all flex items-center justify-center"><Minus className="h-6 w-6" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {donations.length > 0 && (
        <div className="bg-white rounded-[4rem] shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-8 border-b border-slate-100"><h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Donation Registry</h3></div>
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-400 text-[10px] uppercase font-black tracking-widest border-b">
              <tr><th className="px-10 py-6">Donor</th><th className="px-10 py-6">Group</th><th className="px-10 py-6">Units</th><th className="px-10 py-6">Date</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {donations.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/50">
                  <td className="px-10 py-6 font-black text-slate-900">{d.donor}</td>
                  <td className="px-10 py-6"><span className="px-4 py-1.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-black uppercase">{d.group}</span></td>
                  <td className="px-10 py-6 font-bold text-slate-700">{d.units}</td>
                  <td className="px-10 py-6 text-sm text-slate-500 font-medium">{d.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showDonateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl"><Heart className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Log Donation</h3>
              </div>
              <button onClick={() => setShowDonateModal(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-500" /></button>
            </div>
            <div className="p-10 space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Donor Name</label>
                <input type="text" value={form.donor} onChange={(e) => setForm({ ...form, donor: e.target.value })} placeholder="Donor or source" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-rose-500" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Blood Group</label>
                  <select value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-rose-500">
                    {stock.map((b) => (<option key={b.group} value={b.group}>{b.group}</option>))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Units</label>
                  <input type="number" min={1} value={form.units} onChange={(e) => setForm({ ...form, units: Math.max(1, Number(e.target.value)) })} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-rose-500" />
                </div>
              </div>
              <button onClick={handleDonate} className="w-full bg-rose-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-rose-700 transition-all shadow-xl">
                Record Donation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BloodBank;
