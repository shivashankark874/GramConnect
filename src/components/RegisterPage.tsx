import React, { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Moon,
  Shield,
  Sun,
  UserPlus,
} from 'lucide-react';
import { ThemeMode } from '../types/gramconnect';
import { GramConnectLogoMark } from './Header';
import { isValidEmailAddress, validateStrongPassword } from '../services/adminAccountService';

interface RegisterPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onRegisterVillager: (payload: {
    fullName: string;
    email: string;
    mobile: string;
    villageName: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
}

const INPUT_CLASS =
  'mt-1.5 min-h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-base text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] transition-colors focus:border-[#0E9F6E] focus:bg-white sm:text-sm dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]';

export const RegisterPage: React.FC<RegisterPageProps> = ({
  theme,
  onToggleTheme,
  onRegisterVillager,
}) => {
  const location = useLocation();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [villageName, setVillageName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const passwordStrength = useMemo(() => validateStrongPassword(password), [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const trimmedName = fullName.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const cleanedMobile = mobile.replace(/\D/g, '');
    const trimmedVillage = villageName.trim();

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!isValidEmailAddress(normalizedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (cleanedMobile.length > 0 && !/^[0-9]{10}$/.test(cleanedMobile)) {
      setErrorMsg('Mobile number must be 10 digits (or leave it blank if optional).');
      return;
    }
    if (trimmedVillage.length < 2) {
      setErrorMsg('Please enter your village name.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please confirm your password.');
      return;
    }
    if (!agreedToTerms) {
      setErrorMsg('Please agree to the Terms and Privacy Policy before creating an account.');
      return;
    }

    setBusy(true);
    try {
      const res = await onRegisterVillager({
        fullName: trimmedName,
        email: normalizedEmail,
        mobile: cleanedMobile,
        villageName: trimmedVillage,
        password,
      });

      if (!res.ok) {
        setErrorMsg(res.error ?? 'Unable to create your account. Please try again.');
        return;
      }

      setSuccessMsg(
        res.message ?? 'Registration successful! Redirecting you to your GramConnect dashboard...',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-enter min-h-screen bg-[#F4F7FB] text-[#0B172A] transition-colors dark:bg-[#080F1C] dark:text-[#F8FAFC]">
      {/* Clean Minimal Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#D8E2EE] bg-white/95 backdrop-blur-md dark:border-[#1C2E4A] dark:bg-[#080F1C]/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/login" className="flex items-center gap-2.5">
            <GramConnectLogoMark className="h-8 w-8" />
            <span className="font-display text-xl font-bold tracking-tight text-[#0B172A] dark:text-[#F8FAFC]">
              Gram<span className="text-[#0E9F6E] dark:text-[#19C37D]">Connect</span>
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8E2EE] bg-[#F4F7FB] text-[#334155] transition-colors hover:border-[#0E9F6E] dark:border-[#223654] dark:bg-[#101B2D] dark:text-[#A7B3C5] dark:hover:border-[#38BDF8] cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-[#FBBF24]" />
              ) : (
                <Moon className="h-4 w-4 text-[#0284C7]" />
              )}
            </button>

            <Link
              to="/login"
              className="inline-flex min-h-9 items-center justify-center rounded-lg border border-[#CBD8E6] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B172A] transition-colors hover:border-[#0E9F6E] hover:text-[#0E9F6E] dark:border-[#263C5E] dark:bg-[#101B2D] dark:text-[#F8FAFC] dark:hover:border-[#19C37D] dark:hover:text-[#19C37D] whitespace-nowrap"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <Link
          to="/login"
          className="inline-flex min-h-9 items-center gap-2 text-sm font-semibold text-[#0E9F6E] hover:underline dark:text-[#19C37D]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Welcome &amp; Login
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Registration Form Card */}
          <div className="rounded-2xl border border-[#CBD8E6] bg-white p-6 shadow-md sm:p-8 lg:col-span-7 dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#0E9F6E]/30 bg-[#ECFDF5] text-[#0E9F6E] dark:border-[#19C37D]/30 dark:bg-[#0C2621] dark:text-[#19C37D]">
                <UserPlus className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#0B172A] sm:text-3xl dark:text-[#F8FAFC]">
                  Create Your GramConnect Account
                </h1>
                <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                  Register once to access village complaints, Clean &amp; Earn rewards, schemes,
                  and Gram Panchayat updates.
                </p>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300"
              >
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="mt-5 flex items-center gap-2 rounded-lg border border-[#0E9F6E]/35 bg-[#ECFDF5] px-4 py-3 text-sm font-medium text-[#065F46] dark:border-[#19C37D]/40 dark:bg-[#0C2621] dark:text-[#19C37D]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="register-fullname"
                  className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                >
                  Full Name
                </label>
                <input
                  id="register-fullname"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="register-email"
                  className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                >
                  Email Address
                </label>
                <input
                  id="register-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@village.in"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="register-mobile"
                    className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Mobile Number{' '}
                    <span className="text-xs font-normal text-[#64748B] dark:text-[#94A3B8]">
                      (Optional)
                    </span>
                  </label>
                  <input
                    id="register-mobile"
                    type="tel"
                    maxLength={10}
                    autoComplete="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9845012345"
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="register-village"
                    className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Village Name
                  </label>
                  <input
                    id="register-village"
                    type="text"
                    required
                    value={villageName}
                    onChange={(e) => setVillageName(e.target.value)}
                    placeholder="e.g. Shivapura Gram Panchayat"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="register-password"
                    className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="register-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className={`${INPUT_CLASS} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-[55%] right-2.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#475569] transition-colors hover:text-[#0B172A] dark:text-[#AAB6C8] dark:hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="register-confirm-password"
                    className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="register-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              {password.length > 0 && (
                <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-[11px] sm:grid-cols-3 dark:border-[#243958] dark:bg-[#101B2D]">
                  {[
                    { ok: passwordStrength.checks.minLength, label: '8+ characters' },
                    { ok: passwordStrength.checks.hasUpper, label: 'Uppercase (A-Z)' },
                    { ok: passwordStrength.checks.hasLower, label: 'Lowercase (a-z)' },
                    { ok: passwordStrength.checks.hasDigit, label: 'Number (0-9)' },
                    {
                      ok: password.length > 0 && password === confirmPassword,
                      label: 'Passwords match',
                    },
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

              <label className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs leading-relaxed text-[#334155] dark:border-[#243958] dark:bg-[#101B2D] dark:text-[#CBD5E1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#0E9F6E]"
                />
                <span>
                  I agree to the{' '}
                  <strong className="text-[#0B172A] dark:text-[#F8FAFC]">
                    GramConnect Terms of Service and Privacy Policy
                  </strong>
                  , and confirm that I am registering as a village resident.
                </span>
              </label>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0E9F6E] px-5 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#0B875D] disabled:opacity-60 dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] dark:shadow-[0_0_24px_-6px_rgba(25,195,125,0.5)] cursor-pointer"
              >
                <UserPlus className="h-4 w-4" />
                {busy ? 'Creating Your Account...' : 'Create Account'}
              </button>
            </form>

            <div className="mt-6 border-t border-[#E5EDF5] pt-5 text-center dark:border-[#1E3250]">
              <p className="text-sm text-[#475569] dark:text-[#A7B3C5]">
                Already have an account?{' '}
                <Link
                  to="/login"
                  state={location.state}
                  className="font-semibold text-[#0E9F6E] hover:underline dark:text-[#19C37D]"
                >
                  Login to GramConnect
                </Link>
              </p>
            </div>
          </div>

          {/* Right Context Column with Realistic Village Photo */}
          <aside className="space-y-6 lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#CBD8E6] bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none">
              <img
                src="/assets/village-rural-life.jpg"
                alt="Authentic view of Indian village community and surroundings"
                className="h-44 w-full object-cover"
              />
              <div className="p-6">
                <h2 className="font-display text-lg font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  One Account for Every Village Service
                </h2>
                <ul className="mt-3 space-y-2.5 text-sm text-[#475569] dark:text-[#A7B3C5]">
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0E9F6E] dark:text-[#19C37D]" />
                    <span>Stay signed in securely across visits with Firebase Authentication</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0E9F6E] dark:text-[#19C37D]" />
                    <span>Track every complaint and Clean &amp; Earn reward under your profile</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0E9F6E] dark:text-[#19C37D]" />
                    <span>Your password is encrypted by Firebase and never stored in Firestore</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="rounded-2xl border border-[#CBD8E6] bg-[#F0F9FF]/70 p-5 dark:border-[#1E3250] dark:bg-[#101B2D]">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                <Shield className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                Separate Administrator Access
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                Public visitors register with the Villager role only. Gram Panchayat Administrators
                use a separate protected portal.
              </p>
              <Link
                to="/admin/login"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8]"
              >
                Go to Admin Login →
              </Link>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
