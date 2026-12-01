import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard, Pill, FlaskConical,
  LogOut, Menu, Settings, Bell, X, Building2, Microscope,
  Video, Stethoscope, Calendar, FileClock, GraduationCap,
  Sparkles, Search, Droplet, Brush, UsersRound,
  Sun, Moon, Scale, Activity, Scissors,
  Apple, MessageSquare, Recycle, Cog, Truck, Hash, IndianRupee, Radio, FileDown
} from 'lucide-react';
import { User, Role, Notification } from '../types';
import { getNotifications, markAllNotificationsRead } from '../services/mockDatabase';
import { useTheme } from '../contexts/ThemeContext';
import { EmptyState } from './ui/Loading';
import ClinicalAssistant from './ClinicalAssistant';
import CommandPalette from './CommandPalette';

interface LayoutProps {
  currentUser: User;
  children: React.ReactNode;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onLogout: () => void;
}

const NOTIF_STYLES: Record<Notification['type'], string> = {
  info: 'bg-blue-500',
  warning: 'bg-amber-500',
  alert: 'bg-rose-500',
  success: 'bg-emerald-500',
};

const Layout: React.FC<LayoutProps> = ({ currentUser, children, activeTab, onTabChange, onLogout }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const refresh = () => setNotifications(getNotifications());
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('chikitsa-update', refresh);
    };
  }, []);

  // Global Command Palette shortcut (⌘/Ctrl + K)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowPalette((o) => !o);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const menuItems = (() => {
    let main: { id: string; label: string; icon: any }[] = [];
    const common = [
      { id: 'settings', label: 'Preferences', icon: Settings },
      { id: 'logout', label: 'Sign Out', icon: LogOut, action: onLogout },
    ];

    switch (currentUser.role) {
      case Role.ADMIN:
        main = [
          { id: 'dashboard', label: 'Hospital Pulse', icon: LayoutDashboard },
          { id: 'queue', label: 'Patient Queue', icon: Hash },
          { id: 'calendar', label: 'Appointments', icon: Calendar },
          { id: 'roster', label: 'Faculty Roster', icon: UsersRound },
          { id: 'discharge', label: 'Discharge Suite', icon: FileDown },
          { id: 'prescriptions', label: 'Prescriptions', icon: Pill },
          { id: 'pharmacy', label: 'Supply Chain', icon: Pill },
          { id: 'blood', label: 'Blood Bank', icon: Droplet },
          { id: 'hk', label: 'Sanitation', icon: Brush },
          { id: 'diet', label: 'Diet & Nutrition', icon: Apple },
          { id: 'dispatch', label: 'Ambulance', icon: Truck },
          { id: 'ot', label: 'OT Command', icon: Scissors },
          { id: 'assets', label: 'Asset Tracker', icon: Cog },
          { id: 'waste', label: 'Waste Mgmt', icon: Recycle },
          { id: 'payroll', label: 'HR & Payroll', icon: IndianRupee },
          { id: 'feedback', label: 'Feedback', icon: MessageSquare },
          { id: 'research', label: 'Research Lab', icon: Microscope },
          { id: 'academy', label: 'Medical School', icon: GraduationCap },
          { id: 'ethics', label: 'Ethics Board', icon: Scale },
        ];
        break;
      case Role.DOCTOR:
        main = [
          { id: 'dashboard', label: 'Patient Queue', icon: Calendar },
          { id: 'queue', label: 'OPD Queue', icon: Hash },
          { id: 'calendar', label: 'Calendar', icon: Calendar },
          { id: 'emr', label: 'Clinical EMR', icon: Stethoscope },
          { id: 'prescriptions', label: 'Prescriptions', icon: Pill },
          { id: 'discharge', label: 'Discharge Suite', icon: FileDown },
          { id: 'telemedicine', label: 'Virtual Room', icon: Video },
          { id: 'labs', label: 'Diagnostics', icon: FlaskConical },
          { id: 'blood', label: 'Blood Reserve', icon: Droplet },
          { id: 'diet', label: 'Diet Plans', icon: Apple },
          { id: 'feedback', label: 'Patient Feedback', icon: MessageSquare },
        ];
        break;
      case Role.PHARMACIST:
        main = [
          { id: 'dashboard', label: 'Supply Console', icon: Pill },
          { id: 'pharmacy', label: 'Inventory Grid', icon: LayoutDashboard },
          { id: 'prescriptions', label: 'Prescriptions', icon: Pill },
          { id: 'queue', label: 'Patient Queue', icon: Hash },
        ];
        break;
      case Role.RECEPTIONIST:
        main = [
          { id: 'dashboard', label: 'Reception Desk', icon: Building2 },
          { id: 'queue', label: 'Patient Queue', icon: Hash },
          { id: 'calendar', label: 'Appointments', icon: Calendar },
          { id: 'discharge', label: 'Discharge Suite', icon: FileDown },
          { id: 'labs', label: 'Diagnostics', icon: FlaskConical },
          { id: 'blood', label: 'Blood Bank', icon: Droplet },
          { id: 'feedback', label: 'Patient Feedback', icon: MessageSquare },
        ];
        break;
      case Role.NURSE:
        main = [
          { id: 'dashboard', label: 'Ward Monitor', icon: LayoutDashboard },
          { id: 'queue', label: 'Patient Queue', icon: Hash },
          { id: 'hk', label: 'Housekeeping', icon: Brush },
          { id: 'blood', label: 'Hematology', icon: Droplet },
          { id: 'labs', label: 'Sample Log', icon: FlaskConical },
          { id: 'diet', label: 'Diet Plans', icon: Apple },
        ];
        break;
      case Role.LAB_TECHNICIAN:
        main = [
          { id: 'dashboard', label: 'Diagnostics Hub', icon: FlaskConical },
          { id: 'labs', label: 'Sample Log', icon: Activity },
          { id: 'queue', label: 'Patient Queue', icon: Hash },
        ];
        break;
      case Role.BLOOD_BANK_MANAGER:
        main = [
          { id: 'dashboard', label: 'Blood Reserve', icon: Droplet },
          { id: 'blood', label: 'Inventory', icon: LayoutDashboard },
        ];
        break;
      case Role.DIETITIAN:
        main = [
          { id: 'dashboard', label: 'Diet Console', icon: Apple },
          { id: 'diet', label: 'Meal Plans', icon: Apple },
          { id: 'queue', label: 'Patient Queue', icon: Hash },
          { id: 'feedback', label: 'Patient Feedback', icon: MessageSquare },
        ];
        break;
      case Role.ER_COORDINATOR:
        main = [
          { id: 'dashboard', label: 'ER Command', icon: Radio },
          { id: 'dispatch', label: 'Ambulance Dispatch', icon: Truck },
          { id: 'queue', label: 'Trauma Queue', icon: Hash },
        ];
        break;
      case Role.PATIENT:
        main = [
          { id: 'dashboard', label: 'My Health Hub', icon: LayoutDashboard },
          { id: 'appointments', label: 'Appointments', icon: Calendar },
          { id: 'records', label: 'Medical Vault', icon: FileClock },
          { id: 'telemedicine', label: 'Video Call', icon: Video },
        ];
        break;
      default:
        main = [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }];
    }
    return [...main, ...common];
  })();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col md:flex-row font-sans overflow-hidden">
      <aside className={`fixed inset-y-0 left-0 transform ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 transition-transform duration-500 w-72 z-40 flex flex-col bg-slate-900 text-white border-r border-white/5`}>
        <div className="p-8 border-b border-white/5 flex items-center gap-4">
           <div className="p-2 bg-amber-500 rounded-xl shadow-xl shadow-amber-500/20"><Sparkles className="h-6 w-6 text-slate-900" /></div>
           <div><h1 className="text-xl font-black tracking-tight leading-none uppercase">Chikitsa</h1><p className="text-[8px] text-slate-500 font-bold uppercase tracking-widest mt-1">Vedic Precision</p></div>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto custom-scrollbar">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => { if ((item as any).action) (item as any).action(); else { onTabChange(item.id); setIsMobileMenuOpen(false); } }}
              className={`w-full flex items-center gap-3 px-5 py-4 rounded-2xl transition-all ${
                activeTab === item.id ? 'bg-amber-500 text-slate-950 shadow-xl font-black' : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <item.icon className="h-5 w-5" />
              <span className="text-sm font-bold uppercase tracking-widest">{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col h-screen">
        <header className="h-20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b dark:border-white/5 flex items-center justify-between px-8 z-30 flex-shrink-0">
           <div className="flex items-center gap-6">
              <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden p-2 bg-slate-50 dark:bg-white/5 rounded-xl"><Menu /></button>
              <div className="hidden md:block">
                 <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">{activeTab} node</h2>
                 <p className="text-xl font-black text-slate-900 dark:text-white tracking-tighter">Unified Workspace</p>
              </div>
              <button onClick={() => setShowPalette(true)} className="hidden lg:flex items-center gap-3 bg-slate-50 dark:bg-white/5 rounded-2xl px-4 py-2.5 text-slate-400 hover:text-slate-700 dark:hover:text-white transition-all w-72">
                 <Search className="h-4 w-4" />
                 <span className="text-xs font-bold flex-1 text-left">Search &amp; jump…</span>
                 <kbd className="text-[10px] font-black bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded px-1.5 py-0.5 text-slate-400">⌘K</kbd>
              </button>
           </div>

           <div className="flex items-center gap-3">
             <button
               onClick={toggleTheme}
               title="Toggle theme"
               className="p-3 bg-slate-50 dark:bg-white/5 rounded-2xl text-slate-500 dark:text-slate-300 transition-all hover:scale-105"
             >
               {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5 text-amber-400" />}
             </button>
             <button
               onClick={() => setShowNotifications(true)}
               className="relative p-3 bg-slate-50 dark:bg-white/5 rounded-2xl text-slate-500 dark:text-slate-300 transition-all hover:scale-105"
             >
               <Bell className="h-5 w-5" />
               {unreadCount > 0 && (
                 <span className="absolute -top-1 -right-1 h-5 w-5 bg-rose-500 rounded-full text-[9px] font-black text-white flex items-center justify-center border-2 border-white dark:border-slate-900">{unreadCount}</span>
               )}
             </button>
             <div className="flex items-center gap-4 bg-slate-50 dark:bg-white/5 p-1.5 pr-6 rounded-3xl border border-slate-100 dark:border-white/5">
                <img src={currentUser.avatar} className="h-10 w-10 rounded-2xl object-cover shadow-sm bg-slate-200" alt="Avatar" />
                <div className="text-left hidden lg:block">
                   <p className="text-xs font-black text-slate-900 dark:text-white">{currentUser.name}</p>
                   <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{currentUser.role}</p>
                </div>
             </div>
           </div>
        </header>

        <main className="flex-1 overflow-y-auto p-8 relative custom-scrollbar">
           <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>

      {/* Notifications drawer */}
      {showNotifications && (
        <div className="fixed inset-0 z-[150] flex justify-end">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowNotifications(false)} />
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl animate-slide-in flex flex-col border-l dark:border-white/5">
            <div className="p-8 border-b dark:border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Bell className="h-5 w-5 text-blue-600" />
                <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tighter uppercase">Alerts</h3>
                {unreadCount > 0 && <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black uppercase">{unreadCount} new</span>}
              </div>
              <button onClick={() => setShowNotifications(false)} className="p-3 rounded-full hover:bg-slate-100 dark:hover:bg-white/5 transition-all"><X className="h-5 w-5 text-slate-500" /></button>
            </div>
            {unreadCount > 0 && (
              <div className="px-6 pt-2 pb-1">
                <button onClick={markAllNotificationsRead} className="text-[10px] font-black uppercase tracking-widest text-blue-600 hover:text-blue-700 transition-colors">Mark all read</button>
              </div>
            )}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-3">
              {notifications.length === 0 ? (
                <EmptyState icon={Bell} title="All Clear" description="No active alerts. The system is operating within normal parameters." />
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="flex gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5">
                    <span className={`h-2.5 w-2.5 rounded-full mt-2 flex-shrink-0 ${NOTIF_STYLES[n.type]}`} />
                    <div className="min-w-0">
                      <p className="font-black text-sm text-slate-900 dark:text-white">{n.title}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400 font-medium leading-snug mt-1">{n.message}</p>
                      <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mt-2">{n.timestamp}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <CommandPalette open={showPalette} onClose={() => setShowPalette(false)} onNavigate={(tab) => { onTabChange(tab); setShowPalette(false); }} currentUser={currentUser} />
      <ClinicalAssistant currentUser={currentUser} onNavigate={onTabChange} />
    </div>
  );
};

export default Layout;
