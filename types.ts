
export enum Role {
  ADMIN = 'Admin',
  DOCTOR = 'Doctor',
  RECEPTIONIST = 'Receptionist',
  PHARMACIST = 'Pharmacist',
  LAB_TECHNICIAN = 'Lab Technician',
  PATIENT = 'Patient',
  NURSE = 'Nurse',
  HOUSEKEEPING = 'Housekeeping',
  BLOOD_BANK_MANAGER = 'Blood Bank Manager',
  DIETITIAN = 'Dietitian',
  ER_COORDINATOR = 'ER Coordinator'
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'info' | 'warning' | 'alert' | 'success';
}

export interface User {
  id: string;
  name: string;
  role: Role;
  email: string;
  avatar?: string;
  department?: string;
  specialization?: string;
  status: 'Online' | 'In Consultation' | 'Away' | 'On Break' | 'Emergency';
  lastSeen?: string;
  burnoutRisk?: number; 
  cmePoints?: number;
  preferences?: {
    theme: 'light' | 'dark';
    language: 'en' | 'hi' | 'es';
    twoFactorEnabled: boolean;
  };
}

export enum Gender {
  MALE = 'Male',
  FEMALE = 'Female',
  OTHER = 'Other'
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: Gender;
  contact: string;
  bloodGroup: string;
  address: string;
  type: 'OPD' | 'IPD' | 'ER';
  registeredDate: string;
  abhaId?: string; 
  insuranceProvider?: string;
  insurancePolicy?: string;
  insuranceStatus: 'Verified' | 'Pending' | 'Rejected' | 'None';
  riskScore?: number; 
  bedId?: string;
  familyId?: string;
  lastVisit?: string;
  emergencyContact?: string;
  documents?: Array<{ id: string, title: string, url: string, date: string }>;
  wellnessGoals?: Array<{ id: string, title: string, target: string, progress: number }>;
  dietPlan?: { id: string, dailyCalories: number, items: string[], restrictions: string[] };
  avatar?: string;
  bioAura?: { vata: number, pitta: number, kapha: number };
}

export interface Bed {
  id: string;
  number: string;
  department: string;
  type: 'General' | 'ICU' | 'Semi-Private' | 'Private' | 'Surgical' | 'Recovery';
  status: 'Available' | 'Occupied' | 'Maintenance' | 'Cleaning' | 'Reserved';
  patientId?: string;
  patientName?: string;
  priority?: 'High' | 'Normal' | 'Critical';
  vitalsAlert?: boolean;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  date: string;
  time: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled' | 'In-Progress';
  priority: 'Routine' | 'Urgent' | 'Emergency';
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  doctorId: string;
  date: string;
  diagnosis: string;
  prescription: string; 
  notes: string;
  symptoms: string;
  vitals?: {
    bp: string;
    hr: number;
    temp: string;
    spo2: number;
    respiration: number;
  };
  vedicBiomarkers?: {
    vata: number;
    pitta: number;
    kapha: number;
  };
  pharmacyStatus?: 'Pending' | 'In Progress' | 'Dispensed' | 'None';
  labStatus?: 'None' | 'Requested' | 'Processing' | 'Completed';
}

export interface Asset {
  id: string;
  name: string;
  type: 'Machine' | 'Vehicle' | 'Fixture';
  status: 'Active' | 'Under-Maintenance' | 'Critical-Fault';
  lastService: string;
  location: string;
  telemetry?: { battery?: number, usageHours?: number };
}

export interface Medicine {
  id: string;
  name: string;
  category: string;
  stock: number;
  minStockLevel: number;
  price: number;
  expiryDate: string;
  manufacturer: string;
  batchNumber: string;
  location: string; 
  batchExpiryRisk?: 'High' | 'Medium' | 'Low';
}

export interface OperationTheatre {
  id: string;
  name: string;
  status: 'Ready' | 'In-Use' | 'Maintenance' | 'Cleanup';
  scheduledProcedure?: string;
  surgeonId?: string;
  timestamp: string;
}

export interface Ambulance {
  id: string;
  plate: string;
  type: 'ALS' | 'BLS';
  status: 'Available' | 'On-Call' | 'Maintenance';
  driverName: string;
  traumaLevel?: 'Routine' | 'Critical' | 'Mass-Casualty';
}

export interface WasteLog {
  id: string;
  category: 'Yellow' | 'Red' | 'Blue' | 'White';
  weight: number;
  unit: 'kg';
  timestamp: string;
}

export interface Bill {
  id: string;
  patientId: string;
  patientName: string;
  date: string;
  items: Array<{ description: string, cost: number }>;
  total: number;
  status: 'Paid' | 'Unpaid' | 'Partial';
  paymentMethod?: 'Cash' | 'Card' | 'UPI' | 'Insurance';
  transactionId?: string;
  tpaStatus?: 'Not Initiated' | 'Pending Approval' | 'Settled' | 'Rejected';
}

export interface LabTest {
  id: string;
  patientId: string;
  patientName: string;
  testName: string;
  status: 'Pending' | 'Processing' | 'Completed';
  result?: string;
}

export interface BloodStock {
  group: string;
  units: number;
  lastUpdated: string;
}

export interface DutyRoster {
  id: string;
  userId: string;
  userName: string;
  shift: 'Morning' | 'Evening' | 'Night';
  date: string;
}

export interface HousekeepingTask {
  id: string;
  bedId: string;
  bedNumber: string;
  status: 'Pending' | 'In-Progress' | 'Completed';
  timestamp: string;
  type: 'Standard' | 'Emergency';
}

export interface HealthPackage {
  id: string;
  title: string;
  price: number;
  description: string;
  testsCount: number;
  image: string;
}

export interface HealthNews {
  id: string;
  title: string;
  summary: string;
  date: string;
  image: string;
  category: 'Research' | 'Policy' | 'Innovation';
}

export interface Testimonial {
  id: string;
  name: string;
  comment: string;
  rating: number;
  date: string;
}

export interface Feedback {
  id: string;
  patientId: string;
  comment: string;
  date: string;
}

export interface BedStatus {
  department: string;
  total: number;
  available: number;
  surgeScore?: number;
}

/* ─── NEW TYPES (Features 1–10) ─────────────────────────────────────────── */

export interface MealPlan {
  id: string;
  patientId: string;
  patientName: string;
  dailyCalories: number;
  breakfast: string;
  lunch: string;
  dinner: string;
  snacks: string;
  restrictions: string[];
  notes: string;
  createdDate: string;
  dietitianId: string;
}

export interface PatientFeedback {
  id: string;
  patientId: string;
  patientName: string;
  rating: number; // 1–5
  department: string;
  doctorId?: string;
  comment: string;
  date: string;
  anonymous: boolean;
}

export interface WasteEntry {
  id: string;
  category: 'Yellow' | 'Red' | 'Blue' | 'White' | 'Black';
  weight: number; // kg
  department: string;
  disposalMethod: 'Incineration' | 'Autoclave' | 'Landfill' | 'Recycle';
  loggedBy: string;
  date: string;
  compliant: boolean;
}

export interface EquipmentAsset {
  id: string;
  name: string;
  type: 'Machine' | 'Vehicle' | 'Fixture' | 'Instrument' | 'IT Equipment';
  status: 'Active' | 'Under-Maintenance' | 'Critical-Fault' | 'Decommissioned';
  department: string;
  purchaseDate: string;
  lastService: string;
  nextServiceDue: string;
  serialNumber: string;
  vendor: string;
  cost: number;
  notes?: string;
}

export interface AmbulanceDispatch {
  id: string;
  ambulanceId: string;
  patientName: string;
  pickupAddress: string;
  destination: string;
  priority: 'Routine' | 'Urgent' | 'Critical';
  status: 'Dispatched' | 'En-Route' | 'On-Scene' | 'Transporting' | 'Completed' | 'Cancelled';
  dispatchTime: string;
  estimatedArrival?: string;
  driverId: string;
  notes?: string;
}

export interface DischargeSummary {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  admissionDate: string;
  dischargeDate: string;
  finalDiagnosis: string;
  treatmentSummary: string;
  medicationsOnDischarge: string;
  followUpInstructions: string;
  aiGeneratedSummary?: string;
  status: 'Draft' | 'Finalized';
}

export interface Prescription {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  date: string;
  drugs: Array<{
    name: string;
    dose: string;
    frequency: string;
    duration: string;
    instructions: string;
  }>;
  diagnosis: string;
  notes?: string;
}

export interface QueueToken {
  id: string;
  tokenNumber: number;
  patientName: string;
  department: string;
  doctorId: string;
  status: 'Waiting' | 'Called' | 'Serving' | 'Done' | 'No-Show';
  createdAt: string;
  calledAt?: string;
  estimatedWait?: number; // minutes
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  userName: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  status: 'Present' | 'Absent' | 'Half-Day' | 'Leave';
  notes?: string;
}

export interface PayrollEntry {
  id: string;
  userId: string;
  userName: string;
  role: string;
  month: string; // YYYY-MM
  basicSalary: number;
  allowances: number;
  deductions: number;
  netSalary: number;
  status: 'Pending' | 'Processed' | 'Paid';
  paymentDate?: string;
}
