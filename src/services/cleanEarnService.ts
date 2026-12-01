import {
  collection,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, isFirebaseConfigured, storage } from '../firebase';
import {
  COINS_PER_RUPEE,
  CoinTransaction,
  CoinWallet,
  DEFAULT_REWARD_RULES,
  REDEMPTION_CATALOG,
  RewardRedemption,
  ScratchCard,
  WasteCategory,
  WasteReport,
  WasteReportStatus,
} from '../types/cleanEarn';
import { loadFromStorage, trySaveToStorage } from '../data/initialData';

export const CLEAN_EARN_COLLECTIONS = {
  wasteReports: 'wasteReports',
  rewardRules: 'rewardRules',
  scratchCards: 'scratchCards',
  coinWallets: 'coinWallets',
  coinTransactions: 'coinTransactions',
  rewardRedemptions: 'rewardRedemptions',
} as const;

export const CLEAN_EARN_STORAGE_KEYS = {
  reports: 'gramconnect_ce_waste_reports_v1',
  cards: 'gramconnect_ce_scratch_cards_v1',
  wallets: 'gramconnect_ce_coin_wallets_v1',
  transactions: 'gramconnect_ce_coin_transactions_v1',
  redemptions: 'gramconnect_ce_reward_redemptions_v1',
  reportSeq: 'gramconnect_ce_report_seq_v1',
} as const;

export type ServiceResult<T> = { ok: true; data: T } | { ok: false; error: string };

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateWasteImageFile(file: File): { ok: true } | { ok: false; error: string } {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return {
      ok: false,
      error: 'Only JPG, PNG, or WebP photographs are accepted as waste evidence.',
    };
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      error: 'Photo file size must be under 5 MB.',
    };
  }
  return { ok: true };
}

/**
 * Compresses an uploaded waste photo on an offscreen canvas so it renders fast
 * and stays safely within localStorage / Firestore fallback limits.
 */
export function prepareWastePhotoDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read the selected photograph.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const maxDim = 960;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser image processor unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function generateUniqueWasteReportId(existing: WasteReport[]): string {
  const year = new Date().getFullYear();
  let highestSeq = 0;

  for (const item of existing) {
    const match = item.reportId.match(/(\d+)$/);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed > highestSeq) {
        highestSeq = parsed;
      }
    }
  }

  let storedSeq = 0;
  try {
    const raw = window.localStorage.getItem(CLEAN_EARN_STORAGE_KEYS.reportSeq);
    if (raw) {
      const parsed = Number.parseInt(raw, 10);
      if (Number.isFinite(parsed) && parsed > 0) storedSeq = parsed;
    }
  } catch {
    // Ignore storage read restrictions
  }

  const existingIds = new Set(existing.map((r) => r.reportId.toUpperCase()));
  let nextSeq = Math.max(highestSeq, storedSeq) + 1;
  let candidate = `CE-${year}-${String(nextSeq).padStart(5, '0')}`;

  while (existingIds.has(candidate.toUpperCase())) {
    nextSeq += 1;
    candidate = `CE-${year}-${String(nextSeq).padStart(5, '0')}`;
  }

  try {
    window.localStorage.setItem(CLEAN_EARN_STORAGE_KEYS.reportSeq, String(nextSeq));
  } catch {
    // Ignore storage write restrictions
  }

  return candidate;
}

export function computeLocationFingerprint(ward: string, location: string): string {
  const cleanWard = ward.trim().toLowerCase().replace(/\s+/g, ' ');
  const cleanLoc = location
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return `${cleanWard}::${cleanLoc}`;
}

export function findDuplicateWasteReports(
  target: Pick<WasteReport, 'id' | 'ward' | 'locationFingerprint'>,
  allReports: WasteReport[],
): WasteReport[] {
  const targetTokens = new Set(
    target.locationFingerprint
      .split('::')[1]
      ?.split(' ')
      .filter((t) => t.length >= 3) ?? [],
  );

  return allReports.filter((other) => {
    if (other.id === target.id) return false;
    if (other.status === 'Rejected') return false;
    if (other.locationFingerprint === target.locationFingerprint) return true;

    if (other.ward.toLowerCase() !== target.ward.toLowerCase()) return false;
    const otherTokens = new Set(
      other.locationFingerprint
        .split('::')[1]
        ?.split(' ')
        .filter((t) => t.length >= 3) ?? [],
    );
    if (targetTokens.size === 0 || otherTokens.size === 0) return false;

    let overlap = 0;
    targetTokens.forEach((tok) => {
      if (otherTokens.has(tok)) overlap += 1;
    });
    const ratio = overlap / Math.min(targetTokens.size, otherTokens.size);
    return overlap >= 2 && ratio >= 0.7;
  });
}

export interface CleanEarnState {
  reports: WasteReport[];
  cards: ScratchCard[];
  wallets: Record<string, CoinWallet>;
  transactions: CoinTransaction[];
  redemptions: RewardRedemption[];
}

export function loadInitialCleanEarnState(): CleanEarnState {
  return {
    reports: loadFromStorage<WasteReport[]>(CLEAN_EARN_STORAGE_KEYS.reports, []),
    cards: loadFromStorage<ScratchCard[]>(CLEAN_EARN_STORAGE_KEYS.cards, []),
    wallets: loadFromStorage<Record<string, CoinWallet>>(CLEAN_EARN_STORAGE_KEYS.wallets, {}),
    transactions: loadFromStorage<CoinTransaction[]>(CLEAN_EARN_STORAGE_KEYS.transactions, []),
    redemptions: loadFromStorage<RewardRedemption[]>(CLEAN_EARN_STORAGE_KEYS.redemptions, []),
  };
}

export function persistCleanEarnState(state: CleanEarnState): { ok: true } | { ok: false; error: string } {
  const r1 = trySaveToStorage(CLEAN_EARN_STORAGE_KEYS.reports, state.reports);
  if (!r1.ok) return r1;
  const r2 = trySaveToStorage(CLEAN_EARN_STORAGE_KEYS.cards, state.cards);
  if (!r2.ok) return r2;
  const r3 = trySaveToStorage(CLEAN_EARN_STORAGE_KEYS.wallets, state.wallets);
  if (!r3.ok) return r3;
  const r4 = trySaveToStorage(CLEAN_EARN_STORAGE_KEYS.transactions, state.transactions);
  if (!r4.ok) return r4;
  const r5 = trySaveToStorage(CLEAN_EARN_STORAGE_KEYS.redemptions, state.redemptions);
  if (!r5.ok) return r5;
  return { ok: true };
}

export function getWalletForUser(
  wallets: Record<string, CoinWallet>,
  userId: string,
): CoinWallet {
  return (
    wallets[userId] ?? {
      userId,
      availableCoins: 0,
      totalEarnedCoins: 0,
      totalRedeemedCoins: 0,
      updatedAt: new Date().toISOString(),
    }
  );
}

/**
 * Authoritative reward lookup — NEVER trusts client-provided coin amounts.
 */
export function getAuthoritativeRewardCoins(category: WasteCategory): number {
  const rule = DEFAULT_REWARD_RULES[category];
  if (!rule || !rule.active) {
    throw new Error('Invalid or inactive waste reward category.');
  }
  return rule.coins;
}

export interface SubmitWasteReportInput {
  userId: string;
  userName: string;
  userEmail: string;
  ward: string;
  location: string;
  description: string;
  submittedCategory: WasteCategory;
  photoFile: File;
  existingReports: WasteReport[];
}

export async function createWasteReport(
  input: SubmitWasteReportInput,
): Promise<ServiceResult<WasteReport>> {
  const fileCheck = validateWasteImageFile(input.photoFile);
  if (!fileCheck.ok) return fileCheck;

  const trimmedLocation = input.location.trim();
  const trimmedDescription = input.description.trim();
  if (trimmedLocation.length < 3 || trimmedDescription.length < 10) {
    return {
      ok: false,
      error: 'Please enter a clear landmark location and at least 10 characters describing the waste.',
    };
  }
  if (!DEFAULT_REWARD_RULES[input.submittedCategory]) {
    return { ok: false, error: 'Please select a valid waste category.' };
  }

  const reportId = generateUniqueWasteReportId(input.existingReports);
  const nowIso = new Date().toISOString();
  const fingerprint = computeLocationFingerprint(input.ward, trimmedLocation);

  let photoUrl = '';
  let photoStoragePath: string | undefined;

  // Upload to Firebase Storage when Firebase Auth session is active
  if (isFirebaseConfigured && storage && auth?.currentUser) {
    try {
      const uid = auth.currentUser.uid;
      const ext = input.photoFile.type === 'image/png' ? 'png' : input.photoFile.type === 'image/webp' ? 'webp' : 'jpg';
      const storagePath = `wasteReports/${uid}/${reportId}.${ext}`;
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, input.photoFile, {
        contentType: input.photoFile.type,
      });
      photoUrl = await getDownloadURL(storageRef);
      photoStoragePath = storagePath;
    } catch {
      // Fall back to compressed local preview data URL if Storage rules/auth aren't enabled yet
      photoUrl = await prepareWastePhotoDataUrl(input.photoFile);
    }
  } else {
    try {
      photoUrl = await prepareWastePhotoDataUrl(input.photoFile);
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to process waste photograph.',
      };
    }
  }

  const report: WasteReport = {
    id: reportId,
    reportId,
    userId: auth?.currentUser?.uid ?? input.userId,
    userName: input.userName,
    userEmail: input.userEmail,
    ward: input.ward,
    location: trimmedLocation,
    locationFingerprint: fingerprint,
    description: trimmedDescription,
    submittedCategory: input.submittedCategory,
    verifiedCategory: null,
    photoUrl,
    photoStoragePath,
    status: 'Submitted',
    rewardCoins: 0,
    scratchCardId: null,
    duplicateOfReportId: null,
    adminRemark: '',
    reviewedBy: null,
    reviewedAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  // Persist to Firestore `/wasteReports/{reportId}` when Firebase Auth session is active
  if (isFirebaseConfigured && db && auth?.currentUser) {
    try {
      await setDoc(doc(db, CLEAN_EARN_COLLECTIONS.wasteReports, reportId), {
        reportId: report.reportId,
        userId: auth.currentUser.uid,
        userName: report.userName,
        userEmail: report.userEmail,
        ward: report.ward,
        location: report.location,
        locationFingerprint: report.locationFingerprint,
        description: report.description,
        submittedCategory: report.submittedCategory,
        verifiedCategory: null,
        photoUrl: report.photoUrl,
        photoStoragePath: report.photoStoragePath ?? null,
        status: 'Submitted' as WasteReportStatus,
        rewardCoins: 0,
        scratchCardId: null,
        duplicateOfReportId: null,
        adminRemark: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Verified local persistence in App state still handles offline/unauthenticated preview
    }
  }

  return { ok: true, data: report };
}

/**
 * Admin-only verification logic.
 * - Enforces duplicate hotspot protection: already-rewarded waste locations cannot be approved again.
 * - Looks up deterministic reward strictly from DEFAULT_REWARD_RULES[verifiedCategory].
 * - Issues exactly ONE scratch card per approved report.
 */
export async function applyAdminVerification(params: {
  state: CleanEarnState;
  reportId: string;
  adminName: string;
  adminRole: string;
  decision: 'Under Review' | 'Approved' | 'Rejected' | 'Duplicate';
  verifiedCategory: WasteCategory;
  adminRemark: string;
}): Promise<ServiceResult<{ nextState: CleanEarnState; createdCard?: ScratchCard }>> {
  if (params.adminRole !== 'admin') {
    return { ok: false, error: 'Only authorized Gram Panchayat administrators can verify reports.' };
  }

  const target = params.state.reports.find((r) => r.id === params.reportId);
  if (!target) {
    return { ok: false, error: 'Waste report not found.' };
  }

  if (target.status === 'Approved' && target.scratchCardId) {
    return {
      ok: false,
      error: `Report ${target.reportId} has already been approved and issued scratch card ${target.scratchCardId}.`,
    };
  }

  const nowIso = new Date().toISOString();
  const trimmedRemark = params.adminRemark.trim();

  // Check duplicate already-rewarded hotspot before approving
  const duplicates = findDuplicateWasteReports(target, params.state.reports);
  const alreadyRewardedDuplicate = duplicates.find((d) => d.status === 'Approved');

  if (params.decision === 'Approved' && alreadyRewardedDuplicate) {
    return {
      ok: false,
      error: `Fairness protection: Location already rewarded under ${alreadyRewardedDuplicate.reportId}. Please mark this report as Duplicate instead of approving.`,
    };
  }

  if (params.decision === 'Approved') {
    const authoritativeCoins = getAuthoritativeRewardCoins(params.verifiedCategory);
    const scratchCardId = `SC-${target.reportId.replace('CE-', '')}`;

    // Double-check no existing scratch card for this report
    const alreadyHasCard = params.state.cards.some((c) => c.reportId === target.reportId);
    if (alreadyHasCard) {
      return { ok: false, error: 'A scratch card has already been generated for this report.' };
    }

    const newCard: ScratchCard = {
      id: scratchCardId,
      reportId: target.reportId,
      userId: target.userId,
      userName: target.userName,
      category: params.verifiedCategory,
      rewardCoins: authoritativeCoins,
      status: 'unscratched',
      issuedBy: params.adminName,
      createdAt: nowIso,
      claimedAt: null,
    };

    const updatedReport: WasteReport = {
      ...target,
      verifiedCategory: params.verifiedCategory,
      status: 'Approved',
      rewardCoins: authoritativeCoins,
      scratchCardId,
      adminRemark:
        trimmedRemark ||
        `Verified as ${DEFAULT_REWARD_RULES[params.verifiedCategory].label}. Digital scratch card issued.`,
      reviewedBy: params.adminName,
      reviewedAt: nowIso,
      updatedAt: nowIso,
    };

    // Attempt atomic Firestore transaction when Firebase Auth is active
    if (isFirebaseConfigured && db && auth?.currentUser) {
      try {
        await runTransaction(db, async (tx) => {
          const reportRef = doc(db!, CLEAN_EARN_COLLECTIONS.wasteReports, target.reportId);
          const cardRef = doc(db!, CLEAN_EARN_COLLECTIONS.scratchCards, scratchCardId);
          const existingCardSnap = await tx.get(cardRef);
          if (existingCardSnap.exists()) {
            throw new Error('Scratch card already exists for this report.');
          }
          tx.set(
            reportRef,
            {
              verifiedCategory: params.verifiedCategory,
              status: 'Approved',
              rewardCoins: authoritativeCoins,
              scratchCardId,
              adminRemark: updatedReport.adminRemark,
              reviewedBy: params.adminName,
              reviewedAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
          tx.set(cardRef, {
            ...newCard,
            createdAt: serverTimestamp(),
          });
        });
      } catch {
        // Admin rules / Cloud Function deployment required in Firebase Console; local state continues cleanly
      }
    }

    const nextState: CleanEarnState = {
      ...params.state,
      reports: params.state.reports.map((r) => (r.id === target.id ? updatedReport : r)),
      cards: [newCard, ...params.state.cards],
    };

    const saved = persistCleanEarnState(nextState);
    if (!saved.ok) return saved;
    return { ok: true, data: { nextState, createdCard: newCard } };
  }

  // Non-approval statuses: Under Review, Rejected, Duplicate (0 coins, no scratch card)
  const updatedReport: WasteReport = {
    ...target,
    verifiedCategory: params.verifiedCategory,
    status: params.decision,
    rewardCoins: 0,
    duplicateOfReportId:
      params.decision === 'Duplicate'
        ? alreadyRewardedDuplicate?.reportId ?? duplicates[0]?.reportId ?? null
        : null,
    adminRemark:
      trimmedRemark ||
      (params.decision === 'Duplicate'
        ? `Duplicate incident matching ${alreadyRewardedDuplicate?.reportId ?? duplicates[0]?.reportId ?? 'an existing report'}.`
        : params.decision === 'Rejected'
          ? 'Evidence did not meet Clean & Earn verification criteria.'
          : 'Assigned for Gram Panchayat field inspection.'),
    reviewedBy: params.adminName,
    reviewedAt: nowIso,
    updatedAt: nowIso,
  };

  const nextState: CleanEarnState = {
    ...params.state,
    reports: params.state.reports.map((r) => (r.id === target.id ? updatedReport : r)),
  };

  const saved = persistCleanEarnState(nextState);
  if (!saved.ok) return saved;
  return { ok: true, data: { nextState } };
}

/**
 * Atomically claims an unscratched card ONCE, crediting the exact authoritative
 * category reward into the villager's coinWallet and recording a coinTransaction.
 */
export async function claimScratchCardAtomic(params: {
  state: CleanEarnState;
  cardId: string;
  userId: string;
}): Promise<ServiceResult<{ nextState: CleanEarnState; creditedCoins: number }>> {
  const card = params.state.cards.find((c) => c.id === params.cardId);
  if (!card) {
    return { ok: false, error: 'Scratch card not found.' };
  }
  if (card.userId !== params.userId) {
    return { ok: false, error: 'You are not authorized to redeem this scratch card.' };
  }
  if (card.status === 'claimed' || card.claimedAt) {
    return { ok: false, error: 'This scratch card has already been redeemed.' };
  }

  // Re-verify authoritative reward from canonical category rule (never trust client edits)
  const authoritativeCoins = getAuthoritativeRewardCoins(card.category);
  const nowIso = new Date().toISOString();
  const txId = `TXN-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  // Ensure no duplicate credit transaction already exists for this scratch card
  const duplicateTx = params.state.transactions.some(
    (t) => t.type === 'credit' && t.scratchCardId === card.id,
  );
  if (duplicateTx) {
    return { ok: false, error: 'Reward coins for this scratch card were already credited.' };
  }

  const currentWallet = getWalletForUser(params.state.wallets, card.userId);
  const updatedWallet: CoinWallet = {
    userId: card.userId,
    availableCoins: currentWallet.availableCoins + authoritativeCoins,
    totalEarnedCoins: currentWallet.totalEarnedCoins + authoritativeCoins,
    totalRedeemedCoins: currentWallet.totalRedeemedCoins,
    updatedAt: nowIso,
  };

  const creditTransaction: CoinTransaction = {
    id: txId,
    userId: card.userId,
    userName: card.userName,
    type: 'credit',
    coins: authoritativeCoins,
    category: card.category,
    reportId: card.reportId,
    scratchCardId: card.id,
    note: `Scratch card reward for ${DEFAULT_REWARD_RULES[card.category].label} (${card.reportId})`,
    createdAt: nowIso,
  };

  const claimedCard: ScratchCard = {
    ...card,
    rewardCoins: authoritativeCoins,
    status: 'claimed',
    claimedAt: nowIso,
  };

  // Attempt atomic Firestore transaction when Firebase Auth is active
  if (isFirebaseConfigured && db && auth?.currentUser) {
    try {
      await runTransaction(db, async (tx) => {
        const cardRef = doc(db!, CLEAN_EARN_COLLECTIONS.scratchCards, card.id);
        const walletRef = doc(db!, CLEAN_EARN_COLLECTIONS.coinWallets, card.userId);
        const txRef = doc(db!, CLEAN_EARN_COLLECTIONS.coinTransactions, txId);

        const cardSnap = await tx.get(cardRef);
        if (cardSnap.exists() && cardSnap.data().status === 'claimed') {
          throw new Error('Scratch card already claimed.');
        }

        const walletSnap = await tx.get(walletRef);
        const prevAvailable = walletSnap.exists() ? Number(walletSnap.data().availableCoins || 0) : 0;
        const prevEarned = walletSnap.exists() ? Number(walletSnap.data().totalEarnedCoins || 0) : 0;
        const prevRedeemed = walletSnap.exists() ? Number(walletSnap.data().totalRedeemedCoins || 0) : 0;

        tx.set(
          cardRef,
          { status: 'claimed', claimedAt: serverTimestamp() },
          { merge: true },
        );
        tx.set(
          walletRef,
          {
            userId: card.userId,
            availableCoins: prevAvailable + authoritativeCoins,
            totalEarnedCoins: prevEarned + authoritativeCoins,
            totalRedeemedCoins: prevRedeemed,
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
        tx.set(txRef, {
          ...creditTransaction,
          createdAt: serverTimestamp(),
        });
      });
    } catch {
      // Cloud Functions / Firestore rules may restrict direct client wallet writes in production
    }
  }

  const nextState: CleanEarnState = {
    ...params.state,
    cards: params.state.cards.map((c) => (c.id === card.id ? claimedCard : c)),
    wallets: {
      ...params.state.wallets,
      [card.userId]: updatedWallet,
    },
    transactions: [creditTransaction, ...params.state.transactions],
  };

  const saved = persistCleanEarnState(nextState);
  if (!saved.ok) return saved;
  return { ok: true, data: { nextState, creditedCoins: authoritativeCoins } };
}

/**
 * Submits a prototype reward redemption request, atomically validating and holding
 * coins from the user's wallet.
 */
export function submitRedemptionRequest(params: {
  state: CleanEarnState;
  userId: string;
  userName: string;
  rewardOptionId: string;
}): ServiceResult<{ nextState: CleanEarnState; redemption: RewardRedemption }> {
  const catalogItem = REDEMPTION_CATALOG.find((i) => i.id === params.rewardOptionId);
  if (!catalogItem) {
    return { ok: false, error: 'Selected reward option is invalid.' };
  }

  const wallet = getWalletForUser(params.state.wallets, params.userId);
  if (wallet.availableCoins < catalogItem.coins) {
    return {
      ok: false,
      error: `Insufficient coins. You need ${catalogItem.coins} coins (available: ${wallet.availableCoins}).`,
    };
  }

  const nowIso = new Date().toISOString();
  const redemptionId = `RDM-${Date.now().toString().slice(-6)}`;
  const txId = `TXN-RDM-${Date.now().toString().slice(-6)}`;

  const redemption: RewardRedemption = {
    id: redemptionId,
    userId: params.userId,
    userName: params.userName,
    rewardOptionId: catalogItem.id,
    rewardTitle: catalogItem.title,
    coins: catalogItem.coins,
    equivalentInr: catalogItem.coins / COINS_PER_RUPEE,
    status: 'Pending',
    adminRemark: 'Pending Gram Panchayat prototype reward review.',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const updatedWallet: CoinWallet = {
    ...wallet,
    availableCoins: wallet.availableCoins - catalogItem.coins,
    totalRedeemedCoins: wallet.totalRedeemedCoins + catalogItem.coins,
    updatedAt: nowIso,
  };

  const debitTx: CoinTransaction = {
    id: txId,
    userId: params.userId,
    userName: params.userName,
    type: 'debit',
    coins: catalogItem.coins,
    redemptionId,
    note: `Redemption request: ${catalogItem.title} (${redemptionId})`,
    createdAt: nowIso,
  };

  const nextState: CleanEarnState = {
    ...params.state,
    wallets: {
      ...params.state.wallets,
      [params.userId]: updatedWallet,
    },
    transactions: [debitTx, ...params.state.transactions],
    redemptions: [redemption, ...params.state.redemptions],
  };

  const saved = persistCleanEarnState(nextState);
  if (!saved.ok) return saved;
  return { ok: true, data: { nextState, redemption } };
}

/**
 * Admin review of prototype reward redemption requests. Rejecting atomically refunds coins.
 */
export function reviewRedemptionByAdmin(params: {
  state: CleanEarnState;
  redemptionId: string;
  adminRole: string;
  decision: 'Approved' | 'Rejected';
  adminRemark: string;
}): ServiceResult<CleanEarnState> {
  if (params.adminRole !== 'admin') {
    return { ok: false, error: 'Only authorized administrators can review redemptions.' };
  }

  const target = params.state.redemptions.find((r) => r.id === params.redemptionId);
  if (!target) return { ok: false, error: 'Redemption request not found.' };
  if (target.status !== 'Pending') {
    return { ok: false, error: `Redemption ${target.id} is already ${target.status}.` };
  }

  const nowIso = new Date().toISOString();
  const updatedRedemption: RewardRedemption = {
    ...target,
    status: params.decision,
    adminRemark:
      params.adminRemark.trim() ||
      (params.decision === 'Approved'
        ? 'Approved for prototype voucher issuance at Gram Panchayat office.'
        : 'Request declined; coins refunded to villager wallet.'),
    updatedAt: nowIso,
  };

  let nextWallets = params.state.wallets;
  let nextTransactions = params.state.transactions;

  if (params.decision === 'Rejected') {
    const wallet = getWalletForUser(params.state.wallets, target.userId);
    nextWallets = {
      ...params.state.wallets,
      [target.userId]: {
        ...wallet,
        availableCoins: wallet.availableCoins + target.coins,
        totalRedeemedCoins: Math.max(0, wallet.totalRedeemedCoins - target.coins),
        updatedAt: nowIso,
      },
    };
    const refundTx: CoinTransaction = {
      id: `TXN-REF-${Date.now().toString().slice(-6)}`,
      userId: target.userId,
      userName: target.userName,
      type: 'refund',
      coins: target.coins,
      redemptionId: target.id,
      note: `Refund for rejected redemption (${target.id})`,
      createdAt: nowIso,
    };
    nextTransactions = [refundTx, ...params.state.transactions];
  }

  const nextState: CleanEarnState = {
    ...params.state,
    wallets: nextWallets,
    transactions: nextTransactions,
    redemptions: params.state.redemptions.map((r) =>
      r.id === target.id ? updatedRedemption : r,
    ),
  };

  const saved = persistCleanEarnState(nextState);
  if (!saved.ok) return saved;
  return { ok: true, data: nextState };
}

/**
 * Optional live Firestore listener for the signed-in Firebase user's own waste reports.
 */
export function subscribeUserWasteReportsFromFirestore(
  onData: (reports: WasteReport[]) => void,
): Unsubscribe | null {
  if (!isFirebaseConfigured || !db || !auth?.currentUser) return null;

  const q = query(
    collection(db, CLEAN_EARN_COLLECTIONS.wasteReports),
    where('userId', '==', auth.currentUser.uid),
  );

  return onSnapshot(
    q,
    (snap) => {
      const items: WasteReport[] = snap.docs.map((d) => {
        const raw = d.data();
        const createdAt =
          raw.createdAt && typeof raw.createdAt.toDate === 'function'
            ? raw.createdAt.toDate().toISOString()
            : typeof raw.createdAt === 'string'
              ? raw.createdAt
              : new Date().toISOString();
        return {
          id: raw.reportId || d.id,
          reportId: raw.reportId || d.id,
          userId: raw.userId,
          userName: raw.userName || 'Villager',
          userEmail: raw.userEmail || '',
          ward: raw.ward || 'Ward 1',
          location: raw.location || '',
          locationFingerprint:
            raw.locationFingerprint || computeLocationFingerprint(raw.ward || 'Ward 1', raw.location || ''),
          description: raw.description || '',
          submittedCategory: raw.submittedCategory || 'dry_waste',
          verifiedCategory: raw.verifiedCategory ?? null,
          photoUrl: raw.photoUrl || '',
          photoStoragePath: raw.photoStoragePath ?? undefined,
          status: raw.status || 'Submitted',
          rewardCoins: Number(raw.rewardCoins || 0),
          scratchCardId: raw.scratchCardId ?? null,
          duplicateOfReportId: raw.duplicateOfReportId ?? null,
          adminRemark: raw.adminRemark || '',
          reviewedBy: raw.reviewedBy ?? null,
          reviewedAt: raw.reviewedAt ?? null,
          createdAt,
          updatedAt: createdAt,
        };
      });
      onData(items);
    },
    () => {
      // Keep local state active if Firestore rules restrict read
    },
  );
}
