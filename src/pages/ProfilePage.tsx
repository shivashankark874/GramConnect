import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  ClipboardPlus,
  Coins,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Recycle,
  Settings,
  Shield,
  UserCircle2,
  UserPlus,
} from 'lucide-react';
import { Complaint, UserAccount } from '../types/gramconnect';
import { TranslationDictionary } from '../data/translations';
import { CoinWallet } from '../types/cleanEarn';

interface ProfilePageProps {
  t: TranslationDictionary;
  currentUser: UserAccount | null;
  complaints: Complaint[];
  wallet: CoinWallet;
  onLogout: () => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  t,
  currentUser,
  complaints,
  wallet,
  onLogout,
}) => {
  const isAuthorizedAdmin = Boolean(
    currentUser && currentUser.role === 'admin' && !currentUser.accessRevoked,
  );

  if (!currentUser) {
    return (
      <main className="page-enter min-h-[calc(100vh-4rem)] bg-[#F4F7FB] px-4 py-12 sm:px-6 lg:px-8 dark:bg-[#080F1C]">
        <div className="mx-auto max-w-lg">
          <Link
            to="/"
            className="inline-flex min-h-9 items-center gap-2 text-xs font-semibold text-[#0E9F6E] hover:underline dark:text-[#19C37D]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>

          <div className="mt-5 rounded-2xl border border-[#D8E2EE] bg-white p-8 text-center shadow-xs dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#0284C7]/30 bg-[#F0F9FF] text-[#0284C7] dark:border-[#38BDF8]/30 dark:bg-[#0D1E34] dark:text-[#38BDF8]">
              <UserCircle2 className="h-7 w-7" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
              Sign In to View Your Profile
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
              Access your personal GramConnect profile, submitted complaints, and Clean & Earn coin
              balance after signing in.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/login"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0E9F6E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D]"
              >
                <LogIn className="h-4 w-4" />
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#CBD8E6] bg-white px-5 py-2.5 text-sm font-semibold text-[#0B172A] hover:border-[#0284C7] hover:text-[#0284C7] dark:border-[#243958] dark:bg-[#101B2D] dark:text-[#F8FAFC]"
              >
                <UserPlus className="h-4 w-4" />
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const myComplaints = complaints.filter(
    (c) =>
      c.citizenEmail?.toLowerCase() === currentUser.email.toLowerCase() ||
      c.mobile === currentUser.mobile,
  );
  const resolvedMine = myComplaints.filter((c) => c.status === 'resolved').length;

  return (
    <main className="page-enter min-h-[calc(100vh-4rem)] bg-[#F4F7FB] px-4 py-10 sm:px-6 lg:px-8 dark:bg-[#080F1C]">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Header with Back to Home */}
        <div className="flex flex-col gap-4 border-b border-[#D8E2EE] pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-[#1C2E4A]">
          <div>
            <Link
              to="/"
              className="inline-flex min-h-9 items-center gap-2 text-xs font-semibold text-[#0E9F6E] hover:underline dark:text-[#19C37D]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#0B172A] sm:text-4xl dark:text-[#F8FAFC]">
              My Profile
            </h1>
            <p className="mt-2 text-sm text-[#475569] dark:text-[#A7B3C5]">
              Your verified GramConnect account details and activity summary.
            </p>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/20 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            {t.nav.logout}
          </button>
        </div>

        {/* Profile Overview Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="rounded-2xl border border-[#D8E2EE] bg-white p-6 shadow-xs lg:col-span-7 dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none">
            <div className="flex items-center gap-4 border-b border-[#E5EDF5] pb-5 dark:border-[#1E3250]">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#0E9F6E]/35 bg-[#ECFDF5] font-display text-xl font-bold text-[#0E9F6E] dark:border-[#19C37D]/35 dark:bg-[#0D2520] dark:text-[#19C37D]">
                {currentUser.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-display text-xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  {currentUser.name}
                </h2>
                <div className="mt-0.5 text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                  {t.roleLabels[currentUser.role]}
                </div>
              </div>
            </div>

            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E5EDF5] bg-[#F8FAFC] p-4 dark:border-[#1E3250] dark:bg-[#101B2D]">
                <dt className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                  <Mail className="h-3.5 w-3.5" />
                  Registered Email
                </dt>
                <dd className="mt-1.5 truncate text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  {currentUser.email}
                </dd>
              </div>

              <div className="rounded-xl border border-[#E5EDF5] bg-[#F8FAFC] p-4 dark:border-[#1E3250] dark:bg-[#101B2D]">
                <dt className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                  <Phone className="h-3.5 w-3.5" />
                  Mobile Number
                </dt>
                <dd className="mt-1.5 font-mono text-sm font-semibold text-[#0B172A] tabular-nums dark:text-[#F8FAFC]">
                  {currentUser.mobile}
                </dd>
              </div>

              <div className="rounded-xl border border-[#E5EDF5] bg-[#F8FAFC] p-4 dark:border-[#1E3250] dark:bg-[#101B2D]">
                <dt className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                  <MapPin className="h-3.5 w-3.5" />
                  Area / Locality
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  {currentUser.ward || 'Village Resident'}
                </dd>
              </div>

              <div className="rounded-xl border border-[#E5EDF5] bg-[#F8FAFC] p-4 dark:border-[#1E3250] dark:bg-[#101B2D]">
                <dt className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                  <Calendar className="h-3.5 w-3.5" />
                  Member Since
                </dt>
                <dd className="mt-1.5 font-mono text-sm font-semibold text-[#0B172A] tabular-nums dark:text-[#F8FAFC]">
                  {currentUser.createdAt}
                </dd>
              </div>
            </dl>
          </section>

          {/* Activity & Quick Links */}
          <aside className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-[#D8E2EE] bg-white p-6 shadow-xs dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none">
              <h3 className="font-display text-lg font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                Account Activity
              </h3>
              <div className="mt-4 grid grid-cols-3 gap-3 font-mono text-xs tabular-nums">
                <div className="rounded-xl border border-[#E5EDF5] bg-[#F8FAFC] p-3 dark:border-[#1E3250] dark:bg-[#101B2D]">
                  <div className="text-[11px] text-[#64748B] dark:text-[#8A9BB2]">Complaints</div>
                  <div className="mt-1 text-lg font-bold text-[#0B172A] dark:text-[#F8FAFC]">
                    {myComplaints.length}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E5EDF5] bg-[#F8FAFC] p-3 dark:border-[#1E3250] dark:bg-[#101B2D]">
                  <div className="text-[11px] text-[#64748B] dark:text-[#8A9BB2]">Resolved</div>
                  <div className="mt-1 text-lg font-bold text-[#0E9F6E] dark:text-[#19C37D]">
                    {resolvedMine}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E5EDF5] bg-[#F8FAFC] p-3 dark:border-[#1E3250] dark:bg-[#101B2D]">
                  <div className="flex items-center gap-1 text-[11px] text-[#64748B] dark:text-[#8A9BB2]">
                    <Coins className="h-3 w-3 text-[#19C37D]" />
                    Coins
                  </div>
                  <div className="mt-1 text-lg font-bold text-[#0284C7] dark:text-[#38BDF8]">
                    {wallet.availableCoins}
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-2.5">
                <Link
                  to="/dashboard"
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#0E9F6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D]"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Open Villager Dashboard
                </Link>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/submit-complaint"
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[#CBD8E6] bg-white px-3 py-2 text-xs font-semibold text-[#0B172A] hover:border-[#0284C7] hover:text-[#0284C7] dark:border-[#243958] dark:bg-[#101B2D] dark:text-[#F8FAFC]"
                  >
                    <ClipboardPlus className="h-3.5 w-3.5" />
                    Submit Issue
                  </Link>
                  <Link
                    to="/clean-earn"
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[#CBD8E6] bg-white px-3 py-2 text-xs font-semibold text-[#0B172A] hover:border-[#0E9F6E] hover:text-[#0E9F6E] dark:border-[#243958] dark:bg-[#101B2D] dark:text-[#F8FAFC]"
                  >
                    <Recycle className="h-3.5 w-3.5" />
                    Clean & Earn
                  </Link>
                </div>

                {isAuthorizedAdmin && (
                  <div className="mt-2 grid grid-cols-2 gap-2.5 border-t border-[#E5EDF5] pt-3 dark:border-[#1E3250]">
                    <Link
                      to="/admin"
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[#0284C7]/40 bg-[#F0F9FF] px-3 py-2 text-xs font-semibold text-[#0284C7] dark:border-[#38BDF8]/35 dark:bg-[#0D1E34] dark:text-[#38BDF8]"
                    >
                      <Shield className="h-3.5 w-3.5" />
                      Admin Dashboard
                    </Link>
                    <Link
                      to="/admin-management"
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[#0E9F6E]/40 bg-[#ECFDF5] px-3 py-2 text-xs font-semibold text-[#0E9F6E] dark:border-[#19C37D]/35 dark:bg-[#0D2520] dark:text-[#19C37D]"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      Admin Settings
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
};
