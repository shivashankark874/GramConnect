import React, { useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import {
  AdminAuditLogEntry,
  Announcement,
  AnnouncementCategory,
  Complaint,
  ComplaintCategory,
  ComplaintStatus,
  ComplaintSubmissionResult,
  Language,
  UserAccount,
  UserRole,
} from './types/gramconnect';
import { TRANSLATIONS } from './data/translations';
import {
  INITIAL_ANNOUNCEMENTS,
  INITIAL_COMPLAINTS,
  INITIAL_USERS,
  STORAGE_KEYS,
  loadFromStorage,
  saveToStorage,
  trySaveToStorage,
} from './data/initialData';
import { generateUniqueComplaintId } from './utils/complaintId';
import { composeComplaintLocation } from './utils/complaintLocation';
import { auth, isFirebaseConfigured } from './firebase';
import {
  submitComplaintToFirestore,
  subscribeComplaintsFromFirestore,
  updateComplaintInFirestore,
} from './services/complaintService';
import { useTheme } from './hooks/useTheme';
import { Header } from './components/Header';
import { SiteFooter } from './components/SiteFooter';
import { WelcomeLoginPage } from './components/WelcomeLoginPage';
import { RegisterPage } from './components/RegisterPage';
import { AdminAuthView } from './components/AdminAuthView';
import { VillagerDashboard } from './components/VillagerDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { CleanEarnPage } from './components/CleanEarnPage';
import { VoiceAssistant } from './components/VoiceAssistant';
import { HomePage } from './pages/HomePage';
import { SubmitComplaintPage } from './pages/SubmitComplaintPage';
import { TrackComplaintPage } from './pages/TrackComplaintPage';
import { SchemesPage } from './pages/SchemesPage';
import { AnnouncementsPage } from './pages/AnnouncementsPage';
import { FacilitiesPage } from './pages/FacilitiesPage';
import { DevelopmentPage } from './pages/DevelopmentPage';
import { ProfilePage } from './pages/ProfilePage';
import { VoiceAssistantPage } from './pages/VoiceAssistantPage';
import {
  CleanEarnState,
  ServiceResult,
  applyAdminVerification,
  claimScratchCardAtomic,
  createWasteReport,
  getWalletForUser,
  loadInitialCleanEarnState,
  persistCleanEarnState,
  reviewRedemptionByAdmin,
  submitRedemptionRequest,
  subscribeUserWasteReportsFromFirestore,
} from './services/cleanEarnService';
import { RewardRedemption, WasteCategory, WasteReport } from './types/cleanEarn';
import {
  AUTHORIZED_OWNER_ADMIN_EMAIL,
  AdminInviteCode,
  DEFAULT_ADMIN_PERMISSIONS,
  FirebaseAdminClaims,
  checkFirestoreAdminRecord,
  fetchFirebaseAdminClaims,
  generateSecureAdminInviteCode,
  isAuthorizedSuperAdmin,
  isValidEmailAddress,
  recordAdminAuditLog,
  registerAdminWithFirebaseIfConfigured,
  signInAdminWithFirebaseIfConfigured,
  signInAdminWithGoogleIfConfigured,
  signOutFirebaseAdmin,
  subscribeAdminAuditLogsFromFirestore,
  validateStrongPassword,
} from './services/adminAccountService';
import {
  fetchVillagerProfileFromFirestore,
  registerVillagerWithFirebase,
  signInVillagerWithFirebase,
} from './services/villagerAuthService';
import { VoiceActionType } from './services/voiceAssistantEngine';

const ADMIN_INVITE_CODES_STORAGE_KEY = 'gramconnect_admin_invite_codes_v1';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function getSafePostLoginPath(state: unknown, fallback = '/dashboard'): string {
  const from =
    typeof state === 'object' && state !== null && 'from' in state
      ? (state as { from?: unknown }).from
      : undefined;
  if (typeof from !== 'string') return fallback;
  if (!from.startsWith('/') || from.startsWith('//')) return fallback;
  const pathOnly = from.split('?')[0].split('#')[0];
  const blocked = [
    '/login',
    '/welcome',
    '/register',
    '/admin',
    '/admin-management',
    '/admin/login',
    '/admin/register',
  ];
  if (blocked.includes(pathOnly)) return fallback;
  return from;
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [lang, setLang] = useState<Language>('en');
  const navigate = useNavigate();
  const location = useLocation();

  // Persisted application state
  const [users, setUsers] = useState<UserAccount[]>(() => {
    const stored = loadFromStorage<UserAccount[]>(STORAGE_KEYS.users, INITIAL_USERS);
    const baseList = Array.isArray(stored) && stored.length > 0 ? stored : INITIAL_USERS;
    // Ensure primary Super Admin metadata is present for upgraded existing storage
    const normalizedList = baseList.map((u) =>
      u.id === 'USR-001' && u.role === 'admin'
        ? {
            ...u,
            password: u.password || INITIAL_USERS[0].password,
            isActive: u.isActive ?? true,
            isDeveloper: u.isDeveloper ?? true,
            isSuperAdmin: u.isSuperAdmin ?? true,
            emailVerified: u.emailVerified ?? true,
            permissions:
              u.permissions && u.permissions.length > 0
                ? u.permissions
                : [...DEFAULT_ADMIN_PERMISSIONS],
          }
        : u,
    );
    const hasAnyActiveAdmin = normalizedList.some(
      (u) => u.role === 'admin' && !u.accessRevoked && u.isActive !== false,
    );
    if (!hasAnyActiveAdmin) {
      return [
        {
          ...INITIAL_USERS[0],
          permissions: [...DEFAULT_ADMIN_PERMISSIONS],
        },
        ...normalizedList.filter((u) => u.id !== INITIAL_USERS[0].id),
      ];
    }
    return normalizedList;
  });
  const [complaints, setComplaints] = useState<Complaint[]>(() =>
    loadFromStorage(STORAGE_KEYS.complaints, INITIAL_COMPLAINTS),
  );
  const [announcements, setAnnouncements] = useState<Announcement[]>(() =>
    loadFromStorage(STORAGE_KEYS.announcements, INITIAL_ANNOUNCEMENTS),
  );
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogEntry[]>(() =>
    loadFromStorage(STORAGE_KEYS.adminAuditLogs, []),
  );
  const [adminInviteCodes, setAdminInviteCodes] = useState<AdminInviteCode[]>(() =>
    loadFromStorage<AdminInviteCode[]>(ADMIN_INVITE_CODES_STORAGE_KEY, []),
  );
  const [cleanEarnState, setCleanEarnState] = useState<CleanEarnState>(() =>
    loadInitialCleanEarnState(),
  );
  const [firebaseUid, setFirebaseUid] = useState<string | null>(
    () => auth?.currentUser?.uid ?? null,
  );
  const [authInitialized, setAuthInitialized] = useState<boolean>(
    () => !(isFirebaseConfigured && auth),
  );
  const [firebaseClaims, setFirebaseClaims] = useState<FirebaseAdminClaims>({
    loaded: false,
    isAdmin: false,
    isSuperAdmin: false,
  });
  const [sessionUserId, setSessionUserId] = useState<string | null>(() => {
    try {
      return window.sessionStorage.getItem(STORAGE_KEYS.sessionUserId);
    } catch {
      return null;
    }
  });

  const t = TRANSLATIONS[lang];

  const currentUser = useMemo(
    () => users.find((u) => u.id === sessionUserId) ?? null,
    [users, sessionUserId],
  );

  const effectiveUserId = firebaseUid ?? currentUser?.id ?? '';

  // Scroll to top when navigating between pages
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  // Sync persistence
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.users, users);
  }, [users]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.complaints, complaints);
    saveToStorage('gramconnectComplaints', complaints);
  }, [complaints]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.announcements, announcements);
  }, [announcements]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.adminAuditLogs, auditLogs);
  }, [auditLogs]);

  useEffect(() => {
    saveToStorage(ADMIN_INVITE_CODES_STORAGE_KEY, adminInviteCodes);
  }, [adminInviteCodes]);

  useEffect(() => {
    persistCleanEarnState(cleanEarnState);
  }, [cleanEarnState]);

  useEffect(() => {
    try {
      if (sessionUserId) {
        window.sessionStorage.setItem(STORAGE_KEYS.sessionUserId, sessionUserId);
      } else {
        window.sessionStorage.removeItem(STORAGE_KEYS.sessionUserId);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, [sessionUserId]);

  // Live Firebase Auth + Firestore subscriptions & persistent session hydration
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthInitialized(true);
      return;
    }
    let unsubscribeSnapshot: (() => void) | null = null;
    let unsubscribeWasteSnapshot: (() => void) | null = null;
    let unsubscribeAuditSnapshot: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      unsubscribeSnapshot?.();
      unsubscribeSnapshot = null;
      unsubscribeWasteSnapshot?.();
      unsubscribeWasteSnapshot = null;
      unsubscribeAuditSnapshot?.();
      unsubscribeAuditSnapshot = null;
      setFirebaseUid(firebaseUser?.uid ?? null);

      if (!firebaseUser) {
        setFirebaseClaims({ loaded: true, isAdmin: false, isSuperAdmin: false });
        setAuthInitialized(true);
        return;
      }

      void (async () => {
        const claims = await fetchFirebaseAdminClaims(false);
        setFirebaseClaims(claims);

        const normalizedEmail = (firebaseUser.email ?? '').trim().toLowerCase();
        const fsAdmin = await checkFirestoreAdminRecord(firebaseUser.uid);
        const isOwnerAdmin = normalizedEmail === AUTHORIZED_OWNER_ADMIN_EMAIL;
        const isAdminByFirebase =
          claims.isAdmin || claims.isSuperAdmin || fsAdmin.isAdmin || isOwnerAdmin;

        if (isAdminByFirebase) {
          const isSuper = Boolean(claims.isSuperAdmin || fsAdmin.isSuperAdmin || isOwnerAdmin);
          setUsers((prev) => {
            const existing = prev.find(
              (u) =>
                u.firebaseUid === firebaseUser.uid ||
                u.id === firebaseUser.uid ||
                (normalizedEmail && u.email.toLowerCase() === normalizedEmail),
            );
            if (existing) {
              const updated: UserAccount = {
                ...existing,
                role: 'admin',
                firebaseUid: firebaseUser.uid,
                email: normalizedEmail || existing.email,
                name: firebaseUser.displayName || existing.name,
                emailVerified: firebaseUser.emailVerified ?? existing.emailVerified,
                isActive: existing.accessRevoked ? false : existing.isActive ?? true,
                isSuperAdmin: isSuper || existing.isSuperAdmin,
                isDeveloper: isSuper || existing.isDeveloper,
                permissions:
                  existing.permissions && existing.permissions.length > 0
                    ? existing.permissions
                    : [...DEFAULT_ADMIN_PERMISSIONS],
              };
              setSessionUserId(updated.id);
              return prev.map((u) => (u.id === updated.id ? updated : u));
            }
            const hydratedAdmin: UserAccount = {
              id: firebaseUser.uid,
              firebaseUid: firebaseUser.uid,
              name: firebaseUser.displayName || normalizedEmail.split('@')[0] || 'GramConnect Admin',
              mobile: '',
              email: normalizedEmail,
              password: '',
              ward: 'Gram Panchayat HQ',
              role: 'admin',
              createdAt: todayIso(),
              emailVerified: firebaseUser.emailVerified ?? true,
              isActive: true,
              isSuperAdmin: isSuper,
              isDeveloper: isSuper,
              permissions: [...DEFAULT_ADMIN_PERMISSIONS],
            };
            setSessionUserId(hydratedAdmin.id);
            return [hydratedAdmin, ...prev];
          });
        } else {
          const firestoreProfile = await fetchVillagerProfileFromFirestore(firebaseUser);
          setUsers((prev) => {
            const existing = prev.find(
              (u) =>
                u.firebaseUid === firebaseUser.uid ||
                u.id === firebaseUser.uid ||
                (normalizedEmail && u.email.toLowerCase() === normalizedEmail),
            );
            if (existing && existing.role !== 'admin') {
              const updated: UserAccount = {
                ...existing,
                firebaseUid: firebaseUser.uid,
                name: firestoreProfile?.name || firebaseUser.displayName || existing.name,
                email: normalizedEmail || existing.email,
                mobile: firestoreProfile?.mobile || existing.mobile,
                ward: firestoreProfile?.ward || existing.ward,
                emailVerified: firebaseUser.emailVerified ?? existing.emailVerified,
              };
              setSessionUserId(updated.id);
              return prev.map((u) => (u.id === updated.id ? updated : u));
            }
            const hydratedVillager: UserAccount = firestoreProfile ?? {
              id: firebaseUser.uid,
              firebaseUid: firebaseUser.uid,
              name: firebaseUser.displayName || normalizedEmail.split('@')[0] || 'GramConnect Resident',
              mobile: '',
              email: normalizedEmail,
              password: '',
              ward: 'Gram Panchayat Village',
              role: 'villager',
              createdAt: todayIso(),
              emailVerified: firebaseUser.emailVerified ?? false,
              isActive: true,
            };
            setSessionUserId(hydratedVillager.id);
            return [hydratedVillager, ...prev];
          });
        }

        if (claims.isSuperAdmin) {
          unsubscribeAuditSnapshot = subscribeAdminAuditLogsFromFirestore((remoteLogs) => {
            if (remoteLogs.length === 0) return;
            setAuditLogs((prev) => {
              const remoteIds = new Set(remoteLogs.map((l) => l.id));
              return [...remoteLogs, ...prev.filter((l) => !remoteIds.has(l.id))].slice(0, 100);
            });
          });
        }

        setAuthInitialized(true);
      })();

      unsubscribeSnapshot = subscribeComplaintsFromFirestore(
        (remoteComplaints) => {
          if (remoteComplaints.length === 0) return;
          setComplaints((prev) => {
            const remoteById = new Map(
              remoteComplaints.map((item) => [item.id.toUpperCase(), item]),
            );
            return [
              ...remoteComplaints,
              ...prev.filter((localItem) => !remoteById.has(localItem.id.toUpperCase())),
            ];
          });
        },
        () => {
          // Keep verified local storage active if Firestore read is unavailable
        },
      );

      unsubscribeWasteSnapshot = subscribeUserWasteReportsFromFirestore((remoteReports) => {
        if (remoteReports.length === 0) return;
        setCleanEarnState((prev) => {
          const remoteMap = new Map(remoteReports.map((r) => [r.reportId, r]));
          return {
            ...prev,
            reports: [
              ...remoteReports,
              ...prev.reports.filter((localR) => !remoteMap.has(localR.reportId)),
            ],
          };
        });
      });
    });

    return () => {
      unsubscribeSnapshot?.();
      unsubscribeWasteSnapshot?.();
      unsubscribeAuditSnapshot?.();
      unsubscribeAuth();
    };
  }, []);

  // --- COMPLAINT HANDLERS ---
  const handleSubmitComplaint = async (payload: {
    citizenName: string;
    citizenEmail?: string;
    mobile: string;
    areaName: string;
    crossName: string;
    ward?: string;
    category: ComplaintCategory;
    location?: string;
    description: string;
  }): Promise<ComplaintSubmissionResult> => {
    const trimmedName = payload.citizenName.trim();
    const trimmedArea = payload.areaName.trim();
    const trimmedCross = payload.crossName.trim();
    const trimmedDescription = payload.description.trim();

    if (!trimmedArea) {
      return { ok: false, error: 'Please enter your Area / Locality Name.' };
    }
    if (!trimmedCross) {
      return { ok: false, error: 'Please enter your Cross / Street Name.' };
    }
    if (!trimmedName || !trimmedDescription || !payload.category) {
      return {
        ok: false,
        error: 'Please complete all required complaint details before submitting.',
      };
    }

    const combinedLocation =
      payload.location?.trim() || composeComplaintLocation(trimmedArea, trimmedCross);

    if (isFirebaseConfigured && auth?.currentUser) {
      const remoteResult = await submitComplaintToFirestore({
        userId: auth.currentUser.uid,
        name: trimmedName,
        mobile: payload.mobile,
        areaName: trimmedArea,
        crossName: trimmedCross,
        ward: trimmedArea,
        category: payload.category,
        location: combinedLocation,
        description: trimmedDescription,
        existingComplaints: complaints,
      });

      if (remoteResult.ok) {
        const created = remoteResult.data;
        setComplaints((prev) => {
          const filtered = prev.filter(
            (item) => item.id.toUpperCase() !== created.id.toUpperCase(),
          );
          const next = [created, ...filtered];
          trySaveToStorage(STORAGE_KEYS.complaints, next);
          trySaveToStorage('gramconnectComplaints', next);
          return next;
        });
        return { ok: true, complaint: created };
      }
    }

    const generatedId = generateUniqueComplaintId(complaints);
    if (!generatedId) {
      return {
        ok: false,
        error: 'Failed to generate a unique Complaint ID. Please try again.',
      };
    }

    const created: Complaint = {
      id: generatedId,
      citizenName: trimmedName,
      citizenEmail: payload.citizenEmail,
      mobile: payload.mobile,
      ward: trimmedArea,
      areaName: trimmedArea,
      crossName: trimmedCross,
      category: payload.category,
      location: combinedLocation,
      description: trimmedDescription,
      status: 'pending',
      submittedAt: todayIso(),
      updatedAt: todayIso(),
      adminRemark: 'Logged at Gram Panchayat digital desk. Pending field verification.',
    };

    const nextComplaints = [created, ...complaints];
    const persistResult = trySaveToStorage(STORAGE_KEYS.complaints, nextComplaints);
    if (!persistResult.ok) {
      return { ok: false, error: persistResult.error };
    }

    trySaveToStorage('gramconnectComplaints', nextComplaints);
    setComplaints(nextComplaints);
    return { ok: true, complaint: created };
  };

  const handleUpdateComplaint = (
    id: string,
    status: ComplaintStatus,
    adminRemark: string,
  ) => {
    setComplaints((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              id: item.id,
              status,
              adminRemark,
              updatedAt: todayIso(),
            }
          : item,
      ),
    );

    if (isFirebaseConfigured) {
      void updateComplaintInFirestore(id, status, adminRemark);
    }
  };

  const handleRefreshComplaintsFromStorage = () => {
    const latest = loadFromStorage<Complaint[]>(STORAGE_KEYS.complaints, complaints);
    setComplaints(latest);
  };

  // --- VILLAGER FIREBASE AUTHENTICATION HANDLERS ---
  const handleVillagerRegister = async (payload: {
    fullName: string;
    email: string;
    mobile: string;
    villageName: string;
    password: string;
  }): Promise<{ ok: boolean; error?: string; message?: string }> => {
    const normalizedEmail = payload.email.trim().toLowerCase();
    const trimmedName = payload.fullName.trim();
    const cleanedMobile = payload.mobile.replace(/\D/g, '').slice(0, 10);
    const trimmedVillage = payload.villageName.trim();

    if (!isValidEmailAddress(normalizedEmail)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }

    // Attempt live Firebase Authentication + Firestore profile creation
    if (isFirebaseConfigured && auth) {
      const fbRes = await registerVillagerWithFirebase({
        fullName: trimmedName,
        email: normalizedEmail,
        mobile: cleanedMobile,
        villageName: trimmedVillage,
        password: payload.password,
      });

      if (fbRes.ok && fbRes.user) {
        const created = fbRes.user;
        setUsers((prev) => [
          created,
          ...prev.filter(
            (u) => u.id !== created.id && u.email.toLowerCase() !== normalizedEmail,
          ),
        ]);
        try {
          window.sessionStorage.setItem('gramconnectUser', created.name);
        } catch {
          // Ignore storage restrictions
        }
        setSessionUserId(created.id);
        const target = getSafePostLoginPath(location.state, '/dashboard');
        navigate(target, { replace: true });
        return {
          ok: true,
          message: 'Account created successfully! Opening your GramConnect dashboard...',
        };
      }

      if (fbRes.errorCode && fbRes.errorCode !== 'auth/operation-not-allowed') {
        return { ok: false, error: fbRes.error };
      }
    }

    // Graceful fallback if Email/Password provider is not enabled in Firebase Console yet
    const exists = users.some((u) => u.email.toLowerCase() === normalizedEmail);
    if (exists) {
      return {
        ok: false,
        error: 'An account with this email address already exists. Please sign in instead.',
      };
    }

    const newUser: UserAccount = {
      id: `USR-${String(users.length + 1).padStart(3, '0')}`,
      name: trimmedName,
      mobile: cleanedMobile,
      email: normalizedEmail,
      password: payload.password,
      ward: trimmedVillage,
      role: 'villager',
      createdAt: todayIso(),
      isActive: true,
    };
    setUsers((prev) => [newUser, ...prev]);
    try {
      window.sessionStorage.setItem('gramconnectUser', newUser.name);
    } catch {
      // Ignore storage restrictions
    }
    setSessionUserId(newUser.id);
    const target = getSafePostLoginPath(location.state, '/dashboard');
    navigate(target, { replace: true });
    return {
      ok: true,
      message: 'Account created successfully! Opening your GramConnect dashboard...',
    };
  };

  const handleVillagerLogin = async (payload: {
    email: string;
    password: string;
    rememberMe: boolean;
  }): Promise<{ ok: boolean; error?: string; isAdminAccount?: boolean }> => {
    const normalizedEmail = payload.email.trim().toLowerCase();
    const matchedLocal = users.find((u) => u.email.toLowerCase() === normalizedEmail);

    // Strictly separate Admin accounts from Villager Login
    if (matchedLocal?.role === 'admin' || normalizedEmail === AUTHORIZED_OWNER_ADMIN_EMAIL) {
      return {
        ok: false,
        isAdminAccount: true,
        error:
          'This email belongs to a Gram Panchayat Administrator account. Please sign in through the separate Admin Login page.',
      };
    }

    if (matchedLocal?.accessRevoked || matchedLocal?.isActive === false) {
      return {
        ok: false,
        error: 'This resident account is currently deactivated. Contact your Gram Panchayat office.',
      };
    }

    // 1. Primary authentication via Firebase Authentication (with Remember Me persistence)
    if (isFirebaseConfigured && auth) {
      const fbRes = await signInVillagerWithFirebase(payload);
      if (fbRes.ok && fbRes.user) {
        const loggedInUser = fbRes.user;
        setUsers((prev) => {
          const exists = prev.some(
            (u) =>
              u.id === loggedInUser.id || u.email.toLowerCase() === normalizedEmail,
          );
          if (exists) {
            return prev.map((u) =>
              u.id === loggedInUser.id || u.email.toLowerCase() === normalizedEmail
                ? { ...u, ...loggedInUser, id: u.id }
                : u,
            );
          }
          return [loggedInUser, ...prev];
        });
        const existingLocal = users.find(
          (u) => u.id === loggedInUser.id || u.email.toLowerCase() === normalizedEmail,
        );
        const resolvedSessionId = existingLocal?.id ?? loggedInUser.id;
        try {
          window.sessionStorage.setItem('gramconnectUser', loggedInUser.name);
        } catch {
          // Ignore storage restrictions
        }
        setSessionUserId(resolvedSessionId);
        const target = getSafePostLoginPath(location.state, '/dashboard');
        navigate(target, { replace: true });
        return { ok: true };
      }

      if (fbRes.isAdminAccount) {
        return { ok: false, isAdminAccount: true, error: fbRes.error };
      }
      if (fbRes.errorCode === 'auth/too-many-requests' || fbRes.errorCode === 'auth/user-disabled') {
        return { ok: false, error: fbRes.error };
      }
    }

    // 2. Allow registered resident preview / local accounts when Firebase Email/Password isn't populated for them
    if (matchedLocal && matchedLocal.password === payload.password) {
      try {
        window.sessionStorage.setItem('gramconnectUser', matchedLocal.name);
      } catch {
        // Ignore storage restrictions
      }
      setSessionUserId(matchedLocal.id);
      const target = getSafePostLoginPath(location.state, '/dashboard');
      navigate(target, { replace: true });
      return { ok: true };
    }

    return {
      ok: false,
      error: 'Incorrect email address or password. Please check your credentials and try again.',
    };
  };

  const handleAddUserByAdmin = (payload: {
    name: string;
    email: string;
    mobile: string;
    ward: string;
    role: UserRole;
    password: string;
  }): { ok: boolean; error?: string } => {
    const exists = users.some(
      (u) => u.email.toLowerCase() === payload.email.toLowerCase(),
    );
    if (exists) return { ok: false, error: 'EMAIL_EXISTS' };
    // Non-super-admin cannot create admin accounts
    if (payload.role === 'admin' && !isAuthorizedSuperAdmin(currentUser, firebaseClaims)) {
      return { ok: false, error: 'Only Developer / Super Admin can provision new admin accounts.' };
    }
    const newUser: UserAccount = {
      id: `USR-${String(users.length + 1).padStart(3, '0')}`,
      name: payload.name,
      email: payload.email,
      mobile: payload.mobile,
      ward: payload.ward,
      role: payload.role,
      password: payload.password,
      createdAt: todayIso(),
      isActive: true,
      permissions: payload.role === 'admin' ? [...DEFAULT_ADMIN_PERMISSIONS] : undefined,
    };
    setUsers((prev) => [newUser, ...prev]);
    return { ok: true };
  };

  /**
   * Authorizes a Gram Panchayat Administrator login via:
   * 1. Live Firebase Authentication (verified via custom claims, Firestore adminAccounts/{uid},
   *    authorized owner email, or active admin record), and
   * 2. Registered active Gram Panchayat Admin credentials when Firebase Auth does not hold that
   *    seeded/local admin account yet (e.g. Email/Password provider disabled or Cloud Functions undeployed).
   * Strictly blocks normal villagers, deactivated admins, and revoked accounts.
   */
  const handleAdminLogin = async (
    emailInput: string,
    password: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    const normalized = emailInput.trim().toLowerCase();
    if (!normalized || !password) {
      return { ok: false, error: 'Please enter both your registered admin email and password.' };
    }

    const matchedLocal = users.find(
      (u) => u.email.toLowerCase() === normalized || u.name.toLowerCase() === normalized,
    );

    // 1. Attempt Live Firebase Authentication when configured
    if (isFirebaseConfigured && auth && normalized.includes('@')) {
      const fbRes = await signInAdminWithFirebaseIfConfigured(normalized, password);
      if (fbRes.ok && auth.currentUser) {
        const fbUser = auth.currentUser;
        const claims = fbRes.claims ?? (await fetchFirebaseAdminClaims(true));
        setFirebaseClaims(claims);

        const fsRecord = await checkFirestoreAdminRecord(fbUser.uid);
        const isOwnerEmail = (fbUser.email ?? normalized).toLowerCase() === AUTHORIZED_OWNER_ADMIN_EMAIL;
        const isRegisteredActiveAdmin = Boolean(
          matchedLocal &&
            matchedLocal.role === 'admin' &&
            !matchedLocal.accessRevoked &&
            matchedLocal.isActive !== false,
        );

        if (matchedLocal && matchedLocal.accessRevoked) {
          await signOutFirebaseAdmin();
          return {
            ok: false,
            error: 'Administrator access for this account has been revoked.',
          };
        }

        if (matchedLocal && matchedLocal.role === 'admin' && matchedLocal.isActive === false) {
          await signOutFirebaseAdmin();
          return {
            ok: false,
            error: 'This administrator account is currently deactivated. Contact the Developer / Super Admin.',
          };
        }

        const authorizedAsAdmin =
          claims.isAdmin ||
          claims.isSuperAdmin ||
          fsRecord.isAdmin ||
          isOwnerEmail ||
          isRegisteredActiveAdmin;

        if (!authorizedAsAdmin) {
          await signOutFirebaseAdmin();
          return {
            ok: false,
            error:
              'Access denied: This account does not have Gram Panchayat Administrator authorization.',
          };
        }

        const isSuper = Boolean(
          claims.isSuperAdmin ||
            fsRecord.isSuperAdmin ||
            isOwnerEmail ||
            matchedLocal?.isSuperAdmin ||
            matchedLocal?.isDeveloper,
        );

        if (matchedLocal) {
          const syncedUser: UserAccount = {
            ...matchedLocal,
            role: 'admin',
            firebaseUid: fbUser.uid,
            email: fbUser.email ?? matchedLocal.email,
            emailVerified: fbUser.emailVerified ?? matchedLocal.emailVerified,
            isActive: true,
            accessRevoked: false,
            isSuperAdmin: isSuper,
            isDeveloper: isSuper,
            permissions:
              matchedLocal.permissions && matchedLocal.permissions.length > 0
                ? matchedLocal.permissions
                : [...DEFAULT_ADMIN_PERMISSIONS],
          };
          setUsers((prev) => prev.map((u) => (u.id === syncedUser.id ? syncedUser : u)));
          try {
            window.sessionStorage.setItem('gramconnectUser', syncedUser.name);
          } catch {
            // Ignore storage restrictions
          }
          setSessionUserId(syncedUser.id);
          return { ok: true };
        }

        const provisioned: UserAccount = {
          id: fbUser.uid,
          firebaseUid: fbUser.uid,
          name: fbUser.displayName || normalized.split('@')[0] || 'GramConnect Admin',
          mobile: '',
          email: fbUser.email ?? normalized,
          password: '',
          ward: 'Gram Panchayat HQ',
          role: 'admin',
          createdAt: todayIso(),
          emailVerified: fbUser.emailVerified ?? false,
          isActive: true,
          isSuperAdmin: isSuper,
          isDeveloper: isSuper,
          permissions: [...DEFAULT_ADMIN_PERMISSIONS],
        };
        setUsers((prev) => [provisioned, ...prev]);
        try {
          window.sessionStorage.setItem('gramconnectUser', provisioned.name);
        } catch {
          // Ignore storage restrictions
        }
        setSessionUserId(provisioned.id);
        return { ok: true };
      }

      // If Firebase explicitly rejected a non-fallback error like too-many-requests, surface it
      if (fbRes.errorCode === 'auth/too-many-requests') {
        return { ok: false, error: fbRes.error ?? 'Too many login attempts. Please wait and try again.' };
      }
    }

    // 2. Verify against active registered Gram Panchayat Admin accounts
    if (matchedLocal && matchedLocal.accessRevoked) {
      return {
        ok: false,
        error: 'Administrator access for this account has been revoked.',
      };
    }

    if (matchedLocal && matchedLocal.role === 'admin' && matchedLocal.isActive === false) {
      return {
        ok: false,
        error: 'This administrator account is currently deactivated. Contact the Developer / Super Admin.',
      };
    }

    if (matchedLocal && matchedLocal.role !== 'admin') {
      return {
        ok: false,
        error: 'Access denied: Villager and ward accounts cannot access the Admin Dashboard.',
      };
    }

    if (matchedLocal && matchedLocal.role === 'admin' && matchedLocal.password === password) {
      try {
        window.sessionStorage.setItem('gramconnectUser', matchedLocal.name);
      } catch {
        // Ignore storage restrictions
      }
      setSessionUserId(matchedLocal.id);
      return { ok: true };
    }

    return {
      ok: false,
      error: 'Invalid administrator email or password. Please check your credentials and try again.',
    };
  };

  /**
   * Firebase Google Sign-In for authorized Gram Panchayat Administrators / Owner.
   */
  const handleAdminGoogleLogin = async (): Promise<{ ok: boolean; error?: string }> => {
    const fbRes = await signInAdminWithGoogleIfConfigured();
    if (!fbRes.ok || !auth?.currentUser) {
      return { ok: false, error: fbRes.error ?? 'Google sign-in failed.' };
    }

    const fbUser = auth.currentUser;
    const normalized = (fbUser.email ?? '').trim().toLowerCase();
    const claims = fbRes.claims ?? (await fetchFirebaseAdminClaims(true));
    setFirebaseClaims(claims);

    const fsRecord = await checkFirestoreAdminRecord(fbUser.uid);
    const matchedLocal = users.find((u) => u.email.toLowerCase() === normalized);
    const isOwnerEmail = normalized === AUTHORIZED_OWNER_ADMIN_EMAIL;
    const isRegisteredActiveAdmin = Boolean(
      matchedLocal &&
        matchedLocal.role === 'admin' &&
        !matchedLocal.accessRevoked &&
        matchedLocal.isActive !== false,
    );

    if (matchedLocal?.accessRevoked) {
      await signOutFirebaseAdmin();
      return { ok: false, error: 'Administrator access for this account has been revoked.' };
    }

    if (matchedLocal && matchedLocal.role === 'admin' && matchedLocal.isActive === false) {
      await signOutFirebaseAdmin();
      return { ok: false, error: 'This administrator account is currently deactivated.' };
    }

    const authorizedAsAdmin =
      claims.isAdmin ||
      claims.isSuperAdmin ||
      fsRecord.isAdmin ||
      isOwnerEmail ||
      isRegisteredActiveAdmin;

    if (!authorizedAsAdmin) {
      await signOutFirebaseAdmin();
      return {
        ok: false,
        error: `Access denied: ${normalized || 'This Google account'} is not authorized as a Gram Panchayat Administrator.`,
      };
    }

    const isSuper = Boolean(
      claims.isSuperAdmin ||
        fsRecord.isSuperAdmin ||
        isOwnerEmail ||
        matchedLocal?.isSuperAdmin ||
        matchedLocal?.isDeveloper,
    );

    if (matchedLocal) {
      const syncedUser: UserAccount = {
        ...matchedLocal,
        role: 'admin',
        firebaseUid: fbUser.uid,
        name: fbUser.displayName || matchedLocal.name,
        email: normalized || matchedLocal.email,
        emailVerified: fbUser.emailVerified ?? true,
        isActive: true,
        accessRevoked: false,
        isSuperAdmin: isSuper,
        isDeveloper: isSuper,
        permissions:
          matchedLocal.permissions && matchedLocal.permissions.length > 0
            ? matchedLocal.permissions
            : [...DEFAULT_ADMIN_PERMISSIONS],
      };
      setUsers((prev) => prev.map((u) => (u.id === syncedUser.id ? syncedUser : u)));
      try {
        window.sessionStorage.setItem('gramconnectUser', syncedUser.name);
      } catch {
        // Ignore storage restrictions
      }
      setSessionUserId(syncedUser.id);
      return { ok: true };
    }

    const provisioned: UserAccount = {
      id: fbUser.uid,
      firebaseUid: fbUser.uid,
      name: fbUser.displayName || 'Gram Panchayat Super Admin',
      mobile: '',
      email: normalized,
      password: '',
      ward: 'Gram Panchayat HQ',
      role: 'admin',
      createdAt: todayIso(),
      emailVerified: fbUser.emailVerified ?? true,
      isActive: true,
      isSuperAdmin: isSuper,
      isDeveloper: isSuper,
      permissions: [...DEFAULT_ADMIN_PERMISSIONS],
    };
    setUsers((prev) => [provisioned, ...prev]);
    try {
      window.sessionStorage.setItem('gramconnectUser', provisioned.name);
    } catch {
      // Ignore storage restrictions
    }
    setSessionUserId(provisioned.id);
    return { ok: true };
  };

  // --- SEPARATE ADMIN REGISTRATION & ONE-TIME INVITE CODES ---
  const handleGenerateAdminInviteCode = (): { ok: boolean; code?: string; error?: string } => {
    if (!isAuthorizedSuperAdmin(currentUser, firebaseClaims)) {
      return { ok: false, error: 'Only Developer / Super Admin can generate registration codes.' };
    }
    const code = generateSecureAdminInviteCode();
    const record: AdminInviteCode = {
      code,
      createdAt: new Date().toISOString(),
      createdBy: currentUser?.email ?? AUTHORIZED_OWNER_ADMIN_EMAIL,
      used: false,
    };
    setAdminInviteCodes((prev) => [record, ...prev].slice(0, 30));
    return { ok: true, code };
  };

  const handleRevokeAdminInviteCode = (code: string) => {
    if (!isAuthorizedSuperAdmin(currentUser, firebaseClaims)) return;
    setAdminInviteCodes((prev) => prev.filter((item) => item.code !== code));
  };

  const handleAdminRegister = async (payload: {
    name: string;
    mobile: string;
    ward: string;
    email: string;
    password: string;
    registrationCode: string;
  }): Promise<{ ok: boolean; error?: string; message?: string }> => {
    const trimmedName = payload.name.trim();
    const cleanedMobile = payload.mobile.replace(/\D/g, '');
    const normalizedEmail = payload.email.trim().toLowerCase();
    const normalizedCode = payload.registrationCode.trim().toUpperCase();

    if (trimmedName.length < 3) {
      return { ok: false, error: 'Enter the administrator full name (at least 3 characters).' };
    }
    if (!/^[0-9]{10}$/.test(cleanedMobile)) {
      return { ok: false, error: 'Enter a valid 10-digit official mobile number.' };
    }
    if (!isValidEmailAddress(normalizedEmail)) {
      return { ok: false, error: 'Enter a valid official email address.' };
    }
    const pwCheck = validateStrongPassword(payload.password);
    if (!pwCheck.valid) {
      return { ok: false, error: `Password must include: ${pwCheck.errors.join(', ')}.` };
    }
    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return { ok: false, error: 'This email address is already registered.' };
    }

    const isOwnerEmail = normalizedEmail === AUTHORIZED_OWNER_ADMIN_EMAIL;
    const matchedInvite = adminInviteCodes.find(
      (item) => !item.used && item.code.toUpperCase() === normalizedCode,
    );

    if (!isOwnerEmail && !matchedInvite) {
      return {
        ok: false,
        error:
          'Invalid or already-used Admin Registration Code. Request a fresh one-time code from the Developer / Super Admin.',
      };
    }

    const fbRes = await registerAdminWithFirebaseIfConfigured({
      name: trimmedName,
      email: normalizedEmail,
      password: payload.password,
    });
    if (!fbRes.ok && fbRes.errorCode && fbRes.errorCode !== 'auth/operation-not-allowed') {
      return { ok: false, error: fbRes.error ?? 'Failed to register administrator in Firebase.' };
    }

    const createdId = fbRes.uid ?? `ADM-${String(users.length + 1).padStart(3, '0')}`;
    const newAdmin: UserAccount = {
      id: createdId,
      firebaseUid: fbRes.uid,
      name: trimmedName,
      mobile: cleanedMobile,
      email: normalizedEmail,
      password: fbRes.uid ? '' : payload.password,
      ward: payload.ward.trim() || 'Gram Panchayat HQ',
      role: 'admin',
      createdAt: todayIso(),
      emailVerified: false,
      isActive: true,
      accessRevoked: false,
      isSuperAdmin: isOwnerEmail,
      isDeveloper: isOwnerEmail,
      permissions: [...DEFAULT_ADMIN_PERMISSIONS],
    };

    setUsers((prev) => [newAdmin, ...prev]);

    if (matchedInvite) {
      setAdminInviteCodes((prev) =>
        prev.map((item) =>
          item.code === matchedInvite.code
            ? {
                ...item,
                used: true,
                usedByEmail: normalizedEmail,
                usedAt: new Date().toISOString(),
              }
            : item,
        ),
      );
    }

    const auditEntry = await recordAdminAuditLog({
      action: 'ADMIN_CREATED',
      actor: newAdmin,
      actorIsSuperAdmin: isOwnerEmail,
      targetAdminId: createdId,
      targetEmail: normalizedEmail,
      summary: isOwnerEmail
        ? `Authorized owner registered administrator account (${normalizedEmail}).`
        : `Registered new administrator account (${normalizedEmail}) using one-time Super Admin invite code.`,
    });
    handleAppendAuditLog(auditEntry);

    return {
      ok: true,
      message: fbRes.uid
        ? `Administrator account registered via Firebase Authentication for ${normalizedEmail}. Sign in below to open the Admin Dashboard.`
        : `Administrator account registered for ${normalizedEmail}. Sign in below to open the Admin Dashboard.`,
    };
  };

  const handleLogout = () => {
    void signOutFirebaseAdmin();
    try {
      window.sessionStorage.removeItem(STORAGE_KEYS.sessionUserId);
      window.sessionStorage.removeItem('gramconnectUser');
    } catch {
      // Ignore storage restrictions
    }
    setSessionUserId(null);
    setFirebaseUid(null);
    setFirebaseClaims({ loaded: true, isAdmin: false, isSuperAdmin: false });
    navigate('/login', { replace: true });
  };

  // --- ADMIN ACCOUNT SETTINGS & SUPER ADMIN MANAGEMENT HANDLERS ---
  const handleAppendAuditLog = (entry: AdminAuditLogEntry) => {
    setAuditLogs((prev) => [entry, ...prev].slice(0, 100));
  };

  const handleAdminEmailPending = (adminId: string, pendingEmail: string) => {
    if (
      !currentUser ||
      currentUser.role !== 'admin' ||
      currentUser.accessRevoked ||
      currentUser.isActive === false
    ) {
      return;
    }
    if (currentUser.id !== adminId) return;
    const normalized = pendingEmail.trim().toLowerCase();
    if (!isValidEmailAddress(normalized)) return;

    setUsers((prev) =>
      prev.map((u) =>
        u.id === adminId
          ? {
              ...u,
              pendingEmail: normalized,
              role: u.role,
              permissions: u.permissions ?? [...DEFAULT_ADMIN_PERMISSIONS],
            }
          : u,
      ),
    );
  };

  const handleAdminEmailVerified = (adminId: string, verifiedEmail: string) => {
    if (
      !currentUser ||
      currentUser.role !== 'admin' ||
      currentUser.accessRevoked ||
      currentUser.isActive === false
    ) {
      return;
    }
    if (currentUser.id !== adminId) return;
    const normalized = verifiedEmail.trim().toLowerCase();
    if (!isValidEmailAddress(normalized)) return;

    setUsers((prev) =>
      prev.map((u) =>
        u.id === adminId
          ? {
              ...u,
              email: normalized,
              emailVerified: true,
              pendingEmail: undefined,
              role: u.role,
              permissions: u.permissions ?? [...DEFAULT_ADMIN_PERMISSIONS],
            }
          : u,
      ),
    );
  };

  const handleAdminPasswordChanged = (adminId: string, nextPassword: string) => {
    if (
      !currentUser ||
      currentUser.role !== 'admin' ||
      currentUser.accessRevoked ||
      currentUser.isActive === false
    ) {
      return;
    }
    if (currentUser.id !== adminId) return;
    // In Firebase mode never cache plaintext password in client state
    if (isFirebaseConfigured && auth?.currentUser) return;

    setUsers((prev) =>
      prev.map((u) =>
        u.id === adminId
          ? {
              ...u,
              password: nextPassword,
              role: u.role,
              permissions: u.permissions ?? [...DEFAULT_ADMIN_PERMISSIONS],
            }
          : u,
      ),
    );
  };

  const handleSuperAdminCreateAdmin = (payload: {
    name: string;
    email: string;
    mobile: string;
    ward: string;
    firebaseUid?: string;
  }): { ok: boolean; error?: string; createdId?: string } => {
    if (!isAuthorizedSuperAdmin(currentUser, firebaseClaims)) {
      return { ok: false, error: 'Unauthorized: Developer / Super Admin privileges required.' };
    }
    const normalized = payload.email.trim().toLowerCase();
    if (!isValidEmailAddress(normalized)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (users.some((u) => u.email.toLowerCase() === normalized)) {
      return { ok: false, error: 'That email address is already registered.' };
    }
    const createdId = payload.firebaseUid ?? `ADM-${String(users.length + 1).padStart(3, '0')}`;
    const createdAdmin: UserAccount = {
      id: createdId,
      firebaseUid: payload.firebaseUid,
      name: payload.name.trim(),
      email: normalized,
      mobile: payload.mobile.replace(/\D/g, ''),
      ward: payload.ward.trim() || 'Gram Panchayat HQ',
      role: 'admin',
      password: '',
      createdAt: todayIso(),
      emailVerified: false,
      isActive: true,
      accessRevoked: false,
      isDeveloper: false,
      isSuperAdmin: false,
      permissions: [...DEFAULT_ADMIN_PERMISSIONS],
    };
    setUsers((prev) => [createdAdmin, ...prev]);
    return { ok: true, createdId };
  };

  const handleDeveloperUpdateAdminEmail = (
    targetAdminId: string,
    newEmail: string,
  ): { ok: boolean; error?: string } => {
    if (!isAuthorizedSuperAdmin(currentUser, firebaseClaims)) {
      return { ok: false, error: 'Unauthorized: Developer / Super Admin privileges required.' };
    }
    const normalized = newEmail.trim().toLowerCase();
    if (!isValidEmailAddress(normalized)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    const target = users.find((u) => u.id === targetAdminId && u.role === 'admin' && !u.accessRevoked);
    if (!target) {
      return { ok: false, error: 'Administrator account not found.' };
    }
    const duplicate = users.some(
      (u) => u.id !== targetAdminId && u.email.toLowerCase() === normalized,
    );
    if (duplicate) {
      return { ok: false, error: 'That email address is already registered to another account.' };
    }

    setUsers((prev) =>
      prev.map((u) =>
        u.id === targetAdminId
          ? {
              ...u,
              email: normalized,
              emailVerified: false,
              pendingEmail: normalized,
              role: u.role,
              permissions: u.permissions ?? [...DEFAULT_ADMIN_PERMISSIONS],
            }
          : u,
      ),
    );
    return { ok: true };
  };

  const handleSuperAdminSetAdminActive = (
    targetAdminId: string,
    isActive: boolean,
  ): { ok: boolean; error?: string } => {
    if (!isAuthorizedSuperAdmin(currentUser, firebaseClaims)) {
      return { ok: false, error: 'Unauthorized: Developer / Super Admin privileges required.' };
    }
    if (currentUser && targetAdminId === currentUser.id && !isActive) {
      return { ok: false, error: 'You cannot deactivate your own active Super Admin session.' };
    }
    const activeAdmins = users.filter(
      (u) => u.role === 'admin' && !u.accessRevoked && u.isActive !== false,
    );
    if (!isActive && activeAdmins.length <= 1) {
      return { ok: false, error: 'At least one active administrator account must remain.' };
    }

    setUsers((prev) =>
      prev.map((u) => (u.id === targetAdminId ? { ...u, isActive } : u)),
    );
    return { ok: true };
  };

  const handleDeveloperRevokeAdminAccess = (
    targetAdminId: string,
  ): { ok: boolean; error?: string } => {
    if (!isAuthorizedSuperAdmin(currentUser, firebaseClaims)) {
      return { ok: false, error: 'Unauthorized: Developer / Super Admin privileges required.' };
    }
    if (currentUser && targetAdminId === currentUser.id) {
      return { ok: false, error: 'You cannot revoke your own active administrator session.' };
    }

    const activeAdmins = users.filter(
      (u) => u.role === 'admin' && !u.accessRevoked && u.isActive !== false,
    );
    if (activeAdmins.length <= 1) {
      return { ok: false, error: 'At least one active administrator account must remain.' };
    }

    const target = users.find((u) => u.id === targetAdminId && u.role === 'admin' && !u.accessRevoked);
    if (!target) {
      return { ok: false, error: 'Target administrator account not found.' };
    }

    setUsers((prev) =>
      prev.map((u) =>
        u.id === targetAdminId
          ? {
              ...u,
              role: 'villager',
              isActive: false,
              accessRevoked: true,
              isDeveloper: false,
              isSuperAdmin: false,
              permissions: [],
            }
          : u,
      ),
    );
    return { ok: true };
  };

  // --- ANNOUNCEMENTS & USER ROLES ---
  const handleAddAnnouncement = (payload: {
    title: string;
    summary: string;
    category: AnnouncementCategory;
    wardScope: string;
    urgent: boolean;
  }) => {
    const created: Announcement = {
      id: `ANN-${Date.now().toString().slice(-4)}`,
      title: { en: payload.title, kn: payload.title, hi: payload.title },
      summary: { en: payload.summary, kn: payload.summary, hi: payload.summary },
      category: payload.category,
      wardScope: payload.wardScope,
      publishedAt: todayIso(),
      publishedBy: currentUser ? `${currentUser.name} (Admin)` : 'Gram Panchayat Office',
      urgent: payload.urgent,
    };
    setAnnouncements((prev) => [created, ...prev]);
  };

  const handleDeleteAnnouncement = (id: string) => {
    setAnnouncements((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUpdateUserRole = (
    userId: string,
    nextRole: UserRole,
  ): { ok: boolean; reason?: string } => {
    const target = users.find((u) => u.id === userId);
    if (!target) return { ok: false, reason: 'User not found.' };

    // Prevent any admin from changing their own role or promoting themselves
    if (currentUser && userId === currentUser.id) {
      return {
        ok: false,
        reason: 'Administrators cannot modify their own role or escalate privileges.',
      };
    }

    // Only Super Admin may grant or remove Administrator role
    if (
      (nextRole === 'admin' || target.role === 'admin') &&
      !isAuthorizedSuperAdmin(currentUser, firebaseClaims)
    ) {
      return {
        ok: false,
        reason: 'Only Developer / Super Admin can assign or revoke Administrator roles.',
      };
    }

    const adminCount = users.filter(
      (u) => u.role === 'admin' && !u.accessRevoked && u.isActive !== false,
    ).length;
    if (target.role === 'admin' && nextRole !== 'admin' && adminCount <= 1) {
      return {
        ok: false,
        reason: 'At least one active Administrator account must remain.',
      };
    }

    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              role: nextRole,
              accessRevoked: nextRole === 'admin' ? false : u.accessRevoked,
              isActive: nextRole === 'admin' ? true : u.isActive,
              permissions:
                nextRole === 'admin'
                  ? u.permissions && u.permissions.length > 0
                    ? u.permissions
                    : [...DEFAULT_ADMIN_PERMISSIONS]
                  : u.permissions,
            }
          : u,
      ),
    );
    return { ok: true };
  };

  // --- CLEAN & EARN HANDLERS ---
  const handleSubmitWasteReport = async (payload: {
    ward: string;
    location: string;
    description: string;
    submittedCategory: WasteCategory;
    photoFile: File;
  }): Promise<ServiceResult<WasteReport>> => {
    if (!currentUser) {
      return { ok: false, error: 'Please sign in before submitting a waste report.' };
    }
    const result = await createWasteReport({
      userId: effectiveUserId || currentUser.id,
      userName: currentUser.name,
      userEmail: currentUser.email,
      ward: payload.ward,
      location: payload.location,
      description: payload.description,
      submittedCategory: payload.submittedCategory,
      photoFile: payload.photoFile,
      existingReports: cleanEarnState.reports,
    });
    if (!result.ok) return result;
    setCleanEarnState((prev) => {
      const next: CleanEarnState = {
        ...prev,
        reports: [result.data, ...prev.reports],
      };
      persistCleanEarnState(next);
      return next;
    });
    return result;
  };

  const handleVerifyWasteReport = async (params: {
    reportId: string;
    decision: 'Under Review' | 'Approved' | 'Rejected' | 'Duplicate';
    verifiedCategory: WasteCategory;
    adminRemark: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (
      !currentUser ||
      currentUser.role !== 'admin' ||
      currentUser.accessRevoked ||
      currentUser.isActive === false
    ) {
      return { ok: false, error: 'Only authorized active administrators can verify waste reports.' };
    }
    const result = await applyAdminVerification({
      state: cleanEarnState,
      reportId: params.reportId,
      decision: params.decision,
      verifiedCategory: params.verifiedCategory,
      adminRemark: params.adminRemark,
      adminRole: currentUser.role,
      adminName: currentUser.name,
    });
    if (!result.ok) return { ok: false, error: result.error };
    persistCleanEarnState(result.data.nextState);
    setCleanEarnState(result.data.nextState);
    return { ok: true };
  };

  const handleClaimScratchCard = async (
    cardId: string,
  ): Promise<ServiceResult<{ creditedCoins: number }>> => {
    if (!currentUser) {
      return { ok: false, error: 'Please sign in to claim your scratch card.' };
    }
    const targetCard = cleanEarnState.cards.find((c) => c.id === cardId);
    const claimOwnerId =
      targetCard &&
      (targetCard.userId === effectiveUserId || targetCard.userId === currentUser.id)
        ? targetCard.userId
        : effectiveUserId || currentUser.id;

    const result = await claimScratchCardAtomic({
      state: cleanEarnState,
      cardId,
      userId: claimOwnerId,
    });
    if (!result.ok) return result;
    persistCleanEarnState(result.data.nextState);
    setCleanEarnState(result.data.nextState);
    return { ok: true, data: { creditedCoins: result.data.creditedCoins } };
  };

  const handleRequestRedemption = (
    rewardOptionId: string,
  ): ServiceResult<RewardRedemption> => {
    if (!currentUser) {
      return { ok: false, error: 'Please sign in to request a reward redemption.' };
    }
    const primaryWalletId = effectiveUserId || currentUser.id;
    const activeWalletId =
      cleanEarnState.wallets[primaryWalletId] || !cleanEarnState.wallets[currentUser.id]
        ? primaryWalletId
        : currentUser.id;

    const result = submitRedemptionRequest({
      state: cleanEarnState,
      userId: activeWalletId,
      userName: currentUser.name,
      rewardOptionId,
    });
    if (!result.ok) return result;
    persistCleanEarnState(result.data.nextState);
    setCleanEarnState(result.data.nextState);
    return { ok: true, data: result.data.redemption };
  };

  const handleReviewRedemption = (params: {
    redemptionId: string;
    decision: 'Approved' | 'Rejected';
    adminRemark: string;
  }): { ok: boolean; error?: string } => {
    if (
      !currentUser ||
      currentUser.role !== 'admin' ||
      currentUser.accessRevoked ||
      currentUser.isActive === false
    ) {
      return { ok: false, error: 'Administrator authorization required.' };
    }
    const result = reviewRedemptionByAdmin({
      state: cleanEarnState,
      redemptionId: params.redemptionId,
      decision: params.decision,
      adminRemark: params.adminRemark,
      adminRole: currentUser.role,
    });
    if (!result.ok) return { ok: false, error: result.error };
    persistCleanEarnState(result.data);
    setCleanEarnState(result.data);
    return { ok: true };
  };

  const activeUserWallet = useMemo(() => {
    if (!currentUser) {
      return getWalletForUser(cleanEarnState.wallets, '');
    }
    if (effectiveUserId && cleanEarnState.wallets[effectiveUserId]) {
      return cleanEarnState.wallets[effectiveUserId];
    }
    return getWalletForUser(cleanEarnState.wallets, currentUser.id);
  }, [cleanEarnState.wallets, currentUser, effectiveUserId]);

  // --- VOICE ASSISTANT ROUTE ACTIONS ---
  const handleVoiceAction = (action: VoiceActionType) => {
    switch (action.type) {
      case 'open_home':
        navigate('/');
        break;
      case 'open_complaints':
        navigate('/submit-complaint');
        break;
      case 'open_track':
        navigate(
          action.complaintId
            ? `/track-complaint?id=${encodeURIComponent(action.complaintId)}`
            : '/track-complaint',
        );
        break;
      case 'open_clean_earn':
        navigate('/clean-earn');
        break;
      case 'show_announcements':
        navigate('/announcements');
        break;
      case 'show_schemes':
        navigate('/schemes');
        break;
      case 'show_facilities':
        navigate('/facilities');
        break;
      case 'open_profile':
        navigate('/profile');
        break;
      case 'none':
      default:
        break;
    }
  };

  const sharedAdminProps = {
    t,
    lang,
    theme,
    onToggleTheme: toggleTheme,
    currentUser,
    complaints,
    announcements,
    users,
    cleanEarnReports: cleanEarnState.reports,
    cleanEarnTransactions: cleanEarnState.transactions,
    cleanEarnRedemptions: cleanEarnState.redemptions,
    onVerifyWasteReport: handleVerifyWasteReport,
    onReviewRedemption: handleReviewRedemption,
    onAdminLogin: handleAdminLogin,
    onAdminGoogleLogin: handleAdminGoogleLogin,
    onAdminRegister: handleAdminRegister,
    onUpdateComplaint: handleUpdateComplaint,
    onAddAnnouncement: handleAddAnnouncement,
    onDeleteAnnouncement: handleDeleteAnnouncement,
    onUpdateUserRole: handleUpdateUserRole,
    onAddUserByAdmin: handleAddUserByAdmin,
    auditLogs,
    onAppendAuditLog: handleAppendAuditLog,
    onSelfEmailPending: handleAdminEmailPending,
    onSelfEmailVerified: handleAdminEmailVerified,
    onSelfPasswordChanged: handleAdminPasswordChanged,
    onSuperAdminCreateAdmin: handleSuperAdminCreateAdmin,
    onDeveloperUpdateAdminEmail: handleDeveloperUpdateAdminEmail,
    onSuperAdminSetAdminActive: handleSuperAdminSetAdminActive,
    onDeveloperRevokeAdminAccess: handleDeveloperRevokeAdminAccess,
    adminInviteCodes,
    onGenerateAdminInviteCode: handleGenerateAdminInviteCode,
    onRevokeAdminInviteCode: handleRevokeAdminInviteCode,
    onGoHome: () => navigate(currentUser ? '/' : '/login'),
    onLogout: handleLogout,
  };

  const isOnVoicePage = location.pathname === '/voice-assistant';
  const isAuthenticatedActiveUser = Boolean(
    currentUser && !currentUser.accessRevoked && currentUser.isActive !== false,
  );
  const isAuthorizedActiveAdmin = Boolean(
    isAuthenticatedActiveUser && currentUser?.role === 'admin',
  );
  const isAuthScreen =
    location.pathname === '/login' ||
    location.pathname === '/welcome' ||
    location.pathname === '/register' ||
    location.pathname === '/admin/login' ||
    location.pathname === '/admin/register';
  const isInsideAdminConsole =
    isAuthorizedActiveAdmin &&
    (location.pathname === '/admin' || location.pathname === '/admin-management');

  const showWebsiteChrome = isAuthenticatedActiveUser && !isAuthScreen;

  // Protected Route Guard: redirects unauthenticated visitors to Welcome/Login while preserving requested URL
  const protectCitizenRoute = (element: React.ReactNode) => {
    if (!authInitialized) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F4F7FB] text-[#0B172A] dark:bg-[#080F1C] dark:text-[#F8FAFC]">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#0E9F6E] border-t-transparent dark:border-[#19C37D]" />
            <p className="text-sm font-medium text-[#475569] dark:text-[#A7B3C5]">
              Verifying your GramConnect session...
            </p>
          </div>
        </div>
      );
    }

    if (!isAuthenticatedActiveUser) {
      const requested = `${location.pathname}${location.search}`;
      const redirectTarget = requested === '/' ? '/dashboard' : requested;
      return <Navigate to="/login" replace state={{ from: redirectTarget }} />;
    }

    return element;
  };

  // Scroll to top when navigating between website pages
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  if (!authInitialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F7FB] text-[#0B172A] dark:bg-[#080F1C] dark:text-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#0E9F6E] border-t-transparent dark:border-[#19C37D]" />
          <p className="text-sm font-medium text-[#475569] dark:text-[#A7B3C5]">
            Loading GramConnect...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FB] text-[#0B172A] transition-colors dark:bg-[#080F1C] dark:text-[#F8FAFC]">
      {/* Consistent Top Website Navigation Bar with Three-Dot Menu (⋮) & Logout for Authenticated Users */}
      {showWebsiteChrome && (
        <Header
          t={t}
          currentUser={currentUser}
          theme={theme}
          onToggleTheme={toggleTheme}
          onLogout={handleLogout}
        />
      )}

      {/* Multi-Page Login-First Protected Website Routes */}
      <div className="flex-1">
        <Routes>
          {/* FIRST SCREEN: Dedicated Welcome & Villager Login Page */}
          <Route
            path="/login"
            element={
              isAuthenticatedActiveUser ? (
                <Navigate
                  to={
                    isAuthorizedActiveAdmin
                      ? '/admin'
                      : getSafePostLoginPath(location.state, '/dashboard')
                  }
                  replace
                />
              ) : (
                <WelcomeLoginPage
                  theme={theme}
                  onToggleTheme={toggleTheme}
                  users={users}
                  onVillagerLogin={handleVillagerLogin}
                />
              )
            }
          />
          <Route path="/welcome" element={<Navigate to="/login" replace />} />

          {/* SEPARATE SCREEN: New Villager Registration Page */}
          <Route
            path="/register"
            element={
              isAuthenticatedActiveUser ? (
                <Navigate
                  to={
                    isAuthorizedActiveAdmin
                      ? '/admin'
                      : getSafePostLoginPath(location.state, '/dashboard')
                  }
                  replace
                />
              ) : (
                <RegisterPage
                  theme={theme}
                  onToggleTheme={toggleTheme}
                  onRegisterVillager={handleVillagerRegister}
                />
              )
            }
          />

          {/* SEPARATE ADMINISTRATOR LOGIN & REGISTRATION PORTAL */}
          <Route
            path="/admin/login"
            element={
              isAuthorizedActiveAdmin ? (
                <Navigate to="/admin" replace />
              ) : (
                <AdminAuthView
                  initialTab="login"
                  currentUser={currentUser}
                  users={users}
                  onAdminLogin={handleAdminLogin}
                  onAdminGoogleLogin={handleAdminGoogleLogin}
                  onAdminRegister={handleAdminRegister}
                  onGoHome={() => navigate(currentUser ? '/' : '/login')}
                  theme={theme}
                  onToggleTheme={toggleTheme}
                />
              )
            }
          />
          <Route
            path="/admin/register"
            element={
              isAuthorizedActiveAdmin ? (
                <Navigate to="/admin" replace />
              ) : (
                <AdminAuthView
                  initialTab="register"
                  currentUser={currentUser}
                  users={users}
                  onAdminLogin={handleAdminLogin}
                  onAdminGoogleLogin={handleAdminGoogleLogin}
                  onAdminRegister={handleAdminRegister}
                  onGoHome={() => navigate(currentUser ? '/' : '/login')}
                  theme={theme}
                  onToggleTheme={toggleTheme}
                />
              )
            }
          />

          {/* 1. Protected Homepage */}
          <Route
            path="/"
            element={protectCitizenRoute(
              <HomePage
                t={t}
                lang={lang}
                onChangeLang={setLang}
                currentUser={currentUser}
                complaints={complaints}
                announcements={announcements}
              />,
            )}
          />

          {/* 2. Protected Villager Dashboard */}
          <Route
            path="/dashboard"
            element={protectCitizenRoute(
              currentUser ? (
                <VillagerDashboard
                  t={t}
                  lang={lang}
                  user={currentUser}
                  complaints={complaints}
                  announcements={announcements}
                  onSubmitComplaint={handleSubmitComplaint}
                  onOpenCleanEarn={() => navigate('/clean-earn')}
                  onGoHome={() => navigate('/')}
                  onLogout={handleLogout}
                />
              ) : null,
            )}
          />

          {/* 3. Protected Submit a Complaint */}
          <Route
            path="/submit-complaint"
            element={protectCitizenRoute(
              <SubmitComplaintPage
                user={currentUser}
                complaints={complaints}
                onComplaintCreated={handleRefreshComplaintsFromStorage}
              />,
            )}
          />

          {/* 4. Protected Track Complaint */}
          <Route
            path="/track-complaint"
            element={protectCitizenRoute(
              <TrackComplaintPage t={t} complaints={complaints} />,
            )}
          />

          {/* 5. Protected Clean & Earn */}
          <Route
            path="/clean-earn"
            element={protectCitizenRoute(
              <CleanEarnPage
                currentUser={currentUser}
                effectiveUserId={effectiveUserId}
                reports={cleanEarnState.reports}
                cards={cleanEarnState.cards}
                wallet={activeUserWallet}
                transactions={cleanEarnState.transactions}
                redemptions={cleanEarnState.redemptions}
                onSubmitWasteReport={handleSubmitWasteReport}
                onClaimScratchCard={handleClaimScratchCard}
                onRequestRedemption={handleRequestRedemption}
                onGoLogin={() => navigate('/login')}
                onGoAdmin={() => navigate('/admin')}
                onBackHome={() => navigate('/')}
              />,
            )}
          />

          {/* 6. Protected Government Schemes */}
          <Route path="/schemes" element={protectCitizenRoute(<SchemesPage lang={lang} />)} />

          {/* 7. Protected Village Announcements */}
          <Route
            path="/announcements"
            element={protectCitizenRoute(
              <AnnouncementsPage lang={lang} announcements={announcements} />,
            )}
          />

          {/* 8. Protected Public Facilities */}
          <Route
            path="/facilities"
            element={protectCitizenRoute(<FacilitiesPage lang={lang} />)}
          />

          {/* 9. Protected Village Development Updates */}
          <Route
            path="/development"
            element={protectCitizenRoute(
              <DevelopmentPage t={t} lang={lang} complaints={complaints} />,
            )}
          />

          {/* 10. Protected User Profile */}
          <Route
            path="/profile"
            element={protectCitizenRoute(
              <ProfilePage
                t={t}
                currentUser={currentUser}
                complaints={complaints}
                wallet={activeUserWallet}
                onLogout={handleLogout}
              />,
            )}
          />

          {/* 11. Protected Multilingual Voice Assistant Page */}
          <Route
            path="/voice-assistant"
            element={protectCitizenRoute(
              <VoiceAssistantPage
                appLang={lang}
                complaints={complaints}
                announcements={announcements}
                currentUser={currentUser}
                onExecuteAction={handleVoiceAction}
                onSyncAppLanguage={setLang}
              />,
            )}
          />

          {/* 12. Admin Dashboard (Strict Firebase Auth + RBAC Protected; Blocks Villagers) */}
          <Route path="/admin" element={<AdminDashboard {...sharedAdminProps} initialTab="overview" />} />

          {/* 13. Admin Management & Account Settings (Strict Firebase Auth + RBAC Protected) */}
          <Route
            path="/admin-management"
            element={<AdminDashboard {...sharedAdminProps} initialTab="account-settings" />}
          />

          {/* Legacy Path Redirects & Clean Fallback */}
          <Route path="/complaints" element={<Navigate to="/submit-complaint" replace />} />
          <Route path="/login.html" element={<Navigate to="/login" replace />} />
          <Route path="/admin.html" element={<Navigate to="/admin" replace />} />
          <Route path="/dashboard.html" element={<Navigate to="/dashboard" replace />} />
          <Route path="/stage3.html" element={<Navigate to="/dashboard" replace />} />
          <Route
            path="*"
            element={<Navigate to={isAuthenticatedActiveUser ? '/' : '/login'} replace />}
          />
        </Routes>
      </div>

      {/* Consistent Public Website Footer on Authenticated Non-Admin Website Pages */}
      {showWebsiteChrome && !isInsideAdminConsole && <SiteFooter currentUser={currentUser} />}

      {/* Global Floating Multilingual Voice Assistant ("Talk to GramConnect") for Authenticated Users */}
      {showWebsiteChrome && !isOnVoicePage && (
        <VoiceAssistant
          appLang={lang}
          complaints={complaints}
          announcements={announcements}
          currentUser={currentUser}
          onExecuteAction={handleVoiceAction}
          onSyncAppLanguage={setLang}
        />
      )}
    </div>
  );
}
