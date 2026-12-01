import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  UserPlus,
  Users,
} from 'lucide-react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { ThemeMode, UserAccount } from '../types/gramconnect';
import { auth, isFirebaseConfigured } from '../firebase';
import { GramConnectLogoMark } from './Header';
import {
  AUTHORIZED_OWNER_ADMIN_EMAIL,
  isValidEmailAddress,
  validateStrongPassword,
} from '../services/adminAccountService';

interface AdminAuthViewProps {
  initialTab?: 'login' | 'register';
  currentUser: UserAccount | null;
  users: UserAccount[];
  onAdminLogin: (
    email: string,
    password: string,
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onAdminGoogleLogin?: () => Promise<{ ok: boolean; error?: string }>;
  onAdminRegister: (payload: {
    name: string;
    mobile: string;
    ward: string;
    email: string;
    password: string;
    registrationCode: string;
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onGoHome: () => void;
  theme?: ThemeMode;
  onToggleTheme?: () => void;
}

const ADMIN_AUTH_INPUT_CLASS =
  'mt-1.5 min-h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-base text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] transition-colors focus:border-[#0284C7] focus:bg-white sm:text-sm dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#38BDF8] dark:focus:bg-[#1C2B42]';

export const AdminAuthView: React.FC<AdminAuthViewProps> = ({
  initialTab = 'login',
  currentUser,
  users,
  onAdminLogin,
  onAdminGoogleLogin,
  onAdminRegister,
  onGoHome,
  theme,
  onToggleTheme,
}) => {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>(initialTab);

  // Admin Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(false);

  // Admin Registration form state
  const [regName, setRegName] = useState('');
  const [regMobile, setRegMobile] = useState('');
  const [regWard, setRegWard] = useState('Gram Panchayat HQ');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regCode, setRegCode] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');

  useEffect(() => {
    setActiveTab(initialTab);
    setErrorMsg('');
    setNoticeMsg('');
  }, [initialTab]);

  useEffect(() => {
    try {
      const remembered = window.localStorage.getItem('gramconnect_admin_remember_email');
      if (remembered) {
        setLoginEmail(remembered);
        setRememberEmail(true);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const primaryLocalAdmin = users.find(
    (u) => u.role === 'admin' && !u.accessRevoked && u.isActive !== false && Boolean(u.password),
  );

  const passwordStrength = useMemo(() => validateStrongPassword(regPassword), [regPassword]);
  const isOwnerEmailEntered =
    regEmail.trim().toLowerCase() === AUTHORIZED_OWNER_ADMIN_EMAIL;

  const switchTab = (tab: 'login' | 'register') => {
    setActiveTab(tab);
    setErrorMsg('');
    setNoticeMsg('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setNoticeMsg('');
    const normalized = loginEmail.trim().toLowerCase();
    if (!isValidEmailAddress(normalized)) {
      setErrorMsg('Please enter a valid registered administrator email address.');
      return;
    }
    setBusy(true);
    try {
      const res = await onAdminLogin(normalized, loginPassword);
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Invalid administrator email or password.');
        return;
      }
      try {
        if (rememberEmail) {
          window.localStorage.setItem('gramconnect_admin_remember_email', normalized);
        } else {
          window.localStorage.removeItem('gramconnect_admin_remember_email');
        }
      } catch {
        // Ignore storage restrictions
      }
      setLoginPassword('');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!onAdminGoogleLogin) return;
    setErrorMsg('');
    setNoticeMsg('');
    setBusy(true);
    try {
      const res = await onAdminGoogleLogin();
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Google sign-in failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    const email = loginEmail.trim().toLowerCase();
    setErrorMsg('');
    setNoticeMsg('');
    if (!isValidEmailAddress(email)) {
      setErrorMsg('Enter your registered admin email above first, then click Forgot Password.');
      return;
    }
    if (isFirebaseConfigured && auth) {
      setBusy(true);
      try {
        await sendPasswordResetEmail(auth, email);
        setNoticeMsg(`Password reset email sent to ${email} via Firebase Authentication.`);
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Unable to send password reset email. Check the email address.',
        );
      } finally {
        setBusy(false);
      }
      return;
    }
    setNoticeMsg(
      `Password reset instructions prepared for ${email}. Connect Firebase Auth to send live reset emails.`,
    );
  };

  const handleFillPrimaryAdmin = () => {
    setActiveTab('login');
    setErrorMsg('');
    setNoticeMsg('');
    if (primaryLocalAdmin) {
      setLoginEmail(primaryLocalAdmin.email);
      setLoginPassword(primaryLocalAdmin.password);
    } else {
      setLoginEmail('admin@gramconnect.in');
      setLoginPassword('Admin@123');
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setNoticeMsg('');

    const trimmedName = regName.trim();
    const cleanedMobile = regMobile.replace(/\D/g, '');
    const normalizedEmail = regEmail.trim().toLowerCase();

    if (trimmedName.length < 3) {
      setErrorMsg('Please enter the administrator full name (at least 3 characters).');
      return;
    }
    if (!/^[0-9]{10}$/.test(cleanedMobile)) {
      setErrorMsg('Please enter a valid 10-digit official mobile number.');
      return;
    }
    if (!isValidEmailAddress(normalizedEmail)) {
      setErrorMsg('Please enter a valid official email address.');
      return;
    }
    if (!passwordStrength.valid) {
      setErrorMsg(`Password must include: ${passwordStrength.errors.join(', ')}.`);
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Passwords do not match. Please confirm your password.');
      return;
    }
    if (!isOwnerEmailEntered && !regCode.trim()) {
      setErrorMsg(
        'An Admin Registration Code issued by the Super Admin is required to create an administrator account.',
      );
      return;
    }

    setBusy(true);
    try {
      const res = await onAdminRegister({
        name: trimmedName,
        mobile: cleanedMobile,
        ward: regWard.trim() || 'Gram Panchayat HQ',
        email: normalizedEmail,
        password: regPassword,
        registrationCode: regCode.trim(),
      });

      if (!res.ok) {
        setErrorMsg(res.error ?? 'Unable to complete administrator registration.');
        return;
      }

      setLoginEmail(normalizedEmail);
      setLoginPassword('');
      setRegName('');
      setRegMobile('');
      setRegWard('Gram Panchayat HQ');
      setRegEmail('');
      setRegPassword('');
      setRegConfirmPassword('');
      setRegCode('');
      setActiveTab('login');
      setNoticeMsg(
        res.message ??
          'Administrator account registered successfully. Sign in below to access the Admin Dashboard.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-enter min-h-screen bg-[#F4F7FB] dark:bg-[#080F1C]">
      {!currentUser && (
        <header className="sticky top-0 z-30 border-b border-[#D8E2EE] bg-white/95 backdrop-blur-md dark:border-[#1C2E4A] dark:bg-[#080F1C]/95">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <Link to="/login" className="flex items-center gap-2.5">
              <GramConnectLogoMark className="h-8 w-8" />
              <span className="font-display text-xl font-bold tracking-tight text-[#0B172A] dark:text-[#F8FAFC]">
                Gram<span className="text-[#0E9F6E] dark:text-[#19C37D]">Connect</span>
              </span>
            </Link>

            <div className="flex items-center gap-2.5">
              {onToggleTheme && theme && (
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8E2EE] bg-[#F4F7FB] text-[#334155] transition-colors hover:border-[#0E9F6E] dark:border-[#223654] dark:bg-[#101B2D] dark:text-[#A7B3C5] cursor-pointer"
                >
                  {theme === 'dark' ? (
                    <Sun className="h-4 w-4 text-[#FBBF24]" />
                  ) : (
                    <Moon className="h-4 w-4 text-[#0284C7]" />
                  )}
                </button>
              )}
              <Link
                to="/login"
                className="inline-flex min-h-9 items-center justify-center rounded-lg border border-[#CBD8E6] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0E9F6E] hover:border-[#0E9F6E] dark:border-[#263C5E] dark:bg-[#101B2D] dark:text-[#19C37D] whitespace-nowrap"
              >
                Villager Login
              </Link>
            </div>
          </div>
        </header>
      )}

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[#0284C7] transition-colors hover:underline dark:text-[#38BDF8] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          {currentUser ? 'Back to GramConnect Home' : 'Back to Welcome & Villager Login'}
        </button>

        <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Primary Administrator Portal Card */}
          <div className="rounded-2xl border border-[#CBD8E6] bg-white p-6 shadow-sm sm:p-8 lg:col-span-7 dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#0284C7]/30 bg-[#F0F9FF] text-[#0284C7] dark:border-[#38BDF8]/30 dark:bg-[#0D1E34] dark:text-[#38BDF8]">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#0B172A] sm:text-3xl dark:text-[#F8FAFC]">
                  Gram Panchayat Administrator Portal
                </h1>
                <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                  Dedicated login and authorized registration for Gram Panchayat officials only.
                </p>
              </div>
            </div>

            {currentUser && currentUser.role !== 'admin' && (
              <div className="mt-5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-200">
                Currently signed in as Villager <strong>{currentUser.name}</strong>. Villager
                accounts cannot open the Admin Dashboard — sign in below with an authorized
                Administrator account.
              </div>
            )}

            {/* Segmented Admin Login / Admin Registration Tabs */}
            <div className="mt-6 grid grid-cols-2 gap-1 rounded-lg bg-[#EBF1F8] p-1 dark:bg-[#0D1727]">
              <button
                type="button"
                onClick={() => switchTab('login')}
                className={`min-h-10 rounded-md px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'login'
                    ? 'bg-white text-[#0284C7] shadow-xs dark:bg-[#152238] dark:text-[#38BDF8]'
                    : 'text-[#475569] hover:text-[#0B172A] dark:text-[#A7B3C5] dark:hover:text-[#F8FAFC]'
                }`}
              >
                Admin Login
              </button>
              <button
                type="button"
                onClick={() => switchTab('register')}
                className={`min-h-10 rounded-md px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'register'
                    ? 'bg-white text-[#0284C7] shadow-xs dark:bg-[#152238] dark:text-[#38BDF8]'
                    : 'text-[#475569] hover:text-[#0B172A] dark:text-[#A7B3C5] dark:hover:text-[#F8FAFC]'
                }`}
              >
                Admin Registration
              </button>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300"
              >
                {errorMsg}
              </div>
            )}

            {noticeMsg && (
              <div
                role="status"
                className="mt-5 rounded-lg border border-[#0E9F6E]/35 bg-[#ECFDF5] px-4 py-3 text-sm font-medium text-[#065F46] dark:border-[#19C37D]/35 dark:bg-[#0C2621] dark:text-[#19C37D]"
              >
                {noticeMsg}
              </div>
            )}

            {activeTab === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="admin-portal-email"
                    className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Registered Admin Email
                  </label>
                  <input
                    id="admin-portal-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="admin@gramconnect.in"
                    className={ADMIN_AUTH_INPUT_CLASS}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="admin-portal-password"
                      className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleForgotPassword}
                      className="text-xs font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8] cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="admin-portal-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter administrator password"
                      className={`${ADMIN_AUTH_INPUT_CLASS} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((prev) => !prev)}
                      aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-[55%] right-2.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#475569] transition-colors hover:text-[#0B172A] dark:text-[#AAB6C8] dark:hover:text-white cursor-pointer"
                    >
                      {showLoginPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#475569] dark:text-[#A7B3C5] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberEmail}
                    onChange={(e) => setRememberEmail(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#0284C7]"
                  />
                  Remember registered admin email on this device
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#0369A1] disabled:opacity-60 dark:bg-[#38BDF8] dark:text-[#04121F] dark:hover:bg-[#0EA5E9] cursor-pointer"
                >
                  {busy ? 'Verifying Administrator...' : 'Sign In to Admin Dashboard'}
                </button>

                {isFirebaseConfigured && onAdminGoogleLogin && (
                  <>
                    <div className="relative py-1">
                      <div className="absolute inset-0 flex items-center" aria-hidden="true">
                        <div className="w-full border-t border-[#E2E8F0] dark:border-[#243958]" />
                      </div>
                      <div className="relative flex justify-center text-[11px]">
                        <span className="bg-white px-2.5 text-[#64748B] dark:bg-[#152238] dark:text-[#94A3B8]">
                          or sign in with authorized Google account
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleGoogleSignIn}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0B172A] transition-colors hover:border-[#0284C7] hover:bg-[#F8FAFC] disabled:opacity-60 dark:border-[#334B6E] dark:bg-[#172235] dark:text-[#F8FAFC] dark:hover:border-[#38BDF8] dark:hover:bg-[#1C2B42] cursor-pointer"
                    >
                      <ShieldCheck className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                      Sign in with Google (Authorized Admin)
                    </button>
                  </>
                )}
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="admin-reg-name"
                    className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Official Full Name
                  </label>
                  <input
                    id="admin-reg-name"
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="e.g. Anitha Kulkarni"
                    className={ADMIN_AUTH_INPUT_CLASS}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="admin-reg-mobile"
                      className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Official Mobile Number
                    </label>
                    <input
                      id="admin-reg-mobile"
                      type="tel"
                      required
                      maxLength={10}
                      value={regMobile}
                      onChange={(e) => setRegMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="9845099887"
                      className={`${ADMIN_AUTH_INPUT_CLASS} font-mono`}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="admin-reg-ward"
                      className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Panchayat Office / Ward
                    </label>
                    <input
                      id="admin-reg-ward"
                      type="text"
                      required
                      value={regWard}
                      onChange={(e) => setRegWard(e.target.value)}
                      placeholder="Gram Panchayat HQ"
                      className={ADMIN_AUTH_INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-reg-email"
                    className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Official Admin Email Address
                  </label>
                  <input
                    id="admin-reg-email"
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="official.admin@gramconnect.in"
                    className={ADMIN_AUTH_INPUT_CLASS}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="admin-reg-password"
                      className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="admin-reg-password"
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Create strong password"
                        className={`${ADMIN_AUTH_INPUT_CLASS} pr-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((prev) => !prev)}
                        aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                        className="absolute top-[55%] right-2.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#475569] transition-colors hover:text-[#0B172A] dark:text-[#AAB6C8] dark:hover:text-white cursor-pointer"
                      >
                        {showRegPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="admin-reg-confirm"
                      className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="admin-reg-confirm"
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className={ADMIN_AUTH_INPUT_CLASS}
                    />
                  </div>
                </div>

                {/* Live Password Strength Checklist */}
                {regPassword.length > 0 && (
                  <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-[11px] sm:grid-cols-3 dark:border-[#243958] dark:bg-[#101B2D]">
                    {[
                      { ok: passwordStrength.checks.minLength, label: '8+ characters' },
                      { ok: passwordStrength.checks.hasUpper, label: 'Uppercase (A-Z)' },
                      { ok: passwordStrength.checks.hasLower, label: 'Lowercase (a-z)' },
                      { ok: passwordStrength.checks.hasDigit, label: 'Number (0-9)' },
                      { ok: passwordStrength.checks.hasSymbol, label: 'Symbol (!@#$)' },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className={`flex items-center gap-1 font-medium ${
                          item.ok
                            ? 'text-[#0E9F6E] dark:text-[#19C37D]'
                            : 'text-[#64748B] dark:text-[#8A9BB2]'
                        }`}
                      >
                        <Check className="h-3 w-3 shrink-0" />
                        <span>{item.label}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="admin-reg-code"
                    className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Admin Registration Code{' '}
                    {isOwnerEmailEntered && (
                      <span className="text-xs font-normal text-[#0E9F6E] dark:text-[#19C37D]">
                        (Optional for authorized owner email)
                      </span>
                    )}
                  </label>
                  <input
                    id="admin-reg-code"
                    type="text"
                    required={!isOwnerEmailEntered}
                    value={regCode}
                    onChange={(e) => setRegCode(e.target.value.toUpperCase())}
                    placeholder="GC-ADM-XXXX-XXXX"
                    className={`${ADMIN_AUTH_INPUT_CLASS} font-mono uppercase`}
                  />
                  <p className="mt-1.5 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                    Public visitors cannot self-register as administrators. Obtain a one-time
                    registration code from the Developer / Super Admin inside{' '}
                    <span className="font-medium text-[#334155] dark:text-[#CBD5E1]">
                      Admin Dashboard → Account Settings
                    </span>
                    .
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#0369A1] disabled:opacity-60 dark:bg-[#38BDF8] dark:text-[#04121F] dark:hover:bg-[#0EA5E9] cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  {busy ? 'Registering Administrator...' : 'Register Administrator Account'}
                </button>
              </form>
            )}
          </div>

          {/* Side Guidance Panel (Strictly Admin-Focused + Link Back to Villager Portal) */}
          <aside className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-[#CBD8E6] bg-white p-6 shadow-xs dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                <KeyRound className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                Authorized Gram Panchayat Admin
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                Use the registered Gram Panchayat Super Admin account to manage complaints, verify
                Clean &amp; Earn waste reports, and generate one-time registration codes for new
                Panchayat officials.
              </p>

              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#D8E2EE] bg-[#F8FAFC] px-3.5 py-3 dark:border-[#243958] dark:bg-[#101B2D]">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                    <ShieldCheck className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                    Gram Panchayat Admin
                  </div>
                  <div className="mt-0.5 truncate font-mono text-xs text-[#475569] dark:text-[#AAB6C8]">
                    {primaryLocalAdmin?.email ?? 'admin@gramconnect.in'}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleFillPrimaryAdmin}
                  className="min-h-9 shrink-0 rounded-lg border border-[#0284C7]/35 bg-[#F0F9FF] px-3 py-1.5 text-xs font-semibold text-[#0284C7] hover:bg-[#E0F2FE] disabled:opacity-60 dark:border-[#38BDF8]/35 dark:bg-[#152238] dark:text-[#38BDF8] dark:hover:bg-[#1C2B42] whitespace-nowrap cursor-pointer"
                >
                  Use Admin
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-[#D8E2EE] bg-white p-6 shadow-xs dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                <Users className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
                Are you a Village Resident?
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                Villager accounts have their own separate Login and Registration pages for reporting
                civic issues, tracking complaints, and claiming Clean &amp; Earn rewards.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Link
                  to="/login"
                  className="inline-flex min-h-9 items-center justify-center rounded-lg bg-[#0E9F6E] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F]"
                >
                  Villager Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex min-h-9 items-center justify-center rounded-lg border border-[#CBD8E6] bg-white px-4 py-1.5 text-xs font-semibold text-[#0B172A] hover:border-[#0E9F6E] hover:text-[#0E9F6E] dark:border-[#263C5E] dark:bg-[#101B2D] dark:text-[#F8FAFC] dark:hover:border-[#19C37D] dark:hover:text-[#19C37D]"
                >
                  Villager Registration
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
