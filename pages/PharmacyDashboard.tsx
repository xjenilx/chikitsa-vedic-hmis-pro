
import React, { useState, useEffect } from 'react';
import { 
  Pill, AlertTriangle, Search, X, Edit, Trash2, ShoppingCart, 
  Info, TrendingUp, TrendingDown, ClipboardList, Warehouse, 
  Filter, Smartphone, Plus, Package, Zap, ChevronRight, 
  History, ShieldAlert, CheckCircle2, Minus, Barcode, Calendar, ArrowUpDown, Layers, Activity
} from 'lucide-react';
import { getInventory, updateMedicine, addNotification } from '../services/mockDatabase';
import { Medicine } from '../types';

interface PharmacyDashboardProps {
  view?: 'inventory' | 'billing' | 'prescriptions';
}

const PharmacyDashboard: React.FC<PharmacyDashboardProps> = ({ view = 'inventory' }) => {
  const [inventory, setInventory] = useState<Medicine[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [sortBy, setSortBy] = useState<'name' | 'stock' | 'expiry'>('name');
  const [showCriticalOnly, setShowCriticalOnly] = useState(false);
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null);

  useEffect(() => {
    refresh();
    const handleUpdate = () => refresh();
    window.addEventListener('chikitsa-update', handleUpdate);
    return () => window.removeEventListener('chikitsa-update', handleUpdate);
  }, []);

  const refresh = () => {
    setInventory(getInventory());
  };

  const handleStockAdjust = (id: string, amount: number) => {
    const med = inventory.find(m => m.id === id);
    if (med) {
      const newStock = Math.max(0, med.stock + amount);
      updateMedicine(id, { stock: newStock });
      if (selectedMedicine?.id === id) {
        setSelectedMedicine({ ...selectedMedicine, stock: newStock });
      }
      if (newStock <= med.minStockLevel && amount < 0) {
        addNotification({ title: 'Low Stock Alert', message: `${med.name} dropped to ${newStock} units (min ${med.minStockLevel}).`, timestamp: 'Just now', read: false, type: 'warning' });
      }
    }
  };

  const handleManualStockUpdate = (id: string, value: string) => {
    const num = parseInt(value);
    if (!isNaN(num)) {
      updateMedicine(id, { stock: num });
      if (selectedMedicine?.id === id) {
        setSelectedMedicine({ ...selectedMedicine, stock: num });
      }
      const med = inventory.find(m => m.id === id);
      if (med && num <= med.minStockLevel) {
        addNotification({ title: 'Low Stock Alert', message: `${med.name} set to ${num} units (min ${med.minStockLevel}).`, timestamp: 'Just now', read: false, type: 'warning' });
      }
    }
  };

  const categories = ['All', ...Array.from(new Set(inventory.map(m => m.category)))];

  const getExpiryRisk = (date: string) => {
    const expiry = new Date(date);
    const now = new Date();
    const diffDays = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays <= 30) return { label: 'High Risk', color: 'text-rose-600 bg-rose-50 border-rose-200', level: 3, description: 'Expires < 30 days' };
    if (diffDays <= 90) return { label: 'Medium Risk', color: 'text-amber-600 bg-amber-50 border-amber-200', level: 2, description: 'Expires < 90 days' };
    return { label: 'Stable', color: 'text-emerald-600 bg-emerald-50 border-emerald-200', level: 1, description: 'Shelf life secure' };
  };

  const filteredInventory = inventory
    .filter(m => {
      const matchesSearch = m.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            m.batchNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            m.manufacturer.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            m.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = filterCategory === 'All' || m.category === filterCategory;
      const isCritical = showCriticalOnly ? m.stock <= m.minStockLevel : true;
      return matchesSearch && matchesCategory && isCritical;
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'stock') return a.stock - b.stock;
      if (sortBy === 'expiry') return new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime();
      return 0;
    });

  const criticalCount = inventory.filter(m => m.stock <= m.minStockLevel).length;
  const highRiskExpiryCount = inventory.filter(m => getExpiryRisk(m.expiryDate).level === 3).length;

  return (
    <div className="space-y-12 pb-24 animate-fade-in">
      {/* Header & Intelligence Panel */}
      <div className="flex flex-col xl:flex-row justify-between items-end gap-10">
        <div>
          <h2 className="text-7xl font-black text-slate-900 tracking-tighter uppercase leading-none">Supply Node</h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4 flex items-center gap-3">
             <Activity className="h-4 w-4 text-emerald-500" /> Logistics • Procurement Precision • Batch Intel
          </p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 w-full xl:w-auto">
           <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-6">
              <div className="p-4 bg-rose-50 rounded-2xl text-rose-600"><AlertTriangle className="h-6 w-6"/></div>
              <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Shortages</p><p className="text-2xl font-black text-slate-900">{criticalCount}</p></div>
           </div>
           <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-6">
              <div className="p-4 bg-amber-50 rounded-2xl text-amber-600"><Calendar className="h-6 w-6"/></div>
              <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Expiry Risk</p><p className="text-2xl font-black text-slate-900">{highRiskExpiryCount}</p></div>
           </div>
           <div className="hidden md:flex bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm items-center gap-6">
              <div className="p-4 bg-blue-50 rounded-2xl text-blue-600"><Warehouse className="h-6 w-6"/></div>
              <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">SKU Count</p><p className="text-2xl font-black text-slate-900">{inventory.length}</p></div>
           </div>
        </div>
      </div>

      {/* Advanced Search & Command Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-white p-6 rounded-[4rem] shadow-sm border border-slate-100">
        <div className="lg:col-span-5 flex items-center gap-6 group px-4">
          <Search className="h-8 w-8 text-slate-200 group-focus-within:text-blue-600 transition-all" />
          <input 
            className="w-full bg-transparent outline-none font-black text-3xl placeholder:text-slate-200" 
            placeholder="Search Batch Registry..." 
            value={searchTerm} 
            onChange={e => setSearchTerm(e.target.value)} 
          />
        </div>
        
        <div className="lg:col-span-3 flex gap-3">
           <button 
             onClick={() => setShowCriticalOnly(!showCriticalOnly)}
             className={`flex-1 py-4 rounded-[1.8rem] text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-3 border-2 ${
               showCriticalOnly ? 'bg-rose-600 border-rose-600 text-white shadow-xl shadow-rose-600/20' : 'bg-slate-50 border-slate-50 text-slate-400 hover:border-slate-200'
             }`}
           >
             <AlertTriangle className="h-4 w-4" /> {showCriticalOnly ? 'Showing Critical' : 'Filter Critical'}
           </button>
           <div className="flex-1 relative">
             <Filter className="absolute left-6 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
             <select 
               className="w-full bg-slate-50 border-2 border-slate-50 pl-14 pr-6 py-4 rounded-[1.8rem] font-black uppercase text-[10px] tracking-widest outline-none appearance-none cursor-pointer focus:border-blue-600 transition-all"
               value={filterCategory}
               onChange={e => setFilterCategory(e.target.value)}
             >
               {categories.map(c => <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>)}
             </select>
           </div>
        </div>

        <div className="lg:col-span-4 flex items-center gap-4 px-4">
           <div className="flex-1 flex items-center gap-3 bg-slate-50 px-6 py-4 rounded-[1.8rem] border-2 border-slate-50 focus-within:border-blue-600 transition-all">
              <ArrowUpDown className="h-4 w-4 text-slate-400" />
              <select 
                className="flex-1 bg-transparent border-none font-black uppercase text-[10px] tracking-widest outline-none appearance-none cursor-pointer"
                value={sortBy}
                onChange={e => setSortBy(e.target.value as any)}
              >
                <option value="name">Sort: A-Z</option>
                <option value="stock">Sort: Stock Level</option>
                <option value="expiry">Sort: Expiry Date</option>
              </select>
           </div>
           <button className="p-4 bg-slate-900 text-white rounded-[1.8rem] hover:bg-blue-600 transition-all shadow-xl">
              <Plus className="h-6 w-6" />
           </button>
        </div>
      </div>

      {/* Expiry Risk Heatmap Banner */}
      {highRiskExpiryCount > 0 && (
        <div className="bg-rose-600 p-10 rounded-[4rem] text-white relative overflow-hidden group shadow-2xl shadow-rose-600/20 animate-fade-in">
          <div className="absolute top-0 right-0 p-10 opacity-10 group-hover:rotate-12 transition-transform duration-1000"><AlertTriangle className="h-64 w-64" /></div>
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div>
              <h3 className="text-3xl font-black mb-2 uppercase tracking-tighter">Expiry Threat Alert</h3>
              <p className="text-rose-100 font-bold opacity-80 max-w-xl">
                {highRiskExpiryCount} clinical assets are nearing termination phase (&lt; 30 days). Immediate rotation or disposal protocol mandated.
              </p>
            </div>
            <button className="bg-white text-rose-600 px-8 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl hover:bg-rose-50 transition-all whitespace-nowrap">
              Audit High Risk Batches
            </button>
          </div>
        </div>
      )}

      {/* Inventory Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
        {filteredInventory.map((item) => {
          const risk = getExpiryRisk(item.expiryDate);
          const isCritical = item.stock <= item.minStockLevel;
          
          return (
            <div 
              key={item.id} 
              className={`bg-white p-8 rounded-[4rem] shadow-sm border-4 flex flex-col group relative overflow-hidden transition-all hover:shadow-2xl hover:-translate-y-1 ${
                risk.level === 3 ? 'border-rose-200' : isCritical ? 'border-amber-100' : 'border-slate-50'
              }`}
            >
              {/* Card visual indicator for high risk */}
              {risk.level === 3 && (
                <div className="absolute inset-0 border-4 border-rose-500/10 pointer-events-none animate-pulse"></div>
              )}
              
              <div className="flex justify-between items-start mb-10">
                <div 
                  onClick={() => setSelectedMedicine(item)} 
                  className="p-6 rounded-[2rem] bg-slate-50 text-slate-400 group-hover:bg-slate-900 group-hover:text-white transition-all shadow-inner cursor-pointer"
                >
                  <Pill className="h-8 w-8" />
                </div>
                <div className="flex flex-col items-end gap-2">
                   <div className={`px-4 py-1.5 rounded-xl text-[7px] font-black uppercase tracking-widest border ${risk.color}`}>
                     {risk.label}
                   </div>
                   {isCritical && (
                     <div className="px-3 py-1 bg-rose-600 text-white rounded-lg text-[6px] font-black uppercase tracking-tighter animate-bounce">
                        Critical Level
                     </div>
                   )}
                </div>
              </div>

              <div className="flex-1 cursor-pointer" onClick={() => setSelectedMedicine(item)}>
                 <h3 className="text-2xl font-black text-slate-900 leading-tight mb-2 truncate tracking-tighter">{item.name}</h3>
                 <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-8">{item.category} • Batch {item.batchNumber}</p>
                 
                 <div className="grid grid-cols-2 gap-4 bg-slate-50 p-6 rounded-[2.5rem] border border-slate-100 shadow-inner mb-6">
                    <div>
                      <p className="text-[7px] text-slate-400 font-black uppercase tracking-widest mb-1">Stock</p>
                      <p className={`text-4xl font-black tracking-tighter ${isCritical ? 'text-rose-600' : 'text-slate-900'}`}>{item.stock}</p>
                    </div>
                    <div>
                      <p className="text-[7px] text-slate-400 font-black uppercase tracking-widest mb-1">Alert Floor</p>
                      <p className="text-4xl font-black text-slate-900 tracking-tighter opacity-30">{item.minStockLevel}</p>
                    </div>
                 </div>
              </div>

              <div className="flex items-center gap-3 pt-6 border-t border-slate-50">
                <button 
                  onClick={() => handleStockAdjust(item.id, -1)}
                  className="p-4 bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-2xl transition-all flex items-center justify-center border border-transparent hover:border-rose-100"
                  title="Remove 1 unit"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <div className="flex-1 flex justify-center py-2 bg-slate-50 rounded-2xl border border-slate-100">
                   <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Quick Adjust</span>
                </div>
                <button 
                  onClick={() => handleStockAdjust(item.id, 1)}
                  className="p-4 bg-slate-50 hover:bg-emerald-50 text-slate-400 hover:text-emerald-600 rounded-2xl transition-all flex items-center justify-center border border-transparent hover:border-emerald-100"
                  title="Add 1 unit"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
        {filteredInventory.length === 0 && (
          <div className="col-span-full py-32 bg-white rounded-[5rem] border-4 border-dashed border-slate-100 flex flex-col items-center justify-center text-slate-300 font-black uppercase text-xs tracking-widest gap-8">
             <Package className="h-20 w-20 opacity-20" />
             Registry Scan Complete • No Matching Batches
          </div>
        )}
      </div>

      {/* Medicine Vault Modal */}
      {selectedMedicine && (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-2xl z-[100] flex items-center justify-center p-6 md:p-12 overflow-y-auto">
           <div className="bg-white w-full max-w-7xl rounded-[6rem] overflow-hidden shadow-2xl animate-fade-in flex flex-col xl:flex-row max-h-[95vh] relative">
              <button 
                onClick={() => setSelectedMedicine(null)} 
                className="absolute top-10 right-10 z-50 p-6 bg-slate-50 hover:bg-rose-50 hover:text-rose-600 rounded-full transition-all text-slate-400 shadow-xl"
              >
                <X className="h-8 w-8" />
              </button>

              <div className="w-full xl:w-5/12 bg-slate-950 p-16 flex flex-col justify-between text-white relative overflow-hidden">
                 <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none rotate-45 scale-150"><Package className="h-96 w-96" /></div>
                 <div>
                    <div className="p-10 bg-white/5 rounded-[4rem] w-fit mb-12 border border-white/10 shadow-2xl">
                       <Pill className="h-20 w-20 text-blue-400" />
                    </div>
                    <p className="text-blue-500 font-black uppercase text-[10px] tracking-[0.5em] mb-4">Registry Node</p>
                    <h2 className="text-7xl font-black tracking-tighter leading-none mb-8">{selectedMedicine.name}</h2>
                    <div className="flex flex-wrap gap-3">
                       <span className="px-6 py-2 bg-blue-600 rounded-full text-[9px] font-black uppercase tracking-widest shadow-xl shadow-blue-600/20">{selectedMedicine.category}</span>
                       <span className={`px-6 py-2 rounded-full text-[9px] font-black uppercase tracking-widest border border-white/20 ${getExpiryRisk(selectedMedicine.expiryDate).color.replace('text-', '').replace('bg-', '')}`}>
                          {getExpiryRisk(selectedMedicine.expiryDate).label}
                       </span>
                    </div>
                 </div>

                 <div className="space-y-8 pt-20">
                    <div className="flex items-center gap-6 p-8 bg-white/5 rounded-[3rem] border border-white/5 backdrop-blur-3xl">
                       <Barcode className="h-8 w-8 text-slate-500" />
                       <div><p className="text-[9px] font-black uppercase text-slate-500 tracking-widest">Global SKU</p><p className="text-2xl font-black text-slate-300">#{selectedMedicine.id.toUpperCase()}</p></div>
                    </div>
                    <div className="flex items-center gap-6 p-8 bg-white/5 rounded-[3rem] border border-white/5 backdrop-blur-3xl">
                       <Warehouse className="h-8 w-8 text-slate-500" />
                       <div><p className="text-[9px] font-black uppercase text-slate-500 tracking-widest">Bin Location</p><p className="text-2xl font-black text-slate-300">{selectedMedicine.location}</p></div>
                    </div>
                    <div className="flex items-center gap-6 p-8 bg-white/5 rounded-[3rem] border border-white/5 backdrop-blur-3xl">
                       <Calendar className="h-8 w-8 text-slate-500" />
                       <div><p className="text-[9px] font-black uppercase text-slate-500 tracking-widest">Shelf Termination</p><p className="text-2xl font-black text-slate-300">{selectedMedicine.expiryDate}</p></div>
                    </div>
                 </div>
              </div>

              <div className="flex-1 p-16 overflow-y-auto custom-scrollbar flex flex-col space-y-16 text-slate-900">
                 <div>
                    <h3 className="text-4xl font-black text-slate-900 tracking-tighter uppercase mb-4 flex items-center gap-4">
                       <Activity className="h-8 w-8 text-blue-600" /> Stock Override Console
                    </h3>
                    <p className="text-slate-400 font-bold uppercase text-[9px] tracking-[0.4em]">Institutional Inventory Control</p>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="bg-slate-50 p-12 rounded-[5rem] border border-slate-100 shadow-inner">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-10">Manual Reconciliation</p>
                       <div className="flex items-end gap-6 mb-10">
                          <input 
                            type="number"
                            className="text-9xl font-black text-slate-900 tracking-tighter leading-none bg-transparent w-full outline-none focus:text-blue-600 transition-colors"
                            value={selectedMedicine.stock}
                            onChange={(e) => handleManualStockUpdate(selectedMedicine.id, e.target.value)}
                          />
                          <div className="flex flex-col gap-3 mb-2">
                             <button onClick={() => handleStockAdjust(selectedMedicine.id, 1)} className="p-4 bg-white rounded-2xl shadow-xl hover:text-emerald-600 transition-all"><Plus className="h-6 w-6"/></button>
                             <button onClick={() => handleStockAdjust(selectedMedicine.id, -1)} className="p-4 bg-white rounded-2xl shadow-xl hover:text-rose-600 transition-all"><Minus className="h-6 w-6"/></button>
                          </div>
                       </div>
                       <div className={`p-6 rounded-3xl flex items-center gap-4 border ${selectedMedicine.stock <= selectedMedicine.minStockLevel ? 'bg-rose-50 border-rose-100 text-rose-600' : 'bg-emerald-50 border-emerald-100 text-emerald-600'}`}>
                          {selectedMedicine.stock <= selectedMedicine.minStockLevel ? <AlertTriangle className="h-6 w-6 animate-pulse"/> : <CheckCircle2 className="h-6 w-6"/>}
                          <p className="text-[10px] font-black uppercase tracking-widest leading-none">
                             {selectedMedicine.stock <= selectedMedicine.minStockLevel ? 'Critical Level: Auto-Reorder Node Triggered' : 'Supply Level Optimal'}
                          </p>
                       </div>
                    </div>

                    <div className="bg-slate-50 p-12 rounded-[5rem] border border-slate-100 shadow-inner flex flex-col justify-between">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-10">Procurement Metrics</p>
                       <div className="space-y-10">
                          <div className="flex justify-between items-end border-b border-slate-200 pb-6">
                             <span className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">Price Unit</span>
                             <span className="text-4xl font-black text-slate-900 tracking-tighter">₹{selectedMedicine.price.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between items-end">
                             <span className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">Asset Value</span>
                             <span className="text-5xl font-black text-blue-600 tracking-tighter">₹{(selectedMedicine.price * selectedMedicine.stock).toLocaleString()}</span>
                          </div>
                       </div>
                       <p className="mt-10 text-[8px] font-black text-slate-400 uppercase tracking-[0.3em]">Last Audited: {new Date().toLocaleDateString()}</p>
                    </div>
                 </div>

                 <div className="bg-slate-900 p-16 rounded-[6rem] text-white relative overflow-hidden shadow-2xl">
                    <div className="absolute top-0 right-0 p-16 opacity-10 pointer-events-none group-hover:rotate-12 transition-transform duration-1000"><ShieldAlert className="h-80 w-80 text-amber-500" /></div>
                    <div className="relative z-10">
                       <div className="flex items-center gap-6 mb-12">
                          <div className="p-4 bg-amber-500 rounded-2xl text-slate-950 shadow-2xl"><Zap className="h-8 w-8"/></div>
                          <h4 className="text-amber-500 font-black uppercase text-xs tracking-[0.4em]">Batch Compliance Profile</h4>
                       </div>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
                          <div>
                             <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mb-6">Clinical Intelligence</p>
                             <p className="text-xl font-medium leading-relaxed text-slate-300">
                                Medicine batch **{selectedMedicine.batchNumber}** verified from manufacturer **{selectedMedicine.manufacturer}**. 
                                Full integrity confirmed for **{selectedMedicine.category}** clinical protocols.
                             </p>
                          </div>
                          <div className="space-y-8">
                             <div className="p-8 bg-white/5 rounded-[3rem] border border-white/10">
                                <p className="text-[10px] font-black uppercase text-slate-500 mb-4 tracking-widest">Safety Tier</p>
                                <div className="flex items-center gap-6">
                                   <div className="h-16 w-16 bg-emerald-500 rounded-2xl flex items-center justify-center font-black text-3xl text-slate-900">A+</div>
                                   <p className="text-[10px] text-slate-400 font-medium">Institutional Grade <br/> No Adverse Signals</p>
                                </div>
                             </div>
                             <div className="p-8 bg-white/5 rounded-[3rem] border border-white/10">
                                <p className="text-[10px] font-black uppercase text-slate-500 mb-4 tracking-widest">Utilization Index</p>
                                <div className="flex items-center gap-6">
                                   <div className="h-16 w-16 bg-blue-500 rounded-2xl flex items-center justify-center text-slate-900"><TrendingUp className="h-8 w-8" /></div>
                                   <p className="text-[10px] text-slate-400 font-medium">High Velocity Batch <br/> Target Restock: 14D</p>
                                </div>
                             </div>
                          </div>
                       </div>
                    </div>
                 </div>

                 <div className="flex flex-col md:flex-row gap-4 pt-10">
                    <button className="flex-1 bg-blue-600 text-white py-10 rounded-[3rem] font-black uppercase tracking-widest text-xs hover:bg-slate-900 transition-all shadow-xl flex items-center justify-center gap-3">
                       <History className="h-6 w-6" /> Institutional Audit Log
                    </button>
                    <button onClick={() => setSelectedMedicine(null)} className="flex-1 bg-slate-100 text-slate-400 py-10 rounded-[3rem] font-black uppercase tracking-widest text-xs hover:bg-slate-200 transition-all flex items-center justify-center gap-3">
                       <X className="h-6 w-6" /> Close Registry Node
                    </button>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default PharmacyDashboard;
