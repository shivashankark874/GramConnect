import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  ClipboardPlus,
  Compass,
  FolderKanban,
  LayoutDashboard,
  Megaphone,
  Mic,
  Recycle,
  ScrollText,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  UserCircle2,
  Wrench,
} from 'lucide-react';
import { Announcement, Complaint, Language, UserAccount } from '../types/gramconnect';
import { TranslationDictionary } from '../data/translations';
import { DEVELOPMENT_PROJECTS, GOVERNMENT_SCHEMES } from '../data/initialData';
import { GramConnectLogoMark } from '../components/Header';
import { SmartVillageHeroArtwork } from '../components/VillageArtwork';

interface HomePageProps {
  t: TranslationDictionary;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  currentUser: UserAccount | null;
  complaints: Complaint[];
  announcements: Announcement[];
}

interface WebsiteServiceCard {
  id: string;
  to: string;
  title: string;
  description: string;
  accent: 'emerald' | 'blue';
  icon: React.ReactNode;
}

export const HomePage: React.FC<HomePageProps> = ({
  t,
  lang,
  onChangeLang,
  currentUser,
  complaints,
  announcements,
}) => {
  const isAuthorizedAdmin = Boolean(
    currentUser &&
      currentUser.role === 'admin' &&
      !currentUser.accessRevoked &&
      currentUser.isActive !== false,
  );

  const totalComplaintsCount = complaints.length;
  const resolvedCount = complaints.filter((c) => c.status === 'resolved').length;
  const inProgressCount = complaints.filter(
    (c) => c.status === 'in_progress' || c.status === 'under_review',
  ).length;
  const avgProjectProgress =
    DEVELOPMENT_PROJECTS.length > 0
      ? Math.round(
          DEVELOPMENT_PROJECTS.reduce((acc, p) => acc + p.progress, 0) /
            DEVELOPMENT_PROJECTS.length,
        )
      : 0;

  const serviceCards: WebsiteServiceCard[] = [
    {
      id: 'submit-complaint',
      to: '/submit-complaint',
      title: 'Submit a Complaint',
      description:
        'Report road, water, streetlight, drainage, or sanitation issues with Area and Cross/Street details and receive an instant Complaint ID.',
      accent: 'emerald',
      icon: <ClipboardPlus className="h-5 w-5" />,
    },
    {
      id: 'track-complaint',
      to: '/track-complaint',
      title: 'Track Complaint Status',
      description:
        'Check live Gram Panchayat field verification stages, resolution progress, and official remarks using your Complaint ID.',
      accent: 'blue',
      icon: <Search className="h-5 w-5" />,
    },
    {
      id: 'clean-earn',
      to: '/clean-earn',
      title: 'Clean & Earn Program',
      description:
        'Upload village waste photos, earn verified Green Coins via digital scratch cards, and redeem rewards for civic cleanliness.',
      accent: 'emerald',
      icon: <Recycle className="h-5 w-5" />,
    },
    {
      id: 'schemes',
      to: '/schemes',
      title: 'Government Schemes',
      description:
        'Browse rural housing, drinking water, agriculture, and social welfare schemes with eligibility and required documents.',
      accent: 'blue',
      icon: <ScrollText className="h-5 w-5" />,
    },
    {
      id: 'announcements',
      to: '/announcements',
      title: 'Village Announcements',
      description:
        'Read official Gram Sabha notices, water supply maintenance updates, and urgent Panchayat advisories.',
      accent: 'blue',
      icon: <Megaphone className="h-5 w-5" />,
    },
    {
      id: 'facilities',
      to: '/facilities',
      title: 'Public Facilities',
      description:
        'Access timings, landmarks, and phone numbers for village schools, primary health centers, civic offices, and essentials.',
      accent: 'emerald',
      icon: <Building2 className="h-5 w-5" />,
    },
    {
      id: 'development',
      to: '/development',
      title: 'Village Development Works',
      description:
        'Track sanctioned budgets, solar lighting, drinking water pipelines, and live village grievance analytics.',
      accent: 'blue',
      icon: <BarChart3 className="h-5 w-5" />,
    },
    {
      id: 'villager-dashboard',
      to: '/dashboard',
      title: 'Villager Portal',
      description:
        'Sign in to view your personal complaint history, Panchayat announcements, and local area updates.',
      accent: 'emerald',
      icon: <LayoutDashboard className="h-5 w-5" />,
    },
    {
      id: 'voice-assistant',
      to: '/voice-assistant',
      title: 'Voice Assistant',
      description:
        'Speak naturally in Kannada, Hindi, or English to navigate the website, ask questions, or check complaint status aloud.',
      accent: 'blue',
      icon: <Mic className="h-5 w-5" />,
    },
    {
      id: 'profile',
      to: '/profile',
      title: 'Citizen Profile',
      description:
        'View your registered account details, personal complaint counts, and Clean & Earn Green Coin wallet.',
      accent: 'emerald',
      icon: <UserCircle2 className="h-5 w-5" />,
    },
  ];

  if (isAuthorizedAdmin) {
    serviceCards.push(
      {
        id: 'admin-dashboard',
        to: '/admin',
        title: 'Admin Dashboard',
        description:
          'Manage village grievances, verify Clean & Earn waste reports, publish notices, and review analytics.',
        accent: 'blue',
        icon: <Shield className="h-5 w-5" />,
      },
      {
        id: 'admin-management',
        to: '/admin-management',
        title: 'Admin Management',
        description:
          'Manage administrator credentials, Firebase verification, password resets, and audit logs.',
        accent: 'emerald',
        icon: <Settings className="h-5 w-5" />,
      },
    );
  }

  const latestNotices = announcements.slice(0, 3);
  const featuredSchemes = GOVERNMENT_SCHEMES.slice(0, 3);

  return (
    <main className="page-enter">
      {/* 1. WEBSITE HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#D8E2EE] bg-gradient-to-b from-white via-[#F6FAFF] to-[#F4F7FB] dark:border-[#1B2C47] dark:from-[#0B1527] dark:via-[#080F1C] dark:to-[#080F1C]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-[#19C37D]/10 blur-3xl dark:bg-[#19C37D]/8"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-12 right-12 h-80 w-80 rounded-full bg-[#38BDF8]/10 blur-3xl dark:bg-[#38BDF8]/8"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            {/* Editorial Hero Copy */}
            <div className="lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2">
                  <GramConnectLogoMark className="h-7 w-7" />
                  <span className="text-xs font-semibold tracking-wide text-[#0E9F6E] dark:text-[#19C37D]">
                    Official Smart Village Website
                  </span>
                </div>

                <div
                  role="group"
                  aria-label="Select website language"
                  className="inline-flex items-center gap-0.5 rounded-lg border border-[#D8E2EE] bg-[#EBF1F8] p-1 dark:border-[#1E3250] dark:bg-[#101B2D]"
                >
                  {(
                    [
                      { code: 'en', label: 'English' },
                      { code: 'kn', label: 'ಕನ್ನಡ' },
                      { code: 'hi', label: 'हिन्दी' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => onChangeLang(item.code)}
                      className={`min-h-8 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        lang === item.code
                          ? 'bg-white text-[#0E9F6E] shadow-xs dark:bg-[#152238] dark:text-[#19C37D]'
                          : 'text-[#475569] hover:text-[#0B172A] dark:text-[#A7B3C5] dark:hover:text-[#F8FAFC]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <h1 className="mt-7 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[#0B172A] sm:text-5xl lg:text-[3.4rem] dark:text-[#F8FAFC]">
                {t.hero.title}
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#475569] sm:text-lg dark:text-[#A7B3C5]">
                {t.hero.subtitle}
              </p>

              {/* Website Call-to-Action Row */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/submit-complaint"
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0E9F6E] px-6 py-3 text-sm font-semibold text-white transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] dark:shadow-[0_0_28px_-6px_rgba(25,195,125,0.55)] whitespace-nowrap"
                >
                  Report a Problem
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <a
                  href="#services"
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#CBD8E6] bg-white px-6 py-3 text-sm font-semibold text-[#0B172A] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0284C7] hover:text-[#0284C7] dark:border-[#253B5E] dark:bg-[#152238] dark:text-[#F8FAFC] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8] whitespace-nowrap"
                >
                  <Compass className="h-4 w-4" />
                  Explore Village Services
                </a>
              </div>

              {/* Clean Portal Access Links */}
              <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#E2E8F0] pt-5 text-xs text-[#64748B] dark:border-[#1B2C47] dark:text-[#8A9BB2]">
                {currentUser ? (
                  <Link
                    to={isAuthorizedAdmin ? '/admin' : '/dashboard'}
                    className="font-semibold text-[#0E9F6E] hover:underline dark:text-[#19C37D]"
                  >
                    {isAuthorizedAdmin ? 'Go to Admin Dashboard' : 'Go to My Villager Dashboard'}
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="font-semibold text-[#0E9F6E] hover:underline dark:text-[#19C37D]"
                    >
                      Villager Login
                    </Link>
                    <span aria-hidden="true">·</span>
                    <Link
                      to="/register"
                      className="font-semibold text-[#0E9F6E] hover:underline dark:text-[#19C37D]"
                    >
                      Villager Registration
                    </Link>
                    <span aria-hidden="true">·</span>
                    <Link
                      to="/admin/login"
                      className="font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8]"
                    >
                      Admin Login
                    </Link>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <Link
                  to="/track-complaint"
                  className="font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8]"
                >
                  Track Complaint ID
                </Link>
              </div>
            </div>

            {/* Modern Indian Smart Village Illustration */}
            <div className="lg:col-span-6">
              <SmartVillageHeroArtwork
                captionTitle={t.hero.captionTitle}
                captionMeta={t.hero.captionMeta}
              />
            </div>
          </div>

          {/* LIVE TRANSPARENCY METRICS BAR */}
          <div className="mt-14 grid grid-cols-2 divide-y divide-[#E2E8F0] rounded-2xl border border-[#D8E2EE] bg-white shadow-xs sm:grid-cols-4 sm:divide-x sm:divide-y-0 dark:divide-[#1E3250] dark:border-[#1E3250] dark:bg-[#101B2D] dark:shadow-none">
            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                <span>{t.stats.totalComplaints}</span>
                <ClipboardList className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
              </div>
              <div className="mt-2.5 font-mono text-2xl font-bold text-[#0B172A] tabular-nums sm:text-3xl dark:text-[#F8FAFC]">
                {totalComplaintsCount}
              </div>
              <div className="mt-1 text-xs text-[#64748B] dark:text-[#7E90A8]">
                Logged by villagers
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                <span>{t.stats.resolvedComplaints}</span>
                <CheckCircle2 className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
              </div>
              <div className="mt-2.5 font-mono text-2xl font-bold text-[#0E9F6E] tabular-nums sm:text-3xl dark:text-[#19C37D]">
                {resolvedCount}
              </div>
              <div className="mt-1 text-xs text-[#64748B] tabular-nums dark:text-[#7E90A8]">
                {totalComplaintsCount > 0
                  ? `${Math.round((resolvedCount / totalComplaintsCount) * 100)}% resolution rate`
                  : 'Ready for logging'}
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                <span>{t.stats.inProgress}</span>
                <Wrench className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
              </div>
              <div className="mt-2.5 font-mono text-2xl font-bold text-[#0284C7] tabular-nums sm:text-3xl dark:text-[#38BDF8]">
                {inProgressCount}
              </div>
              <div className="mt-1 text-xs text-[#64748B] dark:text-[#7E90A8]">
                Under field inspection
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                <span>{t.stats.activeProjects}</span>
                <FolderKanban className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
              </div>
              <div className="mt-2.5 font-mono text-2xl font-bold text-[#0B172A] tabular-nums sm:text-3xl dark:text-[#F8FAFC]">
                {DEVELOPMENT_PROJECTS.length}
              </div>
              <div className="mt-1 text-xs text-[#64748B] tabular-nums dark:text-[#7E90A8]">
                {avgProjectProgress}% avg completion
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ABOUT GRAMCONNECT & HOW IT WORKS (EDITORIAL WEBSITE SECTION) */}
      <section
        id="about"
        className="border-b border-[#D8E2EE] bg-white dark:border-[#1B2C47] dark:bg-[#0B1424]"
      >
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <span className="text-xs font-semibold tracking-wider text-[#0E9F6E] uppercase dark:text-[#19C37D]">
                About GramConnect
              </span>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#0B172A] sm:text-4xl dark:text-[#F8FAFC]">
                Transparent digital governance built for every rural household.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                GramConnect brings Gram Panchayat services online in a simple, trustworthy public
                website. Villagers can report civic issues with exact Area and Cross/Street
                details, participate in Clean &amp; Earn waste reporting, check welfare scheme
                eligibility, and get spoken guidance in Kannada, Hindi, or English.
              </p>
              <div className="mt-6 flex items-center gap-2 text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                <ShieldCheck className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
                <span>Verified Gram Panchayat records · Live status updates · Open to all residents</span>
              </div>
            </div>

            {/* 3-Step Website Process Flow */}
            <div className="grid gap-5 sm:grid-cols-3 lg:col-span-7">
              {[
                {
                  step: '01',
                  title: 'Report or Explore',
                  body: 'Submit a village grievance with your Area & Cross/Street, upload a Clean & Earn photo, or browse official schemes.',
                },
                {
                  step: '02',
                  title: 'Panchayat Review',
                  body: 'Your request receives a unique tracking ID and is reviewed by authorized Gram Panchayat officials.',
                },
                {
                  step: '03',
                  title: 'Track & Verify',
                  body: 'Monitor live progress stages, read official remarks, claim Green Coin rewards, and watch village works finish.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-[#D8E2EE] bg-[#F8FAFC] p-6 dark:border-[#1E3250] dark:bg-[#101B2D]"
                >
                  <div className="font-mono text-xs font-bold text-[#0284C7] dark:text-[#38BDF8]">
                    STEP {item.step}
                  </div>
                  <h3 className="mt-3 font-display text-lg font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. WEBSITE SERVICES DIRECTORY (DEDICATED FEATURE CARDS WITH EXPLORE LINKS) */}
      <section
        id="services"
        className="border-b border-[#D8E2EE] bg-[#F4F7FB] dark:border-[#1B2C47] dark:bg-[#080F1C]"
      >
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold tracking-wider text-[#0284C7] uppercase dark:text-[#38BDF8]">
                Public Services Directory
              </span>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#0B172A] sm:text-4xl dark:text-[#F8FAFC]">
                All GramConnect Services
              </h2>
              <p className="mt-2.5 text-base leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                Select any service below to open its dedicated page with full interactive tools and
                up-to-date village information.
              </p>
            </div>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {serviceCards.map((card) => {
              const isEmerald = card.accent === 'emerald';
              return (
                <Link
                  key={card.id}
                  to={card.to}
                  className="group flex flex-col justify-between rounded-2xl border border-[#D8E2EE] bg-white p-6 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0E9F6E]/60 hover:shadow-md dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none dark:hover:border-[#38BDF8]/60"
                >
                  <div>
                    <div
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${
                        isEmerald
                          ? 'border-[#0E9F6E]/30 bg-[#ECFDF5] text-[#0E9F6E] dark:border-[#19C37D]/30 dark:bg-[#0D2520] dark:text-[#19C37D]'
                          : 'border-[#0284C7]/30 bg-[#F0F9FF] text-[#0284C7] dark:border-[#38BDF8]/30 dark:bg-[#0D1E34] dark:text-[#38BDF8]'
                      }`}
                    >
                      {card.icon}
                    </div>

                    <h3 className="mt-4 font-display text-lg font-semibold text-[#0B172A] transition-colors group-hover:text-[#0E9F6E] dark:text-[#F8FAFC] dark:group-hover:text-[#19C37D]">
                      {card.title}
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                      {card.description}
                    </p>
                  </div>

                  <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] transition-transform group-hover:translate-x-0.5 dark:text-[#38BDF8]">
                    <span>Explore</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. LATEST VILLAGE UPDATES & FEATURED SCHEMES PREVIEW (EDITORIAL WEBSITE BAND) */}
      <section className="bg-white dark:bg-[#0B1424]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            {/* Latest Village Announcements Preview */}
            <div>
              <div className="flex items-end justify-between gap-4 border-b border-[#E5EDF5] pb-4 dark:border-[#1C2E4A]">
                <div>
                  <span className="text-xs font-semibold tracking-wider text-[#0E9F6E] uppercase dark:text-[#19C37D]">
                    Notice Board
                  </span>
                  <h2 className="mt-1 font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                    Latest Announcements
                  </h2>
                </div>
                <Link
                  to="/announcements"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8] whitespace-nowrap"
                >
                  View all
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-5 space-y-4">
                {latestNotices.map((notice) => (
                  <article
                    key={notice.id}
                    className="rounded-xl border border-[#D8E2EE] bg-[#F8FAFC] p-5 dark:border-[#1E3250] dark:bg-[#101B2D]"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                      <span className="font-medium text-[#0284C7] dark:text-[#38BDF8]">
                        {notice.wardScope}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Calendar className="h-3 w-3" />
                        {notice.publishedAt}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                      {notice.title[lang]}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm text-[#475569] dark:text-[#A7B3C5]">
                      {notice.summary[lang]}
                    </p>
                  </article>
                ))}
              </div>
            </div>

            {/* Featured Government Schemes Preview */}
            <div>
              <div className="flex items-end justify-between gap-4 border-b border-[#E5EDF5] pb-4 dark:border-[#1C2E4A]">
                <div>
                  <span className="text-xs font-semibold tracking-wider text-[#0284C7] uppercase dark:text-[#38BDF8]">
                    Rural Welfare
                  </span>
                  <h2 className="mt-1 font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                    Featured Schemes
                  </h2>
                </div>
                <Link
                  to="/schemes"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8] whitespace-nowrap"
                >
                  All schemes
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-5 space-y-4">
                {featuredSchemes.map((scheme) => (
                  <article
                    key={scheme.id}
                    className="rounded-xl border border-[#D8E2EE] bg-[#F8FAFC] p-5 dark:border-[#1E3250] dark:bg-[#101B2D]"
                  >
                    <div className="text-xs font-medium text-[#0E9F6E] dark:text-[#19C37D]">
                      {scheme.department[lang]}
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                      {scheme.name[lang]}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm text-[#475569] dark:text-[#A7B3C5]">
                      {scheme.benefit[lang]}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
