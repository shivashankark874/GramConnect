import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../firebase';
import { UserAccount } from '../types/gramconnect';
import {
  AUTHORIZED_OWNER_ADMIN_EMAIL,
  checkFirestoreAdminRecord,
  fetchFirebaseAdminClaims,
  isValidEmailAddress,
} from './adminAccountService';

export interface VillagerProfileDoc {
  uid: string;
  fullName: string;
  email: string;
  mobile: string;
  villageName: string;
  role: 'villager';
  agreedToTerms: boolean;
  createdAt?: string;
}

export interface VillagerAuthResult {
  ok: boolean;
  user?: UserAccount;
  firebaseUid?: string;
  error?: string;
  errorCode?: string;
  isAdminAccount?: boolean;
  mode?: 'firebase' | 'local';
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function mapVillagerAuthError(err: unknown): { message: string; code: string } {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        code,
        message: 'Incorrect email address or password. Please check your credentials and try again.',
      };
    case 'auth/email-already-in-use':
      return {
        code,
        message: 'An account with this email address already exists. Please sign in instead.',
      };
    case 'auth/invalid-email':
      return {
        code,
        message: 'Please enter a valid email address.',
      };
    case 'auth/weak-password':
      return {
        code,
        message: 'Password is too weak. Use at least 8 characters with uppercase, lowercase, and numbers.',
      };
    case 'auth/user-disabled':
      return {
        code,
        message: 'This account has been disabled. Please contact your Gram Panchayat office.',
      };
    case 'auth/too-many-requests':
      return {
        code,
        message: 'Too many sign-in attempts. Please wait a few minutes and try again.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        message: 'Network error while reaching Firebase Authentication. Check your internet connection.',
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        message: 'Email/Password sign-in is not currently enabled on this Firebase project.',
      };
    default:
      return {
        code,
        message:
          err instanceof Error && err.message
            ? err.message
            : 'Authentication failed. Please try again.',
      };
  }
}

/**
 * Loads a villager profile from Firestore (`users/{uid}`) and maps it into a UserAccount.
 * Never reads or stores passwords in Firestore.
 */
export async function fetchVillagerProfileFromFirestore(
  fbUser: FirebaseUser,
): Promise<UserAccount | null> {
  if (!isFirebaseConfigured || !db) return null;
  try {
    const ref = doc(db, 'users', fbUser.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      id: fbUser.uid,
      firebaseUid: fbUser.uid,
      name:
        typeof data.fullName === 'string' && data.fullName.trim()
          ? data.fullName.trim()
          : fbUser.displayName || (fbUser.email?.split('@')[0] ?? 'GramConnect Resident'),
      email: (typeof data.email === 'string' && data.email) || fbUser.email || '',
      mobile: typeof data.mobile === 'string' ? data.mobile : '',
      ward:
        typeof data.villageName === 'string' && data.villageName.trim()
          ? data.villageName.trim()
          : 'Gram Panchayat Village',
      role: 'villager',
      password: '',
      createdAt:
        typeof data.createdDate === 'string' && data.createdDate
          ? data.createdDate
          : todayIso(),
      emailVerified: fbUser.emailVerified ?? false,
      isActive: true,
      accessRevoked: false,
    };
  } catch {
    return null;
  }
}

/**
 * Registers a new Villager via Firebase Authentication and creates their profile in Firestore `users/{uid}`.
 * Keeps the user signed in with persistent Firebase Auth (`browserLocalPersistence`) so they don't
 * need to register or log in again across browser refreshes unless they explicitly sign out.
 */
export async function registerVillagerWithFirebase(payload: {
  fullName: string;
  email: string;
  mobile: string;
  villageName: string;
  password: string;
}): Promise<VillagerAuthResult> {
  const email = payload.email.trim().toLowerCase();
  const fullName = payload.fullName.trim();
  const mobile = payload.mobile.replace(/\D/g, '').slice(0, 10);
  const villageName = payload.villageName.trim();

  if (!isValidEmailAddress(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  if (!isFirebaseConfigured || !auth) {
    return { ok: false, error: 'Firebase Authentication is not configured.', errorCode: 'not-configured' };
  }

  try {
    await setPersistence(auth, browserLocalPersistence);
    const cred = await createUserWithEmailAndPassword(auth, email, payload.password);

    try {
      await updateProfile(cred.user, { displayName: fullName });
    } catch {
      // Non-fatal if displayName update fails
    }

    const createdDate = todayIso();

    if (db) {
      try {
        await setDoc(
          doc(db, 'users', cred.user.uid),
          {
            uid: cred.user.uid,
            fullName,
            email,
            mobile,
            villageName,
            role: 'villager',
            agreedToTerms: true,
            createdDate,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
      } catch {
        // Keep registration working even if Firestore rules block or offline
      }
    }

    const createdUser: UserAccount = {
      id: cred.user.uid,
      firebaseUid: cred.user.uid,
      name: fullName,
      email,
      mobile,
      ward: villageName,
      role: 'villager',
      password: '',
      createdAt: createdDate,
      emailVerified: cred.user.emailVerified ?? false,
      isActive: true,
      accessRevoked: false,
    };

    return {
      ok: true,
      user: createdUser,
      firebaseUid: cred.user.uid,
      mode: 'firebase',
    };
  } catch (err) {
    const mapped = mapVillagerAuthError(err);
    return {
      ok: false,
      error: mapped.message,
      errorCode: mapped.code,
      mode: 'firebase',
    };
  }
}

/**
 * Authenticates a Villager through Firebase Authentication using Remember Me persistence
 * (`browserLocalPersistence` when checked, `browserSessionPersistence` when unchecked).
 * Blocks admin accounts so administrators must use the separate Admin Login page.
 */
export async function signInVillagerWithFirebase(payload: {
  email: string;
  password: string;
  rememberMe: boolean;
}): Promise<VillagerAuthResult> {
  const email = payload.email.trim().toLowerCase();

  if (!isValidEmailAddress(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  if (!isFirebaseConfigured || !auth) {
    return { ok: false, error: 'Firebase Authentication is not configured.', errorCode: 'not-configured' };
  }

  try {
    await setPersistence(
      auth,
      payload.rememberMe ? browserLocalPersistence : browserSessionPersistence,
    );
    const cred = await signInWithEmailAndPassword(auth, email, payload.password);
    const fbUser = cred.user;

    // Enforce separation: if this Firebase account is an Admin, sign out and direct to Admin Login
    const claims = await fetchFirebaseAdminClaims(true);
    const fsAdmin = await checkFirestoreAdminRecord(fbUser.uid);
    const isOwnerAdmin = email === AUTHORIZED_OWNER_ADMIN_EMAIL;

    if (claims.isAdmin || claims.isSuperAdmin || fsAdmin.isAdmin || isOwnerAdmin) {
      await signOut(auth);
      return {
        ok: false,
        isAdminAccount: true,
        error:
          'This email belongs to a Gram Panchayat Administrator account. Please sign in through the separate Admin Login page.',
        mode: 'firebase',
      };
    }

    const firestoreProfile = await fetchVillagerProfileFromFirestore(fbUser);
    const resolvedUser: UserAccount = firestoreProfile ?? {
      id: fbUser.uid,
      firebaseUid: fbUser.uid,
      name: fbUser.displayName || email.split('@')[0] || 'GramConnect Resident',
      email: fbUser.email || email,
      mobile: '',
      ward: 'Gram Panchayat Village',
      role: 'villager',
      password: '',
      createdAt: todayIso(),
      emailVerified: fbUser.emailVerified ?? false,
      isActive: true,
      accessRevoked: false,
    };

    return {
      ok: true,
      user: resolvedUser,
      firebaseUid: fbUser.uid,
      mode: 'firebase',
    };
  } catch (err) {
    const mapped = mapVillagerAuthError(err);
    return {
      ok: false,
      error: mapped.message,
      errorCode: mapped.code,
      mode: 'firebase',
    };
  }
}

/**
 * Sends a Firebase Authentication password-reset email for a villager account.
 */
export async function sendVillagerPasswordResetEmail(
  email: string,
): Promise<{ ok: boolean; message?: string; error?: string }> {
  const normalized = email.trim().toLowerCase();
  if (!isValidEmailAddress(normalized)) {
    return {
      ok: false,
      error: 'Please enter your registered email address first, then click Forgot Password.',
    };
  }

  if (!isFirebaseConfigured || !auth) {
    return {
      ok: false,
      error: 'Firebase Authentication is not configured in this environment.',
    };
  }

  try {
    await sendPasswordResetEmail(auth, normalized);
    return {
      ok: true,
      message: `Password reset email sent to ${normalized}. Please check your inbox and spam folder.`,
    };
  } catch (err) {
    const mapped = mapVillagerAuthError(err);
    return { ok: false, error: mapped.message };
  }
}
