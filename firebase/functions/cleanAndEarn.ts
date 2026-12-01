/**
 * GramConnect Clean & Earn — Trusted Firebase Cloud Functions (v2) Reference
 *
 * Deploy inside your Firebase Functions project (`functions/src/cleanAndEarn.ts`).
 * Never import this file into the browser frontend bundle.
 * Uses Application Default Credentials automatically on Cloud Functions (no hardcoded keys).
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

initializeApp();
const db = getFirestore();

type WasteCategory =
  | 'dry_waste'
  | 'plastic_waste'
  | 'wet_waste'
  | 'roadside_dumping'
  | 'community_hotspot';

const AUTHORITATIVE_REWARD_COINS: Record<WasteCategory, number> = {
  dry_waste: 500,
  plastic_waste: 600,
  wet_waste: 700,
  roadside_dumping: 800,
  community_hotspot: 900,
};

const COINS_PER_RUPEE = 10;

const REDEMPTION_CATALOG: Record<string, { label: string; coinsRequired: number }> = {
  'RED-OPT-COMPOST': { label: 'Home Composting & Sapling Kit Voucher', coinsRequired: 500 },
  'RED-OPT-WATER': { label: 'Village Water / Civic Fee Credit Note', coinsRequired: 1000 },
  'RED-OPT-SOLAR': { label: 'Solar Lantern Subsidy Voucher', coinsRequired: 1500 },
};

function requireAuth(auth: { uid: string; token: Record<string, unknown> } | undefined) {
  if (!auth?.uid) {
    throw new HttpsError('unauthenticated', 'Authentication is required.');
  }
  return auth;
}

function requireAdmin(auth: { uid: string; token: Record<string, unknown> } | undefined) {
  const verified = requireAuth(auth);
  if (verified.token.admin !== true) {
    throw new HttpsError('permission-denied', 'Administrator privileges are required.');
  }
  return verified;
}

function isValidCategory(value: unknown): value is WasteCategory {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(AUTHORITATIVE_REWARD_COINS, value);
}

/**
 * 1. Admin verifies a waste report, optionally corrects category, checks duplicates,
 *    and atomically generates ONE deterministic scratch card on approval.
 */
export const verifyWasteReport = onCall(async (request) => {
  const admin = requireAdmin(request.auth);
  const { reportId, decision, verifiedCategory, adminRemark } = request.data as {
    reportId?: string;
    decision?: 'Under Review' | 'Approved' | 'Rejected' | 'Duplicate';
    verifiedCategory?: WasteCategory;
    adminRemark?: string;
  };

  if (!reportId || typeof reportId !== 'string') {
    throw new HttpsError('invalid-argument', 'Valid reportId is required.');
  }
  if (!decision || !['Under Review', 'Approved', 'Rejected', 'Duplicate'].includes(decision)) {
    throw new HttpsError('invalid-argument', 'Invalid verification decision.');
  }
  if (!isValidCategory(verifiedCategory)) {
    throw new HttpsError('invalid-argument', 'Invalid waste category.');
  }

  const cleanRemark = typeof adminRemark === 'string' ? adminRemark.trim().slice(0, 500) : '';

  return db.runTransaction(async (tx) => {
    const reportRef = db.collection('wasteReports').doc(reportId);
    const reportSnap = await tx.get(reportRef);
    if (!reportSnap.exists) {
      throw new HttpsError('not-found', 'Waste report not found.');
    }

    const report = reportSnap.data()!;
    if (report.status === 'Approved' || report.scratchCardId) {
      throw new HttpsError(
        'failed-precondition',
        'This report has already been approved and rewarded.',
      );
    }

    // Lookup authoritative reward rule from Firestore (fallback to deterministic constants)
    const ruleSnap = await tx.get(db.collection('rewardRules').doc(verifiedCategory));
    const authoritativeCoins =
      ruleSnap.exists && typeof ruleSnap.data()?.coins === 'number'
        ? ruleSnap.data()!.coins
        : AUTHORITATIVE_REWARD_COINS[verifiedCategory];

    if (decision === 'Approved') {
      // Prevent duplicate hotspot double-rewarding
      const dupQuery = db
        .collection('wasteReports')
        .where('locationFingerprint', '==', report.locationFingerprint)
        .where('status', '==', 'Approved')
        .limit(1);
      const dupSnap = await tx.get(dupQuery);
      if (!dupSnap.empty) {
        throw new HttpsError(
          'failed-precondition',
          `Duplicate location already rewarded under ${dupSnap.docs[0].id}. Mark as Duplicate instead.`,
        );
      }

      const cardId = `SCR-${reportId}`;
      const cardRef = db.collection('scratchCards').doc(cardId);
      const existingCard = await tx.get(cardRef);
      if (existingCard.exists) {
        throw new HttpsError('already-exists', 'Scratch card already exists for this report.');
      }

      tx.set(cardRef, {
        cardId,
        reportId,
        userId: report.userId,
        verifiedCategory,
        rewardCoins: authoritativeCoins,
        rupeeEquivalent: Math.round((authoritativeCoins / COINS_PER_RUPEE) * 100) / 100,
        status: 'unscratched',
        createdAt: FieldValue.serverTimestamp(),
        redeemedAt: null,
      });

      tx.update(reportRef, {
        status: 'Approved',
        verifiedCategory,
        rewardCoins: authoritativeCoins,
        scratchCardId: cardId,
        adminRemark: cleanRemark || 'Verified and approved by Gram Panchayat Admin.',
        verifiedBy: admin.uid,
        verifiedAt: FieldValue.serverTimestamp(),
      });

      return { ok: true, reportId, cardId, rewardCoins: authoritativeCoins };
    }

    tx.update(reportRef, {
      status: decision,
      verifiedCategory: decision === 'Under Review' ? verifiedCategory : null,
      rewardCoins: 0,
      adminRemark: cleanRemark || `Marked as ${decision} by Gram Panchayat Admin.`,
      verifiedBy: admin.uid,
      verifiedAt: FieldValue.serverTimestamp(),
    });

    return { ok: true, reportId, status: decision };
  });
});

/**
 * 2. Villager claims an unscratched card ONCE.
 *    Atomically marks card as redeemed, credits coinWallets/{uid}, and writes coinTransactions ledger entry.
 */
export const claimScratchCard = onCall(async (request) => {
  const user = requireAuth(request.auth);
  const { cardId } = request.data as { cardId?: string };

  if (!cardId || typeof cardId !== 'string') {
    throw new HttpsError('invalid-argument', 'Valid cardId is required.');
  }

  return db.runTransaction(async (tx) => {
    const cardRef = db.collection('scratchCards').doc(cardId);
    const cardSnap = await tx.get(cardRef);
    if (!cardSnap.exists) {
      throw new HttpsError('not-found', 'Scratch card not found.');
    }

    const card = cardSnap.data()!;
    if (card.userId !== user.uid) {
      throw new HttpsError('permission-denied', 'You do not own this scratch card.');
    }
    if (card.status === 'claimed') {
      throw new HttpsError('failed-precondition', 'This scratch card has already been claimed.');
    }

    const rewardCoins = Number(card.rewardCoins);
    if (!Number.isFinite(rewardCoins) || rewardCoins <= 0) {
      throw new HttpsError('internal', 'Invalid scratch card reward amount.');
    }

    const walletRef = db.collection('coinWallets').doc(user.uid);
    const walletSnap = await tx.get(walletRef);
    const currentAvailable = walletSnap.exists ? Number(walletSnap.data()?.availableCoins ?? 0) : 0;
    const currentEarned = walletSnap.exists ? Number(walletSnap.data()?.totalEarnedCoins ?? 0) : 0;
    const currentRedeemed = walletSnap.exists ? Number(walletSnap.data()?.totalRedeemedCoins ?? 0) : 0;

    const txDocRef = db.collection('coinTransactions').doc(`TX-${cardId}`);
    const existingTx = await tx.get(txDocRef);
    if (existingTx.exists) {
      throw new HttpsError('already-exists', 'Reward has already been credited.');
    }

    tx.update(cardRef, {
      status: 'claimed',
      claimedAt: FieldValue.serverTimestamp(),
    });

    tx.set(
      walletRef,
      {
        userId: user.uid,
        availableCoins: currentAvailable + rewardCoins,
        totalEarnedCoins: currentEarned + rewardCoins,
        totalRedeemedCoins: currentRedeemed,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    tx.set(txDocRef, {
      transactionId: `TX-${cardId}`,
      userId: user.uid,
      type: 'credit',
      coins: rewardCoins,
      rupeeEquivalent: Math.round((rewardCoins / COINS_PER_RUPEE) * 100) / 100,
      reportId: card.reportId,
      cardId,
      category: card.verifiedCategory,
      note: `Scratch card reward credited for report ${card.reportId}`,
      createdAt: FieldValue.serverTimestamp(),
    });

    return { ok: true, creditedCoins: rewardCoins };
  });
});

/**
 * 3. Villager requests a prototype village reward redemption (non-cash voucher).
 *    Atomically deducts availableCoins and logs a pending redemption request.
 */
export const requestRedemption = onCall(async (request) => {
  const user = requireAuth(request.auth);
  const { rewardOptionId } = request.data as { rewardOptionId?: string };

  const option = rewardOptionId ? REDEMPTION_CATALOG[rewardOptionId] : undefined;
  if (!option) {
    throw new HttpsError('invalid-argument', 'Selected reward option is invalid.');
  }

  return db.runTransaction(async (tx) => {
    const walletRef = db.collection('coinWallets').doc(user.uid);
    const walletSnap = await tx.get(walletRef);
    const available = walletSnap.exists ? Number(walletSnap.data()?.availableCoins ?? 0) : 0;
    const totalRedeemed = walletSnap.exists ? Number(walletSnap.data()?.totalRedeemedCoins ?? 0) : 0;

    if (available < option.coinsRequired) {
      throw new HttpsError('failed-precondition', 'Insufficient coin balance for this reward.');
    }

    const redemptionRef = db.collection('rewardRedemptions').doc();
    const txRef = db.collection('coinTransactions').doc(`TX-RDM-${redemptionRef.id}`);

    tx.update(walletRef, {
      availableCoins: available - option.coinsRequired,
      totalRedeemedCoins: totalRedeemed + option.coinsRequired,
      updatedAt: FieldValue.serverTimestamp(),
    });

    tx.set(redemptionRef, {
      redemptionId: redemptionRef.id,
      userId: user.uid,
      rewardOptionId,
      rewardLabel: option.label,
      coinsRequested: option.coinsRequired,
      rupeeEquivalent: Math.round((option.coinsRequired / COINS_PER_RUPEE) * 100) / 100,
      status: 'Pending',
      adminRemark: 'Pending Gram Panchayat approval (prototype village reward).',
      createdAt: FieldValue.serverTimestamp(),
      reviewedAt: null,
    });

    tx.set(txRef, {
      transactionId: `TX-RDM-${redemptionRef.id}`,
      userId: user.uid,
      type: 'redemption_debit',
      coins: option.coinsRequired,
      rupeeEquivalent: Math.round((option.coinsRequired / COINS_PER_RUPEE) * 100) / 100,
      redemptionId: redemptionRef.id,
      note: `Prototype redemption requested: ${option.label}`,
      createdAt: FieldValue.serverTimestamp(),
    });

    return { ok: true, redemptionId: redemptionRef.id };
  });
});

/**
 * 4. Admin approves or rejects a pending prototype redemption request.
 *    If rejected, coins are atomically refunded to the villager's wallet.
 */
export const reviewRedemption = onCall(async (request) => {
  const admin = requireAdmin(request.auth);
  const { redemptionId, decision, adminRemark } = request.data as {
    redemptionId?: string;
    decision?: 'Approved' | 'Rejected';
    adminRemark?: string;
  };

  if (!redemptionId || !decision || !['Approved', 'Rejected'].includes(decision)) {
    throw new HttpsError('invalid-argument', 'Valid redemptionId and decision are required.');
  }

  const cleanRemark = typeof adminRemark === 'string' ? adminRemark.trim().slice(0, 500) : '';

  return db.runTransaction(async (tx) => {
    const redemptionRef = db.collection('rewardRedemptions').doc(redemptionId);
    const snap = await tx.get(redemptionRef);
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Redemption request not found.');
    }

    const rdm = snap.data()!;
    if (rdm.status !== 'Pending') {
      throw new HttpsError('failed-precondition', 'Redemption request already reviewed.');
    }

    tx.update(redemptionRef, {
      status: decision,
      adminRemark:
        cleanRemark ||
        (decision === 'Approved'
          ? 'Approved for village voucher collection.'
          : 'Rejected and coins refunded to wallet.'),
      reviewedBy: admin.uid,
      reviewedAt: FieldValue.serverTimestamp(),
    });

    if (decision === 'Rejected') {
      const walletRef = db.collection('coinWallets').doc(rdm.userId);
      const walletSnap = await tx.get(walletRef);
      const available = walletSnap.exists ? Number(walletSnap.data()?.availableCoins ?? 0) : 0;
      const totalRedeemed = walletSnap.exists ? Number(walletSnap.data()?.totalRedeemedCoins ?? 0) : 0;
      const refundCoins = Number(rdm.coinsRequested);

      tx.set(
        walletRef,
        {
          availableCoins: available + refundCoins,
          totalRedeemedCoins: Math.max(0, totalRedeemed - refundCoins),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );

      const refundTxRef = db.collection('coinTransactions').doc(`TX-REFUND-${redemptionId}`);
      tx.set(refundTxRef, {
        transactionId: `TX-REFUND-${redemptionId}`,
        userId: rdm.userId,
        type: 'redemption_refund',
        coins: refundCoins,
        rupeeEquivalent: Math.round((refundCoins / COINS_PER_RUPEE) * 100) / 100,
        redemptionId,
        note: `Coins refunded for rejected redemption ${redemptionId}`,
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    return { ok: true, redemptionId, status: decision };
  });
});
