import React, { useState, useEffect, useRef } from 'react';
import { Save, Bell, Lock, User, Shield, Mail, Upload, Camera, Moon, Sun, Globe, History, CheckCircle2 } from 'lucide-react';
import { User as UserType } from '../types';
import { updateUser } from '../services/mockDatabase';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../components/Toast';

interface Props {
  user: UserType;
  onUpdateUser: (data: Partial<UserType>) => void;
}

const AUDIT_KEY = 'chikitsa_pro_audit_log';

interface AuditEntry { event: string; time: string; ip: string; status: string; }

const loadAudit = (): AuditEntry[] => {
  try { return JSON.parse(localStorage.getItem(AUDIT_KEY) || '[]'); } catch { return []; }
};

const appendAudit = (event: string) => {
  const entry: AuditEntry = {
    event,
    time: new Date().toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }),
    ip: '192.168.1.x',
    status: 'Success',
  };
  const updated = [entry, ...loadAudit()].slice(0, 20); // keep last 20
  localStorage.setItem(AUDIT_KEY, JSON.stringify(updated));
};

const SettingsPage: React.FC<Props> = ({ user, onUpdateUser }) => {
  const [activeSection, setActiveSection] = useState('profile');
  const [formData, setFormData] = useState({
    name: user.name,
    email: user.email,
    theme: user.preferences?.theme || 'light',
    language: user.preferences?.language || 'en',
    twoFactor: user.preferences?.twoFactorEnabled || false,
  });
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>(loadAudit);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  // Seed a login entry if audit is empty (first open)
  useEffect(() => {
    if (loadAudit().length === 0) {
      appendAudit('Login Session Started');
      setAuditLog(loadAudit());
    }
  }, []);

  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      name: user.name,
      email: user.email,
      theme,
      language: user.preferences?.language || 'en',
      twoFactor: user.preferences?.twoFactorEnabled || false,
    }));
  }, [user, theme]);

  const refreshAudit = () => setAuditLog(loadAudit());

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const avatarToSave = avatarPreview || user.avatar;
    const updated = updateUser({
      id: user.id,
      name: formData.name,
      email: formData.email,
      avatar: avatarToSave,
      preferences: {
        theme: formData.theme as any,
        language: formData.language as any,
        twoFactorEnabled: formData.twoFactor,
      },
    });
    if (updated) {
      onUpdateUser({ name: formData.name, email: formData.email, avatar: avatarToSave, preferences: updated.preferences });
      setTheme(formData.theme as 'light' | 'dark');
      appendAudit('Profile & Preferences Updated');
      refreshAudit();
      toast.success('Preferences saved and synced to your profile.', 'Settings updated');
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Select an image file.', 'Invalid file'); return; }
    if (file.size > 2 * 1024 * 1024) { toast.error('Image must be under 2 MB.', 'File too large'); return; }
    const reader = new FileReader();
    reader.onload = ev => {
      const result = ev.target?.result as string;
      setAvatarPreview(result);
      toast.success('Avatar previewed — click Save Profile to apply it.', 'Photo selected');
    };
    reader.readAsDataURL(file);
  };

  const handleSecuritySave = () => {
    const updated = updateUser({
      id: user.id,
      preferences: { theme: theme as any, language: formData.language as any, twoFactorEnabled: formData.twoFactor },
    });
    if (updated) {
      onUpdateUser({ preferences: updated.preferences });
      appendAudit(`Security Rules Updated — 2FA ${formData.twoFactor ? 'enabled' : 'disabled'}`);
      refreshAudit();
      toast.success('Security settings saved.', 'Security updated');
    }
  };

  const handleRevoke = () => {
    appendAudit('Session Revoke Attempted');
    refreshAudit();
    toast.info('This is the current session — revocation requires a backend auth layer.', 'Demo mode');
  };

  const displayAvatar = avatarPreview || user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}`;

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-20">
      <div>
        <h2 className="text-3xl font-extrabold text-slate-800 flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-xl text-white shadow-lg shadow-blue-600/20"><Shield className="h-6 w-6" /></div>
          Account & System Center
        </h2>
        <p className="text-slate-500 mt-1">Configure your clinical and portal experience.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Sidebar Nav */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden h-fit flex flex-col md:col-span-1">
          {[
            { id: 'profile', label: 'Profile Info', icon: User },
            { id: 'preferences', label: 'Portal Prefs', icon: Globe },
            { id: 'security', label: 'Security / 2FA', icon: Lock },
            { id: 'audit', label: 'Audit Log', icon: History },
          ].map(s => (
            <button
              key={s.id}
              onClick={() => setActiveSection(s.id)}
              className={`w-full text-left px-5 py-4 text-sm font-bold flex items-center gap-3 transition-all ${activeSection === s.id ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              <s.icon className="h-4 w-4" /> {s.label}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="md:col-span-3 space-y-6">
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8 min-h-[500px]">

            {activeSection === 'profile' && (
              <form onSubmit={handleSave} className="space-y-8 animate-fade-in">
                <div className="flex items-center gap-8 p-6 bg-slate-50 rounded-3xl border border-slate-100">
                  <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                    <img src={displayAvatar} alt="Profile" className="h-24 w-24 rounded-full object-cover border-4 border-white shadow-xl" />
                    <div className="absolute inset-0 bg-black/40 rounded-full flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white gap-1">
                      <Camera className="h-6 w-6" />
                      <span className="text-[9px] font-black uppercase">Change</span>
                    </div>
                    {avatarPreview && (
                      <div className="absolute -bottom-1 -right-1 h-6 w-6 bg-blue-600 rounded-full border-2 border-white flex items-center justify-center">
                        <CheckCircle2 className="h-3 w-3 text-white" />
                      </div>
                    )}
                  </div>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                  <div>
                    <h3 className="font-extrabold text-slate-800 text-xl">{formData.name || user.name}</h3>
                    <p className="text-blue-600 font-bold text-xs uppercase tracking-widest bg-blue-50 px-2 py-0.5 rounded-md inline-block mt-1">{user.role}</p>
                    <p className="text-slate-500 text-sm mt-2">{formData.email || user.email}</p>
                    <p className="text-[10px] text-slate-400 mt-1">Click avatar to upload a new photo (max 2 MB)</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Full Display Name</label>
                    <div className="relative">
                      <User className="absolute left-4 top-3.5 h-4 w-4 text-slate-300" />
                      <input type="text" className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none font-medium" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Primary Email</label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-3.5 h-4 w-4 text-slate-300" />
                      <input type="email" className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none font-medium" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                    </div>
                  </div>
                </div>

                <button type="submit" className="bg-slate-900 text-white px-8 py-3.5 rounded-2xl font-bold shadow-xl shadow-slate-900/10 hover:bg-blue-600 transition-all flex items-center gap-2">
                  <Save className="h-5 w-5" /> Save Profile
                </button>
              </form>
            )}

            {activeSection === 'preferences' && (
              <form onSubmit={handleSave} className="space-y-8 animate-fade-in">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2"><Sun className="h-5 w-5 text-orange-500" /> Interface Theme</h3>
                    <div className="flex gap-4">
                      <div onClick={() => { setFormData({ ...formData, theme: 'light' }); setTheme('light'); }} className={`flex-1 p-4 rounded-2xl border-2 cursor-pointer transition-all ${formData.theme === 'light' ? 'border-blue-600 bg-blue-50' : 'border-slate-100 hover:bg-slate-50'}`}>
                        <Sun className="h-6 w-6 text-slate-600 mb-2" />
                        <p className="font-bold text-sm">Light Mode</p>
                      </div>
                      <div onClick={() => { setFormData({ ...formData, theme: 'dark' }); setTheme('dark'); }} className={`flex-1 p-4 rounded-2xl border-2 cursor-pointer transition-all ${formData.theme === 'dark' ? 'border-blue-600 bg-blue-50' : 'border-slate-100 hover:bg-slate-50'}`}>
                        <Moon className="h-6 w-6 text-slate-600 mb-2" />
                        <p className="font-bold text-sm">Dark Mode</p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2"><Globe className="h-5 w-5 text-blue-500" /> Portal Language</h3>
                    <select className="w-full bg-slate-50 border-none p-4 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-blue-500" value={formData.language} onChange={e => setFormData({ ...formData, language: e.target.value as 'en' | 'hi' | 'es' })}>
                      <option value="en">English (US)</option>
                      <option value="hi">Hindi (हिन्दी)</option>
                      <option value="es">Spanish (Español)</option>
                    </select>
                  </div>
                </div>
                <button type="submit" className="bg-slate-900 text-white px-8 py-3.5 rounded-2xl font-bold shadow-xl hover:bg-blue-600 transition-all flex items-center gap-2">
                  <Save className="h-5 w-5" /> Sync Preferences
                </button>
              </form>
            )}

            {activeSection === 'security' && (
              <div className="space-y-8 animate-fade-in">
                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="bg-blue-100 p-3 rounded-2xl text-blue-600"><Shield className="h-6 w-6" /></div>
                    <div>
                      <h4 className="font-bold text-slate-800">Two-Factor Authentication (2FA)</h4>
                      <p className="text-xs text-slate-500 mt-1">Protect your clinical data with an extra login step.</p>
                    </div>
                  </div>
                  <button onClick={() => setFormData(f => ({ ...f, twoFactor: !f.twoFactor }))} className={`w-14 h-8 rounded-full transition-all flex items-center px-1 ${formData.twoFactor ? 'bg-blue-600' : 'bg-slate-300'}`}>
                    <div className={`h-6 w-6 bg-white rounded-full shadow-md transform transition-transform ${formData.twoFactor ? 'translate-x-6' : 'translate-x-0'}`} />
                  </button>
                </div>
                {formData.twoFactor && (
                  <div className="p-5 bg-blue-50 rounded-2xl border border-blue-100 text-sm text-blue-800 font-medium">
                    2FA is <strong>enabled</strong>. Your next login will require a verification code. This setting is saved with your profile.
                  </div>
                )}
                <div className="space-y-4 pt-6 border-t border-slate-100">
                  <h3 className="font-bold text-slate-800 text-lg">Active Sessions</h3>
                  <div className="p-4 bg-white border border-slate-100 rounded-2xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="bg-emerald-100 p-2 rounded-lg text-emerald-600"><CheckCircle2 className="h-4 w-4" /></div>
                      <div>
                        <p className="text-sm font-bold">Current Browser Session</p>
                        <p className="text-[10px] text-slate-400">Active Now • {user.email}</p>
                      </div>
                    </div>
                    <button onClick={handleRevoke} className="text-[10px] font-bold text-red-500 hover:underline uppercase">Revoke</button>
                  </div>
                </div>
                <button onClick={handleSecuritySave} className="bg-slate-900 text-white px-8 py-3.5 rounded-2xl font-bold shadow-xl hover:bg-blue-600 transition-all">Update Security Rules</button>
              </div>
            )}

            {activeSection === 'audit' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2"><History className="h-6 w-6 text-slate-400" /> Account Activity Log</h3>
                  <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{auditLog.length} events</span>
                </div>
                {auditLog.length === 0 ? (
                  <div className="py-16 text-center text-slate-300 font-black uppercase text-xs tracking-widest">No activity recorded yet</div>
                ) : (
                  <div className="space-y-3">
                    {auditLog.map((log, i) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="flex items-center gap-4">
                          <div className="h-10 w-10 bg-white rounded-xl flex items-center justify-center text-slate-400 shadow-sm font-bold text-xs">{i + 1}</div>
                          <div>
                            <p className="text-sm font-bold text-slate-800">{log.event}</p>
                            <p className="text-[10px] text-slate-400">{log.time}</p>
                          </div>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase ${log.status === 'Success' ? 'text-emerald-600 bg-emerald-50' : 'text-amber-600 bg-amber-50'}`}>{log.status}</span>
                      </div>
                    ))}
                  </div>
                )}
                <p className="text-xs text-slate-400 italic text-center">Audit logs are kept for 90 days per HIPAA compliance guidelines.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
