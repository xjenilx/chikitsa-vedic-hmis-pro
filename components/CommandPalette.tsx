import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search, CornerDownLeft, X, LayoutDashboard, UsersRound, Pill, Droplet,
  Brush, Microscope, GraduationCap, Scale, Stethoscope, Video, FlaskConical, FileClock,
  Settings, User, Calendar, DollarSign, Users, Sun, Moon, Scissors, Hash, Apple,
  Truck, Recycle, Cog, FileDown, IndianRupee, MessageSquare, type LucideIcon,
} from 'lucide-react';
import { User as UserType } from '../types';
import {
  getPatients, getAppointments, getInventory, getLabTests, getBills, getUsers,
  getPrescriptions, getMealPlans,
} from '../services/mockDatabase';
import { useTheme } from '../contexts/ThemeContext';

interface Props {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: string) => void;
  currentUser: UserType;
}

interface Command {
  id: string;
  label: string;
  hint?: string;
  group: string;
  icon: LucideIcon;
  run: () => void;
}

// Tab metadata — mirrors the Layout sidebar labels/icons exactly.
const TAB_META: Record<string, { label: string; icon: LucideIcon }> = {
  dashboard:    { label: 'Dashboard',        icon: LayoutDashboard },
  roster:       { label: 'Faculty Roster',   icon: UsersRound },
  pharmacy:     { label: 'Supply Chain',     icon: Pill },
  blood:        { label: 'Blood Bank',       icon: Droplet },
  hk:           { label: 'Sanitation',       icon: Brush },
  research:     { label: 'Research Lab',     icon: Microscope },
  academy:      { label: 'Medical School',   icon: GraduationCap },
  ethics:       { label: 'Ethics Board',     icon: Scale },
  ot:           { label: 'OT Command',       icon: Scissors },
  emr:          { label: 'Clinical EMR',     icon: Stethoscope },
  telemedicine: { label: 'Virtual Room',     icon: Video },
  labs:         { label: 'Diagnostics',      icon: FlaskConical },
  records:      { label: 'Medical Vault',    icon: FileClock },
  appointments: { label: 'Appointments',     icon: Calendar },
  queue:        { label: 'Patient Queue',    icon: Hash },
  calendar:     { label: 'Appointment Cal.', icon: Calendar },
  diet:         { label: 'Diet & Nutrition', icon: Apple },
  feedback:     { label: 'Patient Feedback', icon: MessageSquare },
  waste:        { label: 'Waste Management', icon: Recycle },
  assets:       { label: 'Asset Tracker',    icon: Cog },
  dispatch:     { label: 'Ambulance Dispatch', icon: Truck },
  discharge:    { label: 'Discharge Suite',  icon: FileDown },
  prescriptions:{ label: 'Prescriptions',    icon: Pill },
  payroll:      { label: 'HR & Payroll',     icon: IndianRupee },
  settings:     { label: 'Preferences',      icon: Settings },
};

// Role → reachable tabs — kept in sync with App.tsx ROLE_ALLOWED_TABS.
const ROLE_NAV: Record<string, string[]> = {
  Admin: [
    'dashboard','queue','calendar','roster','discharge','prescriptions','pharmacy',
    'blood','hk','diet','dispatch','ot','assets','waste','payroll','feedback',
    'research','academy','ethics','settings',
  ],
  Doctor: ['dashboard','queue','calendar','emr','prescriptions','discharge','telemedicine','labs','blood','diet','feedback','settings'],
  Pharmacist: ['dashboard','pharmacy','prescriptions','queue','settings'],
  Receptionist: ['dashboard','queue','calendar','discharge','feedback','labs','blood','settings'],
  Patient: ['dashboard','appointments','records','telemedicine','feedback','settings'],
  Nurse: ['dashboard','hk','blood','labs','diet','queue','settings'],
  'Lab Technician': ['dashboard','labs','queue','settings'],
  'Blood Bank Manager': ['dashboard','blood','settings'],
  Dietitian: ['dashboard','diet','queue','feedback','settings'],
  'ER Coordinator': ['dashboard','dispatch','queue','settings'],
};

const matches = (text: string, q: string) => text.toLowerCase().includes(q.toLowerCase());

const CommandPalette: React.FC<Props> = ({ open, onClose, onNavigate, currentUser }) => {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelected(0);
      const t = window.setTimeout(() => inputRef.current?.focus(), 30);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  const commands = useMemo<Command[]>(() => {
    const q = query.trim();
    const list: Command[] = [];

    // Quick actions
    list.push({
      id: 'qa-theme',
      label: theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode',
      group: 'Actions',
      icon: theme === 'light' ? Moon : Sun,
      run: toggleTheme,
    });

    // Role-scoped navigation
    const navTabs = ROLE_NAV[currentUser.role] ?? ['dashboard', 'settings'];
    navTabs.forEach((tab) => {
      const meta = TAB_META[tab];
      if (!meta) return;
      if (q && !matches(meta.label, q) && !matches(tab, q)) return;
      list.push({
        id: `nav-${tab}`,
        label: meta.label,
        hint: 'Go to module',
        group: 'Navigate',
        icon: meta.icon,
        run: () => onNavigate(tab),
      });
    });

    // Data search — only when user has typed something
    if (q) {
      getPatients()
        .filter((p) => matches(p.name, q) || matches(p.id, q))
        .slice(0, 4)
        .forEach((p) =>
          list.push({ id: `patient-${p.id}`, label: p.name, hint: `Patient • ${p.id} • ${p.type}`, group: 'Patients', icon: User, run: () => onNavigate('dashboard') }),
        );

      getAppointments()
        .filter((a) => matches(a.patientName, q) || matches(a.id, q))
        .slice(0, 4)
        .forEach((a) =>
          list.push({ id: `apt-${a.id}`, label: `${a.patientName} — ${a.date} ${a.time}`, hint: `Appointment • ${a.status} • ${a.priority}`, group: 'Appointments', icon: Calendar, run: () => onNavigate('calendar') }),
        );

      getInventory()
        .filter((m) => matches(m.name, q) || matches(m.category, q) || matches(m.batchNumber, q))
        .slice(0, 4)
        .forEach((m) =>
          list.push({ id: `med-${m.id}`, label: m.name, hint: `Medicine • ${m.stock} units • ${m.category}`, group: 'Inventory', icon: Pill, run: () => onNavigate('pharmacy') }),
        );

      getLabTests()
        .filter((t) => matches(t.patientName, q) || matches(t.testName, q))
        .slice(0, 4)
        .forEach((t) =>
          list.push({ id: `lab-${t.id}`, label: `${t.testName} — ${t.patientName}`, hint: `Lab test • ${t.status}`, group: 'Lab Tests', icon: FlaskConical, run: () => onNavigate('labs') }),
        );

      getBills()
        .filter((b) => matches(b.id, q) || matches(b.patientName, q))
        .slice(0, 4)
        .forEach((b) =>
          list.push({ id: `bill-${b.id}`, label: `${b.id} — ${b.patientName}`, hint: `Invoice • ₹${b.total.toLocaleString()} • ${b.status}`, group: 'Billing', icon: DollarSign, run: () => onNavigate('dashboard') }),
        );

      getPrescriptions()
        .filter((rx) => matches(rx.patientName, q) || matches(rx.diagnosis, q))
        .slice(0, 4)
        .forEach((rx) =>
          list.push({ id: `rx-${rx.id}`, label: `Rx — ${rx.patientName}`, hint: `Prescription • ${rx.diagnosis} • ${rx.date}`, group: 'Prescriptions', icon: Pill, run: () => onNavigate('prescriptions') }),
        );

      getMealPlans()
        .filter((m) => matches(m.patientName, q))
        .slice(0, 3)
        .forEach((m) =>
          list.push({ id: `meal-${m.id}`, label: `Diet Plan — ${m.patientName}`, hint: `${m.dailyCalories} kcal/day`, group: 'Diet Plans', icon: Apple, run: () => onNavigate('diet') }),
        );

      getUsers()
        .filter((u) => matches(u.name, q) || matches(u.role, q) || matches(u.email || '', q))
        .slice(0, 4)
        .forEach((u) =>
          list.push({ id: `user-${u.id}`, label: u.name, hint: `Staff • ${u.role}`, group: 'Staff', icon: Users, run: () => onNavigate('roster') }),
        );
    }

    return list;
  }, [query, currentUser.role, theme, toggleTheme, onNavigate]);

  useEffect(() => {
    setSelected((s) => (s >= commands.length ? 0 : s));
  }, [commands.length]);

  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx="${selected}"]`) as HTMLElement | null;
    el?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  if (!open) return null;

  const execute = (cmd?: Command) => {
    if (!cmd) return;
    cmd.run();
    onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelected((s) => Math.min(s + 1, commands.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelected((s) => Math.max(s - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); execute(commands[selected]); }
    else if (e.key === 'Escape') { e.preventDefault(); onClose(); }
  };

  const groups: { name: string; items: { cmd: Command; idx: number }[] }[] = [];
  commands.forEach((cmd, idx) => {
    let g = groups.find((g) => g.name === cmd.group);
    if (!g) { g = { name: cmd.group, items: [] }; groups.push(g); }
    g.items.push({ cmd, idx });
  });

  return (
    <div className="fixed inset-0 z-[180] flex items-start justify-center pt-[12vh] px-4" onKeyDown={onKeyDown}>
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-[3rem] shadow-2xl overflow-hidden animate-fade-in border border-slate-100 dark:border-white/5">
        <div className="flex items-center gap-5 px-8 py-6 border-b border-slate-100 dark:border-white/5">
          <Search className="h-6 w-6 text-slate-400 flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search patients, prescriptions, staff, medicines… or jump to any module"
            className="flex-1 bg-transparent outline-none text-lg font-bold text-slate-900 dark:text-white placeholder:text-slate-300 dark:placeholder:text-slate-600"
          />
          {query && (
            <button onClick={() => setQuery('')} className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 transition-all">
              <X className="h-4 w-4 text-slate-400" />
            </button>
          )}
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/5 transition-all">
            <X className="h-5 w-5 text-slate-400" />
          </button>
        </div>

        <div ref={listRef} className="max-h-[55vh] overflow-y-auto custom-scrollbar p-4">
          {commands.length === 0 ? (
            <div className="p-12 text-center text-slate-400 font-bold uppercase text-xs tracking-widest">No matches — try a patient name, drug, or module</div>
          ) : (
            groups.map((group) => (
              <div key={group.name} className="mb-2">
                <p className="px-4 pt-3 pb-2 text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">{group.name}</p>
                {group.items.map(({ cmd, idx }) => {
                  const Icon = cmd.icon;
                  const active = idx === selected;
                  return (
                    <button
                      key={cmd.id}
                      data-idx={idx}
                      onMouseEnter={() => setSelected(idx)}
                      onClick={() => execute(cmd)}
                      className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl text-left transition-all ${
                        active ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                      }`}
                    >
                      <Icon className={`h-5 w-5 flex-shrink-0 ${active ? 'text-amber-400' : 'text-slate-400'}`} />
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm truncate">{cmd.label}</p>
                        {cmd.hint && <p className={`text-[11px] truncate ${active ? 'text-slate-300' : 'text-slate-400'}`}>{cmd.hint}</p>}
                      </div>
                      {active && <CornerDownLeft className="h-4 w-4 text-slate-400 flex-shrink-0" />}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between px-6 py-3 border-t border-slate-100 dark:border-white/5 bg-slate-50 dark:bg-white/5 text-[10px] font-black uppercase tracking-widest text-slate-400">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5"><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-500">↑↓</kbd> Navigate</span>
            <span className="flex items-center gap-1.5"><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-500">↵</kbd> Select</span>
            <span className="flex items-center gap-1.5"><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-500">esc</kbd> Close</span>
          </div>
          <span className="flex items-center gap-1.5"><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-500">⌘K</kbd> Command Palette</span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
