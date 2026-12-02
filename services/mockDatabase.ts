import {
  User, Role, Patient, Appointment, MedicalRecord, Medicine, LabTest, Bill, Gender, Bed,
  Ambulance, OperationTheatre, WasteLog, Feedback, Asset, BloodStock, DutyRoster, HousekeepingTask,
  HealthPackage, HealthNews, Testimonial, Notification,
  MealPlan, PatientFeedback, WasteEntry, EquipmentAsset, AmbulanceDispatch,
  DischargeSummary, Prescription, QueueToken, AttendanceRecord, PayrollEntry
} from '../types';

const notifyStorageChange = () => {
  window.dispatchEvent(new Event('storage'));
  window.dispatchEvent(new CustomEvent('chikitsa-update'));
};

const PREFIX = 'chikitsa_pro_v3_';

const SEED_USERS: User[] = [
  { id: 'admin-1', name: 'Admin Singh', role: Role.ADMIN, email: 'admin@chikitsa.com', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=AdminSingh&backgroundColor=b6e3f4', status: 'Online' },
  { id: 'd1', name: 'Dr. Sarah Smith', role: Role.DOCTOR, email: 'sarah@chikitsa.com', avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300', department: 'Cardiology', specialization: 'Invasive Cardiology', status: 'Online', burnoutRisk: 12, cmePoints: 45 },
  { id: 'd2', name: 'Dr. Arjun Mehta', role: Role.DOCTOR, email: 'arjun@chikitsa.com', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=ArjunMehta&backgroundColor=b6e3f4', department: 'Neurology', specialization: 'Neurocritical Care', status: 'In Consultation', burnoutRisk: 38, cmePoints: 22 },
  { id: 'd3', name: 'Dr. Priya Nair', role: Role.DOCTOR, email: 'priya@chikitsa.com', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=PriyaNair&backgroundColor=c0aede', department: 'Pediatrics', specialization: 'Neonatology', status: 'Away', burnoutRisk: 9, cmePoints: 60 },
  { id: 'p1', name: 'Arjun Pharma', role: Role.PHARMACIST, email: 'pharma@chikitsa.com', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Pharma&backgroundColor=ffdfbf', status: 'Online' },
  { id: 'r1', name: 'Reception Rao', role: Role.RECEPTIONIST, email: 'reception@chikitsa.com', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Reception&backgroundColor=d1d4f9', status: 'Online' },
  { id: 'n1', name: 'Nurse Neelam', role: Role.NURSE, email: 'neelam@chikitsa.com', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Neelam&backgroundColor=ffdfbf', status: 'On Break', department: 'ICU' },
  { id: 'diet1', name: 'Dietitian Priya', role: Role.DIETITIAN, email: 'diet@chikitsa.com', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=DietPriya&backgroundColor=c0f0d8', status: 'Online', department: 'Clinical Nutrition' },
  { id: 'er1', name: 'ER Coordinator Ravi', role: Role.ER_COORDINATOR, email: 'er@chikitsa.com', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=ERRavi&backgroundColor=f0c0c0', status: 'Emergency', department: 'Emergency' },
  { id: 'pat-demo', name: 'Rajesh Kumar', role: Role.PATIENT, email: 'patient@chikitsa.com', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Rajesh&backgroundColor=b6e3f4', status: 'Online' },
];

const SEED_INVENTORY: Medicine[] = [
  { id: 'm1', name: 'Arjunarishta', category: 'Cardiac Support', stock: 45, minStockLevel: 10, price: 250, expiryDate: '2026-12-01', manufacturer: 'VedaLife', batchNumber: 'VL-882', location: 'Rack A-1' },
  { id: 'm2', name: 'Brahmi Vati', category: 'Neural', stock: 8, minStockLevel: 15, price: 420, expiryDate: '2025-06-15', manufacturer: 'NeoRoots', batchNumber: 'NR-102', location: 'Rack B-4', batchExpiryRisk: 'High' },
  { id: 'm3', name: 'Ashwagandha Capsules', category: 'Adaptogen', stock: 120, minStockLevel: 25, price: 380, expiryDate: '2027-03-01', manufacturer: 'Herbveda', batchNumber: 'HV-447', location: 'Rack A-3' },
  { id: 'm4', name: 'Triphala Powder', category: 'Digestive', stock: 4, minStockLevel: 20, price: 180, expiryDate: '2026-08-20', manufacturer: 'VedaLife', batchNumber: 'VL-901', location: 'Rack C-2', batchExpiryRisk: 'Low' },
  { id: 'm5', name: 'Guduchi Tablets', category: 'Immunity', stock: 60, minStockLevel: 15, price: 290, expiryDate: '2025-09-30', manufacturer: 'NeoRoots', batchNumber: 'NR-220', location: 'Rack B-1' },
];

const SEED_BEDS: Bed[] = [
  { id: 'b1', number: '101', department: 'Cardiology', type: 'ICU', status: 'Occupied', patientName: 'Rajesh Kumar', priority: 'High', vitalsAlert: true },
  { id: 'b2', number: '102', department: 'Cardiology', type: 'General', status: 'Available' },
  { id: 'b3', number: '201', department: 'Neurology', type: 'Private', status: 'Occupied', patientName: 'Sita Verma' },
  { id: 'b4', number: '202', department: 'Neurology', type: 'ICU', status: 'Cleaning' },
  { id: 'b5', number: '301', department: 'Pediatrics', type: 'Semi-Private', status: 'Available' },
  { id: 'b6', number: '302', department: 'Pediatrics', type: 'General', status: 'Occupied', patientName: 'Aarav Sharma', priority: 'Normal' },
  { id: 'b7', number: '401', department: 'General Ward', type: 'General', status: 'Maintenance' },
  { id: 'b8', number: '402', department: 'General Ward', type: 'Recovery', status: 'Available' },
];

const SEED_PATIENTS: Patient[] = [
  { id: 'p1', name: 'Rajesh Kumar', age: 52, gender: Gender.MALE, contact: '9988776655', bloodGroup: 'O+', address: 'Sector 4, Varanasi', type: 'IPD', registeredDate: '2024-01-10', insuranceStatus: 'Verified', insuranceProvider: 'Star Health', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Rajesh', bedId: 'b1', emergencyContact: 'Sunita Kumar – 9876543211 (Wife)' },
  { id: 'p2', name: 'Sita Verma', age: 47, gender: Gender.FEMALE, contact: '9876543210', bloodGroup: 'A+', address: 'Lanka, Varanasi', type: 'IPD', registeredDate: '2024-03-22', insuranceStatus: 'Pending', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sita', bedId: 'b3', emergencyContact: 'Ram Verma – 9123456789 (Husband)' },
  { id: 'p3', name: 'Aarav Sharma', age: 9, gender: Gender.MALE, contact: '9001122334', bloodGroup: 'B+', address: 'Sigra, Varanasi', type: 'OPD', registeredDate: '2024-05-02', insuranceStatus: 'None', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Aarav', bedId: 'b6', emergencyContact: 'Priya Sharma – 9001122335 (Mother)' },
  { id: 'p4', name: 'Meera Iyer', age: 34, gender: Gender.FEMALE, contact: '9445566778', bloodGroup: 'AB+', address: 'Bhelupur, Varanasi', type: 'ER', registeredDate: '2024-05-18', insuranceStatus: 'Rejected', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Meera', emergencyContact: 'Rajan Iyer – 9445566779 (Brother)' },
];

const SEED_APPOINTMENTS: Appointment[] = [
  { id: 'apt1', patientId: 'p1', patientName: 'Rajesh Kumar', doctorId: 'd1', date: '2024-05-25', time: '10:30 AM', status: 'Scheduled', priority: 'Urgent' },
  { id: 'apt2', patientId: 'p3', patientName: 'Aarav Sharma', doctorId: 'd3', date: '2024-05-26', time: '11:00 AM', status: 'Scheduled', priority: 'Routine' },
  { id: 'apt3', patientId: 'p2', patientName: 'Sita Verma', doctorId: 'd2', date: '2024-05-24', time: '09:15 AM', status: 'Completed', priority: 'Routine' },
  { id: 'apt4', patientId: 'p4', patientName: 'Meera Iyer', doctorId: 'd1', date: '2024-05-25', time: '02:00 PM', status: 'In-Progress', priority: 'Emergency' },
];

const SEED_EMR: MedicalRecord[] = [
  { id: 'r1', patientId: 'p1', doctorId: 'd1', date: '2024-05-20', diagnosis: 'Post-MI Recovery', symptoms: 'Chest tightness, mild dyspnea', prescription: 'Arjunarishta 20ml BD', notes: 'Maintain fluid registry. Monitor troponin.' },
  { id: 'r2', patientId: 'p2', doctorId: 'd2', date: '2024-05-21', diagnosis: 'Migraine with aura', symptoms: 'Throbbing headache, photophobia', prescription: 'Brahmi Vati 1 BD', notes: 'Trigger avoidance counseling.' },
];

const SEED_LAB_TESTS: LabTest[] = [
  { id: 'lt1', patientId: 'p1', patientName: 'Rajesh Kumar', testName: 'Lipid Profile', status: 'Completed', result: 'Total Cholesterol 198 mg/dL, HDL 42, LDL 128, Triglycerides 140. Borderline-high LDL.' },
  { id: 'lt2', patientId: 'p2', patientName: 'Sita Verma', testName: 'Complete Blood Count (CBC)', status: 'Processing' },
  { id: 'lt3', patientId: 'p4', patientName: 'Meera Iyer', testName: 'Troponin I (High Sensitivity)', status: 'Pending' },
  { id: 'lt4', patientId: 'p1', patientName: 'Rajesh Kumar', testName: 'Chest X-Ray (PA View)', status: 'Completed', result: 'Mild cardiomegaly noted. Lung fields clear. No pleural effusion.' },
  { id: 'lt5', patientId: 'p3', patientName: 'Aarav Sharma', testName: 'Blood Sugar (Fasting)', status: 'Completed', result: 'Fasting glucose 92 mg/dL — Within normal range.' },
  { id: 'lt6', patientId: 'p2', patientName: 'Sita Verma', testName: 'MRI Brain (Without Contrast)', status: 'Pending' },
  { id: 'lt7', patientId: 'p4', patientName: 'Meera Iyer', testName: 'ECG 12-Lead', status: 'Processing' },
];

const SEED_BLOOD: BloodStock[] = [
  { group: 'O+', units: 12, lastUpdated: new Date().toISOString() },
  { group: 'A+', units: 4, lastUpdated: new Date().toISOString() },
  { group: 'B+', units: 9, lastUpdated: new Date().toISOString() },
  { group: 'AB+', units: 2, lastUpdated: new Date().toISOString() },
  { group: 'O-', units: 6, lastUpdated: new Date().toISOString() },
  { group: 'A-', units: 3, lastUpdated: new Date().toISOString() },
];

const SEED_ROSTERS: DutyRoster[] = [
  { id: 'ro1', userId: 'd1', userName: 'Dr. Sarah Smith', shift: 'Morning', date: '2024-05-25' },
  { id: 'ro2', userId: 'd2', userName: 'Dr. Arjun Mehta', shift: 'Night', date: '2024-05-25' },
  { id: 'ro3', userId: 'n1', userName: 'Nurse Neelam', shift: 'Evening', date: '2024-05-25' },
];

const SEED_AMBULANCES: Ambulance[] = [
  { id: 'a1', plate: 'UP 65 AH 1008', type: 'ALS', status: 'Available', driverName: 'Mohan Singh', traumaLevel: 'Routine' },
  { id: 'a2', plate: 'UP 65 AH 2210', type: 'BLS', status: 'On-Call', driverName: 'Ramesh Yadav', traumaLevel: 'Critical' },
  { id: 'a3', plate: 'UP 65 AH 3344', type: 'ALS', status: 'Maintenance', driverName: 'Vikram Patel' },
];

const SEED_OTS: OperationTheatre[] = [
  { id: 'ot1', name: 'OT-1 Cardiac', status: 'Ready', timestamp: new Date().toISOString() },
  { id: 'ot2', name: 'OT-2 Neuro', status: 'In-Use', scheduledProcedure: 'Craniotomy', surgeonId: 'd2', timestamp: new Date().toISOString() },
  { id: 'ot3', name: 'OT-3 General', status: 'Cleanup', timestamp: new Date().toISOString() },
];

const SEED_NOTIFICATIONS: Notification[] = [
  { id: 'n1', title: 'Critical Bed Alert', message: 'ICU Bed 101 vitals deviation detected for Rajesh Kumar.', timestamp: '2 min ago', read: false, type: 'alert' },
  { id: 'n2', title: 'Low Stock Warning', message: 'Brahmi Vati below minimum stock level.', timestamp: '18 min ago', read: false, type: 'warning' },
  { id: 'n3', title: 'Lab Result Ready', message: 'Lipid Profile result published for Rajesh Kumar.', timestamp: '1 hr ago', read: true, type: 'success' },
];

const SEED_HEALTH_PACKAGES: HealthPackage[] = [
  { id: 'hp1', title: 'Ayu wellness Basic', price: 1499, description: '42-marker preventive screening with Vedic constitution analysis.', testsCount: 42, image: 'https://images.unsplash.com/photo-1505753728588-c2e8f6b4f7a1?auto=format&fit=crop&q=80&w=600' },
  { id: 'hp2', title: 'Cardiac Sentinel', price: 3999, description: 'Comprehensive heart health panel including troponin & lipid profiling.', testsCount: 18, image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=600' },
  { id: 'hp3', title: 'Full Body Mastery', price: 6499, description: 'Complete systemic evaluation across 86 diagnostic parameters.', testsCount: 86, image: 'https://images.unsplash.com/photo-1631549916768-4119b2e5f926?auto=format&fit=crop&q=80&w=600' },
];

const SEED_HEALTH_NEWS: HealthNews[] = [
  { id: 'hn1', title: 'AI-driven CDSS reduces diagnostic latency by 31%', summary: 'A multi-center study confirms clinical decision support systems meaningfully shorten time-to-diagnosis.', date: '2024-05-20', image: 'https://images.unsplash.com/photo-1576091160399-5ba4f7af2e3a?auto=format&fit=crop&q=80&w=600', category: 'Research' },
  { id: 'hn2', title: 'New national telemedicine guidelines ratified', summary: 'Updated policy expands reimbursement scope for virtual specialty consultations.', date: '2024-05-18', image: 'https://images.unsplash.com/photo-1581094271901-8022df4466f4?auto=format&fit=crop&q=80&w=600', category: 'Policy' },
];

const load = <T>(key: string, seed: T): T => {
  try {
    const stored = localStorage.getItem(PREFIX + key);
    return stored ? JSON.parse(stored) : seed;
  } catch (e) { return seed; }
};

const save = (key: string, data: any) => {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(data)); } catch (e) { console.error('Storage error', e); }
};

export const generateId = () => Math.random().toString(36).substr(2, 9);

// ----- READERS -----
export const getUsers = (): User[] => load('users', SEED_USERS);
export const getPatients = (): Patient[] => load('patients', SEED_PATIENTS);
export const getEMR = (): MedicalRecord[] => load('emr', SEED_EMR);
export const getBeds = (): Bed[] => load('beds', SEED_BEDS);
export const getAmbulances = (): Ambulance[] => load('ambulances', SEED_AMBULANCES);
export const getAppointments = (): Appointment[] => load('appointments', SEED_APPOINTMENTS);
export const getInventory = (): Medicine[] => load('inventory', SEED_INVENTORY);
export const getLabTests = (): LabTest[] => load('lab', SEED_LAB_TESTS);
export const getBills = (): Bill[] => load('bills', []);
export const getBloodStock = (): BloodStock[] => load('blood', SEED_BLOOD);
export const getDutyRosters = (): DutyRoster[] => load('rosters', SEED_ROSTERS);
export const getHousekeepingTasks = (): HousekeepingTask[] => load('hk_tasks', []);
export const getFeedbacks = (): Feedback[] => load('feedback', [
  { id: 'f1', patientId: 'p1', comment: 'Excellent precision in Vedic integration.', date: '2024-05-21' },
]);
export const getNotifications = (): Notification[] => load('notifications', SEED_NOTIFICATIONS);
export const getHealthPackages = (): HealthPackage[] => load('packages', SEED_HEALTH_PACKAGES);
export const getHealthNews = (): HealthNews[] => load('news', SEED_HEALTH_NEWS);
export const getOperationTheatres = (): OperationTheatre[] => load('ots', SEED_OTS);
export const getBloodDonations = (): Array<{ id: string; donor: string; group: string; units: number; date: string }> =>
  load('blood_donations', [
    { id: 'bd1', donor: 'Volunteer Anonymous', group: 'O+', units: 1, date: '2024-05-19' },
    { id: 'bd2', donor: 'Karan Joshi', group: 'B+', units: 1, date: '2024-05-22' },
  ]);

// ----- PATIENTS -----
export const addPatient = (p: Patient) => {
  save('patients', [...getPatients(), p]);
  notifyStorageChange();
};

export const updatePatient = (id: string, upd: Partial<Patient>) => {
  const current = getPatients();
  const idx = current.findIndex(p => p.id === id);
  if (idx !== -1) {
    current[idx] = { ...current[idx], ...upd };
    save('patients', current);
    notifyStorageChange();
    return current[idx];
  }
  return null;
};

// ----- BILLS -----
export const createBill = (b: Bill) => {
  save('bills', [...getBills(), b]);
  notifyStorageChange();
};

export const recordPayment = (billId: string, method: Bill['paymentMethod'], transactionId: string) => {
  const current = getBills();
  const idx = current.findIndex(b => b.id === billId);
  if (idx !== -1) {
    current[idx].status = 'Paid';
    current[idx].paymentMethod = method;
    current[idx].transactionId = transactionId;
    save('bills', current);
    notifyStorageChange();
  }
};

export const updateBillStatus = (id: string, status: Bill['status']) => {
  const current = getBills();
  const idx = current.findIndex(b => b.id === id);
  if (idx !== -1) {
    current[idx].status = status;
    save('bills', current);
    notifyStorageChange();
  }
};

// ----- MEDICAL RECORDS -----
export const addMedicalRecord = (r: MedicalRecord) => {
  save('emr', [...getEMR(), r]);
  notifyStorageChange();
};

// ----- INVENTORY -----
export const addMedicine = (m: Medicine) => {
  save('inventory', [...getInventory(), m]);
  notifyStorageChange();
};

export const sellMedicine = (id: string, qty: number): boolean => {
  const current = getInventory();
  const idx = current.findIndex(m => m.id === id);
  if (idx === -1) return false;
  if (current[idx].stock < qty) return false;
  current[idx].stock = current[idx].stock - qty;
  save('inventory', current);
  notifyStorageChange();
  return true;
};

export const updateMedicine = (id: string, upd: Partial<Medicine>) => {
  const current = getInventory();
  const idx = current.findIndex(m => m.id === id);
  if (idx !== -1) {
    current[idx] = { ...current[idx], ...upd };
    save('inventory', current);
    notifyStorageChange();
  }
};

// ----- LAB -----
export const addLabTest = (t: LabTest) => {
  save('lab', [...getLabTests(), t]);
  notifyStorageChange();
};

export const updateLabTest = (id: string, upd: Partial<LabTest>) => {
  const current = getLabTests();
  const idx = current.findIndex(t => t.id === id);
  if (idx !== -1) {
    current[idx] = { ...current[idx], ...upd };
    save('lab', current);
    notifyStorageChange();
  }
};

// ----- BEDS -----
export const updateBedStatus = (id: string, status: Bed['status'], patientId?: string) => {
  const current = getBeds();
  const idx = current.findIndex(b => b.id === id);
  if (idx !== -1) {
    current[idx].status = status;
    if (patientId !== undefined) current[idx].patientId = patientId;
    save('beds', current);
    notifyStorageChange();
  }
};

export const getBedStatus = () => {
  const beds = getBeds();
  const depts = Array.from(new Set(beds.map(b => b.department)));
  if (depts.length === 0) return [{ department: 'ICU', total: 10, available: 4, surgeScore: 82 }];
  return depts.map(d => {
    const d_beds = beds.filter(b => b.department === d);
    const occupied = d_beds.filter(b => b.status === 'Occupied').length;
    return {
      department: d,
      total: d_beds.length,
      available: d_beds.filter(b => b.status === 'Available').length,
      surgeScore: d_beds.length ? Math.min(100, Math.round((occupied / d_beds.length) * 100)) : 0,
    };
  });
};

// ----- USERS / STAFF -----
export const updateUser = (upd: Partial<User> & { id: string }) => {
  const current = getUsers();
  const idx = current.findIndex(u => u.id === upd.id);
  if (idx !== -1) {
    current[idx] = { ...current[idx], ...upd };
    save('users', current);
    notifyStorageChange();
    return current[idx];
  }
  return null;
};

export const addUser = (u: User) => {
  save('users', [...getUsers(), u]);
  notifyStorageChange();
};

// ----- FEEDBACK -----
export const addFeedback = (f: Feedback) => {
  save('feedback', [...getFeedbacks(), f]);
  notifyStorageChange();
};

// ----- HOUSEKEEPING -----
export const updateHousekeepingTask = (id: string, status: HousekeepingTask['status']) => {
  const current = getHousekeepingTasks();
  const idx = current.findIndex(t => t.id === id);
  if (idx !== -1) {
    current[idx].status = status;
    save('hk_tasks', current);
    notifyStorageChange();
  }
};

export const addHousekeepingTask = (t: HousekeepingTask) => {
  save('hk_tasks', [...getHousekeepingTasks(), t]);
  notifyStorageChange();
};

// ----- BLOOD BANK -----
export const updateBloodStock = (group: string, change: number) => {
  const current = getBloodStock();
  const idx = current.findIndex(b => b.group === group);
  if (idx !== -1) {
    current[idx].units = Math.max(0, current[idx].units + change);
    current[idx].lastUpdated = new Date().toISOString();
    save('blood', current);
    notifyStorageChange();
  }
};

export const addBloodDonation = (donor: string, group: string, units: number) => {
  const donations = getBloodDonations();
  save('blood_donations', [...donations, { id: generateId(), donor, group, units, date: new Date().toISOString().slice(0, 10) }]);
  updateBloodStock(group, units);
};

// ----- DUTY ROSTER -----
export const addDutyRoster = (r: DutyRoster) => {
  save('rosters', [...getDutyRosters(), r]);
  notifyStorageChange();
};

// ----- APPOINTMENTS -----
export const addAppointment = (a: Appointment) => {
  save('appointments', [...getAppointments(), a]);
  notifyStorageChange();
};

export const updateAppointment = (id: string, upd: Partial<Appointment>) => {
  const current = getAppointments();
  const idx = current.findIndex(a => a.id === id);
  if (idx !== -1) {
    current[idx] = { ...current[idx], ...upd };
    save('appointments', current);
    notifyStorageChange();
  }
};

export const cancelAppointment = (id: string) => updateAppointment(id, { status: 'Cancelled' });
export const rescheduleAppointment = (id: string, date: string, time: string) => updateAppointment(id, { date, time, status: 'Scheduled' });

// ----- AMBULANCES -----
export const updateAmbulance = (id: string, upd: Partial<Ambulance>) => {
  const current = getAmbulances();
  const idx = current.findIndex(a => a.id === id);
  if (idx !== -1) {
    current[idx] = { ...current[idx], ...upd };
    save('ambulances', current);
    notifyStorageChange();
  }
};

// ----- OPERATION THEATRES -----
export const updateOperationTheatre = (id: string, upd: Partial<OperationTheatre>) => {
  const current = getOperationTheatres();
  const idx = current.findIndex(o => o.id === id);
  if (idx !== -1) {
    current[idx] = { ...current[idx], ...upd };
    save('ots', current);
    notifyStorageChange();
  }
};

// ----- NOTIFICATIONS -----
export const addNotification = (n: Omit<Notification, 'id'>) => {
  save('notifications', [...getNotifications(), { ...n, id: generateId() }]);
  notifyStorageChange();
};

export const markNotificationRead = (id: string) => {
  const current = getNotifications();
  const idx = current.findIndex(n => n.id === id);
  if (idx !== -1) {
    current[idx].read = true;
    save('notifications', current);
    notifyStorageChange();
  }
};

export const markAllNotificationsRead = () => {
  save('notifications', getNotifications().map(n => ({ ...n, read: true })));
  notifyStorageChange();
};

// ----- TESTIMONIALS -----
export const addTestimonial = (t: Testimonial) => {
  const current = load<Testimonial[]>('testimonials', []);
  save('testimonials', [...current, t]);
  notifyStorageChange();
};

// re-export WasteLog / Asset types referenced by external consumers (no store yet)
export const getWasteLogs = (): WasteLog[] => load('waste', []);
export const addWasteLog = (w: WasteLog) => {
  save('waste', [...getWasteLogs(), w]);
  notifyStorageChange();
};
export const getAssets = (): Asset[] => load('assets', []);

/* ─── NEW CRUD (Features 1–10) ──────────────────────────────────────────── */

// 1. Diet & Nutrition
export const getMealPlans = (): MealPlan[] => load('meal_plans', []);
export const addMealPlan = (m: MealPlan) => { save('meal_plans', [...getMealPlans(), m]); notifyStorageChange(); };
export const updateMealPlan = (id: string, upd: Partial<MealPlan>) => {
  const list = getMealPlans(); const i = list.findIndex(x => x.id === id);
  if (i !== -1) { list[i] = { ...list[i], ...upd }; save('meal_plans', list); notifyStorageChange(); }
};
export const deleteMealPlan = (id: string) => { save('meal_plans', getMealPlans().filter(x => x.id !== id)); notifyStorageChange(); };

// 2. Patient Feedback
export const getPatientFeedbacks = (): PatientFeedback[] => load('patient_feedbacks', []);
export const addPatientFeedback = (f: PatientFeedback) => { save('patient_feedbacks', [...getPatientFeedbacks(), f]); notifyStorageChange(); };

// 3. Waste Management
export const getWasteEntries = (): WasteEntry[] => load('waste_entries', []);
export const addWasteEntry = (w: WasteEntry) => { save('waste_entries', [...getWasteEntries(), w]); notifyStorageChange(); };
export const deleteWasteEntry = (id: string) => { save('waste_entries', getWasteEntries().filter(x => x.id !== id)); notifyStorageChange(); };

// 4. Equipment Assets
export const getEquipmentAssets = (): EquipmentAsset[] => load('equipment', [
  { id: 'eq1', name: 'MRI Scanner – 3T', type: 'Machine', status: 'Active', department: 'Radiology', purchaseDate: '2021-03-10', lastService: '2024-01-15', nextServiceDue: '2025-01-15', serialNumber: 'MRI-3T-001', vendor: 'Siemens Healthineers', cost: 4500000 },
  { id: 'eq2', name: 'Cardiac Monitor', type: 'Machine', status: 'Under-Maintenance', department: 'Cardiology', purchaseDate: '2020-06-01', lastService: '2024-04-01', nextServiceDue: '2024-10-01', serialNumber: 'CM-002', vendor: 'Philips', cost: 180000 },
  { id: 'eq3', name: 'Ambulance ALS-1', type: 'Vehicle', status: 'Active', department: 'Emergency', purchaseDate: '2022-01-20', lastService: '2024-05-01', nextServiceDue: '2024-11-01', serialNumber: 'UP65AH1008', vendor: 'Force Motors', cost: 850000 },
]);
export const addEquipmentAsset = (e: EquipmentAsset) => { save('equipment', [...getEquipmentAssets(), e]); notifyStorageChange(); };
export const updateEquipmentAsset = (id: string, upd: Partial<EquipmentAsset>) => {
  const list = getEquipmentAssets(); const i = list.findIndex(x => x.id === id);
  if (i !== -1) { list[i] = { ...list[i], ...upd }; save('equipment', list); notifyStorageChange(); }
};

// 5. Ambulance Dispatches
export const getAmbulanceDispatches = (): AmbulanceDispatch[] => load('amb_dispatches', []);
export const addAmbulanceDispatch = (d: AmbulanceDispatch) => { save('amb_dispatches', [...getAmbulanceDispatches(), d]); notifyStorageChange(); };
export const updateAmbulanceDispatch = (id: string, upd: Partial<AmbulanceDispatch>) => {
  const list = getAmbulanceDispatches(); const i = list.findIndex(x => x.id === id);
  if (i !== -1) { list[i] = { ...list[i], ...upd }; save('amb_dispatches', list); notifyStorageChange(); }
};

// 6. Discharge Summaries
export const getDischargeSummaries = (): DischargeSummary[] => load('discharge_summaries', []);
export const addDischargeSummary = (d: DischargeSummary) => { save('discharge_summaries', [...getDischargeSummaries(), d]); notifyStorageChange(); };
export const updateDischargeSummary = (id: string, upd: Partial<DischargeSummary>) => {
  const list = getDischargeSummaries(); const i = list.findIndex(x => x.id === id);
  if (i !== -1) { list[i] = { ...list[i], ...upd }; save('discharge_summaries', list); notifyStorageChange(); }
};

// 7. Prescriptions
export const getPrescriptions = (): Prescription[] => load('prescriptions', []);
export const addPrescription = (p: Prescription) => { save('prescriptions', [...getPrescriptions(), p]); notifyStorageChange(); };

// 8. Queue Tokens
export const getQueueTokens = (): QueueToken[] => load('queue_tokens', []);
export const addQueueToken = (t: QueueToken) => { save('queue_tokens', [...getQueueTokens(), t]); notifyStorageChange(); };
export const updateQueueToken = (id: string, upd: Partial<QueueToken>) => {
  const list = getQueueTokens(); const i = list.findIndex(x => x.id === id);
  if (i !== -1) { list[i] = { ...list[i], ...upd }; save('queue_tokens', list); notifyStorageChange(); }
};
export const clearQueueForDay = () => { save('queue_tokens', []); notifyStorageChange(); };

// 9. Attendance
export const getAttendanceRecords = (): AttendanceRecord[] => load('attendance', []);
export const addAttendanceRecord = (a: AttendanceRecord) => { save('attendance', [...getAttendanceRecords(), a]); notifyStorageChange(); };
export const updateAttendanceRecord = (id: string, upd: Partial<AttendanceRecord>) => {
  const list = getAttendanceRecords(); const i = list.findIndex(x => x.id === id);
  if (i !== -1) { list[i] = { ...list[i], ...upd }; save('attendance', list); notifyStorageChange(); }
};

// 10. Payroll
export const getPayrollEntries = (): PayrollEntry[] => load('payroll', []);
export const addPayrollEntry = (p: PayrollEntry) => { save('payroll', [...getPayrollEntries(), p]); notifyStorageChange(); };
export const updatePayrollEntry = (id: string, upd: Partial<PayrollEntry>) => {
  const list = getPayrollEntries(); const i = list.findIndex(x => x.id === id);
  if (i !== -1) { list[i] = { ...list[i], ...upd }; save('payroll', list); notifyStorageChange(); }
};

