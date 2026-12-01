import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Plus,
  Recycle,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  AdminAuditLogEntry,
  Announcement,
  AnnouncementCategory,
  Complaint,
  ComplaintCategory,
  ComplaintStatus,
  Language,
  ThemeMode,
  UserAccount,
  UserRole,
} from '../types/gramconnect';
import { TranslationDictionary } from '../data/translations';
import { auth, isFirebaseConfigured } from '../firebase';
import { GramConnectLogoMark } from './Header';
import {
  CategoryBarChart,
  ComplaintStatusDonut,
  WardActivityChart,
} from './AnalyticsCharts';
import {
  CoinTransaction,
  RewardRedemption,
  WasteCategory,
  WasteReport,
} from '../types/cleanEarn';
import { CleanEarnAdminPanel } from './CleanEarnAdminPanel';
import { AdminAccountSettings } from './AdminAccountSettings';
import { AdminAuthView } from './AdminAuthView';
import { AdminInviteCode } from '../services/adminAccountService';
import { getComplaintArea, getComplaintCross } from '../utils/complaintLocation';

export type AdminTab =
  | 'overview'
  | 'complaints'
  | 'clean-earn'
  | 'announcements'
  | 'users'
  | 'account-settings';

interface AdminDashboardProps {
  t: TranslationDictionary;
  lang: Language;
  theme: ThemeMode;
  onToggleTheme: () => void;
  currentUser: UserAccount | null;
  complaints: Complaint[];
  announcements: Announcement[];
  users: UserAccount[];
  cleanEarnReports: WasteReport[];
  cleanEarnTransactions: CoinTransaction[];
  cleanEarnRedemptions: RewardRedemption[];
  onVerifyWasteReport: (params: {
    reportId: string;
    decision: 'Under Review' | 'Approved' | 'Rejected' | 'Duplicate';
    verifiedCategory: WasteCategory;
    adminRemark: string;
  }) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onReviewRedemption: (params: {
    redemptionId: string;
    decision: 'Approved' | 'Rejected';
    adminRemark: string;
  }) => { ok: boolean; error?: string };
  onAdminLogin: (
    usernameOrEmail: string,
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
  onUpdateComplaint: (id: string, status: ComplaintStatus, adminRemark: string) => void;
  onAddAnnouncement: (payload: {
    title: string;
    summary: string;
    category: AnnouncementCategory;
    wardScope: string;
    urgent: boolean;
  }) => void;
  onDeleteAnnouncement: (id: string) => void;
  onUpdateUserRole: (userId: string, role: UserRole) => { ok: boolean; reason?: string };
  onAddUserByAdmin: (payload: {
    name: string;
    email: string;
    mobile: string;
    ward: string;
    role: UserRole;
    password: string;
  }) => { ok: boolean; error?: string };
  auditLogs: AdminAuditLogEntry[];
  onAppendAuditLog: (entry: AdminAuditLogEntry) => void;
  onSelfEmailPending: (adminId: string, pendingEmail: string) => void;
  onSelfEmailVerified: (adminId: string, verifiedEmail: string) => void;
  onSelfPasswordChanged: (adminId: string, newPassword: string) => void;
  onSuperAdminCreateAdmin: (payload: {
    name: string;
    email: string;
    mobile: string;
    ward: string;
    firebaseUid?: string;
  }) => { ok: boolean; error?: string; createdId?: string };
  onDeveloperUpdateAdminEmail: (
    targetAdminId: string,
    newEmail: string,
  ) => { ok: boolean; error?: string };
  onSuperAdminSetAdminActive: (
    targetAdminId: string,
    isActive: boolean,
  ) => { ok: boolean; error?: string };
  onDeveloperRevokeAdminAccess: (
    targetAdminId: string,
  ) => { ok: boolean; error?: string };
  adminInviteCodes: AdminInviteCode[];
  onGenerateAdminInviteCode: () => { ok: boolean; code?: string; error?: string };
  onRevokeAdminInviteCode: (code: string) => void;
  onGoHome: () => void;
  onLogout: () => void;
  initialTab?: AdminTab;
  initialAuthTab?: 'login' | 'register';
}

const ADMIN_INPUT_CLASS =
  'w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] transition-colors focus:border-[#0E9F6E] focus:bg-white dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  t,
  lang,
  theme,
  onToggleTheme,
  currentUser,
  complaints,
  announcements,
  users,
  cleanEarnReports,
  cleanEarnTransactions,
  cleanEarnRedemptions,
  onVerifyWasteReport,
  onReviewRedemption,
  onAdminLogin,
  onAdminGoogleLogin,
  onAdminRegister,
  onUpdateComplaint,
  onAddAnnouncement,
  onDeleteAnnouncement,
  onUpdateUserRole,
  onAddUserByAdmin,
  auditLogs,
  onAppendAuditLog,
  onSelfEmailPending,
  onSelfEmailVerified,
  onSelfPasswordChanged,
  onSuperAdminCreateAdmin,
  onDeveloperUpdateAdminEmail,
  onSuperAdminSetAdminActive,
  onDeveloperRevokeAdminAccess,
  adminInviteCodes,
  onGenerateAdminInviteCode,
  onRevokeAdminInviteCode,
  onGoHome,
  onLogout,
  initialTab = 'overview',
  initialAuthTab = 'login',
}) => {
  // Authenticated Admin workspace state
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Complaints filter & per-row draft state
  const [complaintSearch, setComplaintSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState<string>('all');
  const [crossFilter, setCrossFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | ComplaintStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ComplaintCategory>('all');
  const [rowDrafts, setRowDrafts] = useState<
    Record<string, { status: ComplaintStatus; remark: string }>
  >({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Announcement form state
  const [annTitle, setAnnTitle] = useState('');
  const [annSummary, setAnnSummary] = useState('');
  const [annCategory, setAnnCategory] = useState<AnnouncementCategory>('general');
  const [annWardScope, setAnnWardScope] = useState('All Areas');
  const [annUrgent, setAnnUrgent] = useState(false);

  // User role management state
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [roleError, setRoleError] = useState<string | null>(null);
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserMobile, setNewUserMobile] = useState('');
  const [newUserWard, setNewUserWard] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('officer');
  const [newUserPassword, setNewUserPassword] = useState('Panchayat@123');
  const [addUserError, setAddUserError] = useState('');

  useEffect(() => {
    setRowDrafts((prev) => {
      const next: Record<string, { status: ComplaintStatus; remark: string }> = {};
      complaints.forEach((c) => {
        next[c.id] = prev[c.id] ?? { status: c.status, remark: c.adminRemark };
      });
      return next;
    });
  }, [complaints]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  // STRICT RBAC GATE: Only authenticated, active, non-revoked administrators may view the Admin Dashboard
  if (
    !currentUser ||
    currentUser.role !== 'admin' ||
    currentUser.accessRevoked ||
    currentUser.isActive === false
  ) {
    return (
      <AdminAuthView
        initialTab={initialAuthTab}
        currentUser={currentUser}
        users={users}
        onAdminLogin={onAdminLogin}
        onAdminGoogleLogin={onAdminGoogleLogin}
        onAdminRegister={onAdminRegister}
        onGoHome={onGoHome}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />
    );
  }

  // Computed KPI Metrics from live complaints
  const submittedCount = complaints.filter((c) => c.status === 'pending').length;
  const underReviewCount = complaints.filter((c) => c.status === 'under_review').length;
  const inProgressCount = complaints.filter((c) => c.status === 'in_progress').length;
  const resolvedCount = complaints.filter((c) => c.status === 'resolved').length;
  const resolutionRate =
    complaints.length > 0 ? Math.round((resolvedCount / complaints.length) * 100) : 0;

  const availableAreas = useMemo(() => {
    const unique = new Set<string>();
    complaints.forEach((c) => {
      const area = getComplaintArea(c);
      if (area && area !== 'Not specified') {
        unique.add(area);
      }
    });
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [complaints]);

  const filteredComplaints = useMemo(() => {
    const q = complaintSearch.trim().toLowerCase();
    const crossQ = crossFilter.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;

      const area = getComplaintArea(c);
      const cross = getComplaintCross(c);

      if (areaFilter !== 'all' && area.toLowerCase() !== areaFilter.toLowerCase()) {
        return false;
      }

      if (
        crossQ &&
        !cross.toLowerCase().includes(crossQ) &&
        !c.location.toLowerCase().includes(crossQ)
      ) {
        return false;
      }

      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.citizenName.toLowerCase().includes(q) ||
        area.toLowerCase().includes(q) ||
        cross.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.ward.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [complaints, complaintSearch, areaFilter, crossFilter, statusFilter, categoryFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.mobile.includes(q) ||
        u.ward.toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, roleFilter]);

  const handleSaveRow = (complaint: Complaint) => {
    const draft = rowDrafts[complaint.id] ?? {
      status: complaint.status,
      remark: complaint.adminRemark,
    };
    onUpdateComplaint(complaint.id, draft.status, draft.remark.trim());
    showToast(`Complaint ${complaint.id} updated successfully.`);
  };

  const handleQuickStatus = (complaint: Complaint, nextStatus: ComplaintStatus) => {
    setRowDrafts((prev) => ({
      ...prev,
      [complaint.id]: {
        status: nextStatus,
        remark: prev[complaint.id]?.remark ?? complaint.adminRemark,
      },
    }));
    onUpdateComplaint(complaint.id, nextStatus, complaint.adminRemark);
    showToast(`Updated ${complaint.id} to ${t.statusLabels[nextStatus]}.`);
  };

  const handlePostAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (annTitle.trim().length < 4 || annSummary.trim().length < 10) return;
    onAddAnnouncement({
      title: annTitle.trim(),
      summary: annSummary.trim(),
      category: annCategory,
      wardScope: annWardScope,
      urgent: annUrgent,
    });
    setAnnTitle('');
    setAnnSummary('');
    setAnnCategory('general');
    setAnnWardScope('All Areas');
    setAnnUrgent(false);
    showToast('New village announcement published to public portal.');
  };

  const handleRoleSelect = (userId: string, role: UserRole) => {
    const res = onUpdateUserRole(userId, role);
    if (!res.ok) {
      setRoleError(res.reason ?? 'Unable to update role.');
      return;
    }
    setRoleError(null);
    showToast('User role permissions updated.');
  };

  const handleCreateStaffUser = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedMobile = newUserMobile.replace(/\D/g, '');
    if (!/^[0-9]{10}$/.test(cleanedMobile)) {
      setAddUserError('Enter a valid 10-digit mobile number.');
      return;
    }
    if (newUserPassword.length < 8) {
      setAddUserError('Password must be at least 8 characters.');
      return;
    }
    const res = onAddUserByAdmin({
      name: newUserName.trim(),
      email: newUserEmail.trim().toLowerCase(),
      mobile: cleanedMobile,
      ward: newUserWard,
      role: newUserRole,
      password: newUserPassword,
    });
    if (!res.ok) {
      setAddUserError(
        res.error === 'EMAIL_EXISTS' ? 'Email already registered.' : 'Failed to create user.',
      );
      return;
    }
    setNewUserName('');
    setNewUserEmail('');
    setNewUserMobile('');
    setAddUserError('');
    setShowAddUser(false);
    showToast('New account created and assigned.');
  };

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: 'Analytics & Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: 'complaints',
      label: 'Complaints Queue',
      icon: <ClipboardList className="h-4 w-4" />,
      count: complaints.length,
    },
    {
      id: 'clean-earn',
      label: 'Clean & Earn',
      icon: <Recycle className="h-4 w-4" />,
      count: cleanEarnReports.length,
    },
    {
      id: 'announcements',
      label: 'Announcements',
      icon: <Megaphone className="h-4 w-4" />,
      count: announcements.length,
    },
    {
      id: 'users',
      label: 'User Roles',
      icon: <Users className="h-4 w-4" />,
      count: users.length,
    },
    {
      id: 'account-settings',
      label: 'Account Settings',
      icon: <Settings className="h-4 w-4" />,
    },
  ];

  const activeSectionTitle = navItems.find((item) => item.id === activeTab)?.label ?? 'Overview';
  const firebaseAuthActive = Boolean(isFirebaseConfigured && auth?.currentUser);

  return (
    <div className="page-enter min-h-[calc(100vh-4rem)] bg-[#F4F7FB] text-[#0B172A] lg:flex dark:bg-[#080F1C] dark:text-[#F8FAFC]">
      {/* Desktop Sidebar (264px) */}
      <aside className="hidden w-66 shrink-0 border-r border-[#D8E2EE] bg-white lg:flex lg:flex-col dark:border-[#1C2E4A] dark:bg-[#101B2D]">
        <div className="flex h-16 items-center gap-2.5 border-b border-[#E5EDF5] px-5 dark:border-[#1C2E4A]">
          <GramConnectLogoMark className="h-7 w-7" />
          <button
            type="button"
            onClick={onGoHome}
            className="font-display text-lg font-bold tracking-tight text-[#0B172A] dark:text-[#F8FAFC] cursor-pointer"
          >
            Gram<span className="text-[#0E9F6E] dark:text-[#19C37D]">Connect</span> Admin
          </button>
        </div>

        <nav aria-label="Admin sections" className="flex-1 space-y-1 p-3.5">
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

        <div className="border-t border-[#E5EDF5] p-4 dark:border-[#1C2E4A]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
            <ShieldCheck className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
            <span className="truncate">{currentUser.name}</span>
          </div>
          <div className="mt-0.5 truncate text-xs text-[#64748B] dark:text-[#8A9BB2]">
            {currentUser.email}
          </div>
          <div className="mt-1.5 text-[11px] font-medium text-[#0284C7] dark:text-[#38BDF8]">
            {firebaseAuthActive ? 'Firebase Auth Verified' : 'RBAC Admin Protection Active'}
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('account-settings')}
              className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-[#0E9F6E]/35 bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#0E9F6E] hover:bg-[#D1FAE5] dark:border-[#19C37D]/35 dark:bg-[#0C2621] dark:text-[#19C37D] dark:hover:bg-[#12352E] whitespace-nowrap cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5" />
              Account Settings
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-[#CBD8E6] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B172A] hover:bg-[#F4F7FB] dark:border-[#243958] dark:bg-[#152238] dark:text-[#F8FAFC] dark:hover:bg-[#1C2E4A] whitespace-nowrap cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Public Website
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/20 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t.nav.logout}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#040812]/65 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col border-r border-[#D8E2EE] bg-white shadow-2xl dark:border-[#1C2E4A] dark:bg-[#101B2D]">
            <div className="flex h-14 items-center justify-between border-b border-[#E5EDF5] px-5 dark:border-[#1C2E4A]">
              <span className="font-display text-lg font-bold text-[#0B172A] dark:text-[#F8FAFC]">
                GramConnect Admin
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8E2EE] dark:border-[#243958]"
                aria-label="Close menu"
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
              <button
                type="button"
                onClick={onGoHome}
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#CBD8E6] text-xs font-semibold dark:border-[#243958]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Public Website
              </button>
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

      {/* Main Admin Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Contextual Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#D8E2EE] bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8 dark:border-[#1C2E4A] dark:bg-[#101B2D]/90">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#D8E2EE] lg:hidden dark:border-[#243958] cursor-pointer"
              aria-label="Open admin navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="truncate text-sm text-[#475569] dark:text-[#A7B3C5]">
              <span className="hidden sm:inline">Admin Console</span>
              <span className="mx-2 hidden opacity-50 sm:inline">/</span>
              <span className="font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                {activeSectionTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8E2EE] bg-[#F4F7FB] dark:border-[#243958] dark:bg-[#152238] cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-[#FBBF24]" />
              ) : (
                <Moon className="h-4 w-4 text-[#0284C7]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('announcements')}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-[#0E9F6E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Post Announcement
            </button>
          </div>
        </header>

        {/* Inline Toast Notification */}
        {toastMsg && (
          <div
            role="status"
            className="border-b border-[#0E9F6E]/30 bg-[#ECFDF5] px-4 py-2.5 text-sm font-medium text-[#065F46] sm:px-6 lg:px-8 dark:border-[#19C37D]/30 dark:bg-[#0C2621] dark:text-[#19C37D]"
          >
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 shrink-0" />
              <span>{toastMsg}</span>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {/* TAB 1: ANALYTICS & OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#0B172A] sm:text-3xl dark:text-[#F8FAFC]">
                  Welcome, {currentUser.name}
                </h1>
                <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                  Live village grievance metrics, area workload breakdown, and priority actions.
                </p>
              </div>

              {/* 4 KPI Summary Cards */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-xl border border-[#D8E2EE] bg-white p-5 dark:border-[#1E3250] dark:bg-[#152238]">
                  <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                    <span>Total Complaints</span>
                    <ClipboardList className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                  </div>
                  <div className="mt-3 font-mono text-3xl font-bold text-[#0B172A] tabular-nums dark:text-[#F8FAFC]">
                    {complaints.length}
                  </div>
                  <div className="mt-1 text-xs text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
                    {resolutionRate}% resolved overall
                  </div>
                </div>

                <div className="rounded-xl border border-[#D8E2EE] bg-white p-5 dark:border-[#1E3250] dark:bg-[#152238]">
                  <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                    <span>Submitted / Review</span>
                    <Clock className="h-4 w-4 text-[#D97706] dark:text-[#F59E0B]" />
                  </div>
                  <div className="mt-3 font-mono text-3xl font-bold text-[#B45309] tabular-nums dark:text-[#F59E0B]">
                    {submittedCount + underReviewCount}
                  </div>
                  <div className="mt-1 text-xs text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
                    {submittedCount} new · {underReviewCount} reviewing
                  </div>
                </div>

                <div className="rounded-xl border border-[#D8E2EE] bg-white p-5 dark:border-[#1E3250] dark:bg-[#152238]">
                  <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                    <span>In Progress</span>
                    <Wrench className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                  </div>
                  <div className="mt-3 font-mono text-3xl font-bold text-[#0284C7] tabular-nums dark:text-[#38BDF8]">
                    {inProgressCount}
                  </div>
                  <div className="mt-1 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                    Active field teams
                  </div>
                </div>

                <div className="rounded-xl border border-[#D8E2EE] bg-white p-5 dark:border-[#1E3250] dark:bg-[#152238]">
                  <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                    <span>Resolved</span>
                    <CheckCircle2 className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
                  </div>
                  <div className="mt-3 font-mono text-3xl font-bold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
                    {resolvedCount}
                  </div>
                  <div className="mt-1 text-xs text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
                    {users.length} registered accounts
                  </div>
                </div>
              </div>

              {/* Charts Grid */}
              <div className="grid gap-6 lg:grid-cols-2">
                <ComplaintStatusDonut complaints={complaints} />
                <WardActivityChart complaints={complaints} />
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <CategoryBarChart
                    complaints={complaints}
                    categoryLabels={t.categoryLabels}
                  />
                </div>

                <section className="rounded-xl border border-[#D8E2EE] bg-white p-6 lg:col-span-7 dark:border-[#1E3250] dark:bg-[#152238]">
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                      Quick Status Queue
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('complaints')}
                      className="text-xs font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8] whitespace-nowrap cursor-pointer"
                    >
                      Open Full Table
                    </button>
                  </div>

                  <div className="mt-4 divide-y divide-[#E5EDF5] dark:divide-[#1E3250]">
                    {complaints.slice(0, 5).map((c) => (
                      <div
                        key={c.id}
                        className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                            <span className="font-mono font-semibold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
                              {c.id}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{c.citizenName}</span>
                          </div>
                          <p className="mt-0.5 truncate text-sm font-medium text-[#0B172A] dark:text-[#F8FAFC]">
                            {getComplaintArea(c)} — {getComplaintCross(c)}
                          </p>
                        </div>

                        <select
                          aria-label={`Status for ${c.id}`}
                          value={c.status}
                          onChange={(e) =>
                            handleQuickStatus(c, e.target.value as ComplaintStatus)
                          }
                          className="min-h-9 shrink-0 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B172A] focus:border-[#0E9F6E] dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:focus:border-[#19C37D]"
                        >
                          <option value="pending">Submitted</option>
                          <option value="under_review">Under Review</option>
                          <option value="in_progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* TAB 2: COMPLAINT MANAGEMENT TABLE */}
          {activeTab === 'complaints' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#0B172A] sm:text-3xl dark:text-[#F8FAFC]">
                  Manage Village Complaints
                </h1>
                <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                  Search and filter complaints by Area / Locality, Cross / Street, Complaint ID,
                  status, or category, and save official updates without altering Complaint IDs.
                </p>
              </div>

              {/* Search & Filter Bar */}
              <div className="space-y-3">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                    <input
                      type="text"
                      value={complaintSearch}
                      onChange={(e) => setComplaintSearch(e.target.value)}
                      placeholder="Search by Complaint ID, villager, area, cross / street, or description..."
                      className="min-h-10 w-full rounded-lg border border-[#CBD5E1] bg-white pl-10 pr-3 text-sm text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] focus:border-[#0E9F6E] focus:bg-white dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap">
                    <select
                      aria-label="Filter by area or locality"
                      value={areaFilter}
                      onChange={(e) => setAreaFilter(e.target.value)}
                      className="min-h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0B172A] focus:border-[#0E9F6E] focus:bg-white dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]"
                    >
                      <option value="all">All Areas / Localities</option>
                      {availableAreas.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      aria-label="Filter by cross or street name"
                      value={crossFilter}
                      onChange={(e) => setCrossFilter(e.target.value)}
                      placeholder="Filter by cross / street..."
                      className="min-h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] focus:border-[#0E9F6E] focus:bg-white dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]"
                    />

                    <select
                      aria-label="Filter by status"
                      value={statusFilter}
                      onChange={(e) =>
                        setStatusFilter(e.target.value as 'all' | ComplaintStatus)
                      }
                      className="min-h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0B172A] focus:border-[#0E9F6E] focus:bg-white dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]"
                    >
                      <option value="all">All Statuses</option>
                      <option value="pending">Submitted</option>
                      <option value="under_review">Under Review</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                    </select>

                    <select
                      aria-label="Filter by category"
                      value={categoryFilter}
                      onChange={(e) =>
                        setCategoryFilter(e.target.value as 'all' | ComplaintCategory)
                      }
                      className="min-h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0B172A] focus:border-[#0E9F6E] focus:bg-white dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]"
                    >
                      <option value="all">All Categories</option>
                      {(Object.keys(t.categoryLabels) as ComplaintCategory[]).map((cat) => (
                        <option key={cat} value={cat}>
                          {t.categoryLabels[cat]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {(complaintSearch ||
                  areaFilter !== 'all' ||
                  crossFilter ||
                  statusFilter !== 'all' ||
                  categoryFilter !== 'all') && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#A7B3C5]">
                    <span>
                      Showing <strong className="font-mono">{filteredComplaints.length}</strong> of{' '}
                      <strong className="font-mono">{complaints.length}</strong> complaints
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setComplaintSearch('');
                        setAreaFilter('all');
                        setCrossFilter('');
                        setStatusFilter('all');
                        setCategoryFilter('all');
                      }}
                      className="font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8] cursor-pointer"
                    >
                      Clear all filters
                    </button>
                  </div>
                )}
              </div>

              {filteredComplaints.length === 0 ? (
                <div className="rounded-xl border border-[#D8E2EE] bg-white p-10 text-center dark:border-[#1E3250] dark:bg-[#152238]">
                  <p className="text-sm font-medium text-[#0B172A] dark:text-[#F8FAFC]">
                    No complaints match the current filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setComplaintSearch('');
                      setAreaFilter('all');
                      setCrossFilter('');
                      setStatusFilter('all');
                      setCategoryFilter('all');
                    }}
                    className="mt-3 text-sm font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8] cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#D8E2EE] bg-white dark:border-[#1E3250] dark:bg-[#152238]">
                  <table className="w-full min-w-[1060px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#D8E2EE] bg-[#F4F7FB] text-xs font-semibold text-[#475569] dark:border-[#1E3250] dark:bg-[#101B2D] dark:text-[#A7B3C5]">
                        <th className="px-4 py-3">Complaint ID</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Area / Locality</th>
                        <th className="px-4 py-3">Cross / Street</th>
                        <th className="px-4 py-3">Description</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Admin Remark</th>
                        <th className="px-4 py-3">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EDF5] dark:divide-[#1E3250]">
                      {filteredComplaints.map((c) => {
                        const draft = rowDrafts[c.id] ?? {
                          status: c.status,
                          remark: c.adminRemark,
                        };
                        const isDirty =
                          draft.status !== c.status || draft.remark !== c.adminRemark;

                        return (
                          <tr
                            key={c.id}
                            className="align-top transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#192842]"
                          >
                            <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#0E9F6E] tabular-nums whitespace-nowrap dark:text-[#19C37D]">
                              {c.id}
                              <div className="mt-1 font-sans font-normal text-[#64748B] dark:text-[#8A9BB2]">
                                {c.citizenName}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-xs font-medium text-[#0B172A] whitespace-nowrap dark:text-[#F8FAFC]">
                              {t.categoryLabels[c.category]}
                            </td>
                            <td className="max-w-[160px] px-4 py-3.5 text-xs font-medium text-[#0B172A] dark:text-[#F8FAFC]">
                              {getComplaintArea(c)}
                            </td>
                            <td className="max-w-[160px] px-4 py-3.5 text-xs text-[#334155] dark:text-[#CBD5E1]">
                              {getComplaintCross(c)}
                            </td>
                            <td className="max-w-[210px] px-4 py-3.5 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                              {c.description}
                            </td>
                            <td className="px-4 py-3.5 font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap dark:text-[#A7B3C5]">
                              {c.submittedAt}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <select
                                aria-label={`Status for ${c.id}`}
                                value={draft.status}
                                onChange={(e) =>
                                  setRowDrafts((prev) => ({
                                    ...prev,
                                    [c.id]: {
                                      ...draft,
                                      status: e.target.value as ComplaintStatus,
                                    },
                                  }))
                                }
                                className="min-h-9 min-w-[136px] rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B172A] focus:border-[#0E9F6E] dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:focus:border-[#19C37D]"
                              >
                                <option value="pending">Submitted</option>
                                <option value="under_review">Under Review</option>
                                <option value="in_progress">In Progress</option>
                                <option value="resolved">Resolved</option>
                              </select>
                            </td>
                            <td className="min-w-[190px] px-4 py-3.5">
                              <input
                                type="text"
                                aria-label={`Admin remark for ${c.id}`}
                                value={draft.remark}
                                onChange={(e) =>
                                  setRowDrafts((prev) => ({
                                    ...prev,
                                    [c.id]: {
                                      ...draft,
                                      remark: e.target.value,
                                    },
                                  }))
                                }
                                placeholder="Enter official remark"
                                className="min-h-9 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] focus:border-[#0E9F6E] focus:bg-white dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]"
                              />
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleSaveRow(c)}
                                className={`min-h-9 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                                  isDirty
                                    ? 'bg-[#0E9F6E] text-white hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F]'
                                    : 'border border-[#CBD8E6] bg-[#F8FAFC] text-[#334155] hover:bg-[#EEF3F8] dark:border-[#243958] dark:bg-[#101B2D] dark:text-[#CBD5E1] dark:hover:bg-[#1B2C47]'
                                }`}
                              >
                                Save
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ANNOUNCEMENTS PUBLISHER */}
          {activeTab === 'announcements' && (
            <div className="grid gap-8 lg:grid-cols-12">
              <section className="rounded-xl border border-[#D8E2EE] bg-white p-6 lg:col-span-5 dark:border-[#1E3250] dark:bg-[#152238]">
                <h1 className="font-display text-xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  Post New Announcement
                </h1>
                <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                  Published announcements appear immediately on the public GramConnect homepage and
                  Villager Dashboard.
                </p>

                <form onSubmit={handlePostAnnouncement} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="ann-title"
                      className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Announcement Headline
                    </label>
                    <input
                      id="ann-title"
                      type="text"
                      required
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      placeholder="e.g. Polio Immunization Camp at PHC"
                      className={`${ADMIN_INPUT_CLASS} mt-1.5`}
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="ann-cat"
                        className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                      >
                        Category
                      </label>
                      <select
                        id="ann-cat"
                        value={annCategory}
                        onChange={(e) => setAnnCategory(e.target.value as AnnouncementCategory)}
                        className={`${ADMIN_INPUT_CLASS} mt-1.5`}
                      >
                        <option value="general">General Notice</option>
                        <option value="water">Water Supply</option>
                        <option value="cleanliness">Cleanliness Drive</option>
                        <option value="scheme">Government Scheme</option>
                        <option value="gram_sabha">Gram Sabha</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="ann-ward"
                        className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                      >
                        Target Area / Locality
                      </label>
                      <input
                        id="ann-ward"
                        type="text"
                        required
                        value={annWardScope}
                        onChange={(e) => setAnnWardScope(e.target.value)}
                        placeholder="e.g. All Areas or Old Banyan Locality"
                        className={`${ADMIN_INPUT_CLASS} mt-1.5`}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="ann-summary"
                      className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Notice Details
                    </label>
                    <textarea
                      id="ann-summary"
                      rows={4}
                      required
                      value={annSummary}
                      onChange={(e) => setAnnSummary(e.target.value)}
                      placeholder="Include date, time, venue, and required documents..."
                      className={`${ADMIN_INPUT_CLASS} mt-1.5`}
                    />
                  </div>

                  <label className="flex items-center gap-2.5 text-sm text-[#334155] dark:text-[#CBD5E1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={annUrgent}
                      onChange={(e) => setAnnUrgent(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#19C37D]"
                    />
                    Mark as priority notice
                  </label>

                  <button
                    type="submit"
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-[#0E9F6E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] cursor-pointer"
                  >
                    Publish Announcement
                  </button>
                </form>
              </section>

              <section className="rounded-xl border border-[#D8E2EE] bg-white p-6 lg:col-span-7 dark:border-[#1E3250] dark:bg-[#152238]">
                <h2 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  Published Announcements ({announcements.length})
                </h2>

                <div className="mt-4 divide-y divide-[#E5EDF5] dark:divide-[#1E3250]">
                  {announcements.map((ann) => (
                    <article
                      key={ann.id}
                      className="flex items-start justify-between gap-4 py-4 first:pt-1 last:pb-1"
                    >
                      <div className="min-w-0">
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
                                Priority Notice
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-1.5 text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                          {ann.title[lang]}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                          {ann.summary[lang]}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onDeleteAnnouncement(ann.id);
                          showToast('Announcement removed.');
                        }}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D8E2EE] text-[#64748B] hover:border-red-300 hover:bg-red-50 hover:text-red-600 dark:border-[#243958] dark:text-[#8A9BB2] dark:hover:border-red-500/40 dark:hover:bg-red-500/10 dark:hover:text-red-300 cursor-pointer"
                        aria-label={`Remove announcement ${ann.title.en}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 4: USER ROLES MANAGEMENT */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h1 className="font-display text-2xl font-semibold text-[#0B172A] sm:text-3xl dark:text-[#F8FAFC]">
                    User Accounts & Role Management
                  </h1>
                  <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                    Assign Villager, Ward Officer, or Administrator roles across GramConnect users.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddUser((prev) => !prev)}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#0E9F6E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Add User / Staff
                </button>
              </div>

              {showAddUser && (
                <form
                  onSubmit={handleCreateStaffUser}
                  className="rounded-xl border border-[#0E9F6E]/35 bg-white p-6 dark:border-[#19C37D]/35 dark:bg-[#152238]"
                >
                  <div className="flex items-center justify-between border-b border-[#E5EDF5] pb-3 dark:border-[#1E3250]">
                    <h2 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                      Create Panchayat User Account
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowAddUser(false)}
                      className="text-xs font-medium text-[#64748B] hover:text-[#0B172A] dark:text-[#A7B3C5] dark:hover:text-[#F8FAFC] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <input
                      type="text"
                      required
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      placeholder="Full Name"
                      className={ADMIN_INPUT_CLASS}
                    />
                    <input
                      type="email"
                      required
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      placeholder="Email Address"
                      className={ADMIN_INPUT_CLASS}
                    />
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={newUserMobile}
                      onChange={(e) =>
                        setNewUserMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                      }
                      placeholder="10-digit Mobile"
                      className={`${ADMIN_INPUT_CLASS} font-mono`}
                    />
                    <input
                      type="text"
                      required
                      value={newUserWard}
                      onChange={(e) => setNewUserWard(e.target.value)}
                      placeholder="Area / Locality Name"
                      className={ADMIN_INPUT_CLASS}
                    />
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                      className={ADMIN_INPUT_CLASS}
                    >
                      <option value="villager">Villager</option>
                      <option value="officer">Ward Officer</option>
                      <option value="admin">Administrator</option>
                    </select>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={newUserPassword}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      placeholder="Initial Password"
                      className={ADMIN_INPUT_CLASS}
                    />
                  </div>

                  {addUserError && (
                    <p role="alert" className="mt-3 text-xs font-medium text-red-600 dark:text-red-300">
                      {addUserError}
                    </p>
                  )}

                  <div className="mt-4 flex justify-end">
                    <button
                      type="submit"
                      className="min-h-10 rounded-lg bg-[#0E9F6E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] cursor-pointer"
                    >
                      Save Account
                    </button>
                  </div>
                </form>
              )}

              {roleError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300"
                >
                  {roleError}
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EBF1F8] p-1 dark:bg-[#101B2D]">
                  {(
                    [
                      { id: 'all', label: `All (${users.length})` },
                      {
                        id: 'admin',
                        label: `Admins (${users.filter((u) => u.role === 'admin').length})`,
                      },
                      {
                        id: 'officer',
                        label: `Officers (${users.filter((u) => u.role === 'officer').length})`,
                      },
                      {
                        id: 'villager',
                        label: `Villagers (${users.filter((u) => u.role === 'villager').length})`,
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setRoleFilter(item.id)}
                      className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        roleFilter === item.id
                          ? 'bg-white text-[#0E9F6E] shadow-xs dark:bg-[#152238] dark:text-[#19C37D]'
                          : 'text-[#475569] hover:text-[#0B172A] dark:text-[#A7B3C5] dark:hover:text-[#F8FAFC]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search user name, email, mobile..."
                    className="min-h-10 w-full rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 text-sm text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] focus:border-[#0E9F6E] focus:bg-white sm:w-64 dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#D8E2EE] bg-white dark:border-[#1E3250] dark:bg-[#152238]">
                <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#D8E2EE] bg-[#F4F7FB] text-xs font-semibold text-[#475569] dark:border-[#1E3250] dark:bg-[#101B2D] dark:text-[#A7B3C5]">
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Mobile &amp; Area</th>
                      <th className="px-4 py-3">Joined</th>
                      <th className="px-4 py-3">Assigned Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EDF5] dark:divide-[#1E3250]">
                    {filteredUsers.map((u) => {
                      const isSelf = u.id === currentUser.id;
                      return (
                        <tr
                          key={u.id}
                          className="transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#192842]"
                        >
                          <td className="px-4 py-3.5">
                            <div className="font-medium text-[#0B172A] dark:text-[#F8FAFC]">
                              {u.name}
                              {isSelf && (
                                <span className="ml-2 text-xs font-normal text-[#64748B] dark:text-[#8A9BB2]">
                                  (You)
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                              {u.email}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#334155] tabular-nums dark:text-[#CBD5E1]">
                            <div className="font-mono">{u.mobile}</div>
                            <div className="mt-0.5 text-[#64748B] dark:text-[#8A9BB2]">{u.ward}</div>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-[#64748B] tabular-nums dark:text-[#A7B3C5]">
                            {u.createdAt}
                          </td>
                          <td className="px-4 py-3.5">
                            <select
                              aria-label={`Role for ${u.name}`}
                              value={u.role}
                              onChange={(e) => handleRoleSelect(u.id, e.target.value as UserRole)}
                              className={`min-h-9 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                                u.role === 'admin'
                                  ? 'border-[#0E9F6E]/40 bg-[#ECFDF5] text-[#065F46] dark:border-[#19C37D]/40 dark:bg-[#0C2621] dark:text-[#19C37D]'
                                  : u.role === 'officer'
                                    ? 'border-[#0284C7]/40 bg-[#F0F9FF] text-[#0369A1] dark:border-[#38BDF8]/40 dark:bg-[#0D1E34] dark:text-[#38BDF8]'
                                    : 'border-[#CBD5E1] bg-white text-[#0B172A] dark:border-[#40516A] dark:bg-[#172235] dark:text-white'
                              }`}
                            >
                              <option value="villager">Villager</option>
                              <option value="officer">Ward Officer</option>
                              <option value="admin">Administrator</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: CLEAN & EARN VERIFICATION & ANALYTICS */}
          {activeTab === 'clean-earn' && (
            <CleanEarnAdminPanel
              reports={cleanEarnReports}
              transactions={cleanEarnTransactions}
              redemptions={cleanEarnRedemptions}
              onVerifyReport={onVerifyWasteReport}
              onReviewRedemption={onReviewRedemption}
            />
          )}

          {/* TAB: ADMINISTRATOR ACCOUNT SETTINGS & DEVELOPER CONTROL */}
          {activeTab === 'account-settings' && (
            <AdminAccountSettings
              currentUser={currentUser}
              users={users}
              auditLogs={auditLogs}
              onAppendAuditLog={onAppendAuditLog}
              onSelfEmailPending={onSelfEmailPending}
              onSelfEmailVerified={onSelfEmailVerified}
              onSelfPasswordChanged={onSelfPasswordChanged}
              onSuperAdminCreateAdmin={onSuperAdminCreateAdmin}
              onDeveloperUpdateAdminEmail={onDeveloperUpdateAdminEmail}
              onSuperAdminSetAdminActive={onSuperAdminSetAdminActive}
              onDeveloperRevokeAdminAccess={onDeveloperRevokeAdminAccess}
              adminInviteCodes={adminInviteCodes}
              onGenerateAdminInviteCode={onGenerateAdminInviteCode}
              onRevokeAdminInviteCode={onRevokeAdminInviteCode}
              onSignOut={onLogout}
              onShowToast={showToast}
            />
          )}
        </main>
      </div>
    </div>
  );
};
