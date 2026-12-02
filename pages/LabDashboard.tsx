import React, { useState, useEffect } from 'react';
import { FlaskConical, FileCheck, Clock, Upload, X, Save, Search, Plus, Activity, Microscope, AlertCircle } from 'lucide-react';
import { getLabTests, updateLabTest, addLabTest, getPatients, addNotification } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { LabTest, Patient } from '../types';

const STATUS_BADGE: Record<string, string> = {
  Pending: 'bg-amber-100 text-amber-700',
  Processing: 'bg-blue-100 text-blue-700',
  Completed: 'bg-emerald-100 text-emerald-700',
};

interface Props { readOnly?: boolean; }

const LabDashboard: React.FC<Props> = ({ readOnly = false }) => {
  const { toast } = useToast();
  const [labTests, setLabTests] = useState<LabTest[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedTest, setSelectedTest] = useState<LabTest | null>(null);
  const [resultInput, setResultInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);
  const [newTest, setNewTest] = useState({ patientId: '', testName: '' });

  useEffect(() => {
    const refresh = () => { setLabTests(getLabTests()); setPatients(getPatients()); };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('chikitsa-update', refresh); };
  }, []);

  const handleSaveResult = () => {
    if (!selectedTest) return;
    updateLabTest(selectedTest.id, { status: 'Completed', result: resultInput || 'Pending clinician review' });
    addNotification({ title: 'Lab Result Published', message: `${selectedTest.testName} finalized for ${selectedTest.patientName}.`, timestamp: 'Just now', read: false, type: 'success' });
    toast.success(`Report finalized for ${selectedTest.patientName}.`, 'Lab synced');
    setSelectedTest(null); setResultInput('');
  };

  const handlePrintReport = (t: LabTest) => {
    if (!t.result) { toast.warning('No result to print yet.', 'No result'); return; }
    const lines = [
      `╔══════════════════════════════════════════════╗`,
      `║           CHIKITSA — LAB REPORT               ║`,
      `╚══════════════════════════════════════════════╝`,
      ``,
      `Test     : ${t.testName}`,
      `Patient  : ${t.patientName} (${t.patientId})`,
      `Status   : ${t.status}`,
      ``,
      `── FINDINGS ───────────────────────────────────`,
      ``,
      t.result,
      ``,
      `════════════════════════════════════════════════`,
      `  Chikitsa Clinical Laboratory`,
      `  Report generated: ${new Date().toLocaleString('en-IN')}`,
      `  This report is computer-generated and valid without signature.`,
    ].join('\n');
    const blob = new Blob([lines], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `LabReport_${t.patientName.replace(/\s+/g, '_')}_${t.testName.replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Report downloaded.', 'Printed');
  };
  const handleCreateTest = () => {
    if (!newTest.patientId || !newTest.testName.trim()) { toast.error('Select a patient and enter a test name.', 'Missing details'); return; }
    const p = patients.find(x => x.id === newTest.patientId);
    if (!p) return;
    addLabTest({ id: Math.random().toString(36).slice(2, 11), patientId: p.id, patientName: p.name, testName: newTest.testName.trim(), status: 'Pending' });
    toast.success(`Test request created for ${p.name}.`, 'Request logged');
    setShowNewModal(false); setNewTest({ patientId: '', testName: '' });
  };

  const filtered = labTests.filter(t =>
    t.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.testName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const pending = labTests.filter(t => t.status !== 'Completed').length;
  const completed = labTests.filter(t => t.status === 'Completed').length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Laboratory</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Sample pipeline and diagnostic results</p>
        </div>
        {!readOnly && (
          <button onClick={() => setShowNewModal(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">
            <Plus className="h-4 w-4" /> New Test Request
          </button>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Tests', value: labTests.length, icon: FlaskConical, color: 'bg-blue-50 text-blue-600' },
          { label: 'Pending / Processing', value: pending, icon: Clock, color: pending > 0 ? 'bg-amber-50 text-amber-600' : 'bg-gray-50 text-gray-400' },
          { label: 'Completed', value: completed, icon: FileCheck, color: 'bg-emerald-50 text-emerald-600' },
        ].map(s => (
          <div key={s.label} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${s.color}`}>
              <s.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{s.label}</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search + table */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center gap-3">
          <Search className="h-4 w-4 text-gray-400 flex-shrink-0" />
          <input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search by patient or test name…" className="flex-1 bg-transparent outline-none text-sm text-gray-900 dark:text-white placeholder:text-gray-400" />
          <span className="text-xs text-gray-400">{filtered.length} records</span>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              {['Test', 'Patient', 'Status', 'Result', !readOnly ? 'Action' : ''].filter(Boolean).map(h => (
                <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {filtered.length === 0 ? (
              <tr><td colSpan={5} className="px-5 py-10 text-center text-sm text-gray-400">No tests found.</td></tr>
            ) : filtered.map(t => (
              <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <FlaskConical className="h-4 w-4 text-blue-500 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{t.testName}</p>
                      <p className="text-xs text-gray-400 font-mono">#{t.id.slice(0, 8)}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4 text-gray-700 dark:text-gray-300">{t.patientName}</td>
                <td className="px-5 py-4">
                  <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_BADGE[t.status]}`}>
                    {t.status === 'Completed' ? <FileCheck className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                    {t.status}
                  </span>
                </td>
                <td className="px-5 py-4 text-xs text-gray-400 max-w-xs truncate italic">{t.result || '—'}</td>
                {!readOnly && (
                  <td className="px-5 py-4">
                    {t.status !== 'Completed' ? (
                      <button onClick={() => { setSelectedTest(t); setResultInput(''); }} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-all">
                        <Upload className="h-3 w-3" /> Record
                      </button>
                    ) : (
                      <button onClick={() => handlePrintReport(t)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">
                        <Activity className="h-3 w-3" /> Print Report
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Record Result Modal */}
      {selectedTest && (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4" onClick={() => setSelectedTest(null)}>
          <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-xl shadow-xl border border-gray-200 dark:border-gray-800 overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Microscope className="h-5 w-5 text-blue-600" />
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Record Result</h3>
                  <p className="text-xs text-gray-500">{selectedTest.testName} · {selectedTest.patientName}</p>
                </div>
              </div>
              <button onClick={() => setSelectedTest(null)} className="p-1.5 rounded text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 border border-blue-100 dark:border-blue-800">
                <p className="text-xs font-semibold text-blue-800 dark:text-blue-300">Test: {selectedTest.testName}</p>
                <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">Patient: {selectedTest.patientName}</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">Findings / Values</label>
                <textarea className="w-full px-3 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none h-32" placeholder="Enter numerical values or diagnostic observations…" value={resultInput} onChange={e => setResultInput(e.target.value)} />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setSelectedTest(null)} className="flex-1 px-4 py-2 text-sm font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                <button onClick={handleSaveResult} className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">
                  <Save className="h-4 w-4" /> Finalize Report
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Test Modal */}
      {showNewModal && (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4" onClick={() => setShowNewModal(false)}>
          <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-xl shadow-xl border border-gray-200 dark:border-gray-800 overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">New Test Request</h3>
              <button onClick={() => setShowNewModal(false)} className="p-1.5 rounded text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Patient</label>
                <select value={newTest.patientId} onChange={e => setNewTest(t => ({ ...t, patientId: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">Select patient…</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Test Name</label>
                <input value={newTest.testName} onChange={e => setNewTest(t => ({ ...t, testName: e.target.value }))} placeholder="e.g. Complete Blood Count" className="w-full px-3 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" list="test-name-list" />
                <datalist id="test-name-list">
                  {['Complete Blood Count (CBC)','Blood Sugar (Fasting)','Blood Sugar (Post-Prandial)','HbA1c','Lipid Profile','Liver Function Test (LFT)','Kidney Function Test (KFT)','Thyroid Profile (TSH/T3/T4)','Urine Routine & Microscopy','Troponin I (High Sensitivity)','Chest X-Ray (PA View)','X-Ray Abdomen (Erect)','X-Ray Spine (Lumbar AP/Lat)','X-Ray Skull','ECG 12-Lead','Echocardiography','MRI Brain (Without Contrast)','CT Scan Abdomen & Pelvis','Ultrasound Abdomen','Bone Density (DEXA Scan)','Dengue NS1 Antigen','Malaria Antigen Test','COVID-19 RT-PCR','Blood Culture & Sensitivity','Sputum AFB (TB Test)','Serum Creatinine','Uric Acid','HBsAg (Hepatitis B)','HIV ELISA','Widal Test'].map(t => <option key={t} value={t} />)}
                </datalist>
                <p className="text-xs text-gray-400 mt-1">Type or pick from common tests (blood, X-ray, ECG, MRI, etc.)</p>
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowNewModal(false)} className="flex-1 px-4 py-2 text-sm font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                <button onClick={handleCreateTest} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">Create Request</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LabDashboard;
