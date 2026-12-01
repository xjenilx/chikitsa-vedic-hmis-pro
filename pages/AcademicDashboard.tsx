import React, { useState, useEffect } from 'react';
import { GraduationCap, BookOpen, Users, Award, Calendar, CheckCircle2, ChevronRight, X, ScanLine, Loader2, Plus, UserPlus } from 'lucide-react';
import { generateId, addNotification, getUsers, addUser } from '../services/mockDatabase';
import { useToast } from '../components/Toast';
import { Role } from '../types';

const UPI_ID = 'jumbarthijenil@fam';
const ADMISSIONS_KEY = 'chikitsa_pro_v3_admissions';

interface Admission { id: string; courseId: string; name: string; email: string; date: string; }

const loadAdmissions = (): Admission[] => {
  try { return JSON.parse(localStorage.getItem(ADMISSIONS_KEY) || '[]'); } catch { return []; }
};
const saveAdmissions = (a: Admission[]) => {
  localStorage.setItem(ADMISSIONS_KEY, JSON.stringify(a));
};

const AcademicDashboard: React.FC = () => {
  const { toast } = useToast();
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [paymentStep, setPaymentStep] = useState<'form' | 'details' | 'pay' | 'success'>('form');
  const [applicantForm, setApplicantForm] = useState({ name: '', email: '', qualification: '' });
  const [admissions, setAdmissions] = useState<Admission[]>(loadAdmissions);
  const [enrollForm, setEnrollForm] = useState({ name: '', email: '', department: '' });
  const [enrolledCounts, setEnrolledCounts] = useState<Record<string, number>>({});

  // Seed enrolled counts from admissions
  useEffect(() => {
    const counts: Record<string, number> = {};
    admissions.forEach(a => { counts[a.courseId] = (counts[a.courseId] || 0) + 1; });
    setEnrolledCounts(counts);
  }, [admissions]);

  const courses = [
    { id: 'AC-101', name: 'Vedic Medical Science', baseEnrolled: 450, duration: '5.5 Years', head: 'Prof. Aryan V.', fee: 5000, color: 'emerald' },
    { id: 'AC-204', name: 'Digital Ayurveda & Telemetry', baseEnrolled: 120, duration: '2 Years', head: 'Dr. Neha S.', fee: 3500, color: 'blue' },
    { id: 'AC-305', name: 'Clinical Ethics & Integrity', baseEnrolled: 85, duration: '1 Year', head: 'Prof. Samuel K.', fee: 2000, color: 'amber' },
  ];

  const getQRCodeUrl = (amount: number, note: string) => {
    const upiUrl = `upi://pay?pa=${UPI_ID}&pn=Vedic%20Academy&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(upiUrl)}`;
  };

  const handleApply = (course: any) => {
    setSelectedCourse(course);
    setApplicantForm({ name: '', email: '', qualification: '' });
    setPaymentStep('form');
    setShowApplyModal(true);
  };

  const handleProceedToPayment = () => {
    if (!applicantForm.name.trim() || !applicantForm.email.trim()) {
      toast.error('Name and email are required.', 'Missing details');
      return;
    }
    setPaymentStep('pay');
  };

  const handleConfirmPayment = () => {
    if (!selectedCourse || !applicantForm.name.trim()) return;
    const admission: Admission = {
      id: generateId(),
      courseId: selectedCourse.id,
      name: applicantForm.name.trim(),
      email: applicantForm.email.trim(),
      date: new Date().toISOString().split('T')[0],
    };
    const updated = [admission, ...loadAdmissions()];
    saveAdmissions(updated);
    setAdmissions(updated);
    addNotification({
      title: 'New Academy Admission',
      message: `${applicantForm.name.trim()} enrolled in ${selectedCourse.name}.`,
      timestamp: 'Just now', read: false, type: 'success',
    });
    toast.success(`Application received for ${selectedCourse.name}. Welcome, ${applicantForm.name.trim()}!`, 'Admitted');
    setPaymentStep('success');
    setTimeout(() => setShowApplyModal(false), 2500);
  };

  const handleFacultyEnroll = () => {
    if (!enrollForm.name.trim() || !enrollForm.email.trim()) {
      toast.error('Name and email are required.', 'Missing details');
      return;
    }
    addUser({
      id: generateId(),
      name: enrollForm.name.trim(),
      role: Role.DOCTOR,
      email: enrollForm.email.trim(),
      department: enrollForm.department.trim() || 'Academic',
      status: 'Online',
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(enrollForm.name)}&backgroundColor=b6e3f4`,
      cmePoints: 0,
      burnoutRisk: 0,
    });
    addNotification({
      title: 'Faculty Enrolled',
      message: `${enrollForm.name.trim()} added to faculty registry under ${enrollForm.department || 'Academic'}.`,
      timestamp: 'Just now', read: false, type: 'info',
    });
    toast.success(`${enrollForm.name.trim()} enrolled as faculty.`, 'Faculty added');
    setShowEnrollModal(false);
    setEnrollForm({ name: '', email: '', department: '' });
  };

  const colorMap: Record<string, string> = {
    emerald: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white',
    blue: 'bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white',
    amber: 'bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white',
  };

  return (
    <div className="space-y-10 pb-20 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-end gap-6">
        <div>
          <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase leading-none">Medical Academy</h2>
          <p className="text-slate-500 font-medium mt-3">Advanced institutional curricula for the next generation of healers.</p>
        </div>
        <div className="flex gap-4">
          {admissions.length > 0 && (
            <div className="bg-emerald-50 border border-emerald-100 px-6 py-3 rounded-2xl flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <span className="text-sm font-black text-emerald-700">{admissions.length} enrolled this session</span>
            </div>
          )}
          <button onClick={() => setShowEnrollModal(true)} className="bg-emerald-600 text-white px-10 py-5 rounded-[2.5rem] font-black uppercase tracking-widest text-xs flex items-center gap-4 shadow-2xl shadow-emerald-500/20 hover:bg-emerald-700 transition-all">
            <UserPlus className="h-5 w-5" /> Faculty Enrollment
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {courses.map(course => {
          const extraEnrolled = enrolledCounts[course.id] || 0;
          return (
            <div key={course.id} className="bg-white p-12 rounded-[4.5rem] border border-slate-100 hover:shadow-2xl transition-all flex flex-col group">
              <div className={`p-8 rounded-[3rem] w-fit mb-10 transition-all ${colorMap[course.color]}`}><BookOpen className="h-12 w-12" /></div>
              <div className="flex-1 mb-10">
                <h4 className="text-4xl font-black text-slate-800 leading-none mb-4">{course.name}</h4>
                <p className="text-slate-500 font-medium leading-relaxed mb-10">Specialized program integrating ancient protocols with modern clinical technology.</p>
                <div className="flex gap-6 flex-wrap">
                  <div className="flex items-center gap-2"><Users className="h-5 w-5 text-slate-300" /><span className="text-xs font-black text-slate-900 uppercase">{course.baseEnrolled + extraEnrolled} Active</span></div>
                  <div className="flex items-center gap-2"><Calendar className="h-5 w-5 text-slate-300" /><span className="text-xs font-black text-slate-900 uppercase">{course.duration}</span></div>
                  <div className="flex items-center gap-2"><Award className="h-5 w-5 text-slate-300" /><span className="text-xs font-black text-slate-900 uppercase">₹{course.fee.toLocaleString()}</span></div>
                </div>
              </div>
              {extraEnrolled > 0 && (
                <div className="mb-4 px-4 py-2 bg-emerald-50 rounded-2xl border border-emerald-100">
                  <p className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">+{extraEnrolled} new admission{extraEnrolled > 1 ? 's' : ''} this session</p>
                </div>
              )}
              <button onClick={() => handleApply(course)} className="w-full bg-slate-50 py-5 rounded-[2rem] font-black uppercase text-xs tracking-widest text-slate-400 group-hover:bg-slate-900 group-hover:text-emerald-500 transition-all flex items-center justify-center gap-3">
                Apply for Seat <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Recent Admissions */}
      {admissions.length > 0 && (
        <div className="bg-white rounded-[4rem] p-10 shadow-sm border border-slate-100">
          <h3 className="text-2xl font-black text-slate-800 mb-8 uppercase tracking-widest flex items-center gap-3">
            <GraduationCap className="h-7 w-7 text-emerald-600" /> Recent Admissions
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-400 text-[10px] uppercase font-black tracking-widest border-b">
                <tr><th className="px-6 py-4">Student</th><th className="px-6 py-4">Course</th><th className="px-6 py-4">Email</th><th className="px-6 py-4">Date</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {admissions.slice(0, 8).map(a => {
                  const course = courses.find(c => c.id === a.courseId);
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/50 transition-all">
                      <td className="px-6 py-5 font-black text-slate-900">{a.name}</td>
                      <td className="px-6 py-5"><span className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase">{course?.name || a.courseId}</span></td>
                      <td className="px-6 py-5 text-slate-500 font-medium text-sm">{a.email}</td>
                      <td className="px-6 py-5 text-slate-400 font-bold text-xs">{a.date}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Apply Modal */}
      {showApplyModal && selectedCourse && (
        <div className="fixed inset-0 bg-slate-900/95 backdrop-blur-md z-[200] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-[4rem] overflow-hidden shadow-2xl animate-fade-in">
            <div className="p-8 border-b bg-slate-50 flex justify-between items-center">
              <div>
                <h3 className="text-2xl font-black uppercase tracking-tighter">Academy Admission</h3>
                <p className="text-xs text-slate-400 font-bold mt-1">{selectedCourse.name}</p>
              </div>
              <button onClick={() => setShowApplyModal(false)} className="p-3 rounded-full hover:bg-slate-200 transition-all"><X className="h-6 w-6 text-slate-400" /></button>
            </div>
            <div className="p-12 text-center space-y-8">
              {paymentStep === 'form' && (
                <>
                  <div className="space-y-4 text-left">
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Full Name *</label>
                      <input value={applicantForm.name} onChange={e => setApplicantForm(f => ({ ...f, name: e.target.value }))} placeholder="Your legal name" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-emerald-500" />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Email *</label>
                      <input type="email" value={applicantForm.email} onChange={e => setApplicantForm(f => ({ ...f, email: e.target.value }))} placeholder="your@email.com" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-emerald-500" />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Highest Qualification</label>
                      <input value={applicantForm.qualification} onChange={e => setApplicantForm(f => ({ ...f, qualification: e.target.value }))} placeholder="e.g. MBBS, B.Sc." className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-emerald-500" />
                    </div>
                  </div>
                  <div className="bg-emerald-50 rounded-2xl p-5 text-left border border-emerald-100">
                    <p className="text-xs text-emerald-700 font-bold">Registry fee of <strong>₹{selectedCourse.fee.toLocaleString()}</strong> is required via UPI in the next step.</p>
                  </div>
                  <button onClick={handleProceedToPayment} className="w-full bg-slate-900 text-white py-6 rounded-[2.5rem] font-black uppercase text-sm tracking-widest hover:bg-blue-600 transition-all shadow-2xl">Proceed to Secure Checkout</button>
                </>
              )}
              {paymentStep === 'pay' && (
                <>
                  <div className="space-y-2">
                    <p className="text-slate-400 font-black uppercase text-[10px]">Admission Fee — {selectedCourse.name}</p>
                    <p className="text-6xl font-black text-slate-900">₹{selectedCourse.fee.toLocaleString()}</p>
                    <p className="text-sm text-slate-500">Applicant: <strong>{applicantForm.name}</strong></p>
                  </div>
                  <div className="bg-slate-50 p-10 rounded-[4rem] border-2 border-slate-100 flex flex-col items-center gap-6 shadow-inner">
                    <div className="bg-white p-6 rounded-[2.5rem] shadow-2xl relative">
                      <img src={getQRCodeUrl(selectedCourse.fee, `Academy Entry: ${selectedCourse.id}`)} className="h-56 w-56" alt="UPI QR" />
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-5"><ScanLine className="h-24 w-24" /></div>
                    </div>
                    <p className="text-xs font-black text-slate-900">{UPI_ID}</p>
                  </div>
                  <button onClick={handleConfirmPayment} className="w-full bg-emerald-600 text-white py-6 rounded-[2.5rem] font-black uppercase text-sm tracking-widest flex items-center justify-center gap-3 hover:bg-emerald-700 shadow-2xl shadow-emerald-500/20">
                    <CheckCircle2 className="h-6 w-6" /> Confirm Payment
                  </button>
                </>
              )}
              {paymentStep === 'success' && (
                <div className="py-16 space-y-8 flex flex-col items-center">
                  <div className="h-24 w-24 bg-emerald-500 rounded-full flex items-center justify-center text-white shadow-2xl">
                    <CheckCircle2 className="h-14 w-14" />
                  </div>
                  <h4 className="text-4xl font-black text-slate-900 tracking-tighter uppercase">Application Received!</h4>
                  <p className="text-slate-400 font-bold">{applicantForm.name} · {selectedCourse.name}</p>
                  <p className="text-slate-400 font-bold uppercase text-xs tracking-widest">Confirmation sent to {applicantForm.email}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Faculty Enrollment Modal */}
      {showEnrollModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[4rem] shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl"><UserPlus className="h-6 w-6" /></div>
                <h3 className="font-black text-xl text-slate-900 tracking-tighter uppercase">Faculty Enrollment</h3>
              </div>
              <button onClick={() => setShowEnrollModal(false)} className="p-3 rounded-full hover:bg-slate-100 transition-all"><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="p-10 space-y-5">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Full Name *</label>
                <input value={enrollForm.name} onChange={e => setEnrollForm(f => ({ ...f, name: e.target.value }))} placeholder="Dr. / Prof." className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Email *</label>
                <input type="email" value={enrollForm.email} onChange={e => setEnrollForm(f => ({ ...f, email: e.target.value }))} placeholder="faculty@chikitsa.com" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Department / Specialization</label>
                <input value={enrollForm.department} onChange={e => setEnrollForm(f => ({ ...f, department: e.target.value }))} placeholder="e.g. Vedic Cardiology" className="w-full bg-slate-50 rounded-2xl px-5 py-4 outline-none font-bold text-sm focus:ring-2 focus:ring-emerald-500" />
              </div>
              <button onClick={handleFacultyEnroll} className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-emerald-700 transition-all shadow-xl">Add to Faculty Registry</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AcademicDashboard;
