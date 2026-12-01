import React, { useState, useEffect } from 'react';
import { FlaskConical, FileCheck, Clock, Upload, X, Save, Search, Plus, Activity, Microscope } from 'lucide-react';
import { getLabTests, updateLabTest, addLabTest, getPatients, addNotification } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { EmptyState } from '../components/ui/Loading';
import { LabTest, Patient } from '../types';

interface Props {
  readOnly?: boolean;
}

const STATUS_STYLES: Record<string, string> = {
  Pending: 'bg-amber-100 text-amber-700',
  Processing: 'bg-blue-100 text-blue-700',
  Completed: 'bg-emerald-100 text-emerald-700',
};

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
    const refresh = () => {
      setLabTests(getLabTests());
      setPatients(getPatients());
    };
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('chikitsa-update', refresh);
    };
  }, []);

  const handleSaveResult = () => {
    if (selectedTest) {
      updateLabTest(selectedTest.id, { status: 'Completed', result: resultInput || 'Pending clinician review' });
      toast.success(`Report finalized and shared for ${selectedTest.patientName}.`, 'Lab synced');
      addNotification({ title: 'Lab Result Published', message: `${selectedTest.testName} result finalized for ${selectedTest.patientName}.`, timestamp: 'Just now', read: false, type: 'success' });
      setSelectedTest(null);
      setResultInput('');
    }
  };

  const handleCreateTest = () => {
    if (!newTest.patientId || !newTest.testName.trim()) {
      toast.error('Select a patient and enter a test name.', 'Missing details');
      return;
    }
    const patient = patients.find((p) => p.id === newTest.patientId);
    if (!patient) return;
    addLabTest({
      id: Math.random().toString(36).slice(2, 11),
      patientId: patient.id,
      patientName: patient.name,
      testName: newTest.testName.trim(),
      status: 'Pending',
    });
    toast.success(`Test request created for ${patient.name}.`, 'Request logged');
    setShowNewModal(false);
    setNewTest({ patientId: '', testName: '' });
  };

  const filteredTests = labTests.filter(
    (t) => t.patientName.toLowerCase().includes(searchTerm.toLowerCase()) || t.testName.toLowerCase().includes(searchTerm.toLowerCase()),
  );
  const pendingCount = labTests.filter((t) => t.status !== 'Completed').length;

  return (
    <div className="space-y-12 animate-fade-in pb-24">
      <div className="flex flex-col sm:flex-row justify-between items-end gap-8">
        <div>
          <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-none">Diagnostics Core</h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mt-4 flex items-center gap-3">
            <Microscope className="h-4 w-4 text-blue-500" /> Sample Pipeline • Result Registry • Quality Control
          </p>
        </div>
        {!readOnly && (
          <button onClick={() => setShowNewModal(true)} className="bg-slate-900 text-white px-10 py-5 rounded-[2.5rem] font-black uppercase text-xs tracking-widest shadow-2xl flex items-center gap-4 transition-all hover:bg-blue-600">
            <Plus className="h-6 w-6" /> New Test Request
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-6">
          <div className="p-4 bg-blue-50 rounded-2xl text-blue-600"><FlaskConical className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Total Tests</p><p className="text-2xl font-black text-slate-900">{labTests.length}</p></div>
        </div>
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-6">
          <div className="p-4 bg-amber-50 rounded-2xl text-amber-600"><Clock className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">In Progress</p><p className="text-2xl font-black text-slate-900">{pendingCount}</p></div>
        </div>
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-6">
          <div className="p-4 bg-emerald-50 rounded-2xl text-emerald-600"><FileCheck className="h-6 w-6" /></div>
          <div><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Completed</p><p className="text-2xl font-black text-slate-900">{labTests.length - pendingCount}</p></div>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 flex items-center gap-4 px-8 py-5">
        <Search className="h-5 w-5 text-slate-400" />
        <input type="text" placeholder="Search by patient or test..." className="flex-1 bg-transparent outline-none text-sm font-bold" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{filteredTests.length} records</span>
      </div>

      <div className="bg-white rounded-[4rem] shadow-sm border border-slate-100 overflow-hidden">
        {filteredTests.length === 0 ? (
          <EmptyState icon={FlaskConical} title="No Tests Found" description="No lab tests match the current filter. Create a new test request to begin the pipeline." />
        ) : (
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-400 text-[10px] uppercase font-black tracking-widest border-b">
              <tr>
                <th className="px-10 py-8">Test</th>
                <th className="px-10 py-8">Patient</th>
                <th className="px-10 py-8">Status</th>
                <th className="px-10 py-8">Result</th>
                {!readOnly && <th className="px-10 py-8 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTests.map((test) => (
                <tr key={test.id} className="hover:bg-slate-50/50 transition-all">
                  <td className="px-10 py-8">
                    <div className="flex items-center gap-4">
                      <div className="bg-blue-50 p-3 rounded-2xl text-blue-600"><FlaskConical className="h-5 w-5" /></div>
                      <div>
                        <p className="font-black text-slate-900">{test.testName}</p>
                        <p className="text-[10px] text-slate-400 font-mono">#{test.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-10 py-8 font-bold text-slate-700">{test.patientName}</td>
                  <td className="px-10 py-8">
                    <span className={`px-4 py-1.5 rounded-2xl text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-2 ${STATUS_STYLES[test.status]}`}>
                      {test.status === 'Completed' ? <FileCheck className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                      {test.status}
                    </span>
                  </td>
                  <td className="px-10 py-8 text-xs text-slate-500 max-w-xs truncate font-medium italic">{test.result || 'Awaiting entry...'}</td>
                  {!readOnly && (
                    <td className="px-10 py-8 text-right">
                      {test.status !== 'Completed' ? (
                        <button onClick={() => { setSelectedTest(test); setResultInput(''); }} className="bg-slate-900 text-white px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-blue-600 transition-all inline-flex items-center gap-2 ml-auto">
                          <Upload className="h-3 w-3" /> Record
                        </button>
                      ) : (
                        <span className="text-[10px] font-black text-slate-300 uppercase">Archived</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Result entry modal */}
      {selectedTest && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><Microscope className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Diagnostic Entry</h3>
              </div>
              <button onClick={() => setSelectedTest(null)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-500" /></button>
            </div>
            <div className="p-10 space-y-6">
              <div className="bg-blue-50 p-5 rounded-2xl border border-blue-100">
                <p className="text-[10px] font-black text-blue-700 uppercase tracking-widest mb-1">Testing For</p>
                <p className="font-black text-slate-900 text-lg">{selectedTest.testName}</p>
                <p className="text-sm text-slate-500 mt-1">Patient: {selectedTest.patientName}</p>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Result Findings / Values</label>
                <textarea className="w-full bg-slate-50 rounded-2xl p-5 h-40 outline-none focus:ring-2 focus:ring-blue-500 resize-none font-medium text-sm" placeholder="Enter numerical values or diagnostic observations..." value={resultInput} onChange={(e) => setResultInput(e.target.value)} />
              </div>
              <button onClick={handleSaveResult} className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-700 transition-all shadow-xl flex items-center justify-center gap-2">
                <Save className="h-5 w-5" /> Finalize & Sync Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New test request modal */}
      {showNewModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><Activity className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">New Test Request</h3>
              </div>
              <button onClick={() => setShowNewModal(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-500" /></button>
            </div>
            <div className="p-10 space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Patient</label>
                <select value={newTest.patientId} onChange={(e) => setNewTest({ ...newTest, patientId: e.target.value })} className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                  <option value="">Select patient...</option>
                  {patients.map((p) => (<option key={p.id} value={p.id}>{p.name} ({p.id})</option>))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Test Name</label>
                <input type="text" value={newTest.testName} onChange={(e) => setNewTest({ ...newTest, testName: e.target.value })} placeholder="e.g. Complete Blood Count" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <button onClick={handleCreateTest} className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 transition-all shadow-xl">
                Create Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LabDashboard;
