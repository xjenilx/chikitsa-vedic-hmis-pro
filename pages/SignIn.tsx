import React, { useState } from 'react';
import {
  Eye, EyeOff, Loader2, AlertCircle, CheckCircle2,
  Activity, Stethoscope, Users, Pill, Building2,
  Heart, Apple, Radio, Shield, User, Mail, Lock,
  UserPlus, LogIn, ChevronDown, ChevronUp,
} from 'lucide-react';
import { getUsers, addUser, generateId } from '../services/mockDatabase';
import { User as UserType, Role } from '../types';
import { signInGoogle, signInEmail, registerEmail } from '../services/firebase';
import { useToast } from '../components/Toast';

interface Props {
  onLogin: (user: UserType) => void;
}

/* ─── Demo credentials ─────────────────────────────────────────── */
const DEMO_CREDENTIALS = [
  { email: 'admin@chikitsa.com',     label: 'Admin',          role: Role.ADMIN,          color: '#1d4ed8', icon: Shield,      description: 'Full hospital control' },
  { email: 'sarah@chikitsa.com',     label: 'Doctor',         role: Role.DOCTOR,         color: '#059669', icon: Stethoscope, description: 'Clinical & EMR access' },
  { email: 'pharma@chikitsa.com',    label: 'Pharmacist',     role: Role.PHARMACIST,     color: '#d97706', icon: Pill,        description: 'Inventory & prescriptions' },
  { email: 'reception@chikitsa.com', label: 'Receptionist',   role: Role.RECEPTIONIST,   color: '#7c3aed', icon: Building2,   description: 'Registration & billing' },
  { email: 'neelam@chikitsa.com',    label: 'Nurse',          role: Role.NURSE,          color: '#0d9488', icon: Heart,       description: 'Ward & patient care' },
  { email: 'patient@chikitsa.com',   label: 'Patient',        role: Role.PATIENT,        color: '#db2777', icon: Users,       description: 'Health records & appointments' },
  { email: 'diet@chikitsa.com',      label: 'Dietitian',      role: Role.DIETITIAN,      color: '#16a34a', icon: Apple,       description: 'Nutrition & meal plans' },
  { email: 'er@chikitsa.com',        label: 'ER Coordinator', role: Role.ER_COORDINATOR, color: '#dc2626', icon: Radio,       description: 'Emergency & dispatch' },
] as const;

const DEMO_PASSWORD = 'chikitsa2024';

/* ─── Google logo SVG ──────────────────────────────────────────── */
const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

/* ─── Password strength ────────────────────────────────────────── */
const getPasswordStrength = (pw: string): { score: number; label: string; color: string } => {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { score, label: 'Weak', color: 'bg-red-500' };
  if (score <= 3) return { score, label: 'Fair', color: 'bg-amber-500' };
  return { score, label: 'Strong', color: 'bg-emerald-500' };
};

/* ─── Component ────────────────────────────────────────────────── */
const SignIn: React.FC<Props> = ({ onLogin }) => {
  const { toast } = useToast();
  const [tab, setTab] = useState<'signin' | 'signup'>('signin');
  const [isLoading, setIsLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showDemo, setShowDemo] = useState(false);

  /* Sign-in fields */
  const [siEmail, setSiEmail] = useState('');
  const [siPassword, setSiPassword] = useState('');
  const [siShowPw, setSiShowPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  /* Sign-up fields */
  const [suName, setSuName] = useState('');
  const [suEmail, setSuEmail] = useState('');
  const [suPassword, setSuPassword] = useState('');
  const [suConfirm, setSuConfirm] = useState('');
  const [suRole, setSuRole] = useState<Role>(Role.PATIENT);
  const [suShowPw, setSuShowPw] = useState(false);
  const [suShowConfirm, setSuShowConfirm] = useState(false);

  const pwStrength = getPasswordStrength(suPassword);

  /* ── helpers ── */
  const resolveLocalUser = (email: string): UserType | null => {
    const all = getUsers();
    const found = all.find(u => u.email?.toLowerCase() === email.toLowerCase().trim());
    const demo = DEMO_CREDENTIALS.find(d => d.email === email.toLowerCase().trim());
    if (found) return found;
    if (demo) return {
      id: `${demo.role.toLowerCase()}-demo`,
      name: demo.label, role: demo.role,
      email: demo.email, status: 'Online',
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${demo.label}&backgroundColor=b6e3f4`,
    };
    return null;
  };

  const clearErrors = () => { setError(''); setSuccess(''); };

  /* ── Google Sign-In ── */
  const handleGoogleSignIn = async () => {
    clearErrors();
    setGoogleLoading(true);
    try {
      const fbUser = await signInGoogle();
      if (fbUser) {
        // Check if we already have a local profile for this Google email
        const local = resolveLocalUser(fbUser.email ?? '');
        if (local) {
          onLogin(local);
          return;
        }
        // New Google user — create a Patient account automatically
        const newUser: UserType = {
          id: generateId(),
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
          role: Role.PATIENT,
          email: fbUser.email || '',
          status: 'Online',
          avatar: fbUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(fbUser.email || 'user')}&backgroundColor=b6e3f4`,
        };
        addUser(newUser);
        onLogin(newUser);
      } else {
        setError('Google sign-in was cancelled or failed. Please try again.');
      }
    } catch {
      setError('Google sign-in failed. Make sure pop-ups are allowed for this site.');
    } finally {
      setGoogleLoading(false);
    }
  };

  /* ── Email Sign-In ── */
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();
    if (!siEmail.trim() || !siPassword.trim()) {
      setError('Please enter your email and password.');
      return;
    }
    setIsLoading(true);
    try {
      // Try Firebase Auth first (real users)
      const fbUser = await signInEmail(siEmail.trim(), siPassword);
      if (fbUser) {
        const local = resolveLocalUser(fbUser.email ?? siEmail);
        onLogin(local ?? {
          id: fbUser.uid, name: fbUser.displayName || siEmail.split('@')[0],
          role: Role.PATIENT, email: fbUser.email || siEmail,
          status: 'Online',
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(siEmail)}&backgroundColor=b6e3f4`,
        });
        return;
      }
      // Fall back to local demo credentials
      const demo = DEMO_CREDENTIALS.find(d => d.email === siEmail.toLowerCase().trim());
      if (demo && siPassword === DEMO_PASSWORD) {
        await new Promise(r => setTimeout(r, 600));
        const local = resolveLocalUser(demo.email);
        onLogin(local!);
        return;
      }
      setError('Invalid email or password. Try a demo account below, or sign up.');
      setShowDemo(true);
    } finally {
      setIsLoading(false);
    }
  };

  /* ── Email Sign-Up ── */
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();
    if (!suName.trim()) { setError('Please enter your full name.'); return; }
    if (!suEmail.trim()) { setError('Please enter your email address.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(suEmail)) { setError('Please enter a valid email address.'); return; }
    if (suPassword.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (suPassword !== suConfirm) { setError('Passwords do not match.'); return; }

    setIsLoading(true);
    try {
      // Register with Firebase Auth
      const fbUser = await registerEmail(suEmail.trim(), suPassword);

      // Create local profile
      const newUser: UserType = {
        id: fbUser?.uid || generateId(),
        name: suName.trim(),
        role: suRole,
        email: suEmail.trim(),
        status: 'Online',
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(suName)}&backgroundColor=b6e3f4`,
      };
      addUser(newUser);

      if (fbUser) {
        toast.success(`Welcome, ${suName.trim()}! Your account has been created.`, 'Account created');
        onLogin(newUser);
      } else {
        // Firebase not configured — still create local account
        toast.success(`Account created locally. Firebase Auth not configured.`, 'Account created');
        onLogin(newUser);
      }
    } finally {
      setIsLoading(false);
    }
  };

  /* ── Demo quick-login ── */
  const handleDemoLogin = (cred: typeof DEMO_CREDENTIALS[number]) => {
    clearErrors();
    setShowDemo(false);
    setIsLoading(true);
    setTimeout(() => {
      const local = resolveLocalUser(cred.email)!;
      onLogin(local);
    }, 600);
  };

  /* ── Shared input classes ── */
  const inputCls = 'w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all placeholder:text-gray-400';

  /* ── Render ── */
  return (
    <div className="min-h-screen bg-gray-50 flex">

      {/* ── Left decorative panel ── */}
      <div className="hidden lg:flex w-5/12 bg-blue-900 flex-col justify-between p-16 relative overflow-hidden">
        <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 20% 50%, rgba(59,130,246,0.15) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(29,78,216,0.2) 0%, transparent 40%)' }} />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-blue-800/30 rounded-full blur-3xl" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-16">
            <div className="h-12 w-12 bg-white rounded-xl flex items-center justify-center shadow-lg">
              <Activity className="h-7 w-7 text-blue-700" />
            </div>
            <div>
              <h1 className="text-white font-bold text-xl leading-none">Chikitsa HMIS</h1>
              <p className="text-blue-300 text-xs font-medium">Hospital Management System</p>
            </div>
          </div>
          <h2 className="text-white text-5xl font-bold leading-tight mb-6">
            Clinical excellence<br /><span className="text-blue-300">starts here.</span>
          </h2>
          <p className="text-blue-200 text-lg leading-relaxed max-w-sm mb-10">
            An integrated platform for patient care, clinical decisions, inventory, billing, and hospital operations.
          </p>
          <ul className="space-y-3">
            {['Role-based access for all staff', 'Gemini-powered Clinical AI', 'Real-time bed & resource tracking', 'Secure cloud data with Firebase'].map(f => (
              <li key={f} className="flex items-center gap-3 text-blue-100 text-sm">
                <CheckCircle2 className="h-4 w-4 text-blue-400 flex-shrink-0" />
                {f}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative z-10 grid grid-cols-3 gap-4">
          {[{ label: 'Departments', value: '12+' }, { label: 'Modules', value: '28' }, { label: 'AI Features', value: '10+' }].map(s => (
            <div key={s.label} className="bg-white/10 rounded-2xl p-4 text-center border border-white/10">
              <p className="text-white text-2xl font-bold">{s.value}</p>
              <p className="text-blue-300 text-xs font-medium mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right panel ── */}
      <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
        <div className="w-full max-w-md py-8">

          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="h-10 w-10 bg-blue-700 rounded-xl flex items-center justify-center">
              <Activity className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-gray-900 font-bold text-lg leading-none">Chikitsa HMIS</h1>
              <p className="text-gray-500 text-xs">Hospital Management System</p>
            </div>
          </div>

          {/* Tab switcher */}
          <div className="flex bg-gray-100 rounded-2xl p-1 mb-8">
            <button
              onClick={() => { setTab('signin'); clearErrors(); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${tab === 'signin' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <LogIn className="h-4 w-4" /> Sign In
            </button>
            <button
              onClick={() => { setTab('signup'); clearErrors(); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${tab === 'signup' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <UserPlus className="h-4 w-4" /> Create Account
            </button>
          </div>

          {/* Error / Success banners */}
          {error && (
            <div className="mb-5 flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl p-4">
              <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-red-700 text-sm font-medium">{error}</p>
            </div>
          )}
          {success && (
            <div className="mb-5 flex items-start gap-3 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
              <CheckCircle2 className="h-5 w-5 text-emerald-500 flex-shrink-0 mt-0.5" />
              <p className="text-emerald-700 text-sm font-medium">{success}</p>
            </div>
          )}

          {/* ══ SIGN IN ══ */}
          {tab === 'signin' && (
            <>
              <div className="mb-6">
                <h2 className="text-gray-900 text-2xl font-bold mb-1">Welcome back</h2>
                <p className="text-gray-500 text-sm">Sign in to your hospital account.</p>
              </div>

              {/* Google button */}
              <button
                onClick={handleGoogleSignIn}
                disabled={googleLoading || isLoading}
                className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all text-sm font-semibold text-gray-700 shadow-sm disabled:opacity-60 mb-5"
              >
                {googleLoading ? <Loader2 className="h-5 w-5 animate-spin text-gray-400" /> : <GoogleIcon />}
                Continue with Google
              </button>

              <div className="flex items-center gap-3 mb-5">
                <div className="flex-1 h-px bg-gray-200" />
                <span className="text-xs text-gray-400 font-medium">or sign in with email</span>
                <div className="flex-1 h-px bg-gray-200" />
              </div>

              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input type="email" autoComplete="email" value={siEmail} onChange={e => setSiEmail(e.target.value)} placeholder="you@chikitsa.com" className={`${inputCls} pl-10`} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-sm font-semibold text-gray-700">Password</label>
                    <button type="button" className="text-xs text-blue-600 hover:text-blue-700 font-medium">Forgot password?</button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input type={siShowPw ? 'text' : 'password'} autoComplete="current-password" value={siPassword} onChange={e => setSiPassword(e.target.value)} placeholder="Enter your password" className={`${inputCls} pl-10 pr-12`} />
                    <button type="button" onClick={() => setSiShowPw(v => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                      {siShowPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <input type="checkbox" id="remember" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)} className="h-4 w-4 rounded border-gray-300 accent-blue-600" />
                  <label htmlFor="remember" className="text-sm text-gray-600">Remember me for 30 days</label>
                </div>
                <button type="submit" disabled={isLoading || googleLoading} className="w-full py-3 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold rounded-xl transition-all text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-700/20">
                  {isLoading ? <><Loader2 className="h-4 w-4 animate-spin" /> Signing in…</> : <><LogIn className="h-4 w-4" /> Sign In</>}
                </button>
              </form>

              <p className="text-center text-sm text-gray-500 mt-5">
                Don't have an account?{' '}
                <button onClick={() => { setTab('signup'); clearErrors(); }} className="text-blue-600 hover:text-blue-700 font-semibold">Create one free</button>
              </p>
            </>
          )}

          {/* ══ SIGN UP ══ */}
          {tab === 'signup' && (
            <>
              <div className="mb-6">
                <h2 className="text-gray-900 text-2xl font-bold mb-1">Create your account</h2>
                <p className="text-gray-500 text-sm">Join Chikitsa HMIS as a staff member or patient.</p>
              </div>

              {/* Google button */}
              <button
                onClick={handleGoogleSignIn}
                disabled={googleLoading || isLoading}
                className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all text-sm font-semibold text-gray-700 shadow-sm disabled:opacity-60 mb-5"
              >
                {googleLoading ? <Loader2 className="h-5 w-5 animate-spin text-gray-400" /> : <GoogleIcon />}
                Sign up with Google
              </button>

              <div className="flex items-center gap-3 mb-5">
                <div className="flex-1 h-px bg-gray-200" />
                <span className="text-xs text-gray-400 font-medium">or register with email</span>
                <div className="flex-1 h-px bg-gray-200" />
              </div>

              <form onSubmit={handleSignUp} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Full name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input type="text" autoComplete="name" value={suName} onChange={e => setSuName(e.target.value)} placeholder="Dr. Priya Nair" className={`${inputCls} pl-10`} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input type="email" autoComplete="email" value={suEmail} onChange={e => setSuEmail(e.target.value)} placeholder="you@chikitsa.com" className={`${inputCls} pl-10`} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Role</label>
                  <div className="relative">
                    <Shield className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <select value={suRole} onChange={e => setSuRole(e.target.value as Role)} className={`${inputCls} pl-10 appearance-none`}>
                      {Object.values(Role).map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input type={suShowPw ? 'text' : 'password'} autoComplete="new-password" value={suPassword} onChange={e => setSuPassword(e.target.value)} placeholder="At least 8 characters" className={`${inputCls} pl-10 pr-12`} />
                    <button type="button" onClick={() => setSuShowPw(v => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                      {suShowPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {/* Password strength bar */}
                  {suPassword.length > 0 && (
                    <div className="mt-2">
                      <div className="flex gap-1 mb-1">
                        {[1, 2, 3, 4, 5].map(i => (
                          <div key={i} className={`flex-1 h-1 rounded-full transition-all ${i <= pwStrength.score ? pwStrength.color : 'bg-gray-200'}`} />
                        ))}
                      </div>
                      <p className="text-xs text-gray-400">{pwStrength.label} password</p>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Confirm password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input type={suShowConfirm ? 'text' : 'password'} autoComplete="new-password" value={suConfirm} onChange={e => setSuConfirm(e.target.value)} placeholder="Re-enter password" className={`${inputCls} pl-10 pr-12 ${suConfirm.length > 0 ? (suConfirm === suPassword ? 'border-emerald-400 ring-1 ring-emerald-300' : 'border-red-300 ring-1 ring-red-200') : ''}`} />
                    <button type="button" onClick={() => setSuShowConfirm(v => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      {suShowConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    {suConfirm.length > 0 && (
                      <div className="absolute right-10 top-1/2 -translate-y-1/2">
                        {suConfirm === suPassword
                          ? <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                          : <AlertCircle className="h-4 w-4 text-red-400" />}
                      </div>
                    )}
                  </div>
                </div>
                <p className="text-xs text-gray-400">
                  By creating an account you agree to our{' '}
                  <span className="text-blue-600 cursor-pointer hover:underline">Terms of Service</span> and{' '}
                  <span className="text-blue-600 cursor-pointer hover:underline">Privacy Policy</span>.
                </p>
                <button type="submit" disabled={isLoading || googleLoading} className="w-full py-3 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold rounded-xl transition-all text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-700/20">
                  {isLoading ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating account…</> : <><UserPlus className="h-4 w-4" /> Create Account</>}
                </button>
              </form>

              <p className="text-center text-sm text-gray-500 mt-5">
                Already have an account?{' '}
                <button onClick={() => { setTab('signin'); clearErrors(); }} className="text-blue-600 hover:text-blue-700 font-semibold">Sign in</button>
              </p>
            </>
          )}

          {/* ── Demo accounts ── */}
          <div className="mt-6">
            <button
              onClick={() => setShowDemo(v => !v)}
              className="w-full flex items-center justify-between py-2.5 px-4 border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 font-medium rounded-xl transition-all text-sm"
            >
              <span className="flex items-center gap-2"><Users className="h-4 w-4 text-gray-400" /> Demo accounts</span>
              {showDemo ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
            </button>

            {showDemo && (
              <div className="mt-3 grid grid-cols-2 gap-2 animate-fade-in">
                {DEMO_CREDENTIALS.map(cred => {
                  const Icon = cred.icon;
                  return (
                    <button
                      key={cred.email}
                      onClick={() => handleDemoLogin(cred)}
                      disabled={isLoading || googleLoading}
                      className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 bg-white hover:border-blue-200 hover:bg-blue-50 transition-all text-left disabled:opacity-50"
                    >
                      <div className="h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: cred.color + '15', color: cred.color }}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900 leading-none">{cred.label}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5 truncate">{cred.description}</p>
                      </div>
                    </button>
                  );
                })}
                <div className="col-span-2 bg-gray-50 rounded-xl px-4 py-3 border border-gray-100 flex items-center justify-between">
                  <p className="text-xs text-gray-500">
                    Password: <span className="font-bold text-gray-700 font-mono">{DEMO_PASSWORD}</span>
                  </p>
                  <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">Click any card to auto-login</span>
                </div>
              </div>
            )}
          </div>

          <p className="text-center text-xs text-gray-400 mt-8">
            © {new Date().getFullYear()} Chikitsa Vedic HMIS · Secure Hospital Management Platform
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignIn;
