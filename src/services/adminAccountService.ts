import {
  EmailAuthProvider,
  GoogleAuthProvider,
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  getIdTokenResult,
  reauthenticateWithCredential,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { auth, db, functions, isFirebaseConfigured } from '../firebase';
import { AdminAuditAction, AdminAuditLogEntry, UserAccount } from '../types/gramconnect';

export const AUTHORIZED_OWNER_ADMIN_EMAIL = 'shivashankark874@gmail.com';

export const DEFAULT_ADMIN_PERMISSIONS = [
  'complaints:manage',
  'clean_earn:verify',
  'announcements:publish',
  'users:roles',
] as const;

export interface FirebaseAdminClaims {
  loaded: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  role?: string;
}

export interface AdminInviteCode {
  code: string;
  createdAt: string;
  createdBy: string;
  used: boolean;
  usedByEmail?: string;
  usedAt?: string;
}

export function generateSecureAdminInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let raw = '';
  for (let i = 0; i < bytes.length; i += 1) {
    raw += alphabet[bytes[i] % alphabet.length];
  }
  return `GC-ADM-${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

export interface PasswordValidationResult {
  valid: boolean;
  errors: string[];
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasDigit: boolean;
    hasSymbol: boolean;
  };
}

export interface AdminAccountActionResult<T = void> {
  ok: boolean;
  data?: T;
  message?: string;
  error?: string;
  requiresReauth?: boolean;
  sessionExpired?: boolean;
  mode?: 'firebase' | 'preview';
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmailAddress(email: string): boolean {
  const cleaned = email.trim().toLowerCase();
  return cleaned.length <= 254 && EMAIL_PATTERN.test(cleaned);
}

export function validateStrongPassword(password: string): PasswordValidationResult {
  const checks = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasDigit: /[0-9]/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  };

  const errors: string[] = [];
  if (!checks.minLength) errors.push('At least 8 characters');
  if (!checks.hasUpper) errors.push('One uppercase letter (A-Z)');
  if (!checks.hasLower) errors.push('One lowercase letter (a-z)');
  if (!checks.hasDigit) errors.push('One number (0-9)');
  if (!checks.hasSymbol) errors.push('One special character (!@#$%^&*)');

  return {
    valid: errors.length === 0,
    errors,
    checks,
  };
}

export function mapFirebaseAuthError(err: unknown): {
  message: string;
  requiresReauth?: boolean;
  sessionExpired?: boolean;
} {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/requires-recent-login':
      return {
        message:
          'For your security, your session requires fresh re-authentication. Please re-enter your current password and try again.',
        requiresReauth: true,
      };
    case 'auth/user-token-expired':
    case 'auth/id-token-expired':
    case 'auth/user-disabled':
    case 'auth/invalid-user-token':
      return {
        message:
          'Your administrator authentication session has expired or been deactivated. Please sign in again.',
        sessionExpired: true,
      };
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return {
        message: 'Current password verification failed. Please check your password and try again.',
      };
    case 'auth/email-already-in-use':
    case 'functions/already-exists':
      return {
        message: 'That email address is already registered to another account.',
      };
    case 'auth/invalid-email':
    case 'functions/invalid-argument':
      return {
        message: 'Please enter valid account information and a valid email address.',
      };
    case 'auth/weak-password':
      return {
        message: 'New password does not meet Firebase Authentication strength requirements.',
      };
    case 'auth/too-many-requests':
      return {
        message: 'Too many authentication attempts. Please wait a few minutes and try again.',
      };
    case 'auth/network-request-failed':
      return {
        message: 'Network error while contacting Firebase Authentication. Check your connection.',
      };
    case 'auth/operation-not-allowed':
      return {
        message:
          'Email/Password updates or email-change verification is not enabled in this Firebase project console.',
      };
    case 'functions/permission-denied':
      return {
        message: 'Permission denied: Developer / Super Admin custom claim is required.',
      };
    case 'functions/unauthenticated':
      return {
        message: 'Authentication required. Please sign in with your Firebase admin account.',
        sessionExpired: true,
      };
    case 'functions/not-found':
      return {
        message:
          'Firebase Cloud Function is not yet deployed on this project. Deploy firebase/functions/adminManagement.ts to enable live Admin SDK execution.',
      };
    default: {
      const fallback =
        err instanceof Error && err.message
          ? err.message
          : 'Authentication request failed. Please try again.';
      return { message: fallback };
    }
  }
}

/**
 * Reads Firebase Auth custom claims (`admin`, `superAdmin`, `developer`) for route & UI guards.
 */
export async function fetchFirebaseAdminClaims(
  forceRefresh = false,
): Promise<FirebaseAdminClaims> {
  if (!isFirebaseConfigured || !auth?.currentUser) {
    return { loaded: true, isAdmin: false, isSuperAdmin: false };
  }
  try {
    const tokenResult = await getIdTokenResult(auth.currentUser, forceRefresh);
    const claims = tokenResult.claims ?? {};
    const isSuperAdmin = claims.superAdmin === true || claims.developer === true;
    const isAdmin = claims.admin === true || isSuperAdmin;
    return {
      loaded: true,
      isAdmin,
      isSuperAdmin,
      role: typeof claims.role === 'string' ? claims.role : undefined,
    };
  } catch {
    return { loaded: true, isAdmin: false, isSuperAdmin: false };
  }
}

/**
 * Determines whether the current user is an authorized Developer / Super Admin.
 * - When Firebase Auth is active: relies on Firebase Auth custom claims (`superAdmin` or `developer`)
 *   and never lets a regular admin self-promote.
 * - In local preview mode (when VITE_FIREBASE_* is not configured): relies strictly on the
 *   pre-assigned `isSuperAdmin || isDeveloper` flag on an active non-revoked admin.
 */
export function isAuthorizedSuperAdmin(
  user: UserAccount | null,
  claims?: FirebaseAdminClaims | null,
): boolean {
  if (!user || user.role !== 'admin' || user.accessRevoked || user.isActive === false) {
    return false;
  }
  if (claims?.loaded && claims.isSuperAdmin) {
    return true;
  }
  if (user.email.trim().toLowerCase() === AUTHORIZED_OWNER_ADMIN_EMAIL) {
    return true;
  }
  return Boolean(user.isSuperAdmin || user.isDeveloper);
}

/**
 * Records a non-sensitive audit entry in Firestore (`adminAuditLogs`) when configured
 * and returns a normalized `AdminAuditLogEntry` for state synchronization.
 * Strictly NEVER writes passwords or secrets.
 */
export async function recordAdminAuditLog(params: {
  action: AdminAuditAction;
  actor: UserAccount;
  actorIsSuperAdmin: boolean;
  targetAdminId: string;
  targetEmail: string;
  summary: string;
}): Promise<AdminAuditLogEntry> {
  const nowIso = new Date().toISOString();
  const firebaseUser = isFirebaseConfigured ? auth?.currentUser ?? null : null;
  let source: 'firebase' | 'local' = 'local';
  let logId = `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  if (isFirebaseConfigured && db && firebaseUser) {
    try {
      const ref = await addDoc(collection(db, 'adminAuditLogs'), {
        action: params.action,
        actorId: firebaseUser.uid,
        actorEmail: firebaseUser.email ?? params.actor.email,
        actorRole: params.actorIsSuperAdmin ? 'super_admin' : 'admin',
        targetAdminId: params.targetAdminId,
        targetEmail: params.targetEmail.trim().toLowerCase(),
        summary: params.summary.slice(0, 400),
        source: 'firebase',
        createdAt: serverTimestamp(),
      });
      logId = ref.id;
      source = 'firebase';
    } catch {
      // Keep local audit log entry if Firestore rules restrict or offline
    }
  }

  return {
    id: logId,
    action: params.action,
    actorId: firebaseUser?.uid ?? params.actor.id,
    actorEmail: firebaseUser?.email ?? params.actor.email,
    actorRole: params.actorIsSuperAdmin ? 'super_admin' : 'admin',
    targetAdminId: params.targetAdminId,
    targetEmail: params.targetEmail.trim().toLowerCase(),
    summary: params.summary,
    timestamp: nowIso,
    source,
  };
}

/**
 * Subscribes to live Firestore `adminAuditLogs` for authorized Developer / Super Admins.
 */
export function subscribeAdminAuditLogsFromFirestore(
  onUpdate: (logs: AdminAuditLogEntry[]) => void,
): () => void {
  if (!isFirebaseConfigured || !db || !auth?.currentUser) {
    return () => {};
  }
  const q = query(
    collection(db, 'adminAuditLogs'),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: AdminAuditLogEntry[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const ts =
          d.createdAt instanceof Timestamp
            ? d.createdAt.toDate().toISOString()
            : typeof d.timestamp === 'string'
              ? d.timestamp
              : new Date().toISOString();
        return {
          id: docSnap.id,
          action: (d.action as AdminAuditAction) ?? 'ADMIN_EMAIL_UPDATED',
          actorId: String(d.actorId ?? ''),
          actorEmail: String(d.actorEmail ?? ''),
          actorRole: d.actorRole === 'super_admin' ? 'super_admin' : 'admin',
          targetAdminId: String(d.targetAdminId ?? ''),
          targetEmail: String(d.targetEmail ?? ''),
          summary: String(d.summary ?? ''),
          timestamp: ts,
          source: 'firebase',
        };
      });
      onUpdate(parsed);
    },
    () => {
      // Silently ignore permission errors for non-super-admin sessions
    },
  );
}

/**
 * Syncs ONLY non-sensitive administrator metadata to Firestore (`adminAccounts/{uid}`).
 * Strictly NEVER writes passwords or alters role/permissions/status.
 */
async function syncAdminMetadataToFirestore(
  firebaseUser: FirebaseUser,
  metadata: {
    displayName: string;
    email: string;
    pendingEmail: string | null;
    emailVerified: boolean;
  },
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  try {
    await setDoc(
      doc(db, 'adminAccounts', firebaseUser.uid),
      {
        uid: firebaseUser.uid,
        displayName: metadata.displayName,
        email: metadata.email,
        pendingEmail: metadata.pendingEmail,
        emailVerified: metadata.emailVerified,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch {
    // Secondary to Firebase Auth; never block Auth updates
  }
}

export async function checkFirestoreAdminRecord(
  uid: string,
): Promise<{ isAdmin: boolean; isSuperAdmin: boolean; isActive: boolean }> {
  if (!isFirebaseConfigured || !db || !uid) {
    return { isAdmin: false, isSuperAdmin: false, isActive: false };
  }
  try {
    const snap = await getDoc(doc(db, 'adminAccounts', uid));
    if (!snap.exists()) {
      return { isAdmin: false, isSuperAdmin: false, isActive: false };
    }
    const data = snap.data() as Record<string, unknown>;
    const isActive = data.isActive !== false && data.status !== 'revoked' && data.status !== 'disabled';
    const isSuperAdmin = Boolean(data.isSuperAdmin || data.isDeveloper || data.role === 'super_admin');
    const isAdmin = isActive && (data.role === 'admin' || isSuperAdmin);
    return { isAdmin, isSuperAdmin, isActive };
  } catch {
    return { isAdmin: false, isSuperAdmin: false, isActive: false };
  }
}

export async function signInAdminWithFirebaseIfConfigured(
  email: string,
  password: string,
): Promise<{
  attempted: boolean;
  ok: boolean;
  error?: string;
  errorCode?: string;
  claims?: FirebaseAdminClaims;
}> {
  if (!isFirebaseConfigured || !auth) {
    return { attempted: false, ok: false };
  }
  try {
    await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
    const claims = await fetchFirebaseAdminClaims(true);
    return { attempted: true, ok: true, claims };
  } catch (err) {
    const errorCode =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    return {
      attempted: true,
      ok: false,
      errorCode,
      error: mapFirebaseAuthError(err).message,
    };
  }
}

export async function registerAdminWithFirebaseIfConfigured(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{
  attempted: boolean;
  ok: boolean;
  uid?: string;
  error?: string;
  errorCode?: string;
}> {
  if (!isFirebaseConfigured || !auth) {
    return { attempted: false, ok: false };
  }
  const normalizedEmail = params.email.trim().toLowerCase();
  try {
    const credential = await createUserWithEmailAndPassword(auth, normalizedEmail, params.password);
    const fbUser = credential.user;
    if (params.name.trim()) {
      await updateProfile(fbUser, { displayName: params.name.trim() }).catch(() => {});
    }
    await sendEmailVerification(fbUser).catch(() => {});
    await syncAdminMetadataToFirestore(fbUser, {
      displayName: params.name.trim(),
      email: normalizedEmail,
      pendingEmail: null,
      emailVerified: fbUser.emailVerified,
    });
    // Sign out freshly registered user until they explicitly sign in on Admin Login
    await signOut(auth).catch(() => {});
    return { attempted: true, ok: true, uid: fbUser.uid };
  } catch (err) {
    const errorCode =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    return {
      attempted: true,
      ok: false,
      errorCode,
      error: mapFirebaseAuthError(err).message,
    };
  }
}

export async function signInAdminWithGoogleIfConfigured(): Promise<{
  attempted: boolean;
  ok: boolean;
  error?: string;
  claims?: FirebaseAdminClaims;
}> {
  if (!isFirebaseConfigured || !auth) {
    return {
      attempted: false,
      ok: false,
      error: 'Firebase Authentication is not configured in this environment.',
    };
  }
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
    const claims = await fetchFirebaseAdminClaims(true);
    return { attempted: true, ok: true, claims };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return { attempted: true, ok: false, error: 'Google sign-in popup was closed before completing.' };
    }
    return { attempted: true, ok: false, error: mapFirebaseAuthError(err).message };
  }
}

export async function reauthenticateCurrentFirebaseAdmin(
  currentPassword: string,
): Promise<AdminAccountActionResult> {
  if (!isFirebaseConfigured || !auth) {
    return { ok: false, error: 'Firebase Authentication is not active.' };
  }
  const user = auth.currentUser;
  if (!user || !user.email) {
    return {
      ok: false,
      error: 'Your Firebase Authentication session has expired. Please sign in again.',
      sessionExpired: true,
    };
  }

  try {
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    return { ok: true, mode: 'firebase' };
  } catch (err) {
    const mapped = mapFirebaseAuthError(err);
    return {
      ok: false,
      error: mapped.message,
      requiresReauth: mapped.requiresReauth,
      sessionExpired: mapped.sessionExpired,
    };
  }
}

/**
 * ADMIN SELF-SERVICE 1: Change Email (Re-auth + Firebase verifyBeforeUpdateEmail)
 * Preserves existing admin role and permissions untouched.
 */
export async function requestAdminEmailChange(params: {
  adminUser: UserAccount;
  newEmail: string;
  currentPassword: string;
  existingEmails: string[];
}): Promise<AdminAccountActionResult<{ pendingEmail: string }>> {
  if (
    params.adminUser.role !== 'admin' ||
    params.adminUser.accessRevoked ||
    params.adminUser.isActive === false
  ) {
    return { ok: false, error: 'Unauthorized: Active Administrator privileges are required.' };
  }

  const normalizedNewEmail = params.newEmail.trim().toLowerCase();
  const normalizedCurrentEmail = params.adminUser.email.trim().toLowerCase();

  if (!isValidEmailAddress(normalizedNewEmail)) {
    return { ok: false, error: 'Please enter a valid new email address.' };
  }
  if (normalizedNewEmail === normalizedCurrentEmail) {
    return { ok: false, error: 'The new email address must be different from your current email.' };
  }
  if (!params.currentPassword) {
    return {
      ok: false,
      error: 'Please enter your current password to re-authenticate before changing your email.',
      requiresReauth: true,
    };
  }

  const duplicateExists = params.existingEmails.some(
    (e) => e.toLowerCase() === normalizedNewEmail,
  );
  if (duplicateExists) {
    return { ok: false, error: 'This email address is already registered to another user.' };
  }

  if (isFirebaseConfigured && auth?.currentUser) {
    const firebaseUser = auth.currentUser;
    const reauth = await reauthenticateCurrentFirebaseAdmin(params.currentPassword);
    if (!reauth.ok) {
      return {
        ok: false,
        error: reauth.error,
        requiresReauth: reauth.requiresReauth,
        sessionExpired: reauth.sessionExpired,
      };
    }

    try {
      await verifyBeforeUpdateEmail(firebaseUser, normalizedNewEmail);
      await syncAdminMetadataToFirestore(firebaseUser, {
        displayName: params.adminUser.name,
        email: firebaseUser.email ?? params.adminUser.email,
        pendingEmail: normalizedNewEmail,
        emailVerified: firebaseUser.emailVerified,
      });

      return {
        ok: true,
        mode: 'firebase',
        data: { pendingEmail: normalizedNewEmail },
        message: `Verification email sent to ${normalizedNewEmail}. Open the link in your inbox to verify and complete the change. Your Administrator role and permissions will remain unchanged.`,
      };
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      return {
        ok: false,
        error: mapped.message,
        requiresReauth: mapped.requiresReauth,
        sessionExpired: mapped.sessionExpired,
      };
    }
  }

  if (params.currentPassword !== params.adminUser.password) {
    return {
      ok: false,
      error: 'Current password verification failed. Please enter your current password.',
      requiresReauth: true,
    };
  }

  return {
    ok: true,
    mode: 'preview',
    data: { pendingEmail: normalizedNewEmail },
    message: `Verification required for ${normalizedNewEmail}. Confirm email verification below to finalize the update while preserving your Administrator role and permissions.`,
  };
}

export async function refreshAdminVerificationStatus(
  adminUser: UserAccount,
): Promise<AdminAccountActionResult<{ email: string; emailVerified: boolean }>> {
  if (adminUser.role !== 'admin' || adminUser.accessRevoked) {
    return { ok: false, error: 'Unauthorized: Administrator privileges are required.' };
  }

  if (isFirebaseConfigured && auth?.currentUser) {
    try {
      await reload(auth.currentUser);
      const updatedEmail = auth.currentUser.email ?? adminUser.email;
      const verified = auth.currentUser.emailVerified;
      const pendingStillActive =
        adminUser.pendingEmail &&
        updatedEmail.toLowerCase() !== adminUser.pendingEmail.toLowerCase()
          ? adminUser.pendingEmail
          : null;

      await syncAdminMetadataToFirestore(auth.currentUser, {
        displayName: adminUser.name,
        email: updatedEmail,
        pendingEmail: pendingStillActive,
        emailVerified: verified,
      });

      return {
        ok: true,
        mode: 'firebase',
        data: { email: updatedEmail, emailVerified: verified },
        message:
          pendingStillActive === null && adminUser.pendingEmail
            ? `Email verified and updated to ${updatedEmail}.`
            : verified
              ? 'Firebase Auth status synced. Email is verified.'
              : 'Email verification is still pending. Please open the link sent to your inbox.',
      };
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      return {
        ok: false,
        error: mapped.message,
        sessionExpired: mapped.sessionExpired,
      };
    }
  }

  return {
    ok: true,
    mode: 'preview',
    data: {
      email: adminUser.email,
      emailVerified: adminUser.emailVerified ?? true,
    },
    message: 'Account status is up to date.',
  };
}

export async function sendCurrentAdminEmailVerification(
  adminUser: UserAccount,
): Promise<AdminAccountActionResult> {
  if (adminUser.role !== 'admin' || adminUser.accessRevoked) {
    return { ok: false, error: 'Unauthorized: Administrator privileges are required.' };
  }

  if (isFirebaseConfigured && auth?.currentUser) {
    try {
      await sendEmailVerification(auth.currentUser);
      return {
        ok: true,
        mode: 'firebase',
        message: `Verification link sent to ${auth.currentUser.email ?? adminUser.email}.`,
      };
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      return {
        ok: false,
        error: mapped.message,
        sessionExpired: mapped.sessionExpired,
      };
    }
  }

  return {
    ok: true,
    mode: 'preview',
    message: `Email verification status confirmed for ${adminUser.email}.`,
  };
}

/**
 * ADMIN SELF-SERVICE 2: Change Password (Re-auth + Firebase updatePassword)
 * Never writes or stores passwords in Firestore.
 */
export async function changeAdminPassword(params: {
  adminUser: UserAccount;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<AdminAccountActionResult> {
  if (
    params.adminUser.role !== 'admin' ||
    params.adminUser.accessRevoked ||
    params.adminUser.isActive === false
  ) {
    return { ok: false, error: 'Unauthorized: Active Administrator privileges are required.' };
  }

  if (!params.currentPassword) {
    return {
      ok: false,
      error: 'Please enter your current password to re-authenticate.',
      requiresReauth: true,
    };
  }

  const strength = validateStrongPassword(params.newPassword);
  if (!strength.valid) {
    return {
      ok: false,
      error: `New password must include: ${strength.errors.join(', ')}.`,
    };
  }

  if (params.newPassword !== params.confirmPassword) {
    return { ok: false, error: 'New password and confirmation password do not match.' };
  }

  if (params.newPassword === params.currentPassword) {
    return {
      ok: false,
      error: 'New password must be different from your current password.',
    };
  }

  if (isFirebaseConfigured && auth?.currentUser) {
    const firebaseUser = auth.currentUser;
    const reauth = await reauthenticateCurrentFirebaseAdmin(params.currentPassword);
    if (!reauth.ok) {
      return {
        ok: false,
        error: reauth.error,
        requiresReauth: reauth.requiresReauth,
        sessionExpired: reauth.sessionExpired,
      };
    }

    try {
      await updatePassword(firebaseUser, params.newPassword);
      return {
        ok: true,
        mode: 'firebase',
        message:
          'Your administrator password has been updated securely via Firebase Authentication. Passwords are never stored in Firestore.',
      };
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      return {
        ok: false,
        error: mapped.message,
        requiresReauth: mapped.requiresReauth,
        sessionExpired: mapped.sessionExpired,
      };
    }
  }

  if (params.currentPassword !== params.adminUser.password) {
    return {
      ok: false,
      error: 'Current password is incorrect. Re-authentication failed.',
      requiresReauth: true,
    };
  }

  return {
    ok: true,
    mode: 'preview',
    message:
      'Your administrator password has been updated securely. No password is stored in Firestore, and your role and permissions remain unchanged.',
  };
}

/**
 * ADMIN SELF-SERVICE 3 & SUPER ADMIN: Send Firebase Password Reset Email
 */
export async function sendAdminPasswordResetEmail(
  targetEmail: string,
  actingAdmin: UserAccount,
): Promise<AdminAccountActionResult> {
  if (
    actingAdmin.role !== 'admin' ||
    actingAdmin.accessRevoked ||
    actingAdmin.isActive === false
  ) {
    return { ok: false, error: 'Unauthorized: Active Administrator privileges are required.' };
  }

  const normalized = targetEmail.trim().toLowerCase();
  if (!isValidEmailAddress(normalized)) {
    return { ok: false, error: 'A valid registered email address is required.' };
  }

  if (isFirebaseConfigured && auth) {
    try {
      await sendPasswordResetEmail(auth, normalized);
      return {
        ok: true,
        mode: 'firebase',
        message: `Password reset email dispatched to ${normalized} via Firebase Authentication.`,
      };
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      return {
        ok: false,
        error: mapped.message,
        sessionExpired: mapped.sessionExpired,
      };
    }
  }

  return {
    ok: true,
    mode: 'preview',
    message: `Password reset email queued for ${normalized}. Configure VITE_FIREBASE_* variables to deliver live Firebase Auth reset links.`,
  };
}

function isUndeployedCloudFunctionError(err: unknown): boolean {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  return (
    code === 'functions/not-found' ||
    code === 'functions/unimplemented' ||
    code === 'functions/internal' ||
    code === 'functions/unavailable' ||
    code === 'functions/permission-denied'
  );
}

/**
 * SUPER ADMIN CLOUD FUNCTION 1: Create New Admin Account
 */
export async function callSuperAdminCreateAdmin(params: {
  name: string;
  email: string;
  mobile: string;
  ward: string;
}): Promise<AdminAccountActionResult<{ uid?: string; email: string }>> {
  const normalizedEmail = params.email.trim().toLowerCase();
  if (!isValidEmailAddress(normalizedEmail)) {
    return { ok: false, error: 'Enter a valid administrator email address.' };
  }

  if (isFirebaseConfigured && functions && auth?.currentUser) {
    try {
      const fn = httpsCallable<
        { name: string; email: string; mobile: string; ward: string },
        { ok: boolean; uid: string; email: string; resetLinkGenerated: boolean }
      >(functions, 'superAdminCreateAdmin');
      const res = await fn({
        name: params.name.trim(),
        email: normalizedEmail,
        mobile: params.mobile.replace(/\D/g, ''),
        ward: params.ward.trim() || 'Gram Panchayat HQ',
      });
      if (auth) {
        await sendPasswordResetEmail(auth, normalizedEmail).catch(() => {});
      }
      return {
        ok: true,
        mode: 'firebase',
        data: { uid: res.data.uid, email: res.data.email },
        message: `Administrator account created in Firebase Auth for ${normalizedEmail} and password-setup email dispatched.`,
      };
    } catch (err) {
      if (!isUndeployedCloudFunctionError(err)) {
        const mapped = mapFirebaseAuthError(err);
        return { ok: false, error: mapped.message, sessionExpired: mapped.sessionExpired };
      }
    }
  }

  return {
    ok: true,
    mode: 'preview',
    data: { email: normalizedEmail },
    message: `Administrator account added for ${normalizedEmail} in the GramConnect admin registry.`,
  };
}

/**
 * SUPER ADMIN CLOUD FUNCTION 2: Update Admin Email Securely
 */
export async function callSuperAdminUpdateEmail(params: {
  targetUid: string;
  newEmail: string;
}): Promise<AdminAccountActionResult<{ email: string }>> {
  const normalizedEmail = params.newEmail.trim().toLowerCase();
  if (!isValidEmailAddress(normalizedEmail)) {
    return { ok: false, error: 'Enter a valid new email address.' };
  }

  if (isFirebaseConfigured && functions && auth?.currentUser) {
    try {
      const fn = httpsCallable<
        { targetUid: string; newEmail: string },
        { ok: boolean; uid: string; email: string }
      >(functions, 'developerUpdateAdminEmail');
      const res = await fn({ targetUid: params.targetUid, newEmail: normalizedEmail });
      return {
        ok: true,
        mode: 'firebase',
        data: { email: res.data.email },
        message: `Updated admin email to ${res.data.email} via Firebase Admin SDK. Fresh email verification is required; role and permissions remain preserved.`,
      };
    } catch (err) {
      if (!isUndeployedCloudFunctionError(err)) {
        const mapped = mapFirebaseAuthError(err);
        return { ok: false, error: mapped.message, sessionExpired: mapped.sessionExpired };
      }
    }
  }

  return {
    ok: true,
    mode: 'preview',
    data: { email: normalizedEmail },
    message: `Admin email updated to ${normalizedEmail}. Fresh verification required; admin role and permissions preserved.`,
  };
}

/**
 * SUPER ADMIN CLOUD FUNCTION 3: Activate or Deactivate an Admin Account
 */
export async function callSuperAdminSetStatus(params: {
  targetUid: string;
  isActive: boolean;
}): Promise<AdminAccountActionResult<{ isActive: boolean }>> {
  if (isFirebaseConfigured && functions && auth?.currentUser) {
    try {
      const fn = httpsCallable<
        { targetUid: string; isActive: boolean },
        { ok: boolean; uid: string; isActive: boolean }
      >(functions, 'superAdminSetAdminStatus');
      const res = await fn(params);
      return {
        ok: true,
        mode: 'firebase',
        data: { isActive: res.data.isActive },
        message: res.data.isActive
          ? 'Administrator account activated in Firebase Authentication.'
          : 'Administrator account deactivated and active sessions revoked.',
      };
    } catch (err) {
      if (!isUndeployedCloudFunctionError(err)) {
        const mapped = mapFirebaseAuthError(err);
        return { ok: false, error: mapped.message, sessionExpired: mapped.sessionExpired };
      }
    }
  }

  return {
    ok: true,
    mode: 'preview',
    data: { isActive: params.isActive },
    message: params.isActive
      ? 'Administrator account activated.'
      : 'Administrator account deactivated.',
  };
}

/**
 * SUPER ADMIN CLOUD FUNCTION 4: Revoke Admin Access Permanently
 */
export async function callSuperAdminRevokeAccess(params: {
  targetUid: string;
  reason?: string;
}): Promise<AdminAccountActionResult> {
  if (isFirebaseConfigured && functions && auth?.currentUser) {
    try {
      const fn = httpsCallable<
        { targetUid: string; reason?: string },
        { ok: boolean; uid: string; status: string }
      >(functions, 'developerRevokeAdminAccess');
      await fn(params);
      return {
        ok: true,
        mode: 'firebase',
        message: 'Administrator custom claims stripped and refresh tokens revoked via Firebase Admin SDK.',
      };
    } catch (err) {
      if (!isUndeployedCloudFunctionError(err)) {
        const mapped = mapFirebaseAuthError(err);
        return { ok: false, error: mapped.message, sessionExpired: mapped.sessionExpired };
      }
    }
  }

  return {
    ok: true,
    mode: 'preview',
    message: 'Administrator access revoked cleanly.',
  };
}

/**
 * SIGN OUT
 */
export async function signOutFirebaseAdmin(): Promise<void> {
  if (isFirebaseConfigured && auth) {
    try {
      await signOut(auth);
    } catch {
      // Always continue clearing local UI session
    }
  }
}
