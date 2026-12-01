import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  FilePlus2,
  LayoutDashboard,
  Loader2,
  LogOut,
  Megaphone,
  Menu,
  Recycle,
  Search,
  Send,
  Wrench,
  X,
} from 'lucide-react';
import {
  Announcement,
  Complaint,
  ComplaintCategory,
  ComplaintStatus,
  ComplaintSubmissionResult,
  Language,
  UserAccount,
} from '../types/gramconnect';
import { TranslationDictionary } from '../data/translations';
import { copyTextToClipboard } from '../utils/complaintId';
import { getComplaintArea, getComplaintCross } from '../utils/complaintLocation';
import { CategoryBarChart, ComplaintStatusDonut } from './AnalyticsCharts';

type VillagerTab = 'overview' | 'report' | 'track' | 'history' | 'announcements';

interface VillagerDashboardProps {
  t: TranslationDictionary;
  lang: Language;
  user: UserAccount;
  complaints: Complaint[];
  announcements: Announcement[];
  onSubmitComplaint: (payload: {
    citizenName: string;
    citizenEmail?: string;
    mobile: string;
    areaName: string;
    crossName: string;
    category: ComplaintCategory;
    description: string;
  }) => Promise<ComplaintSubmissionResult> | ComplaintSubmissionResult;
  onOpenCleanEarn?: () => void;
  onGoHome: () => void;
  onLogout: () => void;
}

const STATUS_ORDER: ComplaintStatus[] = ['pending', 'under_review', 'in_progress', 'resolved'];

const INPUT_CLASS =
  'mt-1.5 min-h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-base text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] transition-colors focus:border-[#0E9F6E] focus:bg-white sm:text-sm dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]';

export const VillagerDashboard: React.FC<VillagerDashboardProps> = ({
  t,
  lang,
  user,
  complaints,
  announcements,
  onSubmitComplaint,
  onOpenCleanEarn,
  onGoHome,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<VillagerTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Complaint submission form state
  const [category, setCategory] = useState<'' | ComplaintCategory>('');
  const [areaName, setAreaName] = useState('');
  const [crossName, setCrossName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedComplaint, setSubmittedComplaint] = useState<Complaint | null>(null);
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const submitResultRef = useRef<HTMLDivElement | null>(null);

  // Track Complaint state
  const [trackInput, setTrackInput] = useState('');
  const [trackedComplaintId, setTrackedComplaintId] = useState<string | null>(
    complaints[0]?.id ?? null,
  );
  const [trackNotFound, setTrackNotFound] = useState(false);

  // History scope filter
  const [historyScope, setHistoryScope] = useState<'all' | 'mine'>('all');

  const myComplaints = useMemo(
    () =>
      complaints.filter(
        (c) =>
          (c.citizenEmail && c.citizenEmail.toLowerCase() === user.email.toLowerCase()) ||
          c.mobile === user.mobile ||
          c.citizenName.toLowerCase() === user.name.toLowerCase(),
      ),
    [complaints, user],
  );

  const trackedComplaint = useMemo(
    () =>
      trackedComplaintId
        ? complaints.find((item) => item.id.toUpperCase() === trackedComplaintId.toUpperCase()) ??
          null
        : null,
    [complaints, trackedComplaintId],
  );

  const displayedHistory = historyScope === 'mine' ? myComplaints : complaints;

  // Real counts from live village records
  const totalCount = complaints.length;
  const pendingCount = complaints.filter(
    (c) => c.status === 'pending' || c.status === 'under_review',
  ).length;
  const inProgressCount = complaints.filter((c) => c.status === 'in_progress').length;
  const resolvedCount = complaints.filter((c) => c.status === 'resolved').length;

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!category) {
      setSubmittedComplaint(null);
      setFormError('Please select a complaint category.');
      return;
    }
    if (!areaName.trim()) {
      setSubmittedComplaint(null);
      setFormError('Please enter your area or locality name.');
      return;
    }
    if (!crossName.trim()) {
      setSubmittedComplaint(null);
      setFormError('Please enter your cross number or street name.');
      return;
    }
    if (!description.trim()) {
      setSubmittedComplaint(null);
      setFormError('Please describe your problem before submitting.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onSubmitComplaint({
        citizenName: user.name,
        citizenEmail: user.email,
        mobile: user.mobile,
        areaName: areaName.trim(),
        crossName: crossName.trim(),
        category,
        description: description.trim(),
      });

      if (!result.ok) {
        setSubmittedComplaint(null);
        setFormError(result.error);
        return;
      }

      setFormError('');
      setSubmittedComplaint(result.complaint);
      setTrackedComplaintId(result.complaint.id);
      setTrackInput(result.complaint.id);
      setCopyStatus(null);
      setCategory('');
      setAreaName('');
      setCrossName('');
      setDescription('');

      requestAnimationFrame(() => {
        submitResultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    } catch {
      setSubmittedComplaint(null);
      setFormError('Unable to submit your complaint right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTrackLookup = (e?: React.FormEvent, overrideId?: string) => {
    if (e) e.preventDefault();
    const targetId = (overrideId ?? trackInput).trim().toUpperCase();
    if (!targetId) return;

    const match = complaints.find((item) => item.id.toUpperCase() === targetId);
    if (match) {
      setTrackedComplaintId(match.id);
      setTrackNotFound(false);
    } else {
      setTrackedComplaintId(null);
      setTrackNotFound(true);
    }
  };

  const handleCopyId = async (id: string) => {
    const ok = await copyTextToClipboard(id);
    setCopyStatus(
      ok
        ? `Complaint ID copied: ${id}`
        : `Please copy your Complaint ID manually: ${id}`,
    );
  };

  const statusColorClass = (status: ComplaintStatus) => {
    if (status === 'resolved') return 'text-[#0E9F6E] dark:text-[#19C37D]';
    if (status === 'in_progress') return 'text-[#0284C7] dark:text-[#38BDF8]';
    if (status === 'under_review') return 'text-[#4F46E5] dark:text-[#818CF8]';
    return 'text-[#B45309] dark:text-[#F59E0B]';
  };

  const activeTrackStep = trackedComplaint
    ? STATUS_ORDER.indexOf(trackedComplaint.status)
    : -1;

  const navItems: { id: VillagerTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: 'Dashboard Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'report', label: 'Report a Problem', icon: <FilePlus2 className="h-4 w-4" /> },
    { id: 'track', label: 'Track Complaint', icon: <Search className="h-4 w-4" /> },
    {
      id: 'history',
      label: 'Complaint History',
      icon: <ClipboardList className="h-4 w-4" />,
      count: myComplaints.length,
    },
    {
      id: 'announcements',
      label: 'Announcements',
      icon: <Megaphone className="h-4 w-4" />,
      count: announcements.length,
    },
  ];

  const activeTitle = navItems.find((item) => item.id === activeTab)?.label ?? 'Dashboard Overview';

  return (
    <div className="page-enter min-h-[calc(100vh-4rem)] bg-[#F4F7FB] text-[#0B172A] lg:flex dark:bg-[#080F1C] dark:text-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#D8E2EE] bg-white lg:flex lg:flex-col dark:border-[#1C2E4A] dark:bg-[#101B2D]">
        <div className="border-b border-[#E5EDF5] p-5 dark:border-[#1C2E4A]">
          <div className="text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
            Villager Portal · {user.ward}
          </div>
          <div className="mt-1 truncate text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
            {user.name}
          </div>
          <div className="mt-0.5 truncate text-xs text-[#64748B] dark:text-[#8A9BB2]">
            {user.email}
          </div>
        </div>

        <nav aria-label="Villager dashboard sections" className="flex-1 space-y-1 p-3.5">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-10 w-full items-center justify-between rounded-lg px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0E9F6E]/12 font-semibold text-[#0E9F6E] dark:bg-[#19C37D]/14 dark:text-[#19C37D]'
                    : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B172A] dark:text-[#A7B3C5] dark:hover:bg-[#152238] dark:hover:text-[#F8FAFC]'
                }`}
              >
                <span className="flex items-center gap-2.5 whitespace-nowrap">
                  {item.icon}
                  {item.label}
                </span>
                {typeof item.count === 'number' && (
                  <span className="font-mono text-xs tabular-nums opacity-80">{item.count}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-[#E5EDF5] p-4 dark:border-[#1C2E4A]">
          {onOpenCleanEarn && (
            <button
              type="button"
              onClick={onOpenCleanEarn}
              className="flex min-h-9 w-full items-center justify-center gap-2 rounded-lg border border-[#0E9F6E]/40 bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#065F46] hover:bg-[#D1FAE5] dark:border-[#19C37D]/40 dark:bg-[#0C2621] dark:text-[#19C37D] dark:hover:bg-[#10352D] cursor-pointer"
            >
              <Recycle className="h-3.5 w-3.5" />
              Clean &amp; Earn Rewards
            </button>
          )}
          <button
            type="button"
            onClick={onGoHome}
            className="flex min-h-9 w-full items-center justify-center gap-2 rounded-lg border border-[#CBD8E6] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B172A] hover:bg-[#F4F7FB] dark:border-[#243958] dark:bg-[#152238] dark:text-[#F8FAFC] dark:hover:bg-[#1C2E4A] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.nav.backToHome}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex min-h-9 w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/20 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            {t.nav.logout}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#040812]/65 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col border-r border-[#D8E2EE] bg-white shadow-2xl dark:border-[#1C2E4A] dark:bg-[#101B2D]">
            <div className="flex h-14 items-center justify-between border-b border-[#E5EDF5] px-4 dark:border-[#1C2E4A]">
              <span className="font-semibold text-[#0B172A] dark:text-[#F8FAFC]">{user.name}</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8E2EE] dark:border-[#243958]"
                aria-label="Close sidebar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3.5">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`flex min-h-11 w-full items-center justify-between rounded-lg px-3.5 text-sm font-medium ${
                    activeTab === item.id
                      ? 'bg-[#0E9F6E]/12 font-semibold text-[#0E9F6E] dark:bg-[#19C37D]/14 dark:text-[#19C37D]'
                      : 'text-[#475569] dark:text-[#A7B3C5]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    {item.label}
                  </span>
                  {typeof item.count === 'number' && (
                    <span className="font-mono text-xs tabular-nums">{item.count}</span>
                  )}
                </button>
              ))}
            </nav>
            <div className="space-y-2 border-t border-[#E5EDF5] p-4 dark:border-[#1C2E4A]">
              {onOpenCleanEarn && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    onOpenCleanEarn();
                  }}
                  className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#0E9F6E]/40 bg-[#ECFDF5] text-xs font-semibold text-[#065F46] dark:border-[#19C37D]/40 dark:bg-[#0C2621] dark:text-[#19C37D]"
                >
                  <Recycle className="h-3.5 w-3.5" />
                  Clean &amp; Earn Rewards
                </button>
              )}
              <button
                type="button"
                onClick={onLogout}
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-red-200 text-xs font-semibold text-red-600 dark:border-red-500/30 dark:text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                {t.nav.logout}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sub-toolbar */}
        <div className="flex items-center justify-between gap-4 border-b border-[#D8E2EE] bg-white/80 px-4 py-3.5 backdrop-blur-xs sm:px-6 lg:px-8 dark:border-[#1C2E4A] dark:bg-[#101B2D]/80">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D8E2EE] lg:hidden dark:border-[#243958] cursor-pointer"
              aria-label="Open villager menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="truncate text-sm text-[#475569] dark:text-[#A7B3C5]">
              <span className="hidden sm:inline">Villager Dashboard</span>
              <span className="mx-2 hidden opacity-50 sm:inline">/</span>
              <span className="font-semibold text-[#0B172A] dark:text-[#F8FAFC]">{activeTitle}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('report')}
            className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-lg bg-[#0E9F6E] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] whitespace-nowrap cursor-pointer"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            New Complaint
          </button>
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 p-4 sm:p-6 lg:p-8">
          {/* TAB 1: OVERVIEW WITH KPI CARDS + CHARTS + RECENT ACTIVITY */}
          {activeTab === 'overview' && (
            <>
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#0B172A] sm:text-3xl dark:text-[#F8FAFC]">
                  Welcome back, {user.name}
                </h1>
                <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                  Monitor real-time village complaint progress, file new ward issues, and stay
                  updated with Gram Panchayat announcements.
                </p>
              </div>

              {/* 4 KPI Summary Cards */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-xl border border-[#D8E2EE] bg-white p-5 transition-transform duration-150 hover:-translate-y-0.5 dark:border-[#1E3250] dark:bg-[#152238]">
                  <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                    <span>Total Complaints</span>
                    <ClipboardList className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                  </div>
                  <div className="mt-3 font-mono text-3xl font-bold text-[#0B172A] tabular-nums dark:text-[#F8FAFC]">
                    {totalCount}
                  </div>
                  <div className="mt-1 text-xs text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
                    {myComplaints.length} submitted by you
                  </div>
                </div>

                <div className="rounded-xl border border-[#D8E2EE] bg-white p-5 transition-transform duration-150 hover:-translate-y-0.5 dark:border-[#1E3250] dark:bg-[#152238]">
                  <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                    <span>Pending</span>
                    <Clock className="h-4 w-4 text-[#D97706] dark:text-[#F59E0B]" />
                  </div>
                  <div className="mt-3 font-mono text-3xl font-bold text-[#B45309] tabular-nums dark:text-[#F59E0B]">
                    {pendingCount}
                  </div>
                  <div className="mt-1 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                    Awaiting field action
                  </div>
                </div>

                <div className="rounded-xl border border-[#D8E2EE] bg-white p-5 transition-transform duration-150 hover:-translate-y-0.5 dark:border-[#1E3250] dark:bg-[#152238]">
                  <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                    <span>In Progress</span>
                    <Wrench className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                  </div>
                  <div className="mt-3 font-mono text-3xl font-bold text-[#0284C7] tabular-nums dark:text-[#38BDF8]">
                    {inProgressCount}
                  </div>
                  <div className="mt-1 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                    Ward engineers active
                  </div>
                </div>

                <div className="rounded-xl border border-[#D8E2EE] bg-white p-5 transition-transform duration-150 hover:-translate-y-0.5 dark:border-[#1E3250] dark:bg-[#152238]">
                  <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                    <span>Resolved</span>
                    <CheckCircle2 className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
                  </div>
                  <div className="mt-3 font-mono text-3xl font-bold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
                    {resolvedCount}
                  </div>
                  <div className="mt-1 text-xs text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
                    {totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 0}% completion
                  </div>
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid gap-6 lg:grid-cols-2">
                <ComplaintStatusDonut complaints={complaints} />
                <CategoryBarChart
                  complaints={complaints}
                  categoryLabels={t.categoryLabels}
                />
              </div>

              {/* Recent Activity Feed */}
              <section className="rounded-xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                    Recent Complaint Activity
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className="text-xs font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8] cursor-pointer"
                  >
                    View All History
                  </button>
                </div>

                <div className="mt-4 divide-y divide-[#E5EDF5] dark:divide-[#1E3250]">
                  {complaints.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                          <span className="font-mono font-semibold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
                            {item.id}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{t.categoryLabels[item.category]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{item.submittedAt}</span>
                        </div>
                        <p className="mt-0.5 truncate text-sm font-medium text-[#0B172A] dark:text-[#F8FAFC]">
                          {getComplaintArea(item)} — {getComplaintCross(item)}
                        </p>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <span className={`text-xs font-semibold ${statusColorClass(item.status)}`}>
                          {t.statusLabels[item.status]}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setTrackInput(item.id);
                            setTrackedComplaintId(item.id);
                            setTrackNotFound(false);
                            setActiveTab('track');
                          }}
                          className="text-xs font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8] cursor-pointer"
                        >
                          Track
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* TAB 2: REPORT A PROBLEM */}
          {activeTab === 'report' && (
            <section
              id="report"
              className="mx-auto max-w-3xl rounded-xl border border-[#D8E2EE] bg-white p-6 sm:p-8 dark:border-[#1E3250] dark:bg-[#152238]"
            >
              <h1 className="font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                Report a Village Problem
              </h1>
              <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                Submitted grievances generate a unique Complaint ID immediately and synchronize with
                the Gram Panchayat Admin Dashboard.
              </p>

              <form onSubmit={handleReportSubmit} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="vd-category"
                    className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Complaint Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="vd-category"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value as '' | ComplaintCategory)}
                    className={INPUT_CLASS}
                  >
                    <option value="">Select Category</option>
                    <option value="road">{t.categoryLabels.road}</option>
                    <option value="water">{t.categoryLabels.water}</option>
                    <option value="streetlight">{t.categoryLabels.streetlight}</option>
                    <option value="sanitation">{t.categoryLabels.sanitation}</option>
                    <option value="drainage">{t.categoryLabels.drainage}</option>
                    <option value="other">{t.categoryLabels.other}</option>
                  </select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="vd-area"
                      className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Area / Locality Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="vd-area"
                      type="text"
                      required
                      value={areaName}
                      onChange={(e) => setAreaName(e.target.value)}
                      placeholder="Enter your area or locality name"
                      autoComplete="address-level3"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="vd-cross"
                      className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Cross / Street Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="vd-cross"
                      type="text"
                      required
                      value={crossName}
                      onChange={(e) => setCrossName(e.target.value)}
                      placeholder="Enter your cross number or street name"
                      autoComplete="street-address"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="vd-description"
                    className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Describe Your Problem
                  </label>
                  <textarea
                    id="vd-description"
                    rows={4}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Explain the problem clearly..."
                    className={INPUT_CLASS}
                  />
                </div>

                {formError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300"
                  >
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#0E9F6E] px-6 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#0B875D] disabled:opacity-60 dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Submit Complaint
                    </>
                  )}
                </button>
              </form>

              {submittedComplaint && (
                <div
                  ref={submitResultRef}
                  role="status"
                  className="mt-6 rounded-xl border border-[#0E9F6E]/35 bg-[#ECFDF5] p-6 dark:border-[#19C37D]/40 dark:bg-[#0C2621]"
                >
                  <div className="flex items-center gap-2 text-[#065F46] dark:text-[#19C37D]">
                    <CheckCircle2 className="h-5 w-5" />
                    <h3 className="text-base font-semibold">Complaint Submitted Successfully</h3>
                  </div>
                  <p className="mt-2 text-sm text-[#334155] dark:text-[#CBD5E1]">
                    Your Complaint ID is:
                  </p>

                  <div
                    id="newComplaintId"
                    className="my-3 font-mono text-2xl font-bold tracking-tight text-[#0E9F6E] tabular-nums sm:text-3xl dark:text-[#19C37D]"
                  >
                    {submittedComplaint.id}
                  </div>

                  <div className="mb-4 grid gap-2 rounded-lg border border-[#0E9F6E]/20 bg-white/70 px-3.5 py-2.5 text-xs sm:grid-cols-2 dark:border-[#19C37D]/20 dark:bg-[#08151B]/60">
                    <div>
                      <span className="text-[#64748B] dark:text-[#8A9BB2]">Area / Locality: </span>
                      <span className="font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                        {getComplaintArea(submittedComplaint)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B] dark:text-[#8A9BB2]">Cross / Street: </span>
                      <span className="font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                        {getComplaintCross(submittedComplaint)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleCopyId(submittedComplaint.id)}
                      className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#0E9F6E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] cursor-pointer"
                    >
                      {copyStatus ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      Copy Complaint ID
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTrackInput(submittedComplaint.id);
                        handleTrackLookup(undefined, submittedComplaint.id);
                        setActiveTab('track');
                      }}
                      className="inline-flex min-h-10 items-center rounded-lg border border-[#CBD8E6] bg-white px-4 py-2 text-sm font-semibold text-[#0284C7] hover:bg-[#F0F9FF] dark:border-[#243958] dark:bg-[#101B2D] dark:text-[#38BDF8] dark:hover:bg-[#152238] cursor-pointer"
                    >
                      Track Now
                    </button>
                  </div>

                  {copyStatus && (
                    <p className="mt-3 text-xs font-semibold text-[#065F46] dark:text-[#19C37D]">
                      {copyStatus}
                    </p>
                  )}
                </div>
              )}
            </section>
          )}

          {/* TAB 3: TRACK COMPLAINT */}
          {activeTab === 'track' && (
            <section
              id="track"
              className="mx-auto max-w-3xl rounded-xl border border-[#D8E2EE] bg-white p-6 sm:p-8 dark:border-[#1E3250] dark:bg-[#152238]"
            >
              <h1 className="font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                Track Your Complaint
              </h1>
              <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                Enter your Complaint ID to inspect current verification stage and official remarks.
              </p>

              <form onSubmit={handleTrackLookup} className="mt-5 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                  <input
                    id="vd-track-id"
                    type="text"
                    value={trackInput}
                    onChange={(e) => {
                      setTrackInput(e.target.value);
                      setTrackNotFound(false);
                    }}
                    placeholder="Example: GC-2026-00125"
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2.5 pl-10 pr-3.5 font-mono text-sm text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] focus:border-[#0284C7] focus:bg-white dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#38BDF8] dark:focus:bg-[#1C2B42]"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-10 shrink-0 rounded-lg bg-[#0284C7] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0369A1] dark:bg-[#38BDF8] dark:text-[#04131E] dark:hover:bg-[#7DD3FC] whitespace-nowrap cursor-pointer"
                >
                  Track Status
                </button>
              </form>

              {trackNotFound && (
                <div
                  role="alert"
                  className="mt-5 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300"
                >
                  Complaint not found. Please check your Complaint ID and try again.
                </div>
              )}

              {trackedComplaint && (
                <div className="mt-6 rounded-xl border border-[#D8E2EE] bg-[#F8FAFC] p-5 dark:border-[#223654] dark:bg-[#101B2D]">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E2E8F0] pb-3 dark:border-[#1E3250]">
                    <span className="font-mono text-base font-bold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
                      {trackedComplaint.id}
                    </span>
                    <span
                      className={`text-xs font-semibold ${statusColorClass(trackedComplaint.status)}`}
                    >
                      {t.statusLabels[trackedComplaint.status]}
                    </span>
                  </div>

                  <dl className="mt-4 space-y-2.5 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#475569] dark:text-[#A7B3C5]">Category</dt>
                      <dd className="font-medium text-[#0B172A] dark:text-[#F8FAFC]">
                        {t.categoryLabels[trackedComplaint.category]}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#475569] dark:text-[#A7B3C5]">Submitted Date</dt>
                      <dd className="font-mono text-xs text-[#0B172A] tabular-nums dark:text-[#F8FAFC]">
                        {trackedComplaint.submittedAt}
                      </dd>
                    </div>
                    <div className="grid gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs sm:grid-cols-2 dark:border-[#1E3250] dark:bg-[#0D1727]">
                      <div>
                        <dt className="text-[11px] text-[#64748B] dark:text-[#8A9BB2]">
                          Area / Locality
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                          {getComplaintArea(trackedComplaint)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-[#64748B] dark:text-[#8A9BB2]">
                          Cross / Street
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                          {getComplaintCross(trackedComplaint)}
                        </dd>
                      </div>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                        Description
                      </dt>
                      <dd className="mt-0.5 text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
                        {trackedComplaint.description}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#E2E8F0] pt-4 sm:grid-cols-4 dark:border-[#1E3250]">
                    {STATUS_ORDER.map((step, idx) => {
                      const done = idx <= activeTrackStep;
                      return (
                        <div key={step} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full ${
                              done
                                ? 'bg-[#0E9F6E] dark:bg-[#19C37D]'
                                : 'bg-[#DCE5EE] dark:bg-[#1E3250]'
                            }`}
                          />
                          <div
                            className={`text-[11px] font-medium ${
                              done
                                ? 'text-[#0B172A] dark:text-[#F8FAFC]'
                                : 'text-[#64748B] dark:text-[#687C99]'
                            }`}
                          >
                            {t.statusLabels[step]}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 border-t border-[#E2E8F0] pt-3.5 dark:border-[#1E3250]">
                    <div className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                      Gram Panchayat Remarks
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                      {trackedComplaint.adminRemark}
                    </p>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* TAB 4: COMPLAINT HISTORY TABLE */}
          {activeTab === 'history' && (
            <section className="rounded-xl border border-[#D8E2EE] bg-white p-6 sm:p-7 dark:border-[#1E3250] dark:bg-[#152238]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h1 className="font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                    Complaint History
                  </h1>
                  <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                    All submitted complaints with live status synchronized from the Admin Dashboard.
                  </p>
                </div>

                <div className="inline-flex items-center gap-1 self-start rounded-lg bg-[#EBF1F8] p-1 dark:bg-[#0D1727]">
                  <button
                    type="button"
                    onClick={() => setHistoryScope('all')}
                    className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      historyScope === 'all'
                        ? 'bg-white text-[#0E9F6E] shadow-xs dark:bg-[#152238] dark:text-[#19C37D]'
                        : 'text-[#475569] hover:text-[#0B172A] dark:text-[#A7B3C5] dark:hover:text-[#F8FAFC]'
                    }`}
                  >
                    All ({complaints.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistoryScope('mine')}
                    className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      historyScope === 'mine'
                        ? 'bg-white text-[#0E9F6E] shadow-xs dark:bg-[#152238] dark:text-[#19C37D]'
                        : 'text-[#475569] hover:text-[#0B172A] dark:text-[#A7B3C5] dark:hover:text-[#F8FAFC]'
                    }`}
                  >
                    My Complaints ({myComplaints.length})
                  </button>
                </div>
              </div>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#D8E2EE] bg-[#F4F7FB] text-xs font-semibold text-[#475569] dark:border-[#1E3250] dark:bg-[#101B2D] dark:text-[#A7B3C5]">
                      <th className="px-4 py-3">Complaint ID</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Area / Locality</th>
                      <th className="px-4 py-3">Cross / Street</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EDF5] dark:divide-[#1E3250]">
                    {displayedHistory.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-10 text-center text-sm text-[#475569] dark:text-[#A7B3C5]"
                        >
                          No complaints found in this view yet.
                        </td>
                      </tr>
                    ) : (
                      displayedHistory.map((item) => (
                        <tr
                          key={item.id}
                          className="transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#192842]"
                        >
                          <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#0E9F6E] tabular-nums whitespace-nowrap dark:text-[#19C37D]">
                            {item.id}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-[#0B172A] whitespace-nowrap dark:text-[#F8FAFC]">
                            {t.categoryLabels[item.category]}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-medium text-[#0B172A] dark:text-[#F8FAFC]">
                            {getComplaintArea(item)}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-[#334155] dark:text-[#CBD5E1]">
                            {getComplaintCross(item)}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap dark:text-[#A7B3C5]">
                            {item.submittedAt}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span
                              className={`text-xs font-semibold ${statusColorClass(item.status)}`}
                            >
                              {t.statusLabels[item.status]}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setTrackInput(item.id);
                                setTrackedComplaintId(item.id);
                                setTrackNotFound(false);
                                setActiveTab('track');
                              }}
                              className="text-xs font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8] cursor-pointer"
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* TAB 5: ANNOUNCEMENTS */}
          {activeTab === 'announcements' && (
            <section
              id="village-updates"
              className="rounded-xl border border-[#D8E2EE] bg-white p-6 sm:p-7 dark:border-[#1E3250] dark:bg-[#152238]"
            >
              <h1 className="font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                Village Announcements
              </h1>
              <div className="mt-5 divide-y divide-[#E5EDF5] dark:divide-[#1E3250]">
                {announcements.map((ann) => (
                  <article key={ann.id} className="py-4 first:pt-1 last:pb-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
                      <span>{ann.publishedAt}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ann.wardScope}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ann.publishedBy}</span>
                      {ann.urgent && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#D97706] dark:text-[#F59E0B]">
                            {t.civicHub.urgentLabel}
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-1.5 text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                      {ann.title[lang]}
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                      {ann.summary[lang]}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
};
