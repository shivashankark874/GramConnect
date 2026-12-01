import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  ClipboardPlus,
  Eye,
  EyeOff,
  Lock,
  Megaphone,
  Mic,
  Moon,
  Recycle,
  ScrollText,
  Search,
  Shield,
  ShieldCheck,
  Sun,
  UserCheck,
} from 'lucide-react';
import { ThemeMode, UserAccount } from '../types/gramconnect';
import { GramConnectLogoMark } from './Header';
import { sendVillagerPasswordResetEmail } from '../services/villagerAuthService';
import { isValidEmailAddress } from '../services/adminAccountService';

interface WelcomeLoginPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  users: UserAccount[];
  onVillagerLogin: (payload: {
    email: string;
    password: string;
    rememberMe: boolean;
  }) => Promise<{ ok: boolean; error?: string; isAdminAccount?: boolean }>;
}

const INPUT_CLASS =
  'mt-1.5 min-h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-base text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] transition-colors focus:border-[#0E9F6E] focus:bg-white sm:text-sm dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]';

const VILLAGE_FEATURES = [
  {
    title: 'Submit Complaints',
    description:
      'Report village problems such as damaged roads, water supply issues, garbage and streetlight problems.',
    icon: ClipboardPlus,
    accent: 'emerald' as const,
  },
  {
    title: 'Track Complaints',
    description: 'Follow the progress of submitted complaints.',
    icon: Search,
    accent: 'blue' as const,
  },
  {
    title: 'Clean & Earn',
    description: 'Report eligible waste issues and earn rewards after verification.',
    icon: Recycle,
    accent: 'emerald' as const,
  },
  {
    title: 'Government Schemes',
    description: 'Discover useful government schemes and eligibility information.',
    icon: ScrollText,
    accent: 'blue' as const,
  },
  {
    title: 'Village Announcements',
    description: 'Stay updated with important village news and notices.',
    icon: Megaphone,
    accent: 'blue' as const,
  },
  {
    title: 'Public Facilities',
    description: 'Find information about available village facilities.',
    icon: Building2,
    accent: 'emerald' as const,
  },
  {
    title: 'Development Updates',
    description: 'Explore village development activities and progress.',
    icon: BarChart3,
    accent: 'blue' as const,
  },
  {
    title: 'Voice Assistant',
    description: 'Interact with GramConnect using Kannada, Hindi or English.',
    icon: Mic,
    accent: 'emerald' as const,
  },
];

export const WelcomeLoginPage: React.FC<WelcomeLoginPageProps> = ({
  theme,
  onToggleTheme,
  users,
  onVillagerLogin,
}) => {
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [busy, setBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
    showAdminLink?: boolean;
  } | null>(null);

  useEffect(() => {
    try {
      const remembered = window.localStorage.getItem('gramconnect_remembered_email');
      if (remembered) {
        setEmail(remembered);
        setRememberMe(true);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const primaryVillager = users.find(
    (u) => u.role === 'villager' && !u.accessRevoked && u.isActive !== false && Boolean(u.password),
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!isValidEmailAddress(normalizedEmail)) {
      setFeedback({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (!password) {
      setFeedback({ type: 'error', text: 'Please enter your password.' });
      return;
    }

    setBusy(true);
    try {
      const res = await onVillagerLogin({
        email: normalizedEmail,
        password,
        rememberMe,
      });

      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: res.error ?? 'Incorrect email address or password.',
          showAdminLink: res.isAdminAccount,
        });
        return;
      }

      try {
        if (rememberMe) {
          window.localStorage.setItem('gramconnect_remembered_email', normalizedEmail);
        } else {
          window.localStorage.removeItem('gramconnect_remembered_email');
        }
      } catch {
        // Ignore storage restrictions
      }
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    setFeedback(null);
    const normalizedEmail = email.trim().toLowerCase();
    if (!isValidEmailAddress(normalizedEmail)) {
      setFeedback({
        type: 'error',
        text: 'Enter your registered email address above first, then click Forgot Password.',
      });
      return;
    }
    setResetBusy(true);
    try {
      const res = await sendVillagerPasswordResetEmail(normalizedEmail);
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: res.error ?? 'Unable to send password reset email. Please try again.',
        });
        return;
      }
      setFeedback({
        type: 'success',
        text:
          res.message ??
          `Password reset email sent to ${normalizedEmail}. Check your inbox to set a new password.`,
      });
    } finally {
      setResetBusy(false);
    }
  };

  const handleUseDemoVillager = async () => {
    const demoEmail = primaryVillager?.email ?? 'lakshmi.devi@gramconnect.in';
    const demoPassword = primaryVillager?.password || 'Village@123';
    setEmail(demoEmail);
    setPassword(demoPassword);
    setFeedback(null);
    setBusy(true);
    try {
      const res = await onVillagerLogin({
        email: demoEmail,
        password: demoPassword,
        rememberMe: true,
      });
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: res.error ?? 'Unable to sign in with resident preview account.',
        });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-enter min-h-screen bg-[#F4F7FB] text-[#0B172A] transition-colors dark:bg-[#080F1C] dark:text-[#F8FAFC]">
      {/* Clean Minimal Top Bar (Brand + Theme Toggle + Separate Admin Login Link) */}
      <header className="sticky top-0 z-30 border-b border-[#D8E2EE] bg-white/95 backdrop-blur-md dark:border-[#1C2E4A] dark:bg-[#080F1C]/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <GramConnectLogoMark className="h-8 w-8" />
            <span className="font-display text-xl font-bold tracking-tight text-[#0B172A] dark:text-[#F8FAFC]">
              Gram<span className="text-[#0E9F6E] dark:text-[#19C37D]">Connect</span>
            </span>
          </div>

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
              to="/admin/login"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#CBD8E6] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0284C7] transition-colors hover:border-[#0284C7] hover:bg-[#F0F9FF] dark:border-[#263C5E] dark:bg-[#101B2D] dark:text-[#38BDF8] dark:hover:border-[#38BDF8] dark:hover:bg-[#152238] whitespace-nowrap"
            >
              <Shield className="h-3.5 w-3.5" />
              Admin Login
            </Link>
          </div>
        </div>
      </header>

      {/* Main Two-Column Welcome & Login Layout */}
      <main className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 left-1/4 h-80 w-80 rounded-full bg-[#19C37D]/10 blur-3xl dark:bg-[#19C37D]/8"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-24 right-10 h-80 w-80 rounded-full bg-[#38BDF8]/10 blur-3xl dark:bg-[#38BDF8]/8"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            {/* LEFT SECTION — ABOUT GRAMCONNECT */}
            <section className="space-y-7 lg:col-span-7">
              {/* Realistic Indian Village Photo Banner */}
              <div className="relative overflow-hidden rounded-2xl border border-[#CBD8E6] bg-[#0B1527] shadow-sm dark:border-[#1E3250]">
                <div className="relative h-52 sm:h-60">
                  <img
                    src="/assets/indian-village-hero.jpg"
                    alt="Daylight photograph of an Indian village road lined with homes and greenery"
                    className="h-full w-full object-cover object-center"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#060E1B]/92 via-[#060E1B]/45 to-[#060E1B]/10"
                  />
                  <div className="absolute right-0 bottom-0 left-0 p-5 sm:p-6">
                    <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                      Gram<span className="text-[#19C37D]">Connect</span>
                    </h1>
                    <p className="mt-1.5 font-display text-base font-medium text-[#E2E8F0] sm:text-lg">
                      Your Village, Your Voice, Your Development.
                    </p>
                  </div>
                </div>

                {/* Secondary Village Strip & Intro Copy */}
                <div className="border-t border-[#1E3250]/15 bg-white p-5 sm:p-6 dark:border-[#1E3250] dark:bg-[#101B2D]">
                  <p className="text-sm leading-relaxed text-[#334155] sm:text-base dark:text-[#CBD5E1]">
                    Welcome to GramConnect – a digital platform designed to connect village
                    residents with their Gram Panchayat and community services.
                  </p>

                  {/* 3 Authentic Village Photo Thumbnails */}
                  <div className="mt-4 grid grid-cols-3 gap-2.5">
                    {[
                      {
                        src: '/assets/village-gram-panchayat.jpg',
                        alt: 'Village community center and Gram Panchayat surroundings',
                      },
                      {
                        src: '/assets/village-paddy-fields.jpg',
                        alt: 'Green rural farmland and village road in natural daylight',
                      },
                      {
                        src: '/assets/village-aerial-homes.jpg',
                        alt: 'Aerial view of Indian village houses surrounded by trees',
                      },
                    ].map((photo) => (
                      <div
                        key={photo.src}
                        className="overflow-hidden rounded-lg border border-[#D8E2EE] dark:border-[#1E3250]"
                      >
                        <img
                          src={photo.src}
                          alt={photo.alt}
                          loading="lazy"
                          className="h-16 w-full object-cover sm:h-20"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* 8 Core GramConnect Features Grid */}
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  What You Can Do on GramConnect
                </h2>
                <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
                  {VILLAGE_FEATURES.map((feature) => {
                    const Icon = feature.icon;
                    const isEmerald = feature.accent === 'emerald';
                    return (
                      <div
                        key={feature.title}
                        className="flex items-start gap-3.5 rounded-xl border border-[#D8E2EE] bg-white p-4 shadow-2xs dark:border-[#1E3250] dark:bg-[#101B2D] dark:shadow-none"
                      >
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                            isEmerald
                              ? 'border-[#0E9F6E]/30 bg-[#ECFDF5] text-[#0E9F6E] dark:border-[#19C37D]/30 dark:bg-[#0D2520] dark:text-[#19C37D]'
                              : 'border-[#0284C7]/30 bg-[#F0F9FF] text-[#0284C7] dark:border-[#38BDF8]/30 dark:bg-[#0D1E34] dark:text-[#38BDF8]'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                            {feature.title}
                          </h3>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                            {feature.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Closing Community Message */}
              <div className="rounded-xl border border-[#0E9F6E]/30 bg-[#ECFDF5]/80 px-5 py-4 dark:border-[#19C37D]/30 dark:bg-[#0C2621]/70">
                <p className="font-display text-sm font-semibold text-[#065F46] sm:text-base dark:text-[#6EE7B7]">
                  &ldquo;Together, let&apos;s build a cleaner, smarter and better-connected
                  village.&rdquo;
                </p>
              </div>
            </section>

            {/* RIGHT SECTION — VILLAGER LOGIN FORM */}
            <aside className="lg:sticky lg:top-24 lg:col-span-5">
              <div className="rounded-2xl border border-[#CBD8E6] bg-white p-6 shadow-md sm:p-8 dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#0E9F6E]/30 bg-[#ECFDF5] text-[#0E9F6E] dark:border-[#19C37D]/30 dark:bg-[#0C2621] dark:text-[#19C37D]">
                    <Lock className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                      Welcome Back
                    </h2>
                    <p className="text-xs text-[#475569] dark:text-[#A7B3C5]">
                      Sign in with your GramConnect resident account to continue
                    </p>
                  </div>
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
                    {feedback.showAdminLink && (
                      <Link
                        to="/admin/login"
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] underline dark:text-[#38BDF8]"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Open Separate Administrator Login
                      </Link>
                    )}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="welcome-login-email"
                      className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Email Address
                    </label>
                    <input
                      id="welcome-login-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@village.in"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="welcome-login-password"
                        className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        disabled={busy || resetBusy}
                        onClick={handleForgotPassword}
                        className="text-xs font-semibold text-[#0284C7] hover:underline disabled:opacity-60 dark:text-[#38BDF8] cursor-pointer"
                      >
                        {resetBusy ? 'Sending reset link...' : 'Forgot Password?'}
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="welcome-login-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className={`${INPUT_CLASS} pr-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute top-[55%] right-2.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#475569] transition-colors hover:text-[#0B172A] dark:text-[#AAB6C8] dark:hover:text-white cursor-pointer"
                      >
                        {showPassword ? (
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
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#0E9F6E]"
                    />
                    Remember Me on this device
                  </label>

                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-[#0E9F6E] px-5 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#0B875D] disabled:opacity-60 dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] dark:shadow-[0_0_24px_-6px_rgba(25,195,125,0.5)] cursor-pointer"
                  >
                    {busy ? 'Signing In...' : 'Login'}
                  </button>
                </form>

                {/* Dedicated Link to Separate New User Registration Screen */}
                <div className="mt-6 border-t border-[#E5EDF5] pt-5 text-center dark:border-[#1E3250]">
                  <p className="text-sm text-[#475569] dark:text-[#A7B3C5]">
                    New to GramConnect?{' '}
                    <Link
                      to="/register"
                      state={location.state}
                      className="font-semibold text-[#0E9F6E] hover:underline dark:text-[#19C37D]"
                    >
                      Create an Account
                    </Link>
                  </p>
                </div>

                {/* Resident Demo Helper */}
                {primaryVillager && (
                  <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-[#D8E2EE] bg-[#F8FAFC] px-3.5 py-3 dark:border-[#243958] dark:bg-[#101B2D]">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                        <UserCheck className="h-3.5 w-3.5 text-[#0E9F6E] dark:text-[#19C37D]" />
                        Registered Villager Preview
                      </div>
                      <div className="mt-0.5 truncate font-mono text-[11px] text-[#475569] dark:text-[#AAB6C8]">
                        {primaryVillager.email}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleUseDemoVillager}
                      className="min-h-8 shrink-0 rounded-lg border border-[#0E9F6E]/35 bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#0E9F6E] hover:bg-[#D1FAE5] disabled:opacity-60 dark:border-[#19C37D]/35 dark:bg-[#0C2621] dark:text-[#19C37D] dark:hover:bg-[#12352E] whitespace-nowrap cursor-pointer"
                    >
                      Sign In
                    </button>
                  </div>
                )}

                {/* Separate Administrator Portal Callout */}
                <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-[#CBD8E6] bg-[#F0F9FF]/70 px-4 py-3 text-xs dark:border-[#243958] dark:bg-[#0D1A2D]">
                  <span className="text-[#334155] dark:text-[#CBD5E1]">
                    Gram Panchayat Administrator?
                  </span>
                  <Link
                    to="/admin/login"
                    className="font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8] whitespace-nowrap"
                  >
                    Admin Login →
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
};
