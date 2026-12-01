import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Plus,
  Power,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
} from 'lucide-react';
import { AdminAuditLogEntry, UserAccount } from '../types/gramconnect';
import { auth, isFirebaseConfigured } from '../firebase';
import {
  AdminInviteCode,
  DEFAULT_ADMIN_PERMISSIONS,
  FirebaseAdminClaims,
  callSuperAdminCreateAdmin,
  callSuperAdminRevokeAccess,
  callSuperAdminSetStatus,
  callSuperAdminUpdateEmail,
  changeAdminPassword,
  fetchFirebaseAdminClaims,
  isAuthorizedSuperAdmin,
  isValidEmailAddress,
  recordAdminAuditLog,
  refreshAdminVerificationStatus,
  requestAdminEmailChange,
  sendAdminPasswordResetEmail,
  sendCurrentAdminEmailVerification,
  signOutFirebaseAdmin,
  validateStrongPassword,
} from '../services/adminAccountService';

interface AdminAccountSettingsProps {
  currentUser: UserAccount;
  users: UserAccount[];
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
  adminInviteCodes?: AdminInviteCode[];
  onGenerateAdminInviteCode?: () => { ok: boolean; code?: string; error?: string };
  onRevokeAdminInviteCode?: (code: string) => void;
  onSignOut: () => void;
  onShowToast: (message: string) => void;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] transition-colors focus:border-[#0E9F6E] focus:bg-white dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]';

const PERMISSION_LABELS: Record<string, string> = {
  'complaints:manage': 'Complaints Management',
  'clean_earn:verify': 'Clean & Earn Verification',
  'announcements:publish': 'Village Announcements',
  'users:roles': 'User Role Administration',
};

const AUDIT_ACTION_LABELS: Record<AdminAuditLogEntry['action'], string> = {
  ADMIN_CREATED: 'Admin Created',
  ADMIN_EMAIL_UPDATE_REQUESTED: 'Email Change Requested',
  ADMIN_EMAIL_UPDATED: 'Admin Email Updated',
  ADMIN_EMAIL_VERIFIED: 'Email Verified',
  ADMIN_PASSWORD_CHANGED: 'Password Changed',
  ADMIN_PASSWORD_RESET_SENT: 'Password Reset Sent',
  ADMIN_ACTIVATED: 'Account Activated',
  ADMIN_DEACTIVATED: 'Account Deactivated',
  ADMIN_ACCESS_REVOKED: 'Access Revoked',
};

export const AdminAccountSettings: React.FC<AdminAccountSettingsProps> = ({
  currentUser,
  users,
  auditLogs,
  onAppendAuditLog,
  onSelfEmailPending,
  onSelfEmailVerified,
  onSelfPasswordChanged,
  onSuperAdminCreateAdmin,
  onDeveloperUpdateAdminEmail,
  onSuperAdminSetAdminActive,
  onDeveloperRevokeAdminAccess,
  adminInviteCodes = [],
  onGenerateAdminInviteCode,
  onRevokeAdminInviteCode,
  onSignOut,
  onShowToast,
}) => {
  // Defense-in-depth RBAC guard: never render account settings for non-admins, deactivated, or revoked accounts
  if (
    currentUser.role !== 'admin' ||
    currentUser.accessRevoked ||
    currentUser.isActive === false
  ) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-300 bg-red-50 p-6 text-sm text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300"
      >
        Unauthorized access. Active Administrator privileges are required to view account settings.
      </div>
    );
  }

  const [claims, setClaims] = useState<FirebaseAdminClaims>({
    loaded: false,
    isAdmin: false,
    isSuperAdmin: false,
  });

  useEffect(() => {
    let active = true;
    void fetchFirebaseAdminClaims(false).then((res) => {
      if (active) setClaims(res);
    });
    return () => {
      active = false;
    };
  }, [currentUser.id]);

  const firebaseUser = isFirebaseConfigured ? auth?.currentUser ?? null : null;
  const firebaseAuthActive = Boolean(firebaseUser);
  const canAccessSuperAdmin = isAuthorizedSuperAdmin(currentUser, claims);
  const effectiveEmail = firebaseUser?.email ?? currentUser.email;
  const isEmailVerified = firebaseUser
    ? firebaseUser.emailVerified
    : currentUser.emailVerified ?? true;
  const adminPermissions =
    currentUser.permissions && currentUser.permissions.length > 0
      ? currentUser.permissions
      : [...DEFAULT_ADMIN_PERMISSIONS];

  // Session expiration & verification status state
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const [refreshingStatus, setRefreshingStatus] = useState(false);

  // 1. Change Email form state
  const [newEmail, setNewEmail] = useState('');
  const [emailCurrentPassword, setEmailCurrentPassword] = useState('');
  const [showEmailPassword, setShowEmailPassword] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // 2. Change Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // 3. Forgot Password / Reset Email state
  const [resetLoading, setResetLoading] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // 4. Developer / Super Admin Management state
  const [showCreateAdminForm, setShowCreateAdminForm] = useState(false);
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminMobile, setNewAdminMobile] = useState('');
  const [newAdminWard, setNewAdminWard] = useState('Gram Panchayat HQ');
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  const [devEmailDrafts, setDevEmailDrafts] = useState<Record<string, string>>({});
  const [devEditingAdminId, setDevEditingAdminId] = useState<string | null>(null);
  const [devConfirmRevokeId, setDevConfirmRevokeId] = useState<string | null>(null);
  const [devBusyId, setDevBusyId] = useState<string | null>(null);
  const [devFeedback, setDevFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // 5. Sign Out & Invite Code Copy state
  const [signingOut, setSigningOut] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const passwordValidation = useMemo(
    () => validateStrongPassword(newPassword),
    [newPassword],
  );

  // Registered non-revoked admins (both active and deactivated)
  const registeredAdmins = useMemo(
    () => users.filter((u) => u.role === 'admin' && !u.accessRevoked),
    [users],
  );

  const activeAdminCount = useMemo(
    () => registeredAdmins.filter((u) => u.isActive !== false).length,
    [registeredAdmins],
  );

  const revokedAccounts = useMemo(
    () => users.filter((u) => u.accessRevoked),
    [users],
  );

  const logAction = async (
    action: AdminAuditLogEntry['action'],
    targetAdminId: string,
    targetEmail: string,
    summary: string,
  ) => {
    const entry = await recordAdminAuditLog({
      action,
      actor: currentUser,
      actorIsSuperAdmin: canAccessSuperAdmin,
      targetAdminId,
      targetEmail,
      summary,
    });
    onAppendAuditLog(entry);
  };

  const handleRefreshVerification = async () => {
    setRefreshingStatus(true);
    setSessionNotice(null);
    const result = await refreshAdminVerificationStatus(currentUser);
    setRefreshingStatus(false);

    if (!result.ok) {
      if (result.sessionExpired) {
        setSessionNotice(result.error ?? 'Session expired. Please sign in again.');
      }
      setEmailFeedback({
        type: 'error',
        text: result.error ?? 'Unable to refresh verification status.',
      });
      return;
    }

    if (result.data && result.data.email.toLowerCase() !== currentUser.email.toLowerCase()) {
      onSelfEmailVerified(currentUser.id, result.data.email);
      await logAction(
        'ADMIN_EMAIL_VERIFIED',
        currentUser.id,
        result.data.email,
        `Verified new administrator email address (${result.data.email}).`,
      );
    }
    onShowToast(result.message ?? 'Verification status synced.');
  };

  const handleSendCurrentVerification = async () => {
    setRefreshingStatus(true);
    const res = await sendCurrentAdminEmailVerification(currentUser);
    setRefreshingStatus(false);
    if (!res.ok) {
      if (res.sessionExpired) {
        setSessionNotice(res.error ?? 'Session expired. Please sign in again.');
      }
      setEmailFeedback({ type: 'error', text: res.error ?? 'Could not send verification email.' });
      return;
    }
    onShowToast(res.message ?? 'Verification email sent.');
  };

  const handleRequestEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailFeedback(null);
    setSessionNotice(null);
    setEmailLoading(true);

    const existingEmails = users
      .filter((u) => u.id !== currentUser.id)
      .map((u) => u.email);

    const result = await requestAdminEmailChange({
      adminUser: currentUser,
      newEmail,
      currentPassword: emailCurrentPassword,
      existingEmails,
    });

    setEmailLoading(false);

    if (!result.ok) {
      if (result.sessionExpired) {
        setSessionNotice(result.error ?? 'Authentication session expired. Please sign in again.');
      }
      setEmailFeedback({
        type: 'error',
        text: result.error ?? 'Could not initiate email update.',
      });
      return;
    }

    const pending = result.data?.pendingEmail ?? newEmail.trim().toLowerCase();
    onSelfEmailPending(currentUser.id, pending);
    await logAction(
      'ADMIN_EMAIL_UPDATE_REQUESTED',
      currentUser.id,
      pending,
      `Requested email change from ${effectiveEmail} to ${pending} (awaiting verification).`,
    );
    setNewEmail('');
    setEmailCurrentPassword('');
    setEmailFeedback({
      type: 'success',
      text: result.message ?? `Verification link sent to ${pending}.`,
    });
    onShowToast(`Email verification initiated for ${pending}.`);
  };

  const handleCompletePreviewEmailVerification = async () => {
    if (!currentUser.pendingEmail) return;
    const verifiedAddress = currentUser.pendingEmail;
    onSelfEmailVerified(currentUser.id, verifiedAddress);
    await logAction(
      'ADMIN_EMAIL_VERIFIED',
      currentUser.id,
      verifiedAddress,
      `Completed email verification and updated email to ${verifiedAddress} (role preserved).`,
    );
    setEmailFeedback({
      type: 'success',
      text: `Email verified and updated to ${verifiedAddress}. Your Administrator role and permissions remain unchanged.`,
    });
    onShowToast(`Admin email updated to ${verifiedAddress}.`);
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);
    setSessionNotice(null);
    setPasswordLoading(true);

    const result = await changeAdminPassword({
      adminUser: currentUser,
      currentPassword,
      newPassword,
      confirmPassword,
    });

    setPasswordLoading(false);

    if (!result.ok) {
      if (result.sessionExpired) {
        setSessionNotice(result.error ?? 'Authentication session expired. Please sign in again.');
      }
      setPasswordFeedback({
        type: 'error',
        text: result.error ?? 'Unable to update password.',
      });
      return;
    }

    onSelfPasswordChanged(currentUser.id, newPassword);
    await logAction(
      'ADMIN_PASSWORD_CHANGED',
      currentUser.id,
      effectiveEmail,
      `Administrator updated account password securely after re-authentication.`,
    );
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordFeedback({
      type: 'success',
      text:
        result.message ??
        'Password updated securely. Your Administrator role and permissions remain unchanged.',
    });
    onShowToast('Administrator password updated securely.');
  };

  const handleSendSelfResetEmail = async () => {
    setResetFeedback(null);
    setSessionNotice(null);
    setResetLoading(true);

    const result = await sendAdminPasswordResetEmail(effectiveEmail, currentUser);
    setResetLoading(false);

    if (!result.ok) {
      if (result.sessionExpired) {
        setSessionNotice(result.error ?? 'Authentication session expired. Please sign in again.');
      }
      setResetFeedback({
        type: 'error',
        text: result.error ?? 'Failed to dispatch password reset email.',
      });
      return;
    }

    await logAction(
      'ADMIN_PASSWORD_RESET_SENT',
      currentUser.id,
      effectiveEmail,
      `Sent self-service Firebase password-reset email to ${effectiveEmail}.`,
    );
    setResetFeedback({
      type: 'success',
      text: result.message ?? `Password reset email sent to ${effectiveEmail}.`,
    });
    onShowToast(`Password reset email sent to ${effectiveEmail}.`);
  };

  // --- DEVELOPER / SUPER ADMIN HANDLERS ---

  const handleCreateAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAccessSuperAdmin) return;
    setDevFeedback(null);

    const cleanedEmail = newAdminEmail.trim().toLowerCase();
    const cleanedMobile = newAdminMobile.replace(/\D/g, '');
    if (newAdminName.trim().length < 2) {
      setDevFeedback({ type: 'error', text: 'Enter the administrator’s full name.' });
      return;
    }
    if (!isValidEmailAddress(cleanedEmail)) {
      setDevFeedback({ type: 'error', text: 'Enter a valid email address for the new admin.' });
      return;
    }
    if (!/^[0-9]{10}$/.test(cleanedMobile)) {
      setDevFeedback({ type: 'error', text: 'Enter a valid 10-digit mobile number.' });
      return;
    }

    setCreatingAdmin(true);
    const cloudRes = await callSuperAdminCreateAdmin({
      name: newAdminName.trim(),
      email: cleanedEmail,
      mobile: cleanedMobile,
      ward: newAdminWard.trim() || 'Gram Panchayat HQ',
    });
    setCreatingAdmin(false);

    if (!cloudRes.ok) {
      if (cloudRes.sessionExpired) {
        setSessionNotice(cloudRes.error ?? 'Session expired. Please sign in again.');
      }
      setDevFeedback({ type: 'error', text: cloudRes.error ?? 'Unable to create admin account.' });
      return;
    }

    const localRes = onSuperAdminCreateAdmin({
      name: newAdminName.trim(),
      email: cleanedEmail,
      mobile: cleanedMobile,
      ward: newAdminWard.trim() || 'Gram Panchayat HQ',
      firebaseUid: cloudRes.data?.uid,
    });
    if (!localRes.ok) {
      setDevFeedback({ type: 'error', text: localRes.error ?? 'Email already exists.' });
      return;
    }

    await logAction(
      'ADMIN_CREATED',
      cloudRes.data?.uid ?? localRes.createdId ?? cleanedEmail,
      cleanedEmail,
      `Created new administrator account for ${newAdminName.trim()} (${cleanedEmail}) and dispatched password-setup reset link.`,
    );

    setNewAdminName('');
    setNewAdminEmail('');
    setNewAdminMobile('');
    setNewAdminWard('Gram Panchayat HQ');
    setShowCreateAdminForm(false);
    setDevFeedback({
      type: 'success',
      text:
        cloudRes.message ??
        `Administrator account created for ${cleanedEmail}. Password-setup reset email dispatched.`,
    });
    onShowToast(`New admin account created for ${cleanedEmail}.`);
  };

  const handleDeveloperEmailSubmit = async (targetAdmin: UserAccount) => {
    if (!canAccessSuperAdmin) return;
    setDevFeedback(null);
    const candidate = (devEmailDrafts[targetAdmin.id] ?? '').trim().toLowerCase();
    if (!isValidEmailAddress(candidate)) {
      setDevFeedback({
        type: 'error',
        text: 'Enter a valid registered email address before updating.',
      });
      return;
    }
    if (candidate === targetAdmin.email.toLowerCase()) {
      setDevFeedback({
        type: 'error',
        text: 'New email address must differ from the administrator’s current email.',
      });
      return;
    }

    setDevBusyId(targetAdmin.id);
    const cloudRes = await callSuperAdminUpdateEmail({
      targetUid: targetAdmin.firebaseUid ?? targetAdmin.id,
      newEmail: candidate,
    });
    setDevBusyId(null);

    if (!cloudRes.ok) {
      if (cloudRes.sessionExpired) {
        setSessionNotice(cloudRes.error ?? 'Session expired. Please sign in again.');
      }
      setDevFeedback({
        type: 'error',
        text: cloudRes.error ?? 'Failed to update administrator email.',
      });
      return;
    }

    const res = onDeveloperUpdateAdminEmail(targetAdmin.id, candidate);
    if (!res.ok) {
      setDevFeedback({
        type: 'error',
        text: res.error ?? 'Failed to update administrator email.',
      });
      return;
    }

    await logAction(
      'ADMIN_EMAIL_UPDATED',
      targetAdmin.firebaseUid ?? targetAdmin.id,
      candidate,
      `Updated email for ${targetAdmin.name} from ${targetAdmin.email} to ${candidate} (verification required; role preserved).`,
    );

    setDevEditingAdminId(null);
    setDevEmailDrafts((prev) => {
      const next = { ...prev };
      delete next[targetAdmin.id];
      return next;
    });
    setDevFeedback({
      type: 'success',
      text:
        cloudRes.message ??
        `Email change queued for ${targetAdmin.name} (${candidate}). Fresh email verification is required; existing role and permissions remain preserved.`,
    });
    onShowToast(`Updated email verification queued for ${targetAdmin.name}.`);
  };

  const handleToggleAdminActive = async (targetAdmin: UserAccount) => {
    if (!canAccessSuperAdmin) return;
    const nextActive = targetAdmin.isActive === false;
    setDevFeedback(null);
    setDevBusyId(targetAdmin.id);

    const cloudRes = await callSuperAdminSetStatus({
      targetUid: targetAdmin.firebaseUid ?? targetAdmin.id,
      isActive: nextActive,
    });
    setDevBusyId(null);

    if (!cloudRes.ok) {
      if (cloudRes.sessionExpired) {
        setSessionNotice(cloudRes.error ?? 'Session expired. Please sign in again.');
      }
      setDevFeedback({
        type: 'error',
        text: cloudRes.error ?? 'Unable to change admin account status.',
      });
      return;
    }

    const localRes = onSuperAdminSetAdminActive(targetAdmin.id, nextActive);
    if (!localRes.ok) {
      setDevFeedback({
        type: 'error',
        text: localRes.error ?? 'Unable to update admin status.',
      });
      return;
    }

    await logAction(
      nextActive ? 'ADMIN_ACTIVATED' : 'ADMIN_DEACTIVATED',
      targetAdmin.firebaseUid ?? targetAdmin.id,
      targetAdmin.email,
      nextActive
        ? `Activated administrator account for ${targetAdmin.name} (${targetAdmin.email}).`
        : `Deactivated administrator account for ${targetAdmin.name} (${targetAdmin.email}).`,
    );

    setDevFeedback({
      type: 'success',
      text:
        cloudRes.message ??
        (nextActive
          ? `Activated ${targetAdmin.name}'s admin account.`
          : `Deactivated ${targetAdmin.name}'s admin account.`),
    });
    onShowToast(
      nextActive
        ? `${targetAdmin.name} reactivated.`
        : `${targetAdmin.name} deactivated.`,
    );
  };

  const handleDeveloperSendReset = async (targetAdmin: UserAccount) => {
    if (!canAccessSuperAdmin) return;
    setDevFeedback(null);
    setDevBusyId(targetAdmin.id);
    const result = await sendAdminPasswordResetEmail(targetAdmin.email, currentUser);
    setDevBusyId(null);

    if (!result.ok) {
      setDevFeedback({
        type: 'error',
        text: result.error ?? 'Unable to send password reset email.',
      });
      return;
    }

    await logAction(
      'ADMIN_PASSWORD_RESET_SENT',
      targetAdmin.firebaseUid ?? targetAdmin.id,
      targetAdmin.email,
      `Super Admin sent Firebase password-reset email to ${targetAdmin.email}.`,
    );

    setDevFeedback({
      type: 'success',
      text:
        result.message ??
        `Password reset email sent to ${targetAdmin.email}. Existing passwords are never visible.`,
    });
    onShowToast(`Password reset email sent to ${targetAdmin.name}.`);
  };

  const handleDeveloperRevoke = async (targetAdmin: UserAccount) => {
    if (!canAccessSuperAdmin) return;
    setDevFeedback(null);
    setDevBusyId(targetAdmin.id);

    const cloudRes = await callSuperAdminRevokeAccess({
      targetUid: targetAdmin.firebaseUid ?? targetAdmin.id,
      reason: 'Revoked by Developer/Super Admin via Admin Management',
    });
    setDevBusyId(null);
    setDevConfirmRevokeId(null);

    if (!cloudRes.ok) {
      if (cloudRes.sessionExpired) {
        setSessionNotice(cloudRes.error ?? 'Session expired. Please sign in again.');
      }
      setDevFeedback({
        type: 'error',
        text: cloudRes.error ?? 'Could not revoke administrator access.',
      });
      return;
    }

    const res = onDeveloperRevokeAdminAccess(targetAdmin.id);
    if (!res.ok) {
      setDevFeedback({
        type: 'error',
        text: res.error ?? 'Could not revoke administrator access.',
      });
      return;
    }

    await logAction(
      'ADMIN_ACCESS_REVOKED',
      targetAdmin.firebaseUid ?? targetAdmin.id,
      targetAdmin.email,
      `Revoked administrator privileges for ${targetAdmin.name} (${targetAdmin.email}).`,
    );

    setDevFeedback({
      type: 'success',
      text: `Administrator access revoked for ${targetAdmin.name} (${targetAdmin.email}).`,
    });
    onShowToast(`Administrator access revoked for ${targetAdmin.name}.`);
  };

  const handleSecureSignOut = async () => {
    setSigningOut(true);
    await signOutFirebaseAdmin();
    setSigningOut(false);
    onSignOut();
  };

  return (
    <div className="space-y-8">
      {/* Page Heading */}
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#0B172A] sm:text-3xl dark:text-[#F8FAFC]">
          {canAccessSuperAdmin
            ? 'Admin Credentials Management & Account Settings'
            : 'Administrator Account Settings'}
        </h1>
        <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
          {canAccessSuperAdmin
            ? 'Manage your own Firebase Authentication credentials and govern registered village administrator accounts with full audit logging.'
            : 'Manage your registered email, password security, verification status, and session via Firebase Authentication.'}
        </p>
      </div>

      {/* Expired Session Alert */}
      {sessionNotice && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-amber-400/50 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:border-amber-500/40 dark:bg-amber-500/12 dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{sessionNotice}</span>
          </div>
          <button
            type="button"
            onClick={handleSecureSignOut}
            className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign In Again
          </button>
        </div>
      )}

      {/* 1. PROFILE INFORMATION & CURRENT REGISTERED EMAIL */}
      <section className="rounded-xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
        <div className="flex flex-col gap-4 border-b border-[#E5EDF5] pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-[#1E3250]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#0E9F6E]/35 bg-[#ECFDF5] text-[#0E9F6E] dark:border-[#19C37D]/35 dark:bg-[#0C2621] dark:text-[#19C37D]">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                Admin Account Overview
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#A7B3C5]">
                Your role and permissions stay preserved during email changes. Self-promotion to
                Super Admin is strictly blocked.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isEmailVerified && (
              <button
                type="button"
                onClick={handleSendCurrentVerification}
                disabled={refreshingStatus}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-60 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300 cursor-pointer"
              >
                <Mail className="h-3.5 w-3.5" />
                Send Verification Link
              </button>
            )}
            <button
              type="button"
              onClick={handleRefreshVerification}
              disabled={refreshingStatus}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#CBD8E6] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0B172A] hover:bg-[#EFF5FA] disabled:opacity-60 dark:border-[#243958] dark:bg-[#0D1727] dark:text-[#CBD5E1] dark:hover:bg-[#192842] cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshingStatus ? 'animate-spin' : ''}`} />
              Refresh Status
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="text-xs font-medium text-[#64748B] dark:text-[#8A9BB2]">
              Administrator Name
            </div>
            <div className="mt-1 text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
              {currentUser.name}
            </div>
            <div className="mt-0.5 font-mono text-xs text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
              ID: {firebaseUser?.uid ? `${firebaseUser.uid.slice(0, 12)}…` : currentUser.id}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#64748B] dark:text-[#8A9BB2]">
              Current Registered Email
            </div>
            <div className="mt-1 break-all text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
              {effectiveEmail}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs font-medium">
              {isEmailVerified ? (
                <span className="inline-flex items-center gap-1 text-[#0E9F6E] dark:text-[#19C37D]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Verified Email
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Verification Pending
                </span>
              )}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#64748B] dark:text-[#8A9BB2]">
              Role &amp; Authentication
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#0E9F6E] dark:text-[#19C37D]">
              <ShieldCheck className="h-4 w-4" />
              {canAccessSuperAdmin ? 'Developer / Super Admin' : 'Authorized Administrator'}
            </div>
            <div className="mt-0.5 text-xs text-[#0284C7] dark:text-[#38BDF8]">
              {firebaseAuthActive
                ? 'Firebase Auth Claims Verified'
                : 'Firebase Auth Ready (Configure .env)'}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#64748B] dark:text-[#8A9BB2]">
              Preserved Permissions
            </div>
            <ul className="mt-1 space-y-1 text-xs text-[#334155] dark:text-[#CBD5E1]">
              {adminPermissions.map((perm) => (
                <li key={perm} className="flex items-center gap-1.5">
                  <Check className="h-3 w-3 shrink-0 text-[#0E9F6E] dark:text-[#19C37D]" />
                  <span>{PERMISSION_LABELS[perm] ?? perm}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 2. CHANGE EMAIL & 3. CHANGE PASSWORD GRID */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* CHANGE EMAIL */}
        <section className="flex flex-col rounded-xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
          <div className="flex items-start gap-3 border-b border-[#E5EDF5] pb-4 dark:border-[#1E3250]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#0284C7]/30 bg-[#F0F9FF] text-[#0284C7] dark:border-[#38BDF8]/30 dark:bg-[#0D1E34] dark:text-[#38BDF8]">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                Change Email
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                Requires current password re-authentication and Firebase verification of the new
                email address before completing the change.
              </p>
            </div>
          </div>

          {currentUser.pendingEmail && (
            <div className="mt-4 rounded-lg border border-[#0284C7]/35 bg-[#F0F9FF] p-3.5 text-xs leading-relaxed text-[#0C4A6E] dark:border-[#38BDF8]/35 dark:bg-[#0D1E34] dark:text-[#BAE6FD]">
              <div className="font-semibold">
                Pending Email Verification: {currentUser.pendingEmail}
              </div>
              <p className="mt-1">
                {firebaseAuthActive
                  ? 'Open the verification link sent by Firebase Authentication, then click Check Verification Status.'
                  : 'Verify this new email address below to finalize the update while preserving your Administrator role.'}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {firebaseAuthActive ? (
                  <button
                    type="button"
                    onClick={handleRefreshVerification}
                    disabled={refreshingStatus}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-md bg-[#0284C7] px-3 py-1 text-xs font-semibold text-white hover:bg-[#0369A1] dark:bg-[#38BDF8] dark:text-[#04131E] cursor-pointer"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${refreshingStatus ? 'animate-spin' : ''}`} />
                    Check Verification Status
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCompletePreviewEmailVerification}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-md bg-[#0E9F6E] px-3 py-1 text-xs font-semibold text-white hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirm Email Verification
                  </button>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleRequestEmailChange} className="mt-5 flex flex-1 flex-col space-y-4">
            <div>
              <label
                htmlFor="admin-new-email"
                className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
              >
                New Email Address
              </label>
              <input
                id="admin-new-email"
                type="email"
                required
                autoComplete="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="new.admin@gramconnect.in"
                className={`${INPUT_CLASS} mt-1.5`}
              />
            </div>

            <div>
              <label
                htmlFor="admin-email-reauth-password"
                className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
              >
                Current Password (Re-authentication)
              </label>
              <div className="relative mt-1.5">
                <input
                  id="admin-email-reauth-password"
                  type={showEmailPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={emailCurrentPassword}
                  onChange={(e) => setEmailCurrentPassword(e.target.value)}
                  placeholder="Enter your current password to verify identity"
                  className={`${INPUT_CLASS} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowEmailPassword((prev) => !prev)}
                  aria-label={showEmailPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0B172A] dark:text-[#8A9BB2] dark:hover:text-[#F8FAFC] cursor-pointer"
                >
                  {showEmailPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {emailFeedback && (
              <div
                role={emailFeedback.type === 'error' ? 'alert' : 'status'}
                className={`rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed font-medium ${
                  emailFeedback.type === 'success'
                    ? 'border-[#0E9F6E]/35 bg-[#ECFDF5] text-[#065F46] dark:border-[#19C37D]/35 dark:bg-[#0C2621] dark:text-[#19C37D]'
                    : 'border-red-300 bg-red-50 text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300'
                }`}
              >
                {emailFeedback.text}
              </div>
            )}

            <div className="mt-auto pt-2">
              <button
                type="submit"
                disabled={emailLoading}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0E9F6E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B875D] disabled:opacity-60 dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] cursor-pointer"
              >
                <Mail className="h-4 w-4" />
                {emailLoading ? 'Sending Verification...' : 'Change Email'}
              </button>
            </div>
          </form>
        </section>

        {/* CHANGE PASSWORD */}
        <section className="flex flex-col rounded-xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
          <div className="flex items-start justify-between gap-3 border-b border-[#E5EDF5] pb-4 dark:border-[#1E3250]">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#0E9F6E]/30 bg-[#ECFDF5] text-[#0E9F6E] dark:border-[#19C37D]/30 dark:bg-[#0C2621] dark:text-[#19C37D]">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  Change Password
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                  Updated directly via Firebase Authentication after re-authentication. Passwords
                  are never displayed or stored in Firestore.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowPasswords((prev) => !prev)}
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[#CBD8E6] px-2.5 text-xs font-medium text-[#475569] hover:text-[#0B172A] dark:border-[#243958] dark:text-[#A7B3C5] dark:hover:text-[#F8FAFC] cursor-pointer"
            >
              {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showPasswords ? 'Hide' : 'Show'}
            </button>
          </div>

          <form onSubmit={handleChangePasswordSubmit} className="mt-5 flex flex-1 flex-col space-y-4">
            <div>
              <label
                htmlFor="admin-current-password"
                className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
              >
                Current Password (Re-authentication)
              </label>
              <input
                id="admin-current-password"
                type={showPasswords ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter your current password"
                className={`${INPUT_CLASS} mt-1.5`}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="admin-new-password"
                  className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                >
                  New Password
                </label>
                <input
                  id="admin-new-password"
                  type={showPasswords ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className={`${INPUT_CLASS} mt-1.5`}
                />
              </div>

              <div>
                <label
                  htmlFor="admin-confirm-password"
                  className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                >
                  Confirm New Password
                </label>
                <input
                  id="admin-confirm-password"
                  type={showPasswords ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className={`${INPUT_CLASS} mt-1.5`}
                />
              </div>
            </div>

            {/* Live Password Strength Requirements */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-lg border border-[#E5EDF5] bg-[#F8FAFC] p-3 text-xs sm:grid-cols-3 dark:border-[#1E3250] dark:bg-[#0D1727]">
              {[
                { ok: passwordValidation.checks.minLength, label: '8+ characters' },
                { ok: passwordValidation.checks.hasUpper, label: 'Uppercase (A-Z)' },
                { ok: passwordValidation.checks.hasLower, label: 'Lowercase (a-z)' },
                { ok: passwordValidation.checks.hasDigit, label: 'Number (0-9)' },
                { ok: passwordValidation.checks.hasSymbol, label: 'Symbol (!@#$)' },
                {
                  ok: Boolean(newPassword) && newPassword === confirmPassword,
                  label: 'Passwords match',
                },
              ].map((rule) => (
                <div
                  key={rule.label}
                  className={`flex items-center gap-1.5 ${
                    rule.ok
                      ? 'font-medium text-[#0E9F6E] dark:text-[#19C37D]'
                      : 'text-[#64748B] dark:text-[#8A9BB2]'
                  }`}
                >
                  <Check className={`h-3.5 w-3.5 shrink-0 ${rule.ok ? 'opacity-100' : 'opacity-35'}`} />
                  <span>{rule.label}</span>
                </div>
              ))}
            </div>

            {passwordFeedback && (
              <div
                role={passwordFeedback.type === 'error' ? 'alert' : 'status'}
                className={`rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed font-medium ${
                  passwordFeedback.type === 'success'
                    ? 'border-[#0E9F6E]/35 bg-[#ECFDF5] text-[#065F46] dark:border-[#19C37D]/35 dark:bg-[#0C2621] dark:text-[#19C37D]'
                    : 'border-red-300 bg-red-50 text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300'
                }`}
              >
                {passwordFeedback.text}
              </div>
            )}

            <div className="mt-auto pt-2">
              <button
                type="submit"
                disabled={passwordLoading}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0E9F6E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B875D] disabled:opacity-60 dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] cursor-pointer"
              >
                <Lock className="h-4 w-4" />
                {passwordLoading ? 'Changing Password...' : 'Change Password'}
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* 4. FORGOT PASSWORD & 5. SIGN OUT ROW */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* FORGOT PASSWORD */}
        <section className="flex flex-col justify-between rounded-xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
          <div>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#0284C7]/30 bg-[#F0F9FF] text-[#0284C7] dark:border-[#38BDF8]/30 dark:bg-[#0D1E34] dark:text-[#38BDF8]">
                <Send className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  Forgot Password
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                  Send a secure Firebase Authentication password-reset link directly to{' '}
                  <strong className="text-[#0B172A] dark:text-[#F8FAFC]">{effectiveEmail}</strong>.
                  Reset your password safely without exposing credentials.
                </p>
              </div>
            </div>

            {resetFeedback && (
              <div
                role={resetFeedback.type === 'error' ? 'alert' : 'status'}
                className={`mt-4 rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed font-medium ${
                  resetFeedback.type === 'success'
                    ? 'border-[#0E9F6E]/35 bg-[#ECFDF5] text-[#065F46] dark:border-[#19C37D]/35 dark:bg-[#0C2621] dark:text-[#19C37D]'
                    : 'border-red-300 bg-red-50 text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300'
                }`}
              >
                {resetFeedback.text}
              </div>
            )}
          </div>

          <div className="mt-5">
            <button
              type="button"
              onClick={handleSendSelfResetEmail}
              disabled={resetLoading}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#0284C7]/40 bg-[#F0F9FF] px-4 py-2 text-sm font-semibold text-[#0284C7] transition-colors hover:bg-[#E0F2FE] disabled:opacity-60 dark:border-[#38BDF8]/40 dark:bg-[#0D1E34] dark:text-[#38BDF8] dark:hover:bg-[#142C4A] cursor-pointer"
            >
              <Send className="h-4 w-4" />
              {resetLoading ? 'Sending Reset Email...' : 'Send Password Reset Email'}
            </button>
          </div>
        </section>

        {/* SIGN OUT */}
        <section className="flex flex-col justify-between rounded-xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-300 bg-red-50 text-red-600 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300">
              <LogOut className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                Sign Out
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                End your active GramConnect Administrator session cleanly and sign out of Firebase
                Authentication on this device.
              </p>
            </div>
          </div>

          <div className="mt-5">
            <button
              type="button"
              onClick={handleSecureSignOut}
              disabled={signingOut}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-60 dark:border-red-500/40 dark:bg-red-500/12 dark:text-red-300 dark:hover:bg-red-500/20 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              {signingOut ? 'Signing Out...' : 'Sign Out'}
            </button>
          </div>
        </section>
      </div>

      {/* 6. DEVELOPER / SUPER ADMIN MANAGEMENT SECTION (STRICTLY SUPER ADMIN ONLY) */}
      {canAccessSuperAdmin && (
        <>
          <section className="rounded-xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
            <div className="flex flex-col gap-3 border-b border-[#E5EDF5] pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#1E3250]">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#0284C7]/35 bg-[#F0F9FF] text-[#0284C7] dark:border-[#38BDF8]/35 dark:bg-[#0D1E34] dark:text-[#38BDF8]">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                    Developer / Super Admin — Admin Credentials Management
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                    Add new admin accounts, update registered admin emails, activate or deactivate
                    accounts, dispatch password-reset emails, or revoke access via Firebase Admin
                    SDK Cloud Functions. Passwords are never stored in Firestore or displayed.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowCreateAdminForm((prev) => !prev);
                  setDevFeedback(null);
                }}
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0E9F6E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="h-4 w-4" />
                {showCreateAdminForm ? 'Close Form' : 'Add New Admin'}
              </button>
            </div>

            {/* Add New Admin Form (Cloud Function + Reset Link Onboarding — No Password Stored in Firestore) */}
            {showCreateAdminForm && (
              <form
                onSubmit={handleCreateAdminSubmit}
                className="mt-5 rounded-xl border border-[#0E9F6E]/35 bg-[#F8FAFC] p-5 dark:border-[#19C37D]/30 dark:bg-[#101B2D]"
              >
                <h3 className="text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  Register New Administrator Account
                </h3>
                <p className="mt-1 text-xs text-[#475569] dark:text-[#A7B3C5]">
                  Creates the account in Firebase Authentication with standard Administrator claims
                  and sends a password-setup reset link so the new admin sets their own private
                  password.
                </p>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="new-admin-name"
                      className="block text-xs font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Full Name
                    </label>
                    <input
                      id="new-admin-name"
                      type="text"
                      required
                      value={newAdminName}
                      onChange={(e) => setNewAdminName(e.target.value)}
                      placeholder="e.g. Anitha Kulkarni"
                      className={`${INPUT_CLASS} mt-1`}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="new-admin-email"
                      className="block text-xs font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Official Admin Email
                    </label>
                    <input
                      id="new-admin-email"
                      type="email"
                      required
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                      placeholder="anitha.admin@gramconnect.in"
                      className={`${INPUT_CLASS} mt-1`}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="new-admin-mobile"
                      className="block text-xs font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Mobile Number (10 digits)
                    </label>
                    <input
                      id="new-admin-mobile"
                      type="tel"
                      required
                      value={newAdminMobile}
                      onChange={(e) => setNewAdminMobile(e.target.value)}
                      placeholder="9845099887"
                      className={`${INPUT_CLASS} mt-1`}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="new-admin-ward"
                      className="block text-xs font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Assigned Area / Office
                    </label>
                    <input
                      id="new-admin-ward"
                      type="text"
                      value={newAdminWard}
                      onChange={(e) => setNewAdminWard(e.target.value)}
                      placeholder="Gram Panchayat HQ"
                      className={`${INPUT_CLASS} mt-1`}
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowCreateAdminForm(false)}
                    className="min-h-9 rounded-lg border border-[#CBD8E6] px-3.5 py-1.5 text-xs font-semibold text-[#475569] hover:text-[#0B172A] dark:border-[#243958] dark:text-[#A7B3C5] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingAdmin}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#0E9F6E] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0B875D] disabled:opacity-60 dark:bg-[#19C37D] dark:text-[#04140D] cursor-pointer"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    {creatingAdmin ? 'Creating Admin...' : 'Create Admin & Send Reset Email'}
                  </button>
                </div>
              </form>
            )}

            {devFeedback && (
              <div
                role={devFeedback.type === 'error' ? 'alert' : 'status'}
                className={`mt-4 rounded-lg border px-4 py-3 text-xs leading-relaxed font-medium ${
                  devFeedback.type === 'success'
                    ? 'border-[#0E9F6E]/35 bg-[#ECFDF5] text-[#065F46] dark:border-[#19C37D]/35 dark:bg-[#0C2621] dark:text-[#19C37D]'
                    : 'border-red-300 bg-red-50 text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300'
                }`}
              >
                {devFeedback.text}
              </div>
            )}

            {/* Registered Admins Table */}
            <div className="mt-5 overflow-x-auto rounded-xl border border-[#E5EDF5] dark:border-[#1E3250]">
              <table className="w-full min-w-[840px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5EDF5] bg-[#F4F7FB] text-xs font-semibold text-[#475569] dark:border-[#1E3250] dark:bg-[#101B2D] dark:text-[#A7B3C5]">
                    <th className="px-4 py-3">Administrator</th>
                    <th className="px-4 py-3">Registered Email</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Password</th>
                    <th className="px-4 py-3">Super Admin Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EDF5] dark:divide-[#1E3250]">
                  {registeredAdmins.map((admin) => {
                    const isSelf = admin.id === currentUser.id;
                    const isActive = admin.isActive !== false;
                    const isEditing = devEditingAdminId === admin.id;
                    const isConfirmingRevoke = devConfirmRevokeId === admin.id;
                    const isLastActiveAdmin = isActive && activeAdminCount <= 1;
                    const busy = devBusyId === admin.id;

                    return (
                      <tr
                        key={admin.id}
                        className="align-top transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#192842]"
                      >
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                            {admin.name}
                            {isSelf && (
                              <span className="ml-1.5 text-xs font-normal text-[#64748B] dark:text-[#8A9BB2]">
                                (Current Session)
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 font-mono text-xs text-[#64748B] dark:text-[#8A9BB2]">
                            {admin.id} ·{' '}
                            {admin.isSuperAdmin || admin.isDeveloper ? 'Super Admin' : 'Admin'}
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="text-sm text-[#0B172A] dark:text-[#F8FAFC]">
                            {admin.email}
                          </div>
                          {admin.pendingEmail && (
                            <div className="mt-1 text-xs font-medium text-[#0284C7] dark:text-[#38BDF8]">
                              Pending verification: {admin.pendingEmail}
                            </div>
                          )}

                          {isEditing && (
                            <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                              <input
                                type="email"
                                value={devEmailDrafts[admin.id] ?? ''}
                                onChange={(e) =>
                                  setDevEmailDrafts((prev) => ({
                                    ...prev,
                                    [admin.id]: e.target.value,
                                  }))
                                }
                                placeholder="new.admin@gramconnect.in"
                                aria-label={`New email for ${admin.name}`}
                                className="min-h-9 flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] focus:border-[#0E9F6E] focus:bg-white dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#38BDF8] dark:focus:bg-[#1C2B42]"
                              />
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleDeveloperEmailSubmit(admin)}
                                  className="min-h-9 rounded-lg bg-[#0E9F6E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B875D] disabled:opacity-60 dark:bg-[#19C37D] dark:text-[#04140D] whitespace-nowrap cursor-pointer"
                                >
                                  Save &amp; Verify
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDevEditingAdminId(null)}
                                  className="min-h-9 rounded-lg border border-[#CBD8E6] px-2.5 py-1.5 text-xs font-medium text-[#475569] dark:border-[#243958] dark:text-[#A7B3C5] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`text-xs font-semibold ${
                              isActive
                                ? 'text-[#0E9F6E] dark:text-[#19C37D]'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {isActive ? 'Active' : 'Deactivated'}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#8A9BB2]">
                            <Lock className="h-3.5 w-3.5 text-[#0E9F6E] dark:text-[#19C37D]" />
                            <span>Protected · Never Viewable</span>
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setDevEditingAdminId(isEditing ? null : admin.id);
                                setDevEmailDrafts((prev) => ({
                                  ...prev,
                                  [admin.id]: prev[admin.id] ?? admin.email,
                                }));
                              }}
                              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#CBD8E6] bg-white px-2.5 py-1 text-xs font-semibold text-[#0B172A] hover:border-[#0284C7] hover:text-[#0284C7] dark:border-[#243958] dark:bg-[#0D1727] dark:text-[#CBD5E1] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8] whitespace-nowrap cursor-pointer"
                            >
                              <Mail className="h-3.5 w-3.5" />
                              Update Email
                            </button>

                            <button
                              type="button"
                              disabled={busy || (isSelf && isActive) || isLastActiveAdmin}
                              title={
                                isSelf
                                  ? 'Cannot deactivate your own active session'
                                  : isLastActiveAdmin
                                    ? 'At least one active admin must remain'
                                    : isActive
                                      ? 'Deactivate admin account'
                                      : 'Activate admin account'
                              }
                              onClick={() => handleToggleAdminActive(admin)}
                              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#CBD8E6] bg-white px-2.5 py-1 text-xs font-semibold text-[#0B172A] hover:border-amber-500 hover:text-amber-600 disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#243958] dark:bg-[#0D1727] dark:text-[#CBD5E1] dark:hover:border-amber-400 dark:hover:text-amber-300 whitespace-nowrap cursor-pointer"
                            >
                              <Power className="h-3.5 w-3.5" />
                              {isActive ? 'Deactivate' : 'Activate'}
                            </button>

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDeveloperSendReset(admin)}
                              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#0284C7]/35 bg-[#F0F9FF] px-2.5 py-1 text-xs font-semibold text-[#0284C7] hover:bg-[#E0F2FE] disabled:opacity-60 dark:border-[#38BDF8]/35 dark:bg-[#0D1E34] dark:text-[#38BDF8] dark:hover:bg-[#142C4A] whitespace-nowrap cursor-pointer"
                            >
                              <Send className="h-3.5 w-3.5" />
                              {busy ? 'Working...' : 'Send Reset Email'}
                            </button>

                            {!isConfirmingRevoke ? (
                              <button
                                type="button"
                                disabled={busy || isSelf || isLastActiveAdmin}
                                title={
                                  isSelf
                                    ? 'You cannot revoke your own active session'
                                    : isLastActiveAdmin
                                      ? 'At least one active administrator must remain'
                                      : 'Revoke administrator access'
                                }
                                onClick={() => setDevConfirmRevokeId(admin.id)}
                                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/20 whitespace-nowrap cursor-pointer"
                              >
                                <UserX className="h-3.5 w-3.5" />
                                Revoke Access
                              </button>
                            ) : (
                              <div className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-2 py-1 dark:border-red-500/40 dark:bg-red-500/15">
                                <span className="text-[11px] font-semibold text-red-700 dark:text-red-300">
                                  Revoke?
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeveloperRevoke(admin)}
                                  className="rounded bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-red-700 cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDevConfirmRevokeId(null)}
                                  className="rounded px-1.5 py-0.5 text-[11px] font-medium text-[#475569] dark:text-[#CBD5E1] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {revokedAccounts.length > 0 && (
              <div className="mt-5 rounded-xl border border-[#E5EDF5] bg-[#F8FAFC] p-4 dark:border-[#1E3250] dark:bg-[#101B2D]">
                <div className="text-xs font-semibold text-[#475569] dark:text-[#A7B3C5]">
                  Revoked Administrator Accounts ({revokedAccounts.length})
                </div>
                <div className="mt-2 space-y-1.5 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                  {revokedAccounts.map((acc) => (
                    <div key={acc.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong className="text-[#0B172A] dark:text-[#F8FAFC]">{acc.name}</strong> ·{' '}
                        {acc.email}
                      </span>
                      <span className="font-medium text-red-600 dark:text-red-400">
                        Admin Access Revoked
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* One-Time Admin Registration Codes (Super Admin Only) */}
            {onGenerateAdminInviteCode && (
              <div className="mt-6 rounded-xl border border-[#CBD8E6] bg-[#F8FAFC] p-5 dark:border-[#243958] dark:bg-[#101B2D]">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                      One-Time Admin Registration Codes
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                      Generate a single-use code to authorize a new official on the dedicated Admin
                      Registration page (<span className="font-mono">/admin/register</span>).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = onGenerateAdminInviteCode();
                      if (!res.ok) {
                        setDevFeedback({
                          type: 'error',
                          text: res.error ?? 'Unable to generate registration code.',
                        });
                        return;
                      }
                      if (res.code) {
                        onShowToast(`Generated one-time code ${res.code}`);
                      }
                    }}
                    className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0284C7] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1] dark:bg-[#38BDF8] dark:text-[#04121F] dark:hover:bg-[#0EA5E9] whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Generate One-Time Code
                  </button>
                </div>

                {adminInviteCodes.length === 0 ? (
                  <p className="mt-3 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                    No active registration codes generated yet. Public visitors cannot register as
                    administrators without a valid code from here.
                  </p>
                ) : (
                  <div className="mt-4 divide-y divide-[#E5EDF5] rounded-lg border border-[#E5EDF5] bg-white dark:divide-[#1E3250] dark:border-[#1E3250] dark:bg-[#152238]">
                    {adminInviteCodes.slice(0, 8).map((item) => {
                      const isUsed = Boolean(item.usedByEmail);
                      return (
                        <div
                          key={item.code}
                          className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-mono font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                              {item.code}
                            </span>
                            <span
                              className={`ml-2.5 font-semibold ${
                                isUsed
                                  ? 'text-[#64748B] dark:text-[#8A9BB2]'
                                  : 'text-[#0E9F6E] dark:text-[#19C37D]'
                              }`}
                            >
                              {isUsed ? `Used by ${item.usedByEmail}` : 'Unused · Active'}
                            </span>
                          </div>
                          {!isUsed && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  if (navigator.clipboard) {
                                    void navigator.clipboard.writeText(item.code);
                                  }
                                  setCopiedCode(item.code);
                                  onShowToast(`Copied ${item.code}`);
                                  setTimeout(() => {
                                    setCopiedCode((prev) => (prev === item.code ? null : prev));
                                  }, 2000);
                                }}
                                className="inline-flex min-h-8 items-center gap-1 rounded-md border border-[#CBD8E6] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#0B172A] hover:border-[#0284C7] hover:text-[#0284C7] dark:border-[#243958] dark:bg-[#101B2D] dark:text-[#CBD5E1] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8] cursor-pointer"
                              >
                                <Copy className="h-3 w-3" />
                                {copiedCode === item.code ? 'Copied' : 'Copy'}
                              </button>
                              {onRevokeAdminInviteCode && (
                                <button
                                  type="button"
                                  onClick={() => onRevokeAdminInviteCode(item.code)}
                                  className="inline-flex min-h-8 items-center gap-1 rounded-md border border-red-200 bg-white px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 cursor-pointer"
                                  title="Revoke unused code"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Revoke
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 7. IMMUTABLE ADMIN ACCOUNT AUDIT LOG (SUPER ADMIN ONLY) */}
          <section className="rounded-xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
            <div className="flex items-start gap-3 border-b border-[#E5EDF5] pb-4 dark:border-[#1E3250]">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#0E9F6E]/30 bg-[#ECFDF5] text-[#0E9F6E] dark:border-[#19C37D]/30 dark:bg-[#0C2621] dark:text-[#19C37D]">
                <ClipboardList className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  Admin Credentials Audit Log
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                  Immutable trail of administrator account creations, email updates, password
                  changes, password resets, activations/deactivations, and access revocations.
                </p>
              </div>
            </div>

            {auditLogs.length === 0 ? (
              <p className="mt-4 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                No admin credential changes recorded yet. Actions taken above will appear here with
                actor identity and timestamps.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5EDF5] bg-[#F4F7FB] font-semibold text-[#475569] dark:border-[#1E3250] dark:bg-[#101B2D] dark:text-[#A7B3C5]">
                      <th className="px-3.5 py-2.5">Timestamp</th>
                      <th className="px-3.5 py-2.5">Action</th>
                      <th className="px-3.5 py-2.5">Actor</th>
                      <th className="px-3.5 py-2.5">Target Email</th>
                      <th className="px-3.5 py-2.5">Summary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EDF5] dark:divide-[#1E3250]">
                    {auditLogs.slice(0, 20).map((log) => (
                      <tr key={log.id} className="align-top">
                        <td className="px-3.5 py-2.5 font-mono text-[11px] text-[#64748B] tabular-nums whitespace-nowrap dark:text-[#8A9BB2]">
                          {log.timestamp.replace('T', ' ').slice(0, 19)}
                        </td>
                        <td className="px-3.5 py-2.5 font-semibold text-[#0284C7] whitespace-nowrap dark:text-[#38BDF8]">
                          {AUDIT_ACTION_LABELS[log.action] ?? log.action}
                        </td>
                        <td className="px-3.5 py-2.5 text-[#334155] whitespace-nowrap dark:text-[#CBD5E1]">
                          {log.actorEmail}
                        </td>
                        <td className="px-3.5 py-2.5 text-[#0B172A] whitespace-nowrap dark:text-[#F8FAFC]">
                          {log.targetEmail}
                        </td>
                        <td className="px-3.5 py-2.5 text-[#475569] dark:text-[#A7B3C5]">
                          {log.summary}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
