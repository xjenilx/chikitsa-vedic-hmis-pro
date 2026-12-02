import React, { useState, useEffect } from 'react';
import { Droplet, Plus, Minus, RefreshCw, AlertTriangle, Search, X, Heart } from 'lucide-react';
import { getBloodStock, updateBloodStock, getBloodDonations, addBloodDonation, addNotification } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { BloodStock } from '../types';

const BloodBank: React.FC = () => {
  const { toast } = useToast();
  const [stock, setStock] = useState<BloodStock[]>([]);
  const [donations, setDonations] = useState<{ id: string; donor: string; group: string; units: number; date: string }[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDonateModal, setShowDonateModal] = useState(false);
  const [form, setForm] = useState({ donor: '', group: 'O+', units: 1 });

  useEffect(() => {
    const refresh = () => { setStock(getBloodStock()); setDonations(getBloodDonations()); };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('chikitsa-update', refresh); };
  }, []);

  const handleAdjust = (group: string, change: number) => {
    updateBloodStock(group, change);
    const updated = getBloodStock().find(b => b.group === group);
    if (updated && updated.units < 5 && change < 0)
      addNotification({ title: 'Critical Blood Stock', message: `${group} at ${updated.units} units.`, timestamp: 'Just now', read: false, type: 'alert' });
    toast.info(`${group} ${change > 0 ? '+1' : '-1'} unit.`, 'Updated');
  };

  const handleDonate = () => {
    if (!form.donor.trim()) { toast.error('Enter a donor name.', 'Missing'); return; }
    addBloodDonation(form.donor.trim(), form.group, form.units);
    addNotification({ title: 'Blood Donation', message: `${form.units}u of ${form.group} from ${form.donor.trim()}.`, timestamp: 'Just now', read: false, type: 'success' });
    toast.success('Donation logged.', 'Recorded');
    setShowDonateModal(false);
    setForm({ donor: '', group: 'O+', units: 1 });
  };

  const filtered = stock.filter(b => b.group.toLowerCase().includes(searchTerm.toLowerCase()));
  const total = stock.reduce((s, b) => s + b.units, 0);
  const critical = stock.filter(b => b.units < 5).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Blood Bank</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Inventory management and donation registry</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => { setStock(getBloodStock()); toast.info('Refreshed.', 'Sync'); }} className="flex items-center gap-2 px-3 py-2 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 text-sm font-medium rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
          <button onClick={() => setShowDonateModal(true)} className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">
            <Plus className="h-4 w-4" /> Log Donation
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-red-50 dark:bg-red-900/20 flex items-center justify-center"><Droplet className="h-5 w-5 text-red-600" /></div>
          <div><p className="text-xs text-gray-500">Total Units</p><p className="text-xl font-bold text-gray-900 dark:text-white">{total}</p></div>
        </div>
        <div className={`bg-white dark:bg-gray-900 border rounded-lg p-4 flex items-center gap-4 ${critical > 0 ? 'border-red-200 dark:border-red-800' : 'border-gray-200 dark:border-gray-800'}`}>
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${critical > 0 ? 'bg-red-50 dark:bg-red-900/20' : 'bg-gray-50 dark:bg-gray-800'}`}><AlertTriangle className={`h-5 w-5 ${critical > 0 ? 'text-red-600' : 'text-gray-400'}`} /></div>
          <div><p className="text-xs text-gray-500">Critical Groups</p><p className={`text-xl font-bold ${critical > 0 ? 'text-red-600' : 'text-gray-900 dark:text-white'}`}>{critical}</p></div>
        </div>
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center"><Heart className="h-5 w-5 text-emerald-600" /></div>
          <div><p className="text-xs text-gray-500">Donations</p><p className="text-xl font-bold text-gray-900 dark:text-white">{donations.length}</p></div>
        </div>
      </div>

      {/* Search + blood group grid */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center gap-3">
          <Search className="h-4 w-4 text-gray-400" />
          <input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Filter blood groups…" className="flex-1 bg-transparent outline-none text-sm text-gray-900 dark:text-white placeholder:text-gray-400" />
        </div>
        <div className="p-5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {filtered.map(b => (
            <div key={b.group} className={`border rounded-lg p-4 text-center transition-all hover:shadow-md ${b.units < 5 ? 'border-red-200 dark:border-red-800 bg-red-50/50 dark:bg-red-950/10' : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'}`}>
              <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center">
                <span className="font-bold text-red-700 dark:text-red-300 text-sm">{b.group}</span>
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mb-0.5">{b.units}</p>
              <p className="text-xs text-gray-400 mb-3">units</p>
              {b.units < 5 && <p className="text-[10px] font-semibold text-red-600 dark:text-red-400 uppercase mb-3">Critical Low</p>}
              <div className="flex gap-1">
                <button onClick={() => handleAdjust(b.group, 1)} className="flex-1 py-1.5 bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 rounded text-xs font-semibold transition-all">+</button>
                <button onClick={() => handleAdjust(b.group, -1)} className="flex-1 py-1.5 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 text-red-700 dark:text-red-400 rounded text-xs font-semibold transition-all">−</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Donation log */}
      {donations.length > 0 && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Donation Registry</h3>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>{['Donor', 'Blood Group', 'Units', 'Date'].map(h => <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {donations.map(d => (
                <tr key={d.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-5 py-3 font-medium text-gray-900 dark:text-white">{d.donor}</td>
                  <td className="px-5 py-3"><span className="px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 text-xs font-semibold">{d.group}</span></td>
                  <td className="px-5 py-3 text-gray-600 dark:text-gray-300">{d.units}</td>
                  <td className="px-5 py-3 text-gray-500 dark:text-gray-400">{d.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Donate Modal */}
      {showDonateModal && (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4" onClick={() => setShowDonateModal(false)}>
          <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-xl shadow-xl border border-gray-200 dark:border-gray-800 overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Log Blood Donation</h3>
              <button onClick={() => setShowDonateModal(false)} className="p-1.5 rounded text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div><label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Donor Name</label><input value={form.donor} onChange={e => setForm(f => ({ ...f, donor: e.target.value }))} placeholder="Donor or source" className="w-full px-3 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Blood Group</label>
                  <select value={form.group} onChange={e => setForm(f => ({ ...f, group: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500">
                    {stock.map(b => <option key={b.group} value={b.group}>{b.group}</option>)}
                  </select>
                </div>
                <div><label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Units</label>
                  <input type="number" min={1} value={form.units} onChange={e => setForm(f => ({ ...f, units: Math.max(1, Number(e.target.value)) }))} className="w-full px-3 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500" />
                </div>
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowDonateModal(false)} className="flex-1 px-4 py-2 text-sm font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                <button onClick={handleDonate} className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">Record Donation</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BloodBank;
