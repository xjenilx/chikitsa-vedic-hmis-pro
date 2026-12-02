import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard, Pill, FlaskConical, LogOut, Menu, Settings, Bell, X,
  Building2, Microscope, Video, Stethoscope, Calendar, FileClock,
  GraduationCap, Search, Droplet, Brush, UsersRound, Sun, Moon, Scale,
  Activity, Scissors, Apple, MessageSquare, Recycle, Cog, Truck, Hash,
  IndianRupee, Radio, FileDown, ChevronRight, ChevronDown,
} from 'lucide-react';
import { User, Role, Notification } from '../types';
import { getNotifications, markAllNotificationsRead } from '../services/mockDatabase';
import { useTheme } from '../contexts/ThemeContext';
import ClinicalAssistant from './ClinicalAssistant';
import CommandPalette from './CommandPalette';

interface LayoutProps {
  currentUser: User;
  children: React.ReactNode;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onLogout: () => void;
}

type NavGroup = { label: string; items: NavItem[] };
type NavItem = { id: string; label: string; icon: any; action?: () => void };

const ROLE_COLOR: Record<string, string> = {
  Admin: 'bg-blue-700',
  Doctor: 'bg-emerald-700',
  Nurse: 'bg-teal-700',
  Pharmacist: 'bg-amber-700',
  Receptionist: 'bg-violet-700',
  Patient: 'bg-rose-700',
  Dietitian: 'bg-green-700',
  'ER Coordinator': 'bg-red-700',
  'Lab Technician': 'bg-cyan-700',
  'Blood Bank Manager': 'bg-pink-700',
};

const NOTIF_COLOR: Record<Notification['type'], string> = {
  info: 'text-blue-600',
  warning: 'text-amber-600',
  alert: 'text-red-600',
  success: 'text-emerald-600',
};

const NOTIF_BG: Record<Notification['type'], string> = {
  info: 'bg-blue-50 border-blue-100',
  warning: 'bg-amber-50 border-amber-100',
  alert: 'bg-red-50 border-red-100',
  success: 'bg-emerald-50 border-emerald-100',
};

const Layout: React.FC<LayoutProps> = ({ currentUser, children, activeTab, onTabChange, onLogout }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const refresh = () => setNotifications(getNotifications());
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('chikitsa-update', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('chikitsa-update', refresh); };
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setShowPalette(o => !o); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const unread = notifications.filter(n => !n.read).length;
  const toggleGroup = (label: string) => setCollapsedGroups(p => ({ ...p, [label]: !p[label] }));

  /* ── Navigation groups per role ── */
  const navGroups: NavGroup[] = (() => {
    switch (currentUser.role) {
      case Role.ADMIN:
        return [
          { label: 'Overview', items: [
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'queue',     label: 'Patient Queue', icon: Hash },
            { id: 'calendar',  label: 'Appointments', icon: Calendar },
          ]},
          { label: 'Clinical', items: [
            { id: 'emr',           label: 'Medical Records', icon: FileClock },
            { id: 'prescriptions', label: 'Prescriptions', icon: Pill },
            { id: 'discharge',     label: 'Discharge', icon: FileDown },
            { id: 'labs',          label: 'Laboratory', icon: FlaskConical },
            { id: 'ot',            label: 'Operation Theatre', icon: Scissors },
            { id: 'telemedicine',  label: 'Telemedicine', icon: Video },
          ]},
          { label: 'Operations', items: [
            { id: 'roster',   label: 'Staff Roster', icon: UsersRound },
            { id: 'payroll',  label: 'HR & Payroll', icon: IndianRupee },
            { id: 'pharmacy', label: 'Pharmacy', icon: Pill },
            { id: 'blood',    label: 'Blood Bank', icon: Droplet },
            { id: 'dispatch', label: 'Ambulance', icon: Truck },
            { id: 'diet',     label: 'Diet & Nutrition', icon: Apple },
            { id: 'hk',       label: 'Housekeeping', icon: Brush },
            { id: 'waste',    label: 'Waste Management', icon: Recycle },
            { id: 'assets',   label: 'Assets', icon: Cog },
          ]},
          { label: 'Administration', items: [
            { id: 'feedback', label: 'Patient Feedback', icon: MessageSquare },
            { id: 'research', label: 'Research', icon: Microscope },
            { id: 'academy',  label: 'Medical Academy', icon: GraduationCap },
            { id: 'ethics',   label: 'Ethics Board', icon: Scale },
          ]},
        ];
      case Role.DOCTOR:
        return [
          { label: 'Clinical', items: [
            { id: 'dashboard',     label: 'Patient Queue', icon: LayoutDashboard },
            { id: 'queue',         label: 'OPD Queue', icon: Hash },
            { id: 'calendar',      label: 'Schedule', icon: Calendar },
            { id: 'emr',           label: 'Medical Records', icon: FileClock },
            { id: 'prescriptions', label: 'Prescriptions', icon: Pill },
            { id: 'discharge',     label: 'Discharge', icon: FileDown },
          ]},
          { label: 'Tools', items: [
            { id: 'telemedicine', label: 'Telemedicine', icon: Video },
            { id: 'labs',         label: 'Laboratory', icon: FlaskConical },
            { id: 'blood',        label: 'Blood Bank', icon: Droplet },
            { id: 'diet',         label: 'Diet Plans', icon: Apple },
            { id: 'feedback',     label: 'Patient Feedback', icon: MessageSquare },
          ]},
        ];
      case Role.NURSE:
        return [{ label: 'Ward Care', items: [
          { id: 'dashboard', label: 'Ward Monitor', icon: LayoutDashboard },
          { id: 'queue',     label: 'Patient Queue', icon: Hash },
          { id: 'hk',        label: 'Housekeeping', icon: Brush },
          { id: 'blood',     label: 'Blood Bank', icon: Droplet },
          { id: 'labs',      label: 'Sample Log', icon: FlaskConical },
          { id: 'diet',      label: 'Diet Plans', icon: Apple },
        ]}];
      case Role.PHARMACIST:
        return [{ label: 'Pharmacy', items: [
          { id: 'dashboard',     label: 'Overview', icon: LayoutDashboard },
          { id: 'pharmacy',      label: 'Inventory', icon: Pill },
          { id: 'prescriptions', label: 'Prescriptions', icon: FileClock },
          { id: 'queue',         label: 'Patient Queue', icon: Hash },
        ]}];
      case Role.RECEPTIONIST:
        return [{ label: 'Front Desk', items: [
          { id: 'dashboard', label: 'Reception', icon: Building2 },
          { id: 'queue',     label: 'Patient Queue', icon: Hash },
          { id: 'calendar',  label: 'Appointments', icon: Calendar },
          { id: 'discharge', label: 'Discharge', icon: FileDown },
          { id: 'labs',      label: 'Laboratory', icon: FlaskConical },
          { id: 'blood',     label: 'Blood Bank', icon: Droplet },
          { id: 'feedback',  label: 'Feedback', icon: MessageSquare },
        ]}];
      case Role.PATIENT:
        return [{ label: 'My Health', items: [
          { id: 'dashboard',    label: 'Health Overview', icon: LayoutDashboard },
          { id: 'appointments', label: 'My Appointments', icon: Calendar },
          { id: 'records',      label: 'Medical Records', icon: FileClock },
          { id: 'telemedicine', label: 'Video Consult', icon: Video },
          { id: 'feedback',     label: 'Give Feedback', icon: MessageSquare },
        ]}];
      case Role.LAB_TECHNICIAN:
        return [{ label: 'Laboratory', items: [
          { id: 'dashboard', label: 'Lab Dashboard', icon: FlaskConical },
          { id: 'labs',      label: 'Sample Log', icon: Activity },
          { id: 'queue',     label: 'Patient Queue', icon: Hash },
        ]}];
      case Role.BLOOD_BANK_MANAGER:
        return [{ label: 'Blood Bank', items: [
          { id: 'dashboard', label: 'Blood Reserve', icon: Droplet },
          { id: 'blood',     label: 'Inventory', icon: LayoutDashboard },
        ]}];
      case Role.DIETITIAN:
        return [{ label: 'Nutrition', items: [
          { id: 'dashboard', label: 'Diet Console', icon: Apple },
          { id: 'diet',      label: 'Meal Plans', icon: Apple },
          { id: 'queue',     label: 'Patient Queue', icon: Hash },
          { id: 'feedback',  label: 'Feedback', icon: MessageSquare },
        ]}];
      case Role.ER_COORDINATOR:
        return [{ label: 'Emergency', items: [
          { id: 'dashboard', label: 'ER Command', icon: Radio },
          { id: 'dispatch',  label: 'Ambulance Dispatch', icon: Truck },
          { id: 'queue',     label: 'Trauma Queue', icon: Hash },
        ]}];
      default:
        return [{ label: 'Main', items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }] }];
    }
  })();

  const PAGE_TITLES: Record<string, string> = {
    dashboard: 'Dashboard', queue: 'Patient Queue', calendar: 'Appointments',
    emr: 'Medical Records', prescriptions: 'Prescriptions', discharge: 'Discharge',
    labs: 'Laboratory', ot: 'Operation Theatre', telemedicine: 'Telemedicine',
    roster: 'Staff Roster', payroll: 'HR & Payroll', pharmacy: 'Pharmacy',
    blood: 'Blood Bank', dispatch: 'Ambulance Dispatch', diet: 'Diet & Nutrition',
    hk: 'Housekeeping', waste: 'Waste Management', assets: 'Assets',
    feedback: 'Patient Feedback', research: 'Research', academy: 'Medical Academy',
    ethics: 'Ethics Board', appointments: 'My Appointments', records: 'Medical Records',
    settings: 'Settings',
  };

  const avatarFallback = currentUser.name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <div className="min-h-screen flex bg-gray-100 dark:bg-gray-950 font-sans">

      {/* ── Sidebar ── */}
      <aside className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 transition-all duration-200 ${isMobileMenuOpen ? 'w-64 translate-x-0' : 'w-64 -translate-x-full md:translate-x-0'}`}>

        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-200 dark:border-gray-800">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <Activity className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900 dark:text-white leading-none">Chikitsa HMIS</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Hospital Management</p>
          </div>
          <button onClick={() => setIsMobileMenuOpen(false)} className="ml-auto md:hidden p-1 text-gray-400 hover:text-gray-600 rounded">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User profile strip */}
        <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-3">
            {currentUser.avatar
              ? <img src={currentUser.avatar} className="w-8 h-8 rounded-full object-cover flex-shrink-0 ring-2 ring-gray-100 dark:ring-gray-700" alt={currentUser.name} />
              : <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 ${ROLE_COLOR[currentUser.role] || 'bg-blue-600'}`}>{avatarFallback}</div>
            }
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-gray-900 dark:text-white truncate leading-tight">{currentUser.name}</p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">{currentUser.role}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-3 custom-scrollbar">
          {navGroups.map(group => {
            const collapsed = collapsedGroups[group.label];
            return (
              <div key={group.label} className="mb-1">
                {/* Group header */}
                <button
                  onClick={() => toggleGroup(group.label)}
                  className="w-full flex items-center justify-between px-5 py-1.5 text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  {group.label}
                  {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                </button>

                {!collapsed && (
                  <div className="mt-0.5 space-y-0.5 px-2">
                    {group.items.map(item => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => { item.action ? item.action() : onTabChange(item.id); setIsMobileMenuOpen(false); }}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-all ${
                            isActive
                              ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 font-medium'
                              : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                          }`}
                        >
                          <Icon className={`h-4 w-4 flex-shrink-0 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500'}`} />
                          <span className="truncate">{item.label}</span>
                          {isActive && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 flex-shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* Settings & Sign out */}
          <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-800 px-2 space-y-0.5">
            <button onClick={() => onTabChange('settings')} className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-all ${activeTab === 'settings' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 font-medium' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
              <Settings className="h-4 w-4 text-gray-400 dark:text-gray-500 flex-shrink-0" />
              <span>Settings</span>
            </button>
            <button onClick={onLogout} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-gray-700 dark:text-gray-300 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-700 dark:hover:text-red-400 transition-all">
              <LogOut className="h-4 w-4 text-gray-400 flex-shrink-0" />
              <span>Sign Out</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* Mobile overlay */}
      {isMobileMenuOpen && <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setIsMobileMenuOpen(false)} />}

      {/* ── Main content ── */}
      <div className="flex-1 flex flex-col min-h-screen md:ml-64">

        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 h-14 flex items-center px-4 gap-3 flex-shrink-0">
          <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden p-2 rounded-md text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all">
            <Menu className="h-5 w-5" />
          </button>

          {/* Breadcrumb */}
          <div className="hidden md:flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
            <span className="text-gray-400 dark:text-gray-500 text-xs">Chikitsa HMIS</span>
            <span className="text-gray-300 dark:text-gray-700">/</span>
            <span className="text-gray-900 dark:text-white font-medium text-xs">{PAGE_TITLES[activeTab] || 'Dashboard'}</span>
          </div>

          {/* Search */}
          <button
            onClick={() => setShowPalette(true)}
            className="hidden lg:flex items-center gap-2 ml-4 px-3 py-1.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md text-sm text-gray-400 dark:text-gray-500 hover:border-gray-300 dark:hover:border-gray-600 transition-all w-56"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="text-xs flex-1 text-left">Quick search…</span>
            <kbd className="text-[10px] bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded px-1.5 text-gray-400 dark:text-gray-500">⌘K</kbd>
          </button>

          <div className="ml-auto flex items-center gap-2">
            {/* Theme toggle */}
            <button onClick={toggleTheme} title="Toggle theme" className="p-2 rounded-md text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all">
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            {/* Notifications */}
            <button onClick={() => setShowNotifications(true)} className="relative p-2 rounded-md text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all">
              <Bell className="h-4 w-4" />
              {unread > 0 && (
                <span className="absolute top-1 right-1 h-4 w-4 bg-red-500 rounded-full text-[9px] font-bold text-white flex items-center justify-center">{unread > 9 ? '9+' : unread}</span>
              )}
            </button>

            {/* Avatar */}
            <button onClick={() => onTabChange('settings')} className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition-all">
              {currentUser.avatar
                ? <img src={currentUser.avatar} className="w-7 h-7 rounded-full object-cover ring-1 ring-gray-200 dark:ring-gray-700" alt={currentUser.name} />
                : <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold ${ROLE_COLOR[currentUser.role] || 'bg-blue-600'}`}>{avatarFallback}</div>
              }
              <div className="hidden lg:block text-left">
                <p className="text-xs font-semibold text-gray-900 dark:text-white leading-tight">{currentUser.name}</p>
              </div>
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto custom-scrollbar bg-gray-50 dark:bg-gray-950">
          <div className="max-w-screen-xl mx-auto p-5">
            {children}
          </div>
        </main>
      </div>

      {/* ── Notifications panel ── */}
      {showNotifications && (
        <div className="fixed inset-0 z-[150] flex justify-end" onClick={() => setShowNotifications(false)}>
          <div className="relative w-full max-w-sm bg-white dark:bg-gray-900 h-full shadow-xl border-l border-gray-200 dark:border-gray-800 flex flex-col animate-slide-in" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-gray-600 dark:text-gray-300" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Notifications</h3>
                {unread > 0 && <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[11px] font-semibold">{unread} new</span>}
              </div>
              <div className="flex items-center gap-2">
                {unread > 0 && <button onClick={markAllNotificationsRead} className="text-xs text-blue-600 hover:text-blue-700 font-medium">Mark all read</button>}
                <button onClick={() => setShowNotifications(false)} className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"><X className="h-4 w-4" /></button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-gray-100 dark:divide-gray-800">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                  <Bell className="h-10 w-10 mb-3 opacity-30" />
                  <p className="text-sm font-medium">No notifications</p>
                  <p className="text-xs text-gray-400 mt-1">You're all caught up</p>
                </div>
              ) : notifications.map(n => (
                <div key={n.id} className={`flex gap-3 p-4 ${!n.read ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${NOTIF_BG[n.type]}`}>
                    <Bell className={`h-3.5 w-3.5 ${NOTIF_COLOR[n.type]}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white leading-tight">{n.title}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">{n.message}</p>
                    <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1.5">{n.timestamp}</p>
                  </div>
                  {!n.read && <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 flex-shrink-0" />}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <CommandPalette open={showPalette} onClose={() => setShowPalette(false)} onNavigate={tab => { onTabChange(tab); setShowPalette(false); }} currentUser={currentUser} />
      <ClinicalAssistant currentUser={currentUser} onNavigate={onTabChange} />
    </div>
  );
};

export default Layout;
