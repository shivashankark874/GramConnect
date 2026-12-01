import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { UserAccount } from '../types/gramconnect';
import { TranslationDictionary } from '../data/translations';

interface AuthViewProps {
  t: TranslationDictionary;
  initialTab?: 'login' | 'register';
  users: UserAccount[];
  onLoginSuccess: (user: UserAccount) => void;
  onRegisterUser: (payload: {
    name: string;
    mobile: string;
    email: string;
    password: string;
    ward: string;
  }) => { ok: boolean; error?: string };
  onBackHome: () => void;
}

const AUTH_INPUT_CLASS =
  'mt-1.5 min-h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-base text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] transition-colors focus:border-[#0E9F6E] focus:bg-white sm:text-sm dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]';

export const AuthView: React.FC<AuthViewProps> = ({
  t,
  initialTab = 'login',
  users,
  onLoginSuccess,
  onRegisterUser,
  onBackHome,
}) => {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>(initialTab);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [regName, setRegName] = useState('');
  const [regMobile, setRegMobile] = useState('');
  const [regWard, setRegWard] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
    showAdminPortalLink?: boolean;
  } | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
    setFeedback(null);
  }, [initialTab]);

  const primaryVillager = users.find(
    (u) => u.role === 'villager' && !u.accessRevoked && u.isActive !== false && Boolean(u.password),
  );

  const switchTab = (tab: 'login' | 'register') => {
    setActiveTab(tab);
    setFeedback(null);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const email = loginEmail.trim().toLowerCase();
    setFeedback(null);

    const matchedByEmail = users.find((u) => u.email.toLowerCase() === email);

    // Strictly separate Administrator accounts from Villager Login
    if (matchedByEmail?.role === 'admin') {
      setFeedback({
        type: 'error',
        text: 'This email belongs to a Gram Panchayat Administrator account. Please sign in through the separate Administrator Login portal.',
        showAdminPortalLink: true,
      });
      return;
    }

    if (matchedByEmail?.accessRevoked || matchedByEmail?.isActive === false) {
      setFeedback({
        type: 'error',
        text: 'This resident account is currently deactivated. Please contact the Gram Panchayat office.',
      });
      return;
    }

    const matchedVillager = users.find(
      (u) =>
        u.role !== 'admin' &&
        u.email.toLowerCase() === email &&
        u.password === loginPassword,
    );

    if (!matchedVillager) {
      setFeedback({ type: 'error', text: t.auth.errInvalidLogin });
      return;
    }

    setFeedback(null);
    onLoginSuccess(matchedVillager);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedMobile = regMobile.replace(/\D/g, '');
    if (!/^[0-9]{10}$/.test(cleanedMobile)) {
      setFeedback({ type: 'error', text: t.auth.errMobileInvalid });
      return;
    }
    if (regPassword.length < 8) {
      setFeedback({ type: 'error', text: t.auth.errPasswordShort });
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setFeedback({ type: 'error', text: t.auth.errPasswordMismatch });
      return;
    }

    if (!regWard.trim()) {
      setFeedback({ type: 'error', text: 'Please enter your area or locality name.' });
      return;
    }

    const result = onRegisterUser({
      name: regName.trim(),
      mobile: cleanedMobile,
      email: regEmail.trim().toLowerCase(),
      password: regPassword,
      ward: regWard.trim(),
    });

    if (!result.ok) {
      setFeedback({
        type: 'error',
        text: result.error === 'EMAIL_EXISTS' ? t.auth.errEmailExists : t.auth.errInvalidLogin,
      });
      return;
    }

    setLoginEmail(regEmail.trim().toLowerCase());
    setLoginPassword('');
    setRegName('');
    setRegMobile('');
    setRegWard('');
    setRegEmail('');
    setRegPassword('');
    setRegConfirmPassword('');
    setActiveTab('login');
    setFeedback({ type: 'success', text: t.auth.msgRegSuccess });
  };

  const fillVillagerDemo = () => {
    setActiveTab('login');
    setFeedback(null);
    const villagerEmail = primaryVillager?.email ?? 'lakshmi.devi@gramconnect.in';
    const villagerPass = primaryVillager?.password || 'Village@123';
    setLoginEmail(villagerEmail);
    setLoginPassword(villagerPass);
    if (primaryVillager) {
      onLoginSuccess(primaryVillager);
    }
  };

  return (
    <div className="page-enter min-h-[calc(100vh-4rem)] bg-[#F4F7FB] px-4 py-10 sm:px-6 lg:px-8 dark:bg-[#080F1C]">
      <div className="mx-auto max-w-5xl">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[#0E9F6E] transition-colors hover:underline dark:text-[#19C37D] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.nav.backToHome}
        </button>

        <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Primary Villager Auth Card */}
          <div className="rounded-2xl border border-[#D8E2EE] bg-white p-6 shadow-xs sm:p-8 lg:col-span-7 dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#0E9F6E]/30 bg-[#ECFDF5] text-[#0E9F6E] dark:border-[#19C37D]/30 dark:bg-[#0C2621] dark:text-[#19C37D]">
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#0B172A] sm:text-3xl dark:text-[#F8FAFC]">
                  Villager Login &amp; Registration
                </h1>
                <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                  Citizen portal for village residents to file complaints, track status, and earn
                  Clean &amp; Earn rewards.
                </p>
              </div>
            </div>

            {/* Segmented Villager Login / Registration Tabs */}
            <div className="mt-6 grid grid-cols-2 gap-1 rounded-lg bg-[#EBF1F8] p-1 dark:bg-[#0D1727]">
              <button
                type="button"
                onClick={() => switchTab('login')}
                className={`min-h-10 rounded-md px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'login'
                    ? 'bg-white text-[#0E9F6E] shadow-xs dark:bg-[#152238] dark:text-[#19C37D]'
                    : 'text-[#475569] hover:text-[#0B172A] dark:text-[#A7B3C5] dark:hover:text-[#F8FAFC]'
                }`}
              >
                Villager Login
              </button>
              <button
                type="button"
                onClick={() => switchTab('register')}
                className={`min-h-10 rounded-md px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'register'
                    ? 'bg-white text-[#0E9F6E] shadow-xs dark:bg-[#152238] dark:text-[#19C37D]'
                    : 'text-[#475569] hover:text-[#0B172A] dark:text-[#A7B3C5] dark:hover:text-[#F8FAFC]'
                }`}
              >
                Villager Registration
              </button>
            </div>

            {feedback && (
              <div
                role="alert"
                className={`mt-5 rounded-lg border px-4 py-3 text-sm font-medium ${
                  feedback.type === 'success'
                    ? 'border-[#0E9F6E]/35 bg-[#ECFDF5] text-[#065F46] dark:border-[#19C37D]/40 dark:bg-[#0C2621] dark:text-[#19C37D]'
                    : 'border-red-300 bg-red-50 text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300'
                }`}
              >
                <p>{feedback.text}</p>
                {feedback.showAdminPortalLink && (
                  <Link
                    to="/admin/login"
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] underline dark:text-[#38BDF8]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Go to Administrator Login Portal
                  </Link>
                )}
              </div>
            )}

            {activeTab === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="loginEmail"
                    className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Villager Email Address
                  </label>
                  <input
                    id="loginEmail"
                    type="email"
                    required
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder={t.auth.emailPlaceholder}
                    className={AUTH_INPUT_CLASS}
                  />
                </div>

                <div>
                  <label
                    htmlFor="loginPassword"
                    className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="loginPassword"
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder={t.auth.passwordPlaceholder}
                      className={`${AUTH_INPUT_CLASS} pr-11`}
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

                <button
                  type="submit"
                  className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-[#0E9F6E] px-5 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] dark:shadow-[0_0_24px_-6px_rgba(25,195,125,0.5)] cursor-pointer"
                >
                  Sign In as Villager
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="regName"
                    className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    {t.auth.fullNamePlaceholder}
                  </label>
                  <input
                    id="regName"
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder={t.auth.fullNamePlaceholder}
                    className={AUTH_INPUT_CLASS}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="regMobile"
                      className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      {t.auth.mobilePlaceholder}
                    </label>
                    <input
                      id="regMobile"
                      type="tel"
                      required
                      pattern="[0-9]{10}"
                      maxLength={10}
                      value={regMobile}
                      onChange={(e) => setRegMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="9845012345"
                      className={`${AUTH_INPUT_CLASS} font-mono`}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="regWard"
                      className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      {t.modals.areaName}
                    </label>
                    <input
                      id="regWard"
                      type="text"
                      required
                      value={regWard}
                      onChange={(e) => setRegWard(e.target.value)}
                      placeholder={t.modals.areaPlaceholder}
                      className={AUTH_INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="regEmail"
                    className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Email Address
                  </label>
                  <input
                    id="regEmail"
                    type="email"
                    required
                    autoComplete="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder={t.auth.emailPlaceholder}
                    className={AUTH_INPUT_CLASS}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="regPassword"
                      className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="regPassword"
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder={t.auth.createPasswordPlaceholder}
                        className={`${AUTH_INPUT_CLASS} pr-11`}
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
                      htmlFor="regConfirmPassword"
                      className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="regConfirmPassword"
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder={t.auth.confirmPasswordPlaceholder}
                      className={AUTH_INPUT_CLASS}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0E9F6E] px-5 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  Create Villager Account
                </button>
              </form>
            )}
          </div>

          {/* Side Guidance Panel (Villager Quick Access + Separate Administrator Portal Link) */}
          <aside className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-[#D8E2EE] bg-white p-6 shadow-xs dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                <KeyRound className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
                Registered Villager Quick Access
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                Try the Villager Dashboard immediately with a registered village resident account or
                register your own household above.
              </p>

              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#D8E2EE] bg-[#F8FAFC] px-3.5 py-3 dark:border-[#243958] dark:bg-[#101B2D]">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                    <UserCheck className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
                    Registered Villager
                  </div>
                  <div className="mt-0.5 truncate font-mono text-xs text-[#475569] dark:text-[#AAB6C8]">
                    {primaryVillager?.email ?? 'lakshmi.devi@gramconnect.in'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={fillVillagerDemo}
                  className="min-h-9 shrink-0 rounded-lg border border-[#0E9F6E]/35 bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#0E9F6E] hover:bg-[#D1FAE5] dark:border-[#19C37D]/35 dark:bg-[#0C2621] dark:text-[#19C37D] dark:hover:bg-[#12352E] whitespace-nowrap cursor-pointer"
                >
                  {t.auth.useVillagerDemo}
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-[#CBD8E6] bg-[#F0F9FF]/70 p-6 dark:border-[#1E3250] dark:bg-[#101B2D]">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                <Lock className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                Gram Panchayat Administrator?
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                Administrator Login and Administrator Registration are kept separate from Villager
                accounts to protect Panchayat governance workflows.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Link
                  to="/admin/login"
                  className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-[#0284C7] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1] dark:bg-[#38BDF8] dark:text-[#04121F] dark:hover:bg-[#0EA5E9]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin Login
                </Link>
                <Link
                  to="/admin/register"
                  className="inline-flex min-h-9 items-center justify-center rounded-lg border border-[#CBD8E6] bg-white px-4 py-1.5 text-xs font-semibold text-[#0B172A] hover:border-[#0284C7] hover:text-[#0284C7] dark:border-[#263C5E] dark:bg-[#152238] dark:text-[#F8FAFC] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
                >
                  Admin Registration
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
