import React, { useState, useEffect, useRef } from 'react';
import {
  Save, Lock, User, Shield, Mail, Camera, Moon, Sun, Globe,
  History, CheckCircle2, Bell, Key, Palette, LogOut
} from 'lucide-react';
import { User as UserType } from '../types';
import { updateUser } from '../services/mockDatabase';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../components/Toast';

interface Props {
  user: UserType;
  onUpdateUser: (data: Partial<UserType>) => void;
}

const AUDIT_KEY = 'chikitsa_audit_log';
interface AuditEntry { event: string; time: string; status: 'Success' | 'Warning'; }

const loadAudit = (): AuditEntry[] => {
  try { return JSON.parse(localStorage.getItem(AUDIT_KEY) || '[]'); } catch { return []; }
};
const appendAudit = (event: string, status: AuditEntry['status'] = 'Success') => {
  const entry: AuditEntry = {
    event,
    time: new Date().toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }),
    status,
  };
  localStorage.setItem(AUDIT_KEY, JSON.stringify([entry, ...loadAudit()].slice(0, 30)));
};

const SECTIONS = [
  { id: 'profile',     label: 'Profile',      icon: User },
  { id: 'appearance',  label: 'Appearance',   icon: Palette },
  { id: 'security',    label: 'Security',     icon: Shield },
  { id: 'activity',    label: 'Activity Log', icon: History },
];

const inputCls = 'w-full px-3 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all placeholder:text-gray-400';

const SettingsPage: React.FC<Props> = ({ user, onUpdateUser }) => {
  const [section, setSection] = useState('profile');
  const [formData, setFormData] = useState({ name: user.name, email: user.email });
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [twoFactor, setTwoFactor] = useState(user.preferences?.twoFactorEnabled || false);
  const [language, setLanguage] = useState<'en'|'hi'|'es'>(user.preferences?.language || 'en');
  const [auditLog, setAuditLog] = useState<AuditEntry[]>(loadAudit);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  useEffect(() => {
    if (loadAudit().length === 0) {
      appendAudit('Login session started');
      setAuditLog(loadAudit());
    }
  }, []);

  useEffect(() => {
    setFormData({ name: user.name, email: user.email });
    setTwoFactor(user.preferences?.twoFactorEnabled || false);
    setLanguage(user.preferences?.language || 'en');
  }, [user]);

  const refreshAudit = () => setAuditLog(loadAudit());

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) { toast.error('Name is required.', 'Validation'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) { toast.error('Enter a valid email.', 'Validation'); return; }
    const avatar = avatarPreview || user.avatar;
    const updated = updateUser({ id: user.id, name: formData.name.trim(), email: formData.email.trim(), avatar });
    if (updated) {
      onUpdateUser({ name: formData.name.trim(), email: formData.email.trim(), avatar });
      appendAudit('Profile updated');
      refreshAudit();
      setAvatarPreview(null);
      toast.success('Profile saved successfully.', 'Saved');
    }
  };

  const handleSaveAppearance = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = updateUser({ id: user.id, preferences: { theme, language, twoFactorEnabled: twoFactor } });
    if (updated) {
      onUpdateUser({ preferences: updated.preferences });
      appendAudit(`Appearance updated — ${theme} theme, ${language}`);
      refreshAudit();
      toast.success('Appearance settings saved.', 'Saved');
    }
  };

  const handleSaveSecurity = () => {
    const updated = updateUser({ id: user.id, preferences: { theme, language, twoFactorEnabled: twoFactor } });
    if (updated) {
      onUpdateUser({ preferences: updated.preferences });
      appendAudit(`Security updated — 2FA ${twoFactor ? 'enabled' : 'disabled'}`);
      refreshAudit();
      toast.success('Security settings saved.', 'Saved');
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Select an image file.', 'Invalid'); return; }
    if (file.size > 2 * 1024 * 1024) { toast.error('File must be under 2 MB.', 'Too large'); return; }
    const reader = new FileReader();
    reader.onload = ev => {
      setAvatarPreview(ev.target?.result as string);
      toast.success('Photo selected — click Save to apply.', 'Preview ready');
    };
    reader.readAsDataURL(file);
  };

  const displayAvatar = avatarPreview || user.avatar ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=1d4ed8&color=fff&bold=true`;

  const ROLE_COLOR: Record<string, string> = {
    Admin: 'bg-blue-100 text-blue-700', Doctor: 'bg-emerald-100 text-emerald-700',
    Nurse: 'bg-teal-100 text-teal-700', Pharmacist: 'bg-amber-100 text-amber-700',
    Patient: 'bg-rose-100 text-rose-700', Receptionist: 'bg-violet-100 text-violet-700',
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Account Settings</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Manage your profile, preferences, and security.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        {/* Sidebar */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden h-fit">
          {/* User pill */}
          <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex items-center gap-3">
            <img src={displayAvatar} alt={user.name} className="w-10 h-10 rounded-full object-cover ring-2 ring-gray-100 dark:ring-gray-700 flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-white truncate leading-tight">{user.name}</p>
              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${ROLE_COLOR[user.role] || 'bg-gray-100 text-gray-600'}`}>{user.role}</span>
            </div>
          </div>
          <nav className="p-2">
            {SECTIONS.map(s => {
              const Icon = s.icon;
              return (
                <button key={s.id} onClick={() => setSection(s.id)} className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm transition-all ${section === s.id ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 font-semibold' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
                  <Icon className={`h-4 w-4 flex-shrink-0 ${section === s.id ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`} />
                  {s.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Content */}
        <div className="md:col-span-3">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">

            {/* ── PROFILE ── */}
            {section === 'profile' && (
              <form onSubmit={handleSaveProfile}>
                <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800">
                  <h2 className="text-base font-semibold text-gray-900 dark:text-white">Profile Information</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Update your name, email, and profile photo.</p>
                </div>
                <div className="p-6 space-y-6">
                  {/* Avatar upload */}
                  <div className="flex items-center gap-5">
                    <div className="relative group cursor-pointer flex-shrink-0" onClick={() => fileInputRef.current?.click()}>
                      <img src={displayAvatar} alt={user.name} className="w-20 h-20 rounded-full object-cover ring-4 ring-white dark:ring-gray-800 shadow-lg" />
                      <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Camera className="h-6 w-6 text-white" />
                      </div>
                      {avatarPreview && <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-blue-600 rounded-full border-2 border-white dark:border-gray-900 flex items-center justify-center"><CheckCircle2 className="h-3 w-3 text-white" /></div>}
                    </div>
                    <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">Profile Photo</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">JPG, PNG or WebP · Max 2 MB</p>
                      <button type="button" onClick={() => fileInputRef.current?.click()} className="mt-2 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors">Change photo</button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Full Name</label>
                      <input value={formData.name} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} className={inputCls} placeholder="Your name" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Email Address</label>
                      <input type="email" value={formData.email} onChange={e => setFormData(f => ({ ...f, email: e.target.value }))} className={inputCls} placeholder="you@chikitsa.com" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Role</label>
                      <input value={user.role} disabled className={`${inputCls} opacity-60 cursor-not-allowed`} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Department</label>
                      <input value={user.department || '—'} disabled className={`${inputCls} opacity-60 cursor-not-allowed`} />
                    </div>
                  </div>
                </div>
                <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 flex justify-end">
                  <button type="submit" className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">
                    <Save className="h-4 w-4" /> Save Profile
                  </button>
                </div>
              </form>
            )}

            {/* ── APPEARANCE ── */}
            {section === 'appearance' && (
              <form onSubmit={handleSaveAppearance}>
                <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800">
                  <h2 className="text-base font-semibold text-gray-900 dark:text-white">Appearance</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Choose your colour theme and interface language.</p>
                </div>
                <div className="p-6 space-y-6">
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Interface Theme</p>
                    <div className="grid grid-cols-2 gap-3">
                      <button type="button" onClick={() => setTheme('light')} className={`flex items-center gap-3 p-4 border-2 rounded-lg text-left transition-all ${theme === 'light' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'}`}>
                        <div className="w-10 h-10 rounded-lg bg-white border border-gray-200 flex items-center justify-center shadow-sm flex-shrink-0"><Sun className="h-5 w-5 text-amber-500" /></div>
                        <div><p className="text-sm font-semibold text-gray-900 dark:text-white">Light</p><p className="text-xs text-gray-500 dark:text-gray-400">Clean white interface</p></div>
                        {theme === 'light' && <CheckCircle2 className="h-4 w-4 text-blue-600 ml-auto" />}
                      </button>
                      <button type="button" onClick={() => setTheme('dark')} className={`flex items-center gap-3 p-4 border-2 rounded-lg text-left transition-all ${theme === 'dark' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'}`}>
                        <div className="w-10 h-10 rounded-lg bg-gray-900 border border-gray-700 flex items-center justify-center shadow-sm flex-shrink-0"><Moon className="h-5 w-5 text-blue-400" /></div>
                        <div><p className="text-sm font-semibold text-gray-900 dark:text-white">Dark</p><p className="text-xs text-gray-500 dark:text-gray-400">Easy on the eyes</p></div>
                        {theme === 'dark' && <CheckCircle2 className="h-4 w-4 text-blue-600 ml-auto" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2 flex items-center gap-2"><Globe className="h-4 w-4 text-gray-400" /> Interface Language</label>
                    <select value={language} onChange={e => setLanguage(e.target.value as 'en'|'hi'|'es')} className={`${inputCls} max-w-xs`}>
                      <option value="en">English (US)</option>
                      <option value="hi">हिन्दी (Hindi)</option>
                      <option value="es">Español (Spanish)</option>
                    </select>
                  </div>
                </div>
                <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 flex justify-end">
                  <button type="submit" className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">
                    <Save className="h-4 w-4" /> Save Appearance
                  </button>
                </div>
              </form>
            )}

            {/* ── SECURITY ── */}
            {section === 'security' && (
              <div>
                <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800">
                  <h2 className="text-base font-semibold text-gray-900 dark:text-white">Security</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Manage two-factor authentication and active sessions.</p>
                </div>
                <div className="p-6 space-y-5">
                  {/* 2FA toggle */}
                  <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center"><Key className="h-4 w-4 text-blue-600 dark:text-blue-400" /></div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">Two-Factor Authentication</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Add an extra layer of security to your account</p>
                      </div>
                    </div>
                    <button onClick={() => setTwoFactor(v => !v)} className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${twoFactor ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-700'}`}>
                      <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${twoFactor ? 'translate-x-5' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  {twoFactor && (
                    <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                      <CheckCircle2 className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-blue-800 dark:text-blue-300">2FA is <strong>enabled</strong>. Your account is protected with an additional verification step on login.</p>
                    </div>
                  )}

                  {/* Sessions */}
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Active Sessions</p>
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg divide-y divide-gray-100 dark:divide-gray-800">
                      <div className="flex items-center justify-between p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center"><CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /></div>
                          <div>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">Current Session</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{user.email} · Active now</p>
                          </div>
                        </div>
                        <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded">Active</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 flex justify-end">
                  <button onClick={handleSaveSecurity} className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all shadow-sm">
                    <Lock className="h-4 w-4" /> Save Security Settings
                  </button>
                </div>
              </div>
            )}

            {/* ── ACTIVITY LOG ── */}
            {section === 'activity' && (
              <div>
                <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-gray-900 dark:text-white">Activity Log</h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Recent account actions. Kept for 30 days.</p>
                  </div>
                  <span className="text-xs text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded font-medium">{auditLog.length} events</span>
                </div>
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {auditLog.length === 0 ? (
                    <div className="py-16 text-center">
                      <History className="h-10 w-10 text-gray-200 dark:text-gray-700 mx-auto mb-3" />
                      <p className="text-sm text-gray-400">No activity recorded yet</p>
                    </div>
                  ) : auditLog.map((log, i) => (
                    <div key={i} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${log.status === 'Success' ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-amber-100 dark:bg-amber-900/30'}`}>
                          {log.status === 'Success' ? <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> : <Bell className="h-4 w-4 text-amber-600 dark:text-amber-400" />}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{log.event}</p>
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{log.time}</p>
                        </div>
                      </div>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded ${log.status === 'Success' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400' : 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400'}`}>{log.status}</span>
                    </div>
                  ))}
                </div>
                <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                  <p className="text-xs text-gray-400 text-center">Activity logs are retained for 30 days for compliance purposes.</p>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
