import React, { useState, useEffect } from 'react';
import {
  Heart, Activity, Thermometer, Droplet, AlertTriangle, CheckCircle2,
  Plus, X, Brush, FlaskConical, Clock, Users, BedDouble, Zap
} from 'lucide-react';
import {
  getBeds, getPatients, getLabTests, getBloodStock,
  addHousekeepingTask, addLabTest, generateId, addNotification
} from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { EmptyState } from '../components/ui/Loading';
import { Bed, Patient, LabTest, BloodStock } from '../types';

/* ─── Mock vitals (in production these would come from live telemetry) ─────── */
const MOCK_VITALS: Record<string, { bp: string; hr: number; temp: string; spo2: number }> = {
  b1: { bp: '118/74', hr: 88, temp: '37.2°C', spo2: 97 },
  b3: { bp: '132/86', hr: 72, temp: '36.9°C', spo2: 99 },
  b6: { bp: '100/65', hr: 94, temp: '38.1°C', spo2: 98 },
};

const VitalBadge: React.FC<{ label: string; value: string | number; icon: React.ElementType; alert?: boolean }> = ({
  label, value, icon: Icon, alert,
}) => (
  <div className={`flex items-center gap-3 px-4 py-2 rounded-2xl ${alert ? 'bg-rose-50 text-rose-700' : 'bg-slate-50 text-slate-700'}`}>
    <Icon className={`h-4 w-4 flex-shrink-0 ${alert ? 'text-rose-500' : 'text-slate-400'}`} />
    <div>
      <p className="text-[8px] font-black uppercase tracking-widest opacity-60">{label}</p>
      <p className="font-black text-sm leading-none">{value}</p>
    </div>
  </div>
);

const NurseDashboard: React.FC = () => {
  const { toast } = useToast();
  const [beds, setBeds] = useState<Bed[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [labTests, setLabTests] = useState<LabTest[]>([]);
  const [bloodStock, setBloodStock] = useState<BloodStock[]>([]);
  const [activeView, setActiveView] = useState<'ward' | 'labs' | 'blood'>('ward');
  const [showHKModal, setShowHKModal] = useState<Bed | null>(null);
  const [showSampleModal, setShowSampleModal] = useState(false);
  const [sampleForm, setSampleForm] = useState({ patientId: '', testName: '' });

  useEffect(() => {
    const refresh = () => {
      setBeds(getBeds());
      setPatients(getPatients());
      setLabTests(getLabTests());
      setBloodStock(getBloodStock());
    };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('chikitsa-update', refresh);
    };
  }, []);

  const occupiedBeds = beds.filter(b => b.status === 'Occupied');
  const alertBeds = occupiedBeds.filter(b => b.vitalsAlert || b.priority === 'High' || b.priority === 'Critical');
  const pendingLabs = labTests.filter(t => t.status !== 'Completed').length;
  const criticalBlood = bloodStock.filter(b => b.units < 5).length;

  const handleRequestHK = (bed: Bed) => {
    addHousekeepingTask({
      id: generateId(),
      bedId: bed.id,
      bedNumber: bed.number,
      status: 'Pending',
      timestamp: new Date().toISOString(),
      type: 'Standard',
    });
    addNotification({
      title: 'Housekeeping Requested',
      message: `Sanitation request raised for Bed ${bed.number} in ${bed.department}.`,
      timestamp: 'Just now', read: false, type: 'info',
    });
    toast.success(`Housekeeping requested for Bed ${bed.number}.`, 'Task created');
    setShowHKModal(null);
  };

  const handleLogSample = () => {
    if (!sampleForm.patientId || !sampleForm.testName.trim()) {
      toast.error('Select a patient and enter a test name.', 'Missing details');
      return;
    }
    const patient = patients.find(p => p.id === sampleForm.patientId);
    if (!patient) return;
    addLabTest({
      id: generateId(),
      patientId: patient.id,
      patientName: patient.name,
      testName: sampleForm.testName.trim(),
      status: 'Pending',
    });
    addNotification({
      title: 'Sample Logged',
      message: `${sampleForm.testName.trim()} sample logged for ${patient.name}.`,
      timestamp: 'Just now', read: false, type: 'info',
    });
    toast.success(`Sample logged for ${patient.name}.`, 'Lab request sent');
    setShowSampleModal(false);
    setSampleForm({ patientId: '', testName: '' });
  };

  return (
    <div className="space-y-10 animate-fade-in pb-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-end gap-6">
        <div>
          <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">Ward Command</h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4 flex items-center gap-3">
            <Heart className="h-4 w-4 text-rose-500" /> Patient Monitoring • Sample Collection • Care Coordination
          </p>
        </div>
        <div className="flex bg-white rounded-[2.5rem] shadow-sm border border-slate-100 p-2">
          {([['ward', 'Ward Monitor'], ['labs', 'Sample Log'], ['blood', 'Blood Reserve']] as const).map(([id, label]) => (
            <button key={id} onClick={() => setActiveView(id)} className={`px-8 py-4 rounded-[2rem] text-[10px] font-black uppercase tracking-widest transition-all ${activeView === id ? 'bg-slate-900 text-white shadow-2xl' : 'text-slate-400 hover:text-slate-700'}`}>{label}</button>
          ))}
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {[
          { label: 'Occupied Beds', value: occupiedBeds.length, icon: BedDouble, color: 'text-blue-600 bg-blue-50' },
          { label: 'Active Alerts', value: alertBeds.length, icon: AlertTriangle, color: alertBeds.length > 0 ? 'text-rose-600 bg-rose-50' : 'text-slate-400 bg-slate-50' },
          { label: 'Pending Labs', value: pendingLabs, icon: FlaskConical, color: 'text-amber-600 bg-amber-50' },
          { label: 'Critical Blood', value: criticalBlood, icon: Droplet, color: criticalBlood > 0 ? 'text-rose-600 bg-rose-50' : 'text-emerald-600 bg-emerald-50' },
        ].map(s => (
          <div key={s.label} className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-5">
            <div className={`p-4 rounded-2xl ${s.color}`}><s.icon className="h-6 w-6" /></div>
            <div>
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{s.label}</p>
              <p className="text-2xl font-black text-slate-900">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Ward Monitor ── */}
      {activeView === 'ward' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase">Active Patient Beds</h3>
            <button onClick={() => setShowSampleModal(true)} className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 transition-all shadow-xl flex items-center gap-3">
              <Plus className="h-5 w-5" /> Log Sample
            </button>
          </div>
          {occupiedBeds.length === 0 ? (
            <EmptyState icon={BedDouble} title="No Occupied Beds" description="All wards are currently clear." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {occupiedBeds.map(bed => {
                const vitals = MOCK_VITALS[bed.id];
                const isAlert = bed.vitalsAlert || bed.priority === 'High' || bed.priority === 'Critical';
                return (
                  <div key={bed.id} className={`bg-white rounded-[4rem] p-10 border-4 shadow-sm relative overflow-hidden transition-all hover:shadow-2xl ${isAlert ? 'border-rose-200' : 'border-slate-100'}`}>
                    {isAlert && <div className="absolute inset-0 border-4 border-rose-400/10 pointer-events-none animate-pulse rounded-[4rem]" />}
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Bed {bed.number} · {bed.department} · {bed.type}</span>
                          {isAlert && <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-[8px] font-black uppercase tracking-widest animate-pulse flex items-center gap-1"><Zap className="h-3 w-3" /> Alert</span>}
                        </div>
                        <h4 className="text-3xl font-black text-slate-900 tracking-tighter leading-none">{bed.patientName || '—'}</h4>
                      </div>
                      <div className={`h-3 w-3 rounded-full ${isAlert ? 'bg-rose-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 'bg-emerald-500'} animate-pulse`} />
                    </div>
                    {vitals && (
                      <div className="grid grid-cols-2 gap-3 mb-6">
                        <VitalBadge label="BP" value={vitals.bp} icon={Activity} alert={parseInt(vitals.bp) > 130} />
                        <VitalBadge label="HR" value={`${vitals.hr} bpm`} icon={Heart} alert={vitals.hr > 90} />
                        <VitalBadge label="Temp" value={vitals.temp} icon={Thermometer} alert={parseFloat(vitals.temp) > 38} />
                        <VitalBadge label="SpO2" value={`${vitals.spo2}%`} icon={Droplet} alert={vitals.spo2 < 95} />
                      </div>
                    )}
                    <div className="flex gap-3 pt-4 border-t border-slate-50">
                      <button onClick={() => setShowHKModal(bed)} className="flex-1 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 text-slate-500 py-3 rounded-2xl font-black uppercase text-[9px] tracking-widest transition-all flex items-center justify-center gap-2">
                        <Brush className="h-4 w-4" /> Housekeeping
                      </button>
                      <button onClick={() => { setSampleForm(f => ({ ...f, patientId: patients.find(p => p.name === bed.patientName)?.id || '' })); setShowSampleModal(true); }} className="flex-1 bg-slate-50 hover:bg-amber-50 hover:text-amber-700 text-slate-500 py-3 rounded-2xl font-black uppercase text-[9px] tracking-widest transition-all flex items-center justify-center gap-2">
                        <FlaskConical className="h-4 w-4" /> Log Sample
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Sample Log ── */}
      {activeView === 'labs' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase">Lab Sample Pipeline</h3>
            <button onClick={() => setShowSampleModal(true)} className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 transition-all shadow-xl flex items-center gap-3">
              <Plus className="h-5 w-5" /> New Sample
            </button>
          </div>
          {labTests.length === 0 ? (
            <EmptyState icon={FlaskConical} title="No Tests Logged" description="Log the first sample to begin the pipeline." action={{ label: 'Log Sample', onClick: () => setShowSampleModal(true) }} />
          ) : (
            <div className="bg-white rounded-[4rem] shadow-sm border border-slate-100 overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-400 text-[10px] uppercase font-black tracking-widest border-b">
                  <tr><th className="px-10 py-6">Test</th><th className="px-10 py-6">Patient</th><th className="px-10 py-6">Status</th><th className="px-10 py-6">Result</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {labTests.map(t => (
                    <tr key={t.id} className="hover:bg-slate-50/50 transition-all">
                      <td className="px-10 py-6 font-black text-slate-900">{t.testName}</td>
                      <td className="px-10 py-6 font-bold text-slate-600">{t.patientName}</td>
                      <td className="px-10 py-6">
                        <span className={`px-4 py-1.5 rounded-2xl text-[9px] font-black uppercase tracking-widest inline-flex items-center gap-1.5 ${t.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : t.status === 'Processing' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                          {t.status === 'Completed' ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />} {t.status}
                        </span>
                      </td>
                      <td className="px-10 py-6 text-xs text-slate-400 italic truncate max-w-xs">{t.result || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Blood Reserve ── */}
      {activeView === 'blood' && (
        <div className="space-y-6">
          <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase">Blood Reserve Status</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
            {bloodStock.map(b => (
              <div key={b.group} className={`bg-white p-8 rounded-[3rem] border-4 shadow-sm text-center transition-all ${b.units < 5 ? 'border-rose-200' : 'border-slate-100'}`}>
                <div className="h-14 w-14 mx-auto mb-4 bg-rose-50 text-rose-600 rounded-[1.5rem] flex items-center justify-center font-black text-xl">{b.group}</div>
                <p className="text-4xl font-black text-slate-900 tracking-tighter">{b.units}</p>
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mt-1">units</p>
                {b.units < 5 && <span className="mt-3 inline-block px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-[8px] font-black uppercase animate-pulse">Low</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Housekeeping confirm modal */}
      {showHKModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><Brush className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Request Sanitation</h3>
              </div>
              <button onClick={() => setShowHKModal(null)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="p-10">
              <p className="text-slate-600 font-medium mb-8">Raise a housekeeping request for <span className="font-black text-slate-900">Bed {showHKModal.number}</span> in <span className="font-black text-slate-900">{showHKModal.department}</span>?</p>
              <div className="flex gap-4">
                <button onClick={() => setShowHKModal(null)} className="flex-1 bg-slate-100 text-slate-600 py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-slate-200 transition-all">Cancel</button>
                <button onClick={() => handleRequestHK(showHKModal)} className="flex-1 bg-slate-900 text-white py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 transition-all shadow-xl">Confirm</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Log Sample modal */}
      {showSampleModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl"><FlaskConical className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Log Sample</h3>
              </div>
              <button onClick={() => { setShowSampleModal(false); setSampleForm({ patientId: '', testName: '' }); }} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="p-10 space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Patient</label>
                <select value={sampleForm.patientId} onChange={e => setSampleForm(f => ({ ...f, patientId: e.target.value }))} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-amber-500">
                  <option value="">Select patient…</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Test / Sample Type</label>
                <input value={sampleForm.testName} onChange={e => setSampleForm(f => ({ ...f, testName: e.target.value }))} placeholder="e.g., Complete Blood Count" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-amber-500" />
              </div>
              <button onClick={handleLogSample} className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-amber-600 transition-all shadow-xl">Submit to Lab</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NurseDashboard;
