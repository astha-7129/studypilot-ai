import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Eye,
  EyeOff,
  Flame,
  Loader2,
  Lock,
  Mail,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { UserProfile } from '../types';
import { DEFAULT_DEMO_USER } from '../data/seedData';
import { BrandLogo } from './BrandLogo';

interface AuthGateProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onAuthenticated: (profile: UserProfile) => void;
}

interface GoogleAccountPreset {
  id: string;
  name: string;
  email: string;
  branch: string;
  year: string;
  avatarBg: string;
  avatarText: string;
}

const GOOGLE_PRESET_ACCOUNTS: GoogleAccountPreset[] = [
  {
    id: 'usr-google-aarav',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@nit.ac.in',
    branch: 'B.Tech CSE',
    year: '1st Year',
    avatarBg: 'bg-[#FBEFF2] border-[#E8C2CC] dark:bg-[#E06B88]/20 dark:border-[#E06B88]/45',
    avatarText: 'text-[#7C1D35] dark:text-[#E06B88]',
  },
  {
    id: 'usr-google-ananya',
    name: 'Ananya Verma',
    email: 'ananya.verma@gmail.com',
    branch: 'B.Tech ECE',
    year: '1st Year',
    avatarBg: 'bg-emerald-50 border-emerald-200 dark:bg-emerald-500/20 dark:border-emerald-400/40',
    avatarText: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    id: 'usr-google-rohan',
    name: 'Rohan Deshmukh',
    email: 'rohan.d.btech@iitb.ac.in',
    branch: 'B.Tech EE',
    year: '1st Year',
    avatarBg: 'bg-indigo-50 border-indigo-200 dark:bg-indigo-500/20 dark:border-indigo-400/40',
    avatarText: 'text-indigo-700 dark:text-indigo-300',
  },
];

function GoogleMark({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

const HIGHLIGHTS = [
  {
    title: 'Priority-Weighted Scheduling',
    desc: 'Ranks Kinematics, Linear Algebra, and C labs automatically by exam proximity, weightage, and difficulty.',
    icon: Target,
    tint: 'border-[#E8C2CC] bg-[#FBEFF2] text-[#7C1D35] dark:border-[#E06B88]/35 dark:bg-[#E06B88]/15 dark:text-[#E06B88]',
  },
  {
    title: 'Burnout Guardrails',
    desc: 'Caps continuous study sprints and weaves mandatory 10-minute sage recovery breaks between peak focus blocks.',
    icon: ShieldCheck,
    tint: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  {
    title: '1-Click Auto-Replan',
    desc: 'Missed a study session? Rebalances unfinished blocks smoothly into spare weekday & weekend capacity.',
    icon: RefreshCw,
    tint: 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-300',
  },
];

export function AuthGate({ theme, onToggleTheme, onAuthenticated }: AuthGateProps) {
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Google Account Selector Modal state
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [pendingAccountId, setPendingAccountId] = useState<string | null>(null);
  const [useAnotherMode, setUseAnotherMode] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState('');
  const [customGoogleName, setCustomGoogleName] = useState('');
  const [customGoogleBranch, setCustomGoogleBranch] = useState('B.Tech CSE');
  const [googleError, setGoogleError] = useState('');

  useEffect(() => {
    if (!googleModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pendingAccountId) {
        setGoogleModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [googleModalOpen, pendingAccountId]);

  const openGoogleModal = () => {
    setGoogleError('');
    setUseAnotherMode(false);
    setPendingAccountId(null);
    setGoogleModalOpen(true);
  };

  const handleSelectGoogleAccount = (account: GoogleAccountPreset) => {
    if (pendingAccountId) return;
    setPendingAccountId(account.id);
    window.setTimeout(() => {
      setGoogleModalOpen(false);
      setPendingAccountId(null);
      onAuthenticated({
        id: account.id,
        name: account.name,
        email: account.email,
        branch: account.branch,
        year: account.year,
        authProvider: 'google',
        xp: 150,
        streakDays: 4,
      });
    }, 240);
  };

  const handleCustomGoogleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGoogleError('');
    const cleanEmail = customGoogleEmail.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setGoogleError('Enter a valid Google or college email address.');
      return;
    }

    const derivedName =
      customGoogleName.trim() ||
      cleanEmail
        .split('@')[0]
        .replace(/[._]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    setPendingAccountId('custom-google');
    window.setTimeout(() => {
      setGoogleModalOpen(false);
      setPendingAccountId(null);
      onAuthenticated({
        id: `usr-google-${Date.now()}`,
        name: derivedName || 'Engineering Student',
        email: cleanEmail,
        branch: customGoogleBranch,
        year: '1st Year',
        authProvider: 'google',
        xp: 150,
        streakDays: 4,
      });
    }, 240);
  };

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim();
    const cleanName = fullName.trim();

    if (authMode === 'signup' && cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid college email address.');
      return;
    }
    if (password.trim().length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    const derivedName =
      cleanName ||
      cleanEmail
        .split('@')[0]
        .replace(/[._-]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase()) ||
      'Aarav Sharma';

    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
      onAuthenticated({
        id: `usr-email-${Date.now()}`,
        name: derivedName,
        email: cleanEmail,
        branch: 'B.Tech CSE',
        year: '1st Year',
        authProvider: 'email',
        xp: 150,
        streakDays: 4,
      });
    }, 220);
  };

  const handleDemoStudent = () => {
    onAuthenticated({ ...DEFAULT_DEMO_USER, authProvider: 'guest' });
  };

  return (
    <div className="min-h-screen bg-[#FAF5EE] text-[#2A1219] dark:bg-[#160D11] dark:text-[#FBF5EE] relative overflow-hidden flex items-center justify-center p-5 sm:p-8 lg:p-12">
      {/* Warm Ambient Burgundy & Cream Radial Illumination */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(124,29,53,0.12),transparent_48%),radial-gradient(ellipse_at_bottom_right,rgba(79,70,229,0.06),transparent_46%),radial-gradient(ellipse_at_bottom_left,rgba(5,150,105,0.06),transparent_48%)] dark:bg-[radial-gradient(ellipse_at_top_left,rgba(224,107,136,0.15),transparent_48%),radial-gradient(ellipse_at_bottom_right,rgba(129,140,248,0.08),transparent_46%),radial-gradient(ellipse_at_bottom_left,rgba(52,211,153,0.07),transparent_48%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-[0.26] dark:opacity-[0.12]"
        style={{
          backgroundImage:
            theme === 'light'
              ? 'linear-gradient(to right, #E6D4CB 1px, transparent 1px), linear-gradient(to bottom, #E6D4CB 1px, transparent 1px)'
              : 'linear-gradient(to right, #3E262F 1px, transparent 1px), linear-gradient(to bottom, #3E262F 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse at center, black 35%, transparent 82%)',
        }}
      />

      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        {/* Left Split-Screen Panel: Brand Mark, 3 Highlights, Live Preview Stats */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 flex flex-col justify-between sp-card p-7 sm:p-9 lg:p-10 relative overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-[#7C1D35]/15 to-[#A83250]/10 blur-3xl dark:from-[#E06B88]/20 dark:to-[#F299AF]/10"
          />

          <div className="relative z-10 space-y-7">
            <div className="flex items-center justify-between gap-4">
              <BrandLogo />
              <div className="flex items-center gap-2.5">
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#7C1D35]/12 bg-[#FAF5EE] px-3 py-1 text-[11px] font-medium text-[#664851] dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:text-[#C4AAB2]">
                  B.Tech Semester Workspace
                </span>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE] text-[#664851] hover:border-[#7C1D35]/45 hover:text-[#7C1D35] dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:text-[#C4AAB2] dark:hover:border-[#E06B88]/45 dark:hover:text-[#F59E0B] sp-btn-press cursor-pointer"
                >
                  {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-3.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E8C2CC] bg-[#FBEFF2] px-3 py-1 text-xs font-semibold text-[#7C1D35] dark:border-[#E06B88]/35 dark:bg-[#E06B88]/15 dark:text-[#E06B88]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Adaptive Academic Copilot for Engineering Students</span>
              </div>

              <h1 className="font-editorial text-3xl sm:text-4xl xl:text-[2.95rem] font-semibold leading-[1.08] tracking-tight text-[#2A1219] dark:text-[#FBF5EE] [text-wrap:balance]">
                Master exam week without{' '}
                <span className="text-[#7C1D35] dark:text-[#E06B88] italic font-medium">
                  burnout or guesswork
                </span>
              </h1>

              <p className="text-sm sm:text-[15px] text-[#664851] dark:text-[#C4AAB2] leading-relaxed max-w-xl">
                Turn raw syllabi and approaching quiz dates into color-coded daily focus blocks—with
                AI topic briefs, recovery breaks, and instant replanning.
              </p>
            </div>

            {/* 3 Crisp Feature Highlights */}
            <div className="space-y-3">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3.5 rounded-2xl border border-[#7C1D35]/12 bg-[#FAF5EE]/80 p-3.5 transition-all duration-200 hover:-translate-y-0.5 dark:border-[#F3DDE2]/12 dark:bg-[#160D11]/75"
                  >
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${item.tint}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#664851] dark:text-[#C4AAB2] leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Preview Stats Strip */}
          <div className="relative z-10 mt-7 pt-6 border-t border-[#7C1D35]/12 dark:border-[#F3DDE2]/12">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#664851] dark:text-[#C4AAB2]">
                Starter Workspace Snapshot
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Ready in local storage
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE] px-3.5 py-2.5 dark:border-[#F3DDE2]/12 dark:bg-[#160D11]">
                <p className="font-mono-tabular text-lg sm:text-xl font-bold text-[#7C1D35] dark:text-[#E06B88]">
                  4 Courses
                </p>
                <p className="text-[11px] text-[#664851] dark:text-[#C4AAB2] truncate">
                  PHY · MAT · CSE · EEE
                </p>
              </div>
              <div className="rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE] px-3.5 py-2.5 dark:border-[#F3DDE2]/12 dark:bg-[#160D11]">
                <p className="font-mono-tabular text-lg sm:text-xl font-bold text-[#2A1219] dark:text-[#FBF5EE] inline-flex items-center gap-1">
                  150 XP
                  <Flame className="h-4 w-4 text-amber-500" />
                </p>
                <p className="text-[11px] text-[#664851] dark:text-[#C4AAB2] truncate">
                  Scholar Lv.2 · 4d Streak
                </p>
              </div>
              <div className="rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE] px-3.5 py-2.5 dark:border-[#F3DDE2]/12 dark:bg-[#160D11]">
                <p className="font-mono-tabular text-lg sm:text-xl font-bold text-emerald-700 dark:text-emerald-400">
                  10 min
                </p>
                <p className="text-[11px] text-[#664851] dark:text-[#C4AAB2] truncate">
                  Recovery Guardrail
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right Column: Clean Sign In Card & Glowing Demo Student Button */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 flex flex-col justify-center"
        >
          <div className="sp-card p-6 sm:p-8 relative overflow-hidden">
            {/* Glowing 1-Click Demo Entry Banner */}
            <div className="mb-6 rounded-2xl border border-[#7C1D35]/20 bg-gradient-to-br from-[#FBEFF2] via-[#FAF5EE] to-[#F4E2E6] p-4 dark:border-[#E06B88]/30 dark:from-[#E06B88]/15 dark:via-[#211419] dark:to-[#2D1720]">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-xs font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                  Instant Demo Preview
                </span>
                <span className="rounded-full border border-[#E8C2CC] bg-[#FFFDF9] px-2 py-0.5 text-[10px] font-mono-tabular font-semibold text-[#7C1D35] dark:border-[#E06B88]/40 dark:bg-[#160D11] dark:text-[#E06B88]">
                  1-Click Access
                </span>
              </div>
              <button
                type="button"
                onClick={handleDemoStudent}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C1D35] via-[#9E2A47] to-[#B83358] py-3 px-4 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_24px_-6px_rgba(124,29,53,0.55)] hover:shadow-[0_12px_28px_-6px_rgba(124,29,53,0.72)] hover:-translate-y-0.5 dark:from-[#E06B88] dark:via-[#EA849D] dark:to-[#F299AF] dark:text-[#160D11] dark:shadow-[0_8px_28px_-6px_rgba(224,107,136,0.5)] sp-btn-press cursor-pointer"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span className="truncate">Continue as Demo Student (Aarav Sharma)</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            </div>

            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#7C1D35]/12 dark:border-[#F3DDE2]/12">
              <div className="space-y-1">
                <h2 className="font-editorial text-2xl font-semibold tracking-tight text-[#2A1219] dark:text-[#FBF5EE]">
                  {authMode === 'signin' ? 'Sign in to StudyPilot' : 'Create your account'}
                </h2>
                <p className="text-xs text-[#664851] dark:text-[#C4AAB2]">
                  {authMode === 'signin'
                    ? 'Sign in with your college ID or Google preset profile.'
                    : 'Set up your personal B.Tech workspace saved in browser storage.'}
                </p>
              </div>
            </div>

            {/* Sign In / Sign Up Switch */}
            <div className="mt-4 grid grid-cols-2 rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE] p-1 dark:border-[#F3DDE2]/12 dark:bg-[#160D11]">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signin');
                  setError('');
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer ${
                  authMode === 'signin'
                    ? 'bg-[#FFFDF9] text-[#2A1219] shadow-xs dark:bg-[#211419] dark:text-[#FBF5EE]'
                    : 'text-[#664851] hover:text-[#2A1219] dark:text-[#C4AAB2] dark:hover:text-[#FBF5EE]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setError('');
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer ${
                  authMode === 'signup'
                    ? 'bg-[#FFFDF9] text-[#2A1219] shadow-xs dark:bg-[#211419] dark:text-[#FBF5EE]'
                    : 'text-[#664851] hover:text-[#2A1219] dark:text-[#C4AAB2] dark:hover:text-[#FBF5EE]'
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={openGoogleModal}
                className="w-full inline-flex items-center justify-center gap-3 rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE] py-2.5 px-4 text-sm font-medium text-[#2A1219] hover:border-[#7C1D35]/50 hover:bg-[#FBEFF2]/60 dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:text-[#FBF5EE] dark:hover:border-[#E06B88]/50 dark:hover:bg-[#2B1B22] sp-btn-press cursor-pointer"
              >
                <GoogleMark className="h-[18px] w-[18px] shrink-0" />
                <span>Continue with Google</span>
              </button>
            </div>

            <div className="relative my-4 flex items-center">
              <div className="flex-grow border-t border-[#7C1D35]/12 dark:border-[#F3DDE2]/12" />
              <span className="mx-3 text-[11px] font-medium uppercase tracking-wider text-[#664851]/80 dark:text-[#C4AAB2]/70">
                or with email
              </span>
              <div className="flex-grow border-t border-[#7C1D35]/12 dark:border-[#F3DDE2]/12" />
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              {authMode === 'signup' && (
                <div>
                  <label
                    htmlFor="signup-fullname"
                    className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1.5"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#664851]/70 dark:text-[#C4AAB2]/70" />
                    <input
                      id="signup-fullname"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="w-full rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE] pl-10 pr-4 py-2.5 text-sm text-[#2A1219] placeholder:text-[#664851]/45 focus:border-[#7C1D35] focus:outline-none dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:text-[#FBF5EE] dark:placeholder:text-[#C4AAB2]/45 dark:focus:border-[#E06B88] transition-colors"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="signin-email"
                  className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1.5"
                >
                  College Email ID
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#664851]/70 dark:text-[#C4AAB2]/70" />
                  <input
                    id="signin-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@college.ac.in"
                    className="w-full rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE] pl-10 pr-4 py-2.5 text-sm text-[#2A1219] placeholder:text-[#664851]/45 focus:border-[#7C1D35] focus:outline-none dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:text-[#FBF5EE] dark:placeholder:text-[#C4AAB2]/45 dark:focus:border-[#E06B88] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="signin-password"
                  className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#664851]/70 dark:text-[#C4AAB2]/70" />
                  <input
                    id="signin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE] pl-10 pr-11 py-2.5 text-sm text-[#2A1219] placeholder:text-[#664851]/45 focus:border-[#7C1D35] focus:outline-none dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:text-[#FBF5EE] dark:placeholder:text-[#C4AAB2]/45 dark:focus:border-[#E06B88] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#664851]/75 hover:text-[#2A1219] dark:text-[#C4AAB2]/75 dark:hover:text-[#FBF5EE] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-3.5 py-2 text-xs text-[#B91C1C] dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-200"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#7C1D35]/20 bg-[#2A1219] py-2.5 px-4 text-sm font-semibold text-[#FAF5EE] hover:bg-[#421B26] dark:border-[#F3DDE2]/18 dark:bg-[#FBF5EE] dark:text-[#160D11] dark:hover:bg-[#E6D4CB] disabled:opacity-65 sp-btn-press cursor-pointer shadow-xs"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{authMode === 'signup' ? 'Creating account...' : 'Signing in...'}</span>
                  </>
                ) : (
                  <>
                    <span>{authMode === 'signup' ? 'Create Account' : 'Sign In with Email'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </motion.div>
      </div>

      {/* Realistic Google Account Selector Modal */}
      <AnimatePresence>
        {googleModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => {
                if (!pendingAccountId) setGoogleModalOpen(false);
              }}
              className="fixed inset-0 bg-black/55 backdrop-blur-sm"
              aria-hidden="true"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="google-modal-title"
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-[430px] overflow-hidden rounded-3xl border border-[#7C1D35]/18 bg-[#FFFDF9] shadow-2xl dark:border-[#F3DDE2]/18 dark:bg-[#211419]"
            >
              <div className="flex items-center justify-between border-b border-[#7C1D35]/12 bg-[#FAF5EE] px-6 py-4 dark:border-[#F3DDE2]/12 dark:bg-[#160D11]">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white p-1.5 shadow-xs border border-[#E6D4CB]/60">
                    <GoogleMark className="h-full w-full" />
                  </div>
                  <span className="text-sm font-medium text-[#2A1219] dark:text-[#FBF5EE]">
                    Sign in with Google
                  </span>
                </div>
                <button
                  type="button"
                  disabled={Boolean(pendingAccountId)}
                  onClick={() => setGoogleModalOpen(false)}
                  aria-label="Close Google sign in"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#7C1D35]/12 bg-[#FFFDF9] text-[#664851] hover:border-[#7C1D35]/50 hover:text-[#2A1219] dark:border-[#F3DDE2]/12 dark:bg-[#211419] dark:text-[#C4AAB2] dark:hover:border-[#E06B88]/50 dark:hover:text-[#FBF5EE] disabled:opacity-50 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-6">
                {!useAnotherMode ? (
                  <>
                    <div className="text-center pb-5">
                      <h3
                        id="google-modal-title"
                        className="font-editorial text-xl font-semibold text-[#2A1219] dark:text-[#FBF5EE]"
                      >
                        Choose an account
                      </h3>
                      <p className="mt-1 text-xs text-[#664851] dark:text-[#C4AAB2]">
                        to continue to{' '}
                        <span className="font-semibold text-[#7C1D35] dark:text-[#E06B88]">
                          StudyPilot AI
                        </span>
                      </p>
                    </div>

                    <div className="divide-y divide-[#7C1D35]/12 rounded-2xl border border-[#7C1D35]/12 bg-[#FAF5EE] overflow-hidden dark:divide-[#F3DDE2]/12 dark:border-[#F3DDE2]/12 dark:bg-[#160D11]">
                      {GOOGLE_PRESET_ACCOUNTS.map((acct) => {
                        const isSelecting = pendingAccountId === acct.id;
                        const initial = acct.name.charAt(0).toUpperCase();
                        return (
                          <button
                            key={acct.id}
                            type="button"
                            disabled={Boolean(pendingAccountId)}
                            onClick={() => handleSelectGoogleAccount(acct)}
                            className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#FFFDF9] dark:hover:bg-[#211419] disabled:opacity-70 transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-sm font-semibold ${acct.avatarBg} ${acct.avatarText}`}
                              >
                                {initial}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-[#2A1219] group-hover:text-[#7C1D35] dark:text-[#FBF5EE] dark:group-hover:text-[#E06B88] transition-colors">
                                  {acct.name}
                                </p>
                                <p className="truncate text-xs text-[#664851] dark:text-[#C4AAB2]">
                                  {acct.email}
                                </p>
                                <p className="truncate text-[11px] text-[#664851]/80 dark:text-[#C4AAB2]/80 mt-0.5">
                                  {acct.year} · {acct.branch}
                                </p>
                              </div>
                            </div>

                            {isSelecting ? (
                              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#7C1D35] dark:text-[#E06B88]" />
                            ) : (
                              <ChevronRight className="h-4 w-4 shrink-0 text-[#664851]/50 group-hover:text-[#7C1D35] dark:text-[#C4AAB2]/50 dark:group-hover:text-[#E06B88] group-hover:translate-x-0.5 transition-all" />
                            )}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        disabled={Boolean(pendingAccountId)}
                        onClick={() => {
                          setGoogleError('');
                          setUseAnotherMode(true);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-[#FFFDF9] dark:hover:bg-[#211419] disabled:opacity-70 transition-colors cursor-pointer group"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#7C1D35]/12 bg-[#FFFDF9] text-[#664851] group-hover:border-[#7C1D35]/50 group-hover:text-[#7C1D35] dark:border-[#F3DDE2]/12 dark:bg-[#211419] dark:text-[#C4AAB2] dark:group-hover:border-[#E06B88]/50 dark:group-hover:text-[#E06B88]">
                          <UserPlus className="h-4 w-4" />
                        </div>
                        <span className="text-sm font-medium text-[#2A1219] group-hover:text-[#7C1D35] dark:text-[#FBF5EE] dark:group-hover:text-[#E06B88] transition-colors">
                          Use another account
                        </span>
                      </button>
                    </div>
                  </>
                ) : (
                  <form onSubmit={handleCustomGoogleSubmit} className="space-y-4">
                    <div className="flex items-center gap-2 pb-1">
                      <button
                        type="button"
                        disabled={Boolean(pendingAccountId)}
                        onClick={() => {
                          setUseAnotherMode(false);
                          setGoogleError('');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#7C1D35]/12 bg-[#FAF5EE] px-2.5 py-1 text-xs font-medium text-[#664851] hover:border-[#7C1D35]/50 hover:text-[#2A1219] dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:text-[#C4AAB2] dark:hover:border-[#E06B88]/50 dark:hover:text-[#FBF5EE] cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Accounts</span>
                      </button>
                      <h3
                        id="google-modal-title"
                        className="font-editorial text-lg font-semibold text-[#2A1219] dark:text-[#FBF5EE]"
                      >
                        Use another Google account
                      </h3>
                    </div>

                    <div>
                      <label
                        htmlFor="google-custom-email"
                        className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1.5"
                      >
                        Google or College Email
                      </label>
                      <input
                        id="google-custom-email"
                        type="email"
                        autoFocus
                        value={customGoogleEmail}
                        onChange={(e) => setCustomGoogleEmail(e.target.value)}
                        placeholder="you@gmail.com"
                        className="w-full rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE] px-3.5 py-2.5 text-sm text-[#2A1219] placeholder:text-[#664851]/45 focus:border-[#7C1D35] focus:outline-none dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:text-[#FBF5EE] dark:placeholder:text-[#C4AAB2]/45 dark:focus:border-[#E06B88]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="google-custom-name"
                          className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1.5"
                        >
                          Full Name
                        </label>
                        <input
                          id="google-custom-name"
                          type="text"
                          value={customGoogleName}
                          onChange={(e) => setCustomGoogleName(e.target.value)}
                          placeholder="e.g. Kabir Mehta"
                          className="w-full rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE] px-3.5 py-2.5 text-sm text-[#2A1219] placeholder:text-[#664851]/45 focus:border-[#7C1D35] focus:outline-none dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:text-[#FBF5EE] dark:placeholder:text-[#C4AAB2]/45 dark:focus:border-[#E06B88]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="google-custom-branch"
                          className="block text-xs font-medium text-[#664851] dark:text-[#C4AAB2] mb-1.5"
                        >
                          Branch
                        </label>
                        <select
                          id="google-custom-branch"
                          value={customGoogleBranch}
                          onChange={(e) => setCustomGoogleBranch(e.target.value)}
                          className="w-full rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE] px-3 py-2.5 text-sm text-[#2A1219] focus:border-[#7C1D35] focus:outline-none dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:text-[#FBF5EE] dark:focus:border-[#E06B88]"
                        >
                          <option value="B.Tech CSE">B.Tech CSE</option>
                          <option value="B.Tech ECE">B.Tech ECE</option>
                          <option value="B.Tech EE">B.Tech EE</option>
                          <option value="B.Tech ME">B.Tech ME</option>
                          <option value="B.Tech IT">B.Tech IT</option>
                        </select>
                      </div>
                    </div>

                    {googleError && (
                      <p
                        role="alert"
                        className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs text-[#B91C1C] dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-200"
                      >
                        {googleError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={Boolean(pendingAccountId)}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#7C1D35] py-2.5 px-4 text-sm font-semibold text-white hover:bg-[#641529] dark:bg-[#E06B88] dark:text-[#160D11] dark:hover:bg-[#EA849D] disabled:opacity-70 sp-btn-press cursor-pointer"
                    >
                      {pendingAccountId === 'custom-google' ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Signing in...</span>
                        </>
                      ) : (
                        <>
                          <span>Continue</span>
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </form>
                )}

                <p className="mt-5 text-[11px] leading-relaxed text-[#664851] dark:text-[#C4AAB2] text-center">
                  Demo sign-in uses your local starter B.Tech workspace stored in browser storage.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
