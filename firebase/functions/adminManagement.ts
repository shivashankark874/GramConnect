/**
 * GramConnect Admin Credentials Management — Trusted Firebase Cloud Functions (v2)
 *
 * Deploy inside your Firebase Functions project (`functions/src/adminManagement.ts`).
 * NEVER import this file into the browser frontend bundle and NEVER expose service
 * account credentials in client code.
 *
 * Security Guarantees:
 * - Only callers with Firebase Auth custom claim `{ superAdmin: true }` or `{ developer: true }`
 *   may invoke privileged admin-management functions.
 * - Regular admins can NEVER promote themselves or modify another admin's role/credentials.
 * - Existing passwords are NEVER stored in Firestore, logged, or returned by any function.
 * - Updating an admin's email preserves existing role & permissions and requires verification.
 * - Every privileged change is recorded in an immutable `adminAuditLogs` collection.
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

if (getApps().length === 0) {
  initializeApp();
}

const adminAuth = getAuth();
const db = getFirestore();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const DEFAULT_ADMIN_PERMISSIONS = [
  'complaints:manage',
  'clean_earn:verify',
  'announcements:publish',
  'users:roles',
];

function requireSuperAdmin(auth: { uid: string; token: Record<string, unknown> } | undefined) {
  if (!auth?.uid) {
    throw new HttpsError('unauthenticated', 'Firebase Authentication is required.');
  }
  const isSuper = auth.token.superAdmin === true || auth.token.developer === true;
  if (!isSuper) {
    throw new HttpsError(
      'permission-denied',
      'Developer / Super Admin privileges are required for this operation.',
    );
  }
  return auth;
}

async function writeAuditLog(entry: {
  action: string;
  actorUid: string;
  actorEmail: string;
  targetUid: string;
  targetEmail: string;
  summary: string;
}) {
  await db.collection('adminAuditLogs').add({
    action: entry.action,
    actorId: entry.actorUid,
    actorEmail: entry.actorEmail,
    actorRole: 'super_admin',
    targetAdminId: entry.targetUid,
    targetEmail: entry.targetEmail,
    summary: entry.summary,
    source: 'firebase',
    createdAt: FieldValue.serverTimestamp(),
  });
}

/**
 * 1. List Registered Admin Accounts (Super Admin Only)
 *    Returns ONLY non-sensitive identity metadata (NEVER returns passwords or hashes).
 */
export const superAdminListAdmins = onCall(async (request) => {
  requireSuperAdmin(request.auth);
  const snapshot = await db.collection('adminAccounts').orderBy('updatedAt', 'desc').get();
  const admins = snapshot.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      uid: docSnap.id,
      displayName: String(data.displayName ?? ''),
      email: String(data.email ?? ''),
      emailVerified: Boolean(data.emailVerified),
      pendingEmail: typeof data.pendingEmail === 'string' ? data.pendingEmail : null,
      role: String(data.role ?? 'admin'),
      isSuperAdmin: Boolean(data.isSuperAdmin || data.isDeveloper),
      isActive: data.isActive !== false && data.status !== 'deactivated',
      accessRevoked: data.status === 'revoked',
      permissions: Array.isArray(data.permissions) ? data.permissions : DEFAULT_ADMIN_PERMISSIONS,
    };
  });
  return { ok: true, admins };
});

/**
 * 2. Create a New Admin Account (Super Admin Only)
 *    - Creates Firebase Auth user with `{ admin: true }` custom claim (never auto-grants superAdmin).
 *    - Generates a password-reset onboarding link so the new admin sets their own private password.
 *    - Writes ONLY non-password metadata to `adminAccounts/{uid}` + audit log.
 */
export const superAdminCreateAdmin = onCall(async (request) => {
  const actor = requireSuperAdmin(request.auth);
  const { name, email, mobile, ward } = request.data as {
    name?: string;
    email?: string;
    mobile?: string;
    ward?: string;
  };

  const trimmedName = typeof name === 'string' ? name.trim() : '';
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanedMobile = typeof mobile === 'string' ? mobile.replace(/\D/g, '').slice(0, 15) : '';
  const trimmedWard = typeof ward === 'string' && ward.trim() ? ward.trim() : 'Gram Panchayat HQ';

  if (trimmedName.length < 2 || trimmedName.length > 80) {
    throw new HttpsError('invalid-argument', 'Valid administrator name is required.');
  }
  if (!EMAIL_REGEX.test(normalizedEmail) || normalizedEmail.length > 254) {
    throw new HttpsError('invalid-argument', 'Valid administrator email address is required.');
  }

  let userRecord;
  try {
    userRecord = await adminAuth.createUser({
      email: normalizedEmail,
      displayName: trimmedName,
      emailVerified: false,
      disabled: false,
    });
  } catch (err) {
    const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '';
    if (code === 'auth/email-already-exists') {
      throw new HttpsError('already-exists', 'An account with this email already exists.');
    }
    throw new HttpsError('internal', 'Failed to create Firebase Authentication admin user.');
  }

  // Explicitly assign standard admin claim ONLY (never self-escalated superAdmin)
  await adminAuth.setCustomUserClaims(userRecord.uid, {
    admin: true,
    role: 'admin',
  });

  // Generate onboarding reset link so the new admin chooses their own password privately
  const resetLink = await adminAuth.generatePasswordResetLink(normalizedEmail);

  await db.collection('adminAccounts').doc(userRecord.uid).set({
    uid: userRecord.uid,
    displayName: trimmedName,
    email: normalizedEmail,
    mobile: cleanedMobile,
    ward: trimmedWard,
    role: 'admin',
    permissions: DEFAULT_ADMIN_PERMISSIONS,
    isActive: true,
    status: 'active',
    emailVerified: false,
    pendingEmail: null,
    createdBy: actor.uid,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  await writeAuditLog({
    action: 'ADMIN_CREATED',
    actorUid: actor.uid,
    actorEmail: String(actor.token.email ?? 'super-admin'),
    targetUid: userRecord.uid,
    targetEmail: normalizedEmail,
    summary: `Created new administrator account for ${trimmedName} (${normalizedEmail}).`,
  });

  return {
    ok: true,
    uid: userRecord.uid,
    email: normalizedEmail,
    resetLinkGenerated: Boolean(resetLink),
  };
});

/**
 * 3. Update an Admin's Registered Email Securely (Super Admin Only)
 *    - Marks `emailVerified: false` so the admin must verify the updated email.
 *    - Preserves all existing custom claims (admin/role/permissions) untouched.
 *    - Revokes active refresh tokens and records an audit log entry.
 */
export const developerUpdateAdminEmail = onCall(async (request) => {
  const actor = requireSuperAdmin(request.auth);
  const { targetUid, newEmail } = request.data as {
    targetUid?: string;
    newEmail?: string;
  };

  if (!targetUid || typeof targetUid !== 'string') {
    throw new HttpsError('invalid-argument', 'Valid targetUid is required.');
  }

  const normalizedEmail = typeof newEmail === 'string' ? newEmail.trim().toLowerCase() : '';
  if (!EMAIL_REGEX.test(normalizedEmail) || normalizedEmail.length > 254) {
    throw new HttpsError('invalid-argument', 'A valid new email address is required.');
  }

  const targetRecord = await adminAuth.getUser(targetUid);
  if (targetRecord.customClaims?.admin !== true) {
    throw new HttpsError(
      'failed-precondition',
      'Target user is not an active GramConnect administrator.',
    );
  }

  const previousEmail = targetRecord.email ?? '';

  await adminAuth.updateUser(targetUid, {
    email: normalizedEmail,
    emailVerified: false,
  });

  const verificationLink = await adminAuth.generateEmailVerificationLink(normalizedEmail);
  await adminAuth.revokeRefreshTokens(targetUid);

  await db.collection('adminAccounts').doc(targetUid).set(
    {
      uid: targetUid,
      email: normalizedEmail,
      emailVerified: false,
      pendingEmail: normalizedEmail,
      updatedBy: actor.uid,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );

  await writeAuditLog({
    action: 'ADMIN_EMAIL_UPDATED',
    actorUid: actor.uid,
    actorEmail: String(actor.token.email ?? 'super-admin'),
    targetUid,
    targetEmail: normalizedEmail,
    summary: `Updated admin email from ${previousEmail || 'unknown'} to ${normalizedEmail} (verification required; role preserved).`,
  });

  return {
    ok: true,
    uid: targetUid,
    email: normalizedEmail,
    emailVerified: false,
    verificationLinkGenerated: Boolean(verificationLink),
  };
});

/**
 * 4. Activate or Deactivate an Admin Account (Super Admin Only)
 *    - Toggles Firebase Auth `disabled` flag while keeping admin role metadata intact.
 *    - Revokes active refresh tokens immediately upon deactivation.
 *    - Blocks self-deactivation to prevent Super Admin lockout.
 */
export const superAdminSetAdminStatus = onCall(async (request) => {
  const actor = requireSuperAdmin(request.auth);
  const { targetUid, isActive } = request.data as {
    targetUid?: string;
    isActive?: boolean;
  };

  if (!targetUid || typeof targetUid !== 'string' || typeof isActive !== 'boolean') {
    throw new HttpsError('invalid-argument', 'Valid targetUid and boolean isActive are required.');
  }
  if (targetUid === actor.uid && !isActive) {
    throw new HttpsError('failed-precondition', 'Super Admin cannot deactivate their own active session.');
  }

  const targetRecord = await adminAuth.getUser(targetUid);
  if (targetRecord.customClaims?.admin !== true) {
    throw new HttpsError('failed-precondition', 'Target user is not a GramConnect administrator.');
  }

  await adminAuth.updateUser(targetUid, { disabled: !isActive });
  if (!isActive) {
    await adminAuth.revokeRefreshTokens(targetUid);
  }

  await db.collection('adminAccounts').doc(targetUid).set(
    {
      uid: targetUid,
      isActive,
      status: isActive ? 'active' : 'deactivated',
      updatedBy: actor.uid,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );

  await writeAuditLog({
    action: isActive ? 'ADMIN_ACTIVATED' : 'ADMIN_DEACTIVATED',
    actorUid: actor.uid,
    actorEmail: String(actor.token.email ?? 'super-admin'),
    targetUid,
    targetEmail: targetRecord.email ?? '',
    summary: isActive
      ? `Activated administrator account (${targetRecord.email ?? targetUid}).`
      : `Deactivated administrator account (${targetRecord.email ?? targetUid}) and revoked active tokens.`,
  });

  return { ok: true, uid: targetUid, isActive };
});

/**
 * 5. Revoke Admin Access Permanently (Super Admin Only)
 *    - Strips `{ admin: true }` custom claim (never allows revoking own active Super Admin session).
 *    - Immediately revokes active Firebase Auth refresh tokens.
 *    - Records revocation in `adminAccounts/{uid}` and `adminAuditLogs`.
 */
export const developerRevokeAdminAccess = onCall(async (request) => {
  const actor = requireSuperAdmin(request.auth);
  const { targetUid, reason } = request.data as {
    targetUid?: string;
    reason?: string;
  };

  if (!targetUid || typeof targetUid !== 'string') {
    throw new HttpsError('invalid-argument', 'Valid targetUid is required.');
  }
  if (targetUid === actor.uid) {
    throw new HttpsError(
      'failed-precondition',
      'Super Admins cannot revoke their own active session.',
    );
  }

  const targetRecord = await adminAuth.getUser(targetUid);
  const existingClaims = { ...(targetRecord.customClaims ?? {}) };
  delete existingClaims.admin;
  delete existingClaims.superAdmin;
  delete existingClaims.developer;
  existingClaims.role = 'villager';

  await adminAuth.setCustomUserClaims(targetUid, existingClaims);
  await adminAuth.revokeRefreshTokens(targetUid);

  const sanitizedReason =
    typeof reason === 'string' && reason.trim()
      ? reason.trim().slice(0, 300)
      : 'Revoked by Developer/Super Admin';

  await db.collection('adminAccounts').doc(targetUid).set(
    {
      uid: targetUid,
      role: 'villager',
      isActive: false,
      status: 'revoked',
      permissions: [],
      revokedBy: actor.uid,
      revokedReason: sanitizedReason,
      revokedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );

  await writeAuditLog({
    action: 'ADMIN_ACCESS_REVOKED',
    actorUid: actor.uid,
    actorEmail: String(actor.token.email ?? 'super-admin'),
    targetUid,
    targetEmail: targetRecord.email ?? '',
    summary: `Revoked administrator access for ${targetRecord.email ?? targetUid}: ${sanitizedReason}`,
  });

  return {
    ok: true,
    uid: targetUid,
    status: 'revoked',
  };
});
