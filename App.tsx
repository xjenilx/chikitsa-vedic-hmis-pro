import React, { useState, useEffect, Suspense } from 'react';
import { User, Role } from './types';
import Layout from './components/Layout';
import { useAuth } from './contexts/AuthContext';
import { PageLoader } from './components/ui/Loading';
import { initSync } from './services/sync';
import { initFirebaseSync } from './services/firebase';

// Code-split every page so the initial bundle stays small (lazy chunks load on demand).
const HomePage = React.lazy(() => import('./pages/HomePage'));
const AdminDashboard = React.lazy(() => import('./pages/AdminDashboard'));
const DoctorDashboard = React.lazy(() => import('./pages/DoctorDashboard'));
const ReceptionDashboard = React.lazy(() => import('./pages/ReceptionDashboard'));
const PharmacyDashboard = React.lazy(() => import('./pages/PharmacyDashboard'));
const LabDashboard = React.lazy(() => import('./pages/LabDashboard'));
const PatientDashboard = React.lazy(() => import('./pages/PatientDashboard'));
const TelemedicinePage = React.lazy(() => import('./pages/TelemedicinePage'));
const SettingsPage = React.lazy(() => import('./pages/SettingsPage'));
const ResearchDashboard = React.lazy(() => import('./pages/ResearchDashboard'));
const AcademicDashboard = React.lazy(() => import('./pages/AcademicDashboard'));
const EthicsBoardDashboard = React.lazy(() => import('./pages/EthicsBoardDashboard'));
const BloodBank = React.lazy(() => import('./pages/BloodBank'));
const Housekeeping = React.lazy(() => import('./pages/Housekeeping'));
const DutyRoster = React.lazy(() => import('./pages/DutyRoster'));
const NurseDashboard = React.lazy(() => import('./pages/NurseDashboard'));
const OTScheduling = React.lazy(() => import('./pages/OTScheduling'));
const DietNutrition = React.lazy(() => import('./pages/DietNutrition'));
const FeedbackPortal = React.lazy(() => import('./pages/FeedbackPortal'));
const WasteManagement = React.lazy(() => import('./pages/WasteManagement'));
const AssetTracker = React.lazy(() => import('./pages/AssetTracker'));
const AmbulanceDispatch = React.lazy(() => import('./pages/AmbulanceDispatch'));
const DischargeManagement = React.lazy(() => import('./pages/DischargeManagement'));
const AppointmentCalendar = React.lazy(() => import('./pages/AppointmentCalendar'));
const QueueBoard = React.lazy(() => import('./pages/QueueBoard'));
const PrescriptionManager = React.lazy(() => import('./pages/PrescriptionManager'));
const PayrollAttendance = React.lazy(() => import('./pages/PayrollAttendance'));
const SignIn = React.lazy(() => import('./pages/SignIn'));



// Role -> tabs that role is permitted to open.
const ROLE_ALLOWED_TABS: Record<string, string[]> = {
  [Role.ADMIN]: ['dashboard', 'roster', 'pharmacy', 'blood', 'hk', 'research', 'academy', 'ethics', 'ot', 'diet', 'feedback', 'waste', 'assets', 'dispatch', 'discharge', 'calendar', 'queue', 'prescriptions', 'payroll', 'settings'],
  [Role.DOCTOR]: ['dashboard', 'emr', 'telemedicine', 'labs', 'blood', 'diet', 'prescriptions', 'discharge', 'calendar', 'queue', 'feedback', 'settings'],
  [Role.PHARMACIST]: ['dashboard', 'pharmacy', 'prescriptions', 'queue', 'settings'],
  [Role.RECEPTIONIST]: ['dashboard', 'labs', 'blood', 'queue', 'calendar', 'feedback', 'discharge', 'settings'],
  [Role.PATIENT]: ['dashboard', 'appointments', 'records', 'telemedicine', 'feedback', 'settings'],
  [Role.NURSE]: ['dashboard', 'hk', 'blood', 'labs', 'diet', 'queue', 'settings'],
  [Role.LAB_TECHNICIAN]: ['dashboard', 'labs', 'queue', 'settings'],
  [Role.BLOOD_BANK_MANAGER]: ['dashboard', 'blood', 'settings'],
  [Role.DIETITIAN]: ['dashboard', 'diet', 'queue', 'feedback', 'settings'],
  [Role.ER_COORDINATOR]: ['dashboard', 'dispatch', 'queue', 'settings'],
};

const App: React.FC = () => {
  const { user, login, logout, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  useEffect(() => {
    if (user) setActiveTab('dashboard');
  }, [user]);

  useEffect(() => {
    initSync();
    initFirebaseSync();
  }, []);

  const allowedTabs = user ? ROLE_ALLOWED_TABS[user.role] ?? ['dashboard', 'settings'] : [];
  const effectiveTab = allowedTabs.includes(activeTab) ? activeTab : 'dashboard';

  const renderContent = () => {
    if (!user) return null;
    if (effectiveTab === 'settings') return <SettingsPage user={user} onUpdateUser={updateUser} />;

    switch (effectiveTab) {
      case 'dashboard':
        if (user.role === Role.ADMIN) return <AdminDashboard />;
        if (user.role === Role.DOCTOR) return <DoctorDashboard view="appointments" />;
        if (user.role === Role.PATIENT) return <PatientDashboard currentUser={user} setActiveTab={setActiveTab} />;
        if (user.role === Role.PHARMACIST) return <PharmacyDashboard view="inventory" />;
        if (user.role === Role.RECEPTIONIST) return <ReceptionDashboard userRole={user.role} />;
        if (user.role === Role.LAB_TECHNICIAN) return <LabDashboard />;
        if (user.role === Role.NURSE) return <NurseDashboard />;
        if (user.role === Role.DIETITIAN) return <DietNutrition />;
        if (user.role === Role.ER_COORDINATOR) return <AmbulanceDispatch />;
        return <AdminDashboard />;
      case 'emr': return <DoctorDashboard view="emr" />;
      case 'pharmacy': return <PharmacyDashboard view="inventory" />;
      case 'labs': return <LabDashboard />;
      case 'blood': return <BloodBank />;
      case 'roster': return <DutyRoster />;
      case 'hk': return <Housekeeping />;
      case 'telemedicine': return <TelemedicinePage />;
      case 'research': return <ResearchDashboard />;
      case 'academy': return <AcademicDashboard />;
      case 'ethics': return <EthicsBoardDashboard />;
      case 'ot': return <OTScheduling />;
      case 'records': return <PatientDashboard activeTab="records" currentUser={user} setActiveTab={setActiveTab} />;
      case 'appointments': return <PatientDashboard activeTab="appointments" currentUser={user} setActiveTab={setActiveTab} />;
      case 'diet': return <DietNutrition />;
      case 'feedback': return <FeedbackPortal />;
      case 'waste': return <WasteManagement />;
      case 'assets': return <AssetTracker />;
      case 'dispatch': return <AmbulanceDispatch />;
      case 'discharge': return <DischargeManagement />;
      case 'calendar': return <AppointmentCalendar />;
      case 'queue': return <QueueBoard />;
      case 'prescriptions': return <PrescriptionManager />;
      case 'payroll': return <PayrollAttendance />;
      default: return <AdminDashboard />;
    }
  };

  if (!user)
    return (
      <Suspense fallback={<PageLoader />}>
        <SignIn onLogin={(u) => { login(u); setActiveTab('dashboard'); }} />
      </Suspense>
    );

  return (
    <Layout
      currentUser={user}
      activeTab={effectiveTab}
      onTabChange={setActiveTab}
      onLogout={() => { logout(); }}
    >
      <Suspense fallback={<PageLoader />}>{renderContent()}</Suspense>
    </Layout>
  );
};

export default App;
