import React, { useState } from 'react';
import {
  Eye, EyeOff, Loader2, AlertCircle, Shield, Activity,
  Stethoscope, Users, Pill, Building2, Heart, FlaskConical, Droplet, Apple, Radio
} from 'lucide-react';
import { getUsers } from '../services/mockDatabase';
import { User, Role } from '../types';

interface Props {
  onLogin: (user: User) => void;
}

const DEMO_CREDENTIALS: { email: string; label: string; role: Role; color: string; icon: React.ElementType; description: string }[] = [
  { email: 'admin@chikitsa.com',      label: 'Admin',          role: Role.ADMIN,          color: '#1d4ed8', icon: Shield,       description: 'Full hospital control' },
  { email: 'sarah@chikitsa.com',      label: 'Doctor',         role: Role.DOCTOR,         color: '#059669', icon: Stethoscope,  description: 'Clinical & EMR access' },
  { email: 'pharma@chikitsa.com',     label: 'Pharmacist',     role: Role.PHARMACIST,     color: '#d97706', icon: Pill,         description: 'Inventory & prescriptions' },
  { email: 'reception@chikitsa.com',  label: 'Receptionist',   role: Role.RECEPTIONIST,   color: '#7c3aed', icon: Building2,    description: 'Registration & billing' },
  { email: 'neelam@chikitsa.com',     label: 'Nurse',          role: Role.NURSE,          color: '#0d9488', icon: Heart,        description: 'Ward & patient care' },
  { email: 'patient@chikitsa.com',    label: 'Patient',        role: Role.PATIENT,        color: '#db2777', icon: Users,        description: 'Health records & appointments' },
  { email: 'diet@chikitsa.com',       label: 'Dietitian',      role: Role.DIETITIAN,      color: '#16a34a', icon: Apple,        description: 'Nutrition & meal plans' },
  { email: 'er@chikitsa.com',         label: 'ER Coordinator', role: Role.ER_COORDINATOR, color: '#dc2626', icon: Radio,        description: 'Emergency & dispatch' },
];

const DEMO_PASSWORD = 'chikitsa2024';

const SignIn: React.FC<Props> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showDemo, setShowDemo] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }
    setIsLoading(true);

    setTimeout(() => {
      const users = getUsers();
      const found = users.find(u => u.email?.toLowerCase() === email.toLowerCase().trim());
      const demoMatch = DEMO_CREDENTIALS.find(d => d.email === email.toLowerCase().trim());

      if ((found || demoMatch) && password === DEMO_PASSWORD) {
        const loggedIn: User = found ?? {
          id: demoMatch!.role.toLowerCase(),
          name: demoMatch!.label,
          role: demoMatch!.role,
          email: demoMatch!.email,
          status: 'Online',
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${demoMatch!.label}&backgroundColor=b6e3f4`,
        };
        onLogin(loggedIn);
      } else {
        setError('Invalid email or password. Use the demo credentials below.');
        setIsLoading(false);
        setShowDemo(true);
      }
    }, 900);
  };

  const handleDemoLogin = (cred: typeof DEMO_CREDENTIALS[number]) => {
    setEmail(cred.email);
    setPassword(DEMO_PASSWORD);
    setError('');
    setShowDemo(false);
    setIsLoading(true);
    setTimeout(() => {
      const users = getUsers();
      const found = users.find(u => u.email?.toLowerCase() === cred.email);
      const loggedIn: User = found ?? {
        id: cred.role.toLowerCase(),
        name: cred.label,
        role: cred.role,
        email: cred.email,
        status: 'Online',
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${cred.label}&backgroundColor=b6e3f4`,
      };
      onLogin(loggedIn);
    }, 700);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* ── Left panel ── */}
      <div className="hidden lg:flex w-5/12 bg-blue-900 flex-col justify-between p-16 relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: `radial-gradient(circle at 20% 50%, #3b82f6 0%, transparent 50%), radial-gradient(circle at 80% 20%, #1d4ed8 0%, transparent 40%)`,
        }} />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-blue-800/30 rounded-full blur-3xl" />

        <div className="relative z-10">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-16">
            <div className="h-12 w-12 bg-white rounded-xl flex items-center justify-center shadow-lg">
              <Activity className="h-7 w-7 text-blue-700" />
            </div>
            <div>
              <h1 className="text-white font-bold text-xl leading-none">Chikitsa HMIS</h1>
              <p className="text-blue-300 text-xs font-medium">Hospital Management System</p>
            </div>
          </div>

          {/* Headline */}
          <h2 className="text-white text-5xl font-bold leading-tight mb-6">
            Clinical excellence<br />
            <span className="text-blue-300">starts here.</span>
          </h2>
          <p className="text-blue-200 text-lg leading-relaxed max-w-sm">
            An integrated platform for patient care, clinical decisions, inventory, billing, and hospital operations — all in one place.
          </p>
        </div>

        {/* Stats strip */}
        <div className="relative z-10 grid grid-cols-3 gap-4">
          {[
            { label: 'Departments', value: '12+' },
            { label: 'Modules', value: '28' },
            { label: 'AI Features', value: '10+' },
          ].map(s => (
            <div key={s.label} className="bg-white/10 rounded-2xl p-4 text-center border border-white/10">
              <p className="text-white text-2xl font-bold">{s.value}</p>
              <p className="text-blue-300 text-xs font-medium mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right panel: sign-in form ── */}
      <div className="flex-1 flex items-center justify-center p-8 overflow-y-auto">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-10 lg:hidden">
            <div className="h-10 w-10 bg-blue-700 rounded-xl flex items-center justify-center">
              <Activity className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-gray-900 font-bold text-lg leading-none">Chikitsa HMIS</h1>
              <p className="text-gray-500 text-xs">Hospital Management System</p>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-gray-900 text-3xl font-bold mb-2">Sign in to your account</h2>
            <p className="text-gray-500 text-sm">Use your hospital credentials or a demo account below.</p>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-5 flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl p-4">
              <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-red-700 text-sm font-medium">{error}</p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Email address
              </label>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@chikitsa.com"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all placeholder:text-gray-400"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-semibold text-gray-700">Password</label>
                <button type="button" className="text-xs text-blue-600 hover:text-blue-700 font-medium">Forgot password?</button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-4 py-3 pr-12 rounded-xl border border-gray-200 bg-white text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all placeholder:text-gray-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <input type="checkbox" id="remember" className="h-4 w-4 rounded border-gray-300 text-blue-600 accent-blue-600" />
              <label htmlFor="remember" className="text-sm text-gray-600">Remember me for 30 days</label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold rounded-xl transition-all text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-700/20"
            >
              {isLoading ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Signing in…</>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-4 my-6">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-xs text-gray-400 font-medium uppercase tracking-wider">or use a demo account</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          {/* Demo toggle button */}
          <button
            onClick={() => setShowDemo(v => !v)}
            className="w-full py-2.5 px-4 border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-medium rounded-xl transition-all text-sm flex items-center justify-center gap-2"
          >
            <Users className="h-4 w-4 text-gray-400" />
            {showDemo ? 'Hide demo accounts' : 'View demo accounts'}
          </button>

          {/* Demo accounts grid */}
          {showDemo && (
            <div className="mt-4 grid grid-cols-2 gap-2 animate-fade-in">
              {DEMO_CREDENTIALS.map(cred => {
                const Icon = cred.icon;
                return (
                  <button
                    key={cred.email}
                    onClick={() => handleDemoLogin(cred)}
                    disabled={isLoading}
                    className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 bg-white hover:border-blue-200 hover:bg-blue-50 transition-all text-left group disabled:opacity-50"
                  >
                    <div
                      className="h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: cred.color + '15', color: cred.color }}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-900 leading-none">{cred.label}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5 truncate">{cred.description}</p>
                    </div>
                  </button>
                );
              })}
              <div className="col-span-2 bg-gray-50 rounded-xl px-4 py-3 border border-gray-100">
                <p className="text-xs text-gray-500 font-medium">
                  Demo password: <span className="font-bold text-gray-700 font-mono">{DEMO_PASSWORD}</span>
                </p>
              </div>
            </div>
          )}

          <p className="text-center text-xs text-gray-400 mt-8">
            © 2024 Chikitsa Vedic HMIS · Secure Hospital Management Platform
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignIn;
