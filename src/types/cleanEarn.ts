export type WasteCategory =
  | 'dry_waste'
  | 'plastic_waste'
  | 'wet_waste'
  | 'roadside_dumping'
  | 'community_hotspot';

export type WasteReportStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Duplicate';

export interface RewardRule {
  category: WasteCategory;
  label: string;
  description: string;
  coins: number;
  active: boolean;
}

export interface WasteReport {
  id: string; // Report ID e.g. CE-2026-00001
  reportId: string;
  userId: string;
  userName: string;
  userEmail: string;
  ward: string;
  location: string;
  locationFingerprint: string;
  description: string;
  submittedCategory: WasteCategory;
  verifiedCategory: WasteCategory | null;
  photoUrl: string;
  photoStoragePath?: string;
  status: WasteReportStatus;
  rewardCoins: number; // Set strictly by trusted rule lookup upon Admin approval
  scratchCardId: string | null;
  duplicateOfReportId?: string | null;
  adminRemark: string;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ScratchCardStatus = 'unscratched' | 'claimed';

export interface ScratchCard {
  id: string;
  reportId: string;
  userId: string;
  userName: string;
  category: WasteCategory;
  rewardCoins: number;
  status: ScratchCardStatus;
  issuedBy: string;
  createdAt: string;
  claimedAt: string | null;
}

export interface CoinWallet {
  userId: string;
  availableCoins: number;
  totalEarnedCoins: number;
  totalRedeemedCoins: number;
  updatedAt: string;
}

export type CoinTransactionType = 'credit' | 'debit' | 'refund';

export interface CoinTransaction {
  id: string;
  userId: string;
  userName: string;
  type: CoinTransactionType;
  coins: number;
  category?: WasteCategory;
  reportId?: string;
  scratchCardId?: string;
  redemptionId?: string;
  note: string;
  createdAt: string;
}

export type RedemptionStatus = 'Pending' | 'Approved' | 'Rejected';

export interface RewardRedemption {
  id: string;
  userId: string;
  userName: string;
  rewardOptionId: string;
  rewardTitle: string;
  coins: number;
  equivalentInr: number;
  status: RedemptionStatus;
  adminRemark: string;
  createdAt: string;
  updatedAt: string;
}

export interface RedemptionCatalogItem {
  id: string;
  title: string;
  description: string;
  coins: number;
}

export const COINS_PER_RUPEE = 10;

export const DEFAULT_REWARD_RULES: Record<WasteCategory, RewardRule> = {
  dry_waste: {
    category: 'dry_waste',
    label: 'Dry Waste',
    description: 'Paper, cardboard, metal scraps, and segregated dry recyclables.',
    coins: 500,
    active: true,
  },
  plastic_waste: {
    category: 'plastic_waste',
    label: 'Plastic Waste',
    description: 'Plastic bottles, wrappers, polythene bags, and packaging clusters.',
    coins: 600,
    active: true,
  },
  wet_waste: {
    category: 'wet_waste',
    label: 'Wet Waste',
    description: 'Organic waste piles, market vegetable scraps, or overflowing compost bins.',
    coins: 700,
    active: true,
  },
  roadside_dumping: {
    category: 'roadside_dumping',
    label: 'Roadside Dumping',
    description: 'Illegal garbage dumped along village link roads, curbs, or drains.',
    coins: 800,
    active: true,
  },
  community_hotspot: {
    category: 'community_hotspot',
    label: 'Community Garbage Hotspot',
    description: 'Large uncollected public dumping site requiring Panchayat cleanup crew.',
    coins: 900,
    active: true,
  },
};

export const REWARD_RULES_LIST: RewardRule[] = [
  DEFAULT_REWARD_RULES.dry_waste,
  DEFAULT_REWARD_RULES.plastic_waste,
  DEFAULT_REWARD_RULES.wet_waste,
  DEFAULT_REWARD_RULES.roadside_dumping,
  DEFAULT_REWARD_RULES.community_hotspot,
];

export const REDEMPTION_CATALOG: RedemptionCatalogItem[] = [
  {
    id: 'RED-OPT-COMPOST',
    title: 'Home Composting & Sapling Kit Voucher',
    description: 'Prototype village sustainability voucher issued via Gram Panchayat office.',
    coins: 500,
  },
  {
    id: 'RED-OPT-WATER',
    title: 'Village Water / Civic Fee Credit Note',
    description: 'Prototype civic credit note applied after Panchayat desk approval.',
    coins: 1000,
  },
  {
    id: 'RED-OPT-SOLAR',
    title: 'Solar Lantern Subsidy Voucher',
    description: 'Prototype community clean-energy voucher (subject to ward availability).',
    coins: 1500,
  },
];

export function coinsToRupees(coins: number): string {
  return (coins / COINS_PER_RUPEE).toFixed(0);
}
